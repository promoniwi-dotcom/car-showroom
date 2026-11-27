import type { Env, WorkerHandler } from './types';
import { handleChat } from './chat';
import { handlePayments } from './payments';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat') return handleChat(request, env);
    if (url.pathname.startsWith('/api/payments/')) return handlePayments(request, env, url);
    if (url.pathname.startsWith('/api/')) return Response.json({ error: 'not_found' }, { status: 404 });
    if (!env.ASSETS) return Response.json({ error: 'not_found' }, { status: 404 });
    return env.ASSETS.fetch(request);
  },
} satisfies WorkerHandler<Env>;
