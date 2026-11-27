import type { Env } from '../../worker/types';
import { handleChat } from '../../worker/chat';
import { handlePayments } from '../../worker/payments';
import { jsonResponse } from '../../worker/security';

type PagesContext = {
  request: Request;
  env: Env;
};

/** Routes the existing API handlers through the current Cloudflare Pages deployment. */
export async function onRequest(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);

  if (url.pathname === '/api/health' && context.request.method === 'GET') {
    const supabaseConfigured = Boolean(context.env.SUPABASE_URL && context.env.SUPABASE_ANON_KEY);
    const workersAIConfigured = Boolean(context.env.AI && context.env.AI_GATEWAY_ID && context.env.AI_MODEL);
    return jsonResponse({
      status: supabaseConfigured ? 'production-configured' : 'preview-isolated',
      services: {
        supabase: supabaseConfigured ? 'configured' : 'not_configured',
        workersAI: workersAIConfigured ? 'configured' : 'not_configured',
      },
    });
  }

  if (url.pathname === '/api/chat') {
    return handleChat(context.request, context.env);
  }

  if (url.pathname.startsWith('/api/payments/')) {
    return handlePayments(context.request, context.env, url);
  }

  return jsonResponse({ error: 'not_found' }, 404);
}
