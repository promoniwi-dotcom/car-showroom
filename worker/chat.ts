import type { CarCard, ChatMessage, Env, Lang } from './types';
import { jsonError, jsonResponse, preflight, readJson, verifyTurnstile } from './security';
import { isConfigured, loadSiteContext } from './supabase';
import { buildSystemPrompt, fallbackReply } from './prompt';
import { runTool, TOOLS, type ToolCtx } from './tools';

const MAX_TURNS = 20;
const MAX_STEPS = 3;

function sanitizeHistory(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        typeof m === 'object' &&
        ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'assistant') &&
        typeof (m as ChatMessage).content === 'string'
    )
    .slice(-MAX_TURNS)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, m.role === 'user' ? 1000 : 2000),
    }));
}

const parseArgs = (a: unknown): Record<string, unknown> => {
  if (a && typeof a === 'object') return a as Record<string, unknown>;
  try {
    return JSON.parse(String(a || '{}')) as Record<string, unknown>;
  } catch {
    return {};
  }
};

/** Normalizes Workers AI and OpenAI-compatible responses. */
function extract(result: unknown) {
  const r = result as {
    choices?: { message?: { content?: string; tool_calls?: unknown[] } }[];
    message?: { content?: string; tool_calls?: unknown[] };
    tool_calls?: unknown[];
    response?: string;
  };
  const msg = r?.choices?.[0]?.message ?? r?.message ?? {};
  const rawCalls = (msg.tool_calls ?? r?.tool_calls ?? []) as {
    id?: string;
    name?: string;
    arguments?: unknown;
    function?: { name?: string; arguments?: unknown };
  }[];
  const toolCalls = rawCalls.map((c, i) => ({
    id: c.id ?? `call_${i}`,
    name: c.function?.name ?? c.name ?? '',
    args: parseArgs(c.function?.arguments ?? c.arguments),
  }));
  const content =
    typeof msg.content === 'string'
      ? msg.content
      : typeof r?.response === 'string'
        ? r.response
        : '';
  return { content, toolCalls };
}

async function callModel(env: Env, messages: unknown[]) {
  const body = { messages, tools: TOOLS, tool_choice: 'auto', max_tokens: 500, temperature: 0.4 };
  if (env.AI_MODEL.startsWith('@cf/')) {
    if (!env.AI) throw new Error('Workers AI binding is not configured');
    return env.AI.run(env.AI_MODEL, body, {
      gateway: { id: env.AI_GATEWAY_ID, skipCache: true },
    });
  }
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/v1/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CF_API_TOKEN}`,
        'cf-aig-gateway-id': env.AI_GATEWAY_ID,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model: env.AI_MODEL, ...body }),
    }
  );
  if (!res.ok) throw new Error(`gateway ${res.status}`);
  return res.json();
}

export async function handleChat(request: Request, env: Env): Promise<Response> {
  const rejected = await preflight(request, env);
  if (rejected) return rejected;
  if (!isConfigured(env)) return jsonError('not_configured', 503);

  const body = await readJson(request);
  if (body === 'TOO_LARGE') return jsonError('payload_too_large', 413);
  if (!body) return jsonError('bad_request', 400);

  const history = sanitizeHistory(body.messages);
  if (!history.length || history[history.length - 1].role !== 'user') {
    return jsonError('bad_request', 400);
  }
  const lang: Lang = body.language === 'ur' ? 'ur' : 'en';

  const firstMessage = history.filter((m) => m.role === 'user').length === 1;
  if (firstMessage) {
    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    if (!(await verifyTurnstile(body.turnstileToken, ip, env))) {
      return jsonError('forbidden', 403);
    }
  }

  try {
    const site = await loadSiteContext(env);
    const lastUser = history[history.length - 1].content;
    const ctx: ToolCtx = {
      env,
      site,
      lang,
      history,
      foundCars: [] as CarCard[],
      leadSaved: false,
    };

    const messages: unknown[] = [
      { role: 'system', content: buildSystemPrompt(site, lang, lastUser) },
      ...history,
    ];

    let reply = '';
    for (let step = 0; step < MAX_STEPS; step++) {
      const result = await callModel(env, messages);
      const { content, toolCalls } = extract(result);
      if (!toolCalls.length) {
        reply = content;
        break;
      }

      messages.push({
        role: 'assistant',
        content: content || '',
        tool_calls: toolCalls.map((c) => ({
          id: c.id,
          type: 'function',
          function: { name: c.name, arguments: JSON.stringify(c.args) },
        })),
      });
      for (const c of toolCalls) {
        const output = await runTool(c.name, c.args, ctx);
        messages.push({ role: 'tool', tool_call_id: c.id, name: c.name, content: output });
      }
    }

    const wantsHandoff = reply.includes('[[HANDOFF]]');
    reply =
      reply.replace(/\[\[HANDOFF\]\]/g, '').trim().slice(0, 1500) || fallbackReply(lang);

    return jsonResponse({
      reply,
      cars: ctx.foundCars,
      handoff: wantsHandoff && site.handoff_to_whatsapp,
      leadSaved: ctx.leadSaved,
      language: lang,
    });
  } catch (err) {
    console.error('chat failed', err);
    return jsonError('assistant_unavailable', 502, { reply: fallbackReply(lang) });
  }
}
