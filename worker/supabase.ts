import type { CarCard, Env, SiteContext } from './types';

const headers = (env: Env) => ({
  apikey: env.SUPABASE_ANON_KEY,
  Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
  'content-type': 'application/json',
});

export const isConfigured = (env: Env) =>
  Boolean(env.SUPABASE_URL) &&
  Boolean(env.SUPABASE_ANON_KEY) &&
  !env.SUPABASE_URL.includes('REPLACE_WITH') &&
  !env.ALLOWED_ORIGIN?.includes('REPLACE_WITH');

async function getJson<T = unknown>(env: Env, path: string): Promise<T> {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, { headers: headers(env) });
  if (!r.ok) throw new Error(`supabase ${path.split('?')[0]} ${r.status}`);
  return (await r.json()) as T;
}

// In-memory cache per isolate (5 minutes) for settings + FAQs.
let cache: { at: number; data: SiteContext } | null = null;

export async function loadSiteContext(env: Env): Promise<SiteContext> {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.data;
  const [site, bot, faqs] = await Promise.all([
    getJson<Record<string, unknown>[]>(
      env,
      'site_settings?id=eq.1&select=showroom_name,contact_phone,whatsapp_number,address,working_hours,token_amount_pkr,token_refund_hours,default_interest_rate'
    ),
    getJson<Record<string, unknown>[]>(
      env,
      'chatbot_settings?id=eq.1&select=handoff_to_whatsapp,bilingual_enabled'
    ),
    getJson<SiteContext['faqs']>(
      env,
      'faqs?is_enabled=eq.true&select=category,question_en,question_ur,answer_en,answer_ur,sort_order&order=sort_order.asc&limit=60'
    ),
  ]);
  const s = site[0] ?? {};
  const b = bot[0] ?? {};
  const data: SiteContext = {
    showroom_name: (s.showroom_name as string) ?? 'Elite Motors',
    contact_phone: (s.contact_phone as string | null) ?? null,
    whatsapp_number: (s.whatsapp_number as string | null) ?? null,
    address: (s.address as string | null) ?? null,
    working_hours: (s.working_hours as SiteContext['working_hours']) ?? [],
    token_amount_pkr: Number(s.token_amount_pkr ?? 50000),
    token_refund_hours: Number(s.token_refund_hours ?? 48),
    default_interest_rate: Number(s.default_interest_rate ?? 16.5),
    handoff_to_whatsapp: Boolean(b.handoff_to_whatsapp ?? true),
    bilingual_enabled: Boolean(b.bilingual_enabled ?? true),
    faqs: faqs ?? [],
  };
  cache = { at: Date.now(), data };
  return data;
}

export const BODY_TYPES = ['sedan', 'suv', 'hatchback', 'crossover', 'coupe', 'pickup', 'other'] as const;
export const FUEL_TYPES = ['petrol', 'diesel', 'hybrid', 'electric'] as const;

export async function searchCars(
  env: Env,
  a: {
    max_price_pkr?: number;
    min_price_pkr?: number;
    body_type?: string;
    fuel_type?: string;
    condition?: string;
    brand?: string;
    city?: string;
  }
): Promise<CarCard[]> {
  const q = new URLSearchParams({
    select:
      'id,slug,title,year,condition,price_pkr,mileage_km,fuel_type,transmission,city,car_images(url,is_cover,sort_order)',
    is_published: 'eq.true',
    status: 'eq.available',
    order: 'is_featured.desc,created_at.desc',
    limit: '5',
  });
  q.set('car_images.order', 'is_cover.desc,sort_order.asc');
  q.set('car_images.limit', '1');
  if (a.max_price_pkr) q.append('price_pkr', `lte.${Math.floor(a.max_price_pkr)}`);
  if (a.min_price_pkr) q.append('price_pkr', `gte.${Math.floor(a.min_price_pkr)}`);
  if (a.body_type && (BODY_TYPES as readonly string[]).includes(a.body_type)) {
    q.set('body_type', `eq.${a.body_type}`);
  }
  if (a.fuel_type && (FUEL_TYPES as readonly string[]).includes(a.fuel_type)) {
    q.set('fuel_type', `eq.${a.fuel_type}`);
  }
  if (a.condition === 'new' || a.condition === 'used') {
    q.set('condition', `eq.${a.condition}`);
  }
  const clean = (v: string) => v.replace(/[^\p{L}\p{N} \-]/gu, '').trim().slice(0, 30);
  if (a.brand && clean(a.brand)) q.set('brand', `ilike.*${clean(a.brand)}*`);
  if (a.city && clean(a.city)) q.set('city', `ilike.*${clean(a.city)}*`);

  const rows = await getJson<
    {
      id: string;
      slug: string;
      title: string;
      year: number;
      condition: 'new' | 'used';
      price_pkr: number;
      mileage_km: number;
      fuel_type: string;
      transmission: string;
      city: string;
      car_images?: { url: string }[];
    }[]
  >(env, `cars?${q.toString()}`);

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    year: r.year,
    condition: r.condition,
    price_pkr: r.price_pkr,
    mileage_km: r.mileage_km,
    fuel_type: r.fuel_type,
    transmission: r.transmission,
    city: r.city,
    image_url: r.car_images?.[0]?.url ?? null,
  }));
}

export async function submitChatLead(
  env: Env,
  p: {
    name: string;
    phone: string;
    budget: number | null;
    carId: string | null;
    lang: string;
    conversation: unknown[];
  }
): Promise<{ ok: boolean; error?: string }> {
  const call = (carId: string | null) =>
    fetch(`${env.SUPABASE_URL}/rest/v1/rpc/submit_chat_lead`, {
      method: 'POST',
      headers: headers(env),
      body: JSON.stringify({
        p_name: p.name,
        p_phone: p.phone,
        p_budget_pkr_max: p.budget,
        p_interested_car_id: carId,
        p_language: p.lang,
        p_conversation: p.conversation,
      }),
    });

  let r = await call(p.carId);
  if (!r.ok && p.carId) r = await call(null);
  if (r.ok) return { ok: true };
  const body = await r.text();
  return { ok: false, error: body.includes('rate_limited') ? 'rate_limited' : 'save_failed' };
}
