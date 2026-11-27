import type { Env } from './types';

export const MAX_BODY_BYTES = 32_000;

const API_SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

export const jsonResponse = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: API_SECURITY_HEADERS });

export const jsonError = (error: string, status: number, extra: Record<string, unknown> = {}) =>
  jsonResponse({ error, ...extra }, status);

/** Returns a Response to send back if the request must be rejected, otherwise null. */
export async function preflight(request: Request, env: Env): Promise<Response | null> {
  if (request.method !== 'POST') return jsonError('method_not_allowed', 405);

  const origin = request.headers.get('Origin');
  const requestOrigin = new URL(request.url).origin;
  if (origin && origin !== requestOrigin) {
    return jsonError('forbidden', 403);
  }

  const ct = request.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) return jsonError('bad_request', 400);

  const len = Number(request.headers.get('content-length') ?? '0');
  if (len > MAX_BODY_BYTES) return jsonError('payload_too_large', 413);

  if (env.CHAT_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const { success } = await env.CHAT_LIMITER.limit({ key: `chat:${ip}` });
    if (!success) return jsonError('rate_limited', 429);
  }

  return null;
}

export async function readJson(request: Request): Promise<Record<string, unknown> | 'TOO_LARGE' | null> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return 'TOO_LARGE';
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Optional hardening: enforced only if TURNSTILE_SECRET_KEY is set. */
export async function verifyTurnstile(token: unknown, ip: string, env: Env): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (typeof token !== 'string' || !token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
  });
  const out = (await res.json()) as { success: boolean };
  return out.success === true;
}
