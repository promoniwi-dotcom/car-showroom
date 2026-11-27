import type { Env } from './types';

export async function handlePayments(_req: Request, _env: Env, url: URL): Promise<Response> {
  // initiate / callback are implemented later when JazzCash/Easypaisa merchant credentials exist.
  return Response.json(
    {
      error: 'not_configured',
      configured: false,
      path: url.pathname,
      message:
        'Live JazzCash / Easypaisa merchant credentials are not configured yet. Bookings remain in Pending Verification.',
    },
    { status: 501 }
  );
}
