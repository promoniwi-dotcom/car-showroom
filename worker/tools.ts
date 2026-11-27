import type { CarCard, ChatMessage, Env, SiteContext } from './types';
import { searchCars, submitChatLead } from './supabase';

export const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_cars',
      description:
        'Search the live showroom inventory. Use whenever the customer mentions a budget, body type, fuel type, brand, city, condition or a specific model.',
      parameters: {
        type: 'object',
        properties: {
          max_price_pkr: {
            type: 'number',
            description: 'Maximum budget in PKR (convert lakh/crore: 1 lakh = 100000, 1 crore = 10000000)',
          },
          min_price_pkr: { type: 'number', description: 'Minimum price in PKR' },
          body_type: {
            type: 'string',
            enum: ['sedan', 'suv', 'hatchback', 'crossover', 'coupe', 'pickup', 'other'],
          },
          fuel_type: { type: 'string', enum: ['petrol', 'diesel', 'hybrid', 'electric'] },
          condition: { type: 'string', enum: ['new', 'used'] },
          brand: { type: 'string', description: 'Brand name, e.g. Toyota' },
          city: { type: 'string' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate_emi',
      description:
        'Calculate an indicative monthly car installment (EMI). Use when the customer asks about installments/EMI/financing for a price.',
      parameters: {
        type: 'object',
        properties: {
          price_pkr: { type: 'number' },
          down_payment_percent: { type: 'number', description: 'Default 30' },
          years: { type: 'number', description: '1 to 7, default 5' },
          annual_rate_percent: {
            type: 'number',
            description: "Optional; defaults to the showroom's default rate",
          },
        },
        required: ['price_pkr'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_lead',
      description:
        'Save a sales lead so the team can call the customer. ONLY call after the customer has explicitly given BOTH their name and phone number AND agreed to be contacted.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          phone: { type: 'string', description: 'Pakistani mobile number as the customer typed it' },
          budget_pkr_max: { type: 'number', description: "Customer's budget in PKR, if known" },
          interested_car_id: {
            type: 'string',
            description: 'id (uuid) of a car returned by search_cars, if the customer chose one',
          },
        },
        required: ['name', 'phone'],
      },
    },
  },
] as const;

export type ToolCtx = {
  env: Env;
  site: SiteContext;
  lang: 'en' | 'ur';
  history: ChatMessage[];
  foundCars: CarCard[];
  leadSaved: boolean;
};

/** +92XXXXXXXXXX from 03XXXXXXXXX / 3XXXXXXXXX / 92XXXXXXXXXX / +92XXXXXXXXXX / 0092XXXXXXXXXX, else null */
export function normalizePkPhone(raw: string): string | null {
  const d = String(raw ?? '').replace(/\D/g, '');
  let n = d;
  if (n.startsWith('0092')) n = n.slice(4);
  else if (n.startsWith('92')) n = n.slice(2);
  else if (n.startsWith('0')) n = n.slice(1);
  return /^3\d{9}$/.test(n) ? `+92${n}` : null;
}

function emi(price: number, dpPct: number, years: number, ratePct: number) {
  const principal = price * (1 - dpPct / 100);
  const n = years * 12;
  const r = ratePct / 12 / 100;
  const monthly =
    r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const total = monthly * n;
  return {
    price_pkr: Math.round(price),
    down_payment_pkr: Math.round(price - principal),
    loan_pkr: Math.round(principal),
    years,
    annual_rate_percent: ratePct,
    monthly_installment_pkr: Math.round(monthly),
    total_payable_pkr: Math.round(total),
    total_interest_pkr: Math.round(total - principal),
    note: "Indicative only. Final installment depends on the bank's approval and policy.",
  };
}

export async function runTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolCtx
): Promise<string> {
  try {
    if (name === 'search_cars') {
      const cars = await searchCars(ctx.env, {
        max_price_pkr: Number(args.max_price_pkr) || undefined,
        min_price_pkr: Number(args.min_price_pkr) || undefined,
        body_type: typeof args.body_type === 'string' ? args.body_type : undefined,
        fuel_type: typeof args.fuel_type === 'string' ? args.fuel_type : undefined,
        condition: typeof args.condition === 'string' ? args.condition : undefined,
        brand: typeof args.brand === 'string' ? args.brand : undefined,
        city: typeof args.city === 'string' ? args.city : undefined,
      });
      ctx.foundCars = cars.slice(0, 3);
      return JSON.stringify({
        data: cars.map(({ image_url: _img, ...c }) => c),
        count: cars.length,
      });
    }

    if (name === 'calculate_emi') {
      const price = Math.min(Math.max(Number(args.price_pkr) || 0, 100_000), 500_000_000);
      const dp = Math.min(Math.max(Number(args.down_payment_percent ?? 30), 0), 90);
      const years = Math.min(Math.max(Math.round(Number(args.years ?? 5)), 1), 7);
      const rate = Math.min(
        Math.max(Number(args.annual_rate_percent ?? ctx.site.default_interest_rate), 0),
        40
      );
      if (!price) return JSON.stringify({ ok: false, error: 'invalid_price' });
      return JSON.stringify({ data: emi(price, dp, years, rate) });
    }

    if (name === 'save_lead') {
      const leadName = String(args.name ?? '').trim().slice(0, 80);
      const phone = normalizePkPhone(String(args.phone ?? ''));
      if (leadName.length < 2 || !phone) {
        return JSON.stringify({ ok: false, error: 'invalid_name_or_phone' });
      }

      // Safeguard: phone digits must actually appear in what the customer typed.
      const typed = ctx.history
        .filter((m) => m.role === 'user')
        .map((m) => m.content)
        .join(' ')
        .replace(/\D/g, '');
      if (!typed.includes(phone.slice(3))) {
        return JSON.stringify({ ok: false, error: 'phone_not_provided_by_customer' });
      }

      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const res = await submitChatLead(ctx.env, {
        name: leadName,
        phone,
        budget: Number(args.budget_pkr_max) > 0 ? Math.floor(Number(args.budget_pkr_max)) : null,
        carId: uuid.test(String(args.interested_car_id ?? ''))
          ? String(args.interested_car_id)
          : null,
        lang: ctx.lang,
        conversation: ctx.history.map((m) => ({
          role: m.role,
          text: m.content,
          at: new Date().toISOString(),
        })),
      });
      if (res.ok) ctx.leadSaved = true;
      return JSON.stringify(res);
    }

    return JSON.stringify({ ok: false, error: 'unknown_tool' });
  } catch (e) {
    console.error('tool failed', name, e);
    return JSON.stringify({ ok: false, error: 'tool_failed' });
  }
}
