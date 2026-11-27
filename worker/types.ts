export interface WorkerAssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface WorkerAiBinding {
  run(model: string, input: Record<string, unknown>, options?: Record<string, unknown>): Promise<unknown>;
}

export interface WorkerRateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface WorkerHandler<E = unknown> {
  fetch(request: Request, env: E, ctx?: unknown): Response | Promise<Response>;
}

export interface Env {
  ASSETS?: WorkerAssetsFetcher;
  AI?: WorkerAiBinding;
  CHAT_LIMITER?: WorkerRateLimit;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  AI_GATEWAY_ID: string;
  AI_MODEL: string;
  ALLOWED_ORIGIN: string;
  CF_ACCOUNT_ID?: string;
  CF_API_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
}

export type Lang = 'en' | 'ur';
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export type CarCard = {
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
  image_url: string | null;
};

export type SiteContext = {
  showroom_name: string;
  contact_phone: string | null;
  whatsapp_number: string | null;
  address: string | null;
  working_hours: { label: string; hours: string }[];
  token_amount_pkr: number;
  token_refund_hours: number;
  default_interest_rate: number;
  handoff_to_whatsapp: boolean;
  bilingual_enabled: boolean;
  faqs: {
    category: string;
    question_en: string;
    question_ur: string | null;
    answer_en: string;
    answer_ur: string | null;
    sort_order: number;
  }[];
};
