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

  if (url.pathname === '/api/chat') {
    return handleChat(context.request, context.env);
  }

  if (url.pathname.startsWith('/api/payments/')) {
    return handlePayments(context.request, context.env, url);
  }

  return jsonResponse({ error: 'not_found' }, 404);
}
