import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  AdminDashboardStats,
  Banner,
  Car,
  CarImage,
  ChatbotSettings,
  ChatLead,
  ChatMessageEntry,
  FaqItem,
  Inquiry,
  SiteSettings,
  TestDrive,
  TokenPayment,
  TradeInRequest,
} from '../types/database';

export interface CarListParams {
  condition?: string;
  brand?: string;
  model?: string;
  maxPrice?: number;
  yearFrom?: number;
  yearTo?: number;
  fuel?: string;
  transmission?: string;
  city?: string;
  bodyType?: string;
  q?: string;
  sort?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
  ids?: string[];
  slugs?: string[];
}

export interface CarListResponse {
  items: Car[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ChatCardItem {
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
  image_url?: string | null;
  car_images?: CarImage[];
}

export type ChatSendOutcome =
  | {
      status: 'ok';
      data: {
        reply: string;
        cars: ChatCardItem[];
        handoff: boolean;
        leadSaved: boolean;
        language: 'en' | 'ur';
      };
    }
  | { status: 'fallback' }
  | { status: 'rate_limited' }
  | { status: 'client_error'; message: string };

async function apiJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function fileExt(file: File, fallback: string): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() || '';
  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return fallback;
}

export const storageService = {
  async uploadCarImage(file: File, carId: string): Promise<{ storage_path: string; url: string }> {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      throw new Error('Only JPG, PNG, or WebP images under 5 MB are allowed.');
    }
    const ext = fileExt(file, 'jpg');
    const storagePath = `cars/${carId}/${crypto.randomUUID()}.${ext}`;
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.storage
        .from('car-images')
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('car-images').getPublicUrl(storagePath);
      return { storage_path: storagePath, url: data.publicUrl };
    }
    const url = await fileToDataUrl(file);
    return { storage_path: storagePath, url };
  },

  async uploadInspectionReport(file: File, carId: string): Promise<string> {
    if (file.type !== 'application/pdf' || file.size > 10 * 1024 * 1024) {
      throw new Error('Inspection report must be a PDF file under 10 MB.');
    }
    const storagePath = `cars/${carId}/report.pdf`;
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.storage
        .from('inspection-reports')
        .upload(storagePath, file, { contentType: 'application/pdf', upsert: true });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('inspection-reports').getPublicUrl(storagePath);
      return data.publicUrl;
    }
    return fileToDataUrl(file);
  },

  async uploadSiteAsset(file: File, folder: 'banners' | 'logo' | 'team'): Promise<string> {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      throw new Error('Site assets must be JPG, PNG, or WebP under 5 MB.');
    }
    const ext = fileExt(file, 'jpg');
    const storagePath = `${folder}/${crypto.randomUUID()}.${ext}`;
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.storage
        .from('site-assets')
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('site-assets').getPublicUrl(storagePath);
      return data.publicUrl;
    }
    return fileToDataUrl(file);
  },

  async uploadTradeInPhoto(file: File, submissionUuid: string, index: number): Promise<string> {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      throw new Error('Only JPG, PNG, or WebP images under 5 MB are allowed.');
    }
    const ext = fileExt(file, 'jpg');
    const storagePath = `submissions/${submissionUuid}/${index}.${ext}`;
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.storage
        .from('trade-in-photos')
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      return storagePath;
    }
    return fileToDataUrl(file);
  },

  async resolveTradeInPhotoUrls(paths: string[]): Promise<string[]> {
    const supabase = getSupabaseClient();
    if (!isSupabaseConfigured || !supabase) return paths;
    const resolved = await Promise.all(
      paths.map(async (p) => {
        if (p.startsWith('http') || p.startsWith('data:') || p.startsWith('/')) return p;
        const { data, error } = await supabase.storage.from('trade-in-photos').createSignedUrl(p, 3600);
        return error || !data?.signedUrl ? p : data.signedUrl;
      })
    );
    return resolved;
  },
};

export const carsService = {
  async list(params: CarListParams = {}): Promise<CarListResponse> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const page = params.page || 1;
      const pageSize = params.limit || 9;
      let query = supabase
        .from('cars')
        .select('*, car_images(*)', { count: 'exact' })
        .eq('is_published', true);
      if (params.condition) query = query.eq('condition', params.condition);
      if (params.brand) query = query.ilike('brand', params.brand);
      if (params.model) query = query.ilike('model', `%${params.model}%`);
      if (params.maxPrice) query = query.lte('price_pkr', params.maxPrice);
      if (params.yearFrom) query = query.gte('year', params.yearFrom);
      if (params.yearTo) query = query.lte('year', params.yearTo);
      if (params.fuel) query = query.eq('fuel_type', params.fuel);
      if (params.transmission) query = query.eq('transmission', params.transmission);
      if (params.city) query = query.ilike('city', params.city);
      if (params.bodyType) query = query.eq('body_type', params.bodyType);
      if (params.featured) query = query.eq('is_featured', true);
      if (params.ids?.length) query = query.in('id', params.ids);
      if (params.slugs?.length) query = query.in('slug', params.slugs);
      if (params.q) query = query.ilike('title', `%${params.q}%`);

      if (params.sort === 'price_asc') query = query.order('price_pkr', { ascending: true });
      else if (params.sort === 'price_desc') query = query.order('price_pkr', { ascending: false });
      else if (params.sort === 'mileage_asc') query = query.order('mileage_km', { ascending: true });
      else query = query.order('created_at', { ascending: false });

      const from = (page - 1) * pageSize;
      const { data, count, error } = await query.range(from, from + pageSize - 1);
      if (error) throw new Error(error.message);
      const total = count || 0;
      return {
        items: (data || []) as Car[],
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      };
    }

    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      if (Array.isArray(v)) {
        if (v.length > 0) sp.set(k, v.join(','));
      } else {
        sp.set(k, String(v));
      }
    });
    return apiJson<CarListResponse>(`/api/public/cars?${sp.toString()}`);
  },

  async getBySlug(slug: string): Promise<{ car: Car; similar: Car[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data: car, error } = await supabase
        .from('cars')
        .select('*, car_images(*)')
        .eq('slug', slug)
        .eq('is_published', true)
        .single();
      if (error || !car) throw new Error('Vehicle not found.');
      const { data: similar } = await supabase
        .from('cars')
        .select('*, car_images(*)')
        .eq('is_published', true)
        .neq('id', car.id)
        .or(`brand.eq.${car.brand},body_type.eq.${car.body_type}`)
        .limit(3);
      return { car: car as Car, similar: (similar || []) as Car[] };
    }
    return apiJson<{ car: Car; similar: Car[] }>(`/api/public/cars/${encodeURIComponent(slug)}`);
  },

  async incrementView(carId: string): Promise<void> {
    const key = `elite_viewed_${carId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // ignore
    }
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      await supabase.rpc('increment_car_view', { p_car_id: carId });
      return;
    }
    await fetch('/api/rpc/increment_car_view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_car_id: carId }),
    }).catch(() => {});
  },
};

export const inquiriesService = {
  async submit(payload: {
    p_car_id?: string | null;
    p_name: string;
    p_phone: string;
    p_email?: string | null;
    p_subject?: string;
    p_message?: string;
    p_source?: 'website_form' | 'whatsapp' | 'ai_chatbot';
    website_hp?: string;
  }): Promise<{ id: string }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      if (payload.website_hp) throw new Error('Spam check failed.');
      const { data, error } = await supabase.rpc('submit_inquiry', {
        p_car_id: payload.p_car_id || null,
        p_name: payload.p_name,
        p_phone: payload.p_phone,
        p_email: payload.p_email || null,
        p_subject: payload.p_subject || 'general',
        p_message: payload.p_message || '',
        p_source: payload.p_source || 'website_form',
      });
      if (error) throw new Error(error.message);
      return { id: String(data) };
    }
    return apiJson<{ id: string }>('/api/rpc/submit_inquiry', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const testDrivesService = {
  async submit(payload: {
    p_car_id: string;
    p_full_name: string;
    p_phone: string;
    p_email?: string | null;
    p_preferred_date: string;
    p_time_slot: string;
    p_location_type: 'showroom' | 'home';
    p_notes?: string | null;
    p_license_consent: boolean;
    website_hp?: string;
  }): Promise<{ id: string }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      if (payload.website_hp) throw new Error('Spam check failed.');
      const { data, error } = await supabase.rpc('submit_test_drive', {
        p_car_id: payload.p_car_id,
        p_full_name: payload.p_full_name,
        p_phone: payload.p_phone,
        p_email: payload.p_email || null,
        p_preferred_date: payload.p_preferred_date,
        p_time_slot: payload.p_time_slot,
        p_location_type: payload.p_location_type,
        p_notes: payload.p_notes || null,
        p_license_consent: payload.p_license_consent,
      });
      if (error) throw new Error(error.message);
      return { id: String(data) };
    }
    return apiJson<{ id: string }>('/api/rpc/submit_test_drive', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const paymentService = {
  async createTokenPayment(payload: {
    p_car_id: string;
    p_full_name: string;
    p_phone: string;
    p_cnic?: string | null;
    p_email?: string | null;
    p_method: 'jazzcash' | 'easypaisa';
    p_wallet_number: string;
    p_terms_accepted: boolean;
    website_hp?: string;
  }): Promise<{ booking_ref: string; amount_pkr: number; status: string }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      if (payload.website_hp) throw new Error('Spam check failed.');
      const { data, error } = await supabase.rpc('submit_token_payment', {
        p_car_id: payload.p_car_id,
        p_full_name: payload.p_full_name,
        p_phone: payload.p_phone,
        p_cnic: payload.p_cnic || null,
        p_email: payload.p_email || null,
        p_method: payload.p_method,
        p_wallet_number: payload.p_wallet_number,
        p_terms_accepted: payload.p_terms_accepted,
      });
      if (error) throw new Error(error.message);
      const row = Array.isArray(data) ? data[0] : data;
      return row as { booking_ref: string; amount_pkr: number; status: string };
    }
    return apiJson('/api/rpc/submit_token_payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async requestWalletApproval(bookingRef: string): Promise<{ configured: boolean; message: string }> {
    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingRef }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 501 || res.status === 404) {
        return {
          configured: false,
          message: data.message || 'Pending manual showroom verification.',
        };
      }
      if (!res.ok) throw new Error(data.error || 'Wallet prompt unavailable.');
      return { configured: true, message: data.message || 'Check your mobile wallet app to approve.' };
    } catch {
      return { configured: false, message: 'Pending manual showroom verification.' };
    }
  },

  async submitTransaction(bookingRef: string, phone: string, transactionId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Wallet transaction submission requires the configured database.');
    }
    const { data, error } = await supabase.rpc('submit_token_transaction', {
      p_booking_ref: bookingRef,
      p_phone: phone,
      p_transaction_id: transactionId,
    });
    if (error) throw new Error(error.message);
    if (data !== true) throw new Error('Could not submit the transaction reference.');
  },

  async getStatus(
    bookingRef: string,
    phone: string
  ): Promise<{
    booking_ref: string;
    status: TokenPayment['status'];
    amount_pkr: number;
    method: 'jazzcash' | 'easypaisa';
    car_title: string;
    car_id: string;
    car_slug?: string;
    created_at: string;
    failure_reason: string | null;
    transaction_id: string | null;
  }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('get_token_payment_status', {
        p_booking_ref: bookingRef,
        p_phone: phone,
      });
      if (error) throw new Error(error.message);
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) throw new Error('Booking record not found.');
      return row;
    }
    return apiJson('/api/rpc/get_token_payment_status', {
      method: 'POST',
      body: JSON.stringify({ p_booking_ref: bookingRef, p_phone: phone }),
    });
  },
};

export const tradeInService = {
  async submit(payload: Record<string, unknown>): Promise<{ id: string }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { website_hp, ...cleanPayload } = payload;
      if (website_hp) throw new Error('Spam check failed.');
      const { data, error } = await supabase.rpc('submit_trade_in', { p_payload: cleanPayload });
      if (error) throw new Error(error.message);
      return { id: String(data) };
    }
    return apiJson<{ id: string }>('/api/rpc/submit_trade_in', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const chatService = {
  /**
   * Sends conversation to POST /api/chat per 07_AI_Workers.md Section 5 & Section 8.
   * Silently falls back to Stage 1 local logic on 404 / 501 / 502 / 503 / network / timeout.
   */
  async sendMessage(
    history: { role: 'user' | 'assistant'; content: string }[],
    message: string,
    lang: 'en' | 'ur',
    turnstileToken?: string
  ): Promise<ChatSendOutcome> {
    const messages = [
      ...history.slice(-19),
      { role: 'user' as const, content: message.slice(0, 1000) },
    ];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          language: lang,
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
        signal: controller.signal,
      });

      if (res.status === 429) return { status: 'rate_limited' };
      if ([404, 501, 502, 503].includes(res.status)) return { status: 'fallback' };

      const data = await res.json().catch(() => ({}));
      if (res.status === 400 || res.status === 403 || res.status === 413) {
        return {
          status: 'client_error',
          message:
            typeof data.reply === 'string'
              ? data.reply
              : lang === 'ur'
                ? 'پیغام بھیجنے میں مسئلہ آیا۔ براہ کرم دوبارہ کوشش کریں۔'
                : 'Unable to process your message right now. Please try again.',
        };
      }

      if (!res.ok) return { status: 'fallback' };

      return {
        status: 'ok',
        data: {
          reply: String(data.reply || ''),
          cars: Array.isArray(data.cars) ? data.cars : Array.isArray(data.suggestedCars) ? data.suggestedCars : [],
          handoff: Boolean(data.handoff ?? data.handoffToWhatsApp),
          leadSaved: Boolean(data.leadSaved),
          language: data.language === 'ur' ? 'ur' : 'en',
        },
      };
    } catch {
      return { status: 'fallback' };
    } finally {
      clearTimeout(timer);
    }
  },

  async submitLead(payload: {
    p_name?: string | null;
    p_phone: string;
    p_budget_pkr_max?: number | null;
    p_interested_car_id?: string | null;
    p_language: 'en' | 'ur';
    p_conversation: ChatMessageEntry[];
  }): Promise<{ id: string }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('submit_chat_lead', payload);
      if (error) throw new Error(error.message);
      return { id: String(data) };
    }
    return apiJson<{ id: string }>('/api/rpc/submit_chat_lead', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export const adminService = {
  async getDashboard(token: string): Promise<{
    stats: AdminDashboardStats;
    topViewedCars: Car[];
    recentInquiries: Inquiry[];
    upcomingDrives: TestDrive[];
    latestPayments: TokenPayment[];
  }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const [statsRes, topRes, inqRes, tdRes, tpRes] = await Promise.all([
        supabase.rpc('admin_dashboard_stats'),
        supabase
          .from('cars')
          .select('*, car_images(*)')
          .order('view_count', { ascending: false })
          .limit(5),
        supabase
          .from('inquiries')
          .select('*, cars(title)')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('test_drives')
          .select('*, cars(title, slug)')
          .order('preferred_date', { ascending: true })
          .limit(5),
        supabase
          .from('token_payments')
          .select('*, cars(title, slug)')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);
      if (statsRes.error) throw new Error(statsRes.error.message);
      return {
        stats: statsRes.data as AdminDashboardStats,
        topViewedCars: (topRes.data || []) as Car[],
        recentInquiries: ((inqRes.data || []) as (Inquiry & { cars?: { title?: string } })[]).map(
          (i) => ({ ...i, car_title: i.cars?.title ?? null })
        ),
        upcomingDrives: ((tdRes.data || []) as (TestDrive & { cars?: { title?: string; slug?: string } })[]).map(
          (d) => ({ ...d, car_title: d.cars?.title, car_slug: d.cars?.slug })
        ),
        latestPayments: ((tpRes.data || []) as (TokenPayment & { cars?: { title?: string; slug?: string } })[]).map(
          (p) => ({ ...p, car_title: p.cars?.title, car_slug: p.cars?.slug })
        ),
      };
    }
    return apiJson('/api/admin/dashboard', { headers: authHeaders(token) });
  },

  async getCars(token: string): Promise<{ items: Car[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('cars')
        .select('*, car_images(*)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return { items: (data || []) as Car[] };
    }
    return apiJson('/api/admin/cars', { headers: authHeaders(token) });
  },

  async createCar(token: string, payload: Partial<Car>): Promise<{ car: Car }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { car_images, ...carFields } = payload;
      const { data: inserted, error } = await supabase
        .from('cars')
        .insert({
          ...carFields,
          sold_at: carFields.status === 'sold' ? new Date().toISOString() : null,
        })
        .select('*')
        .single();
      if (error || !inserted) throw new Error(error?.message || 'Unable to create vehicle.');
      if (Array.isArray(car_images) && car_images.length > 0) {
        const rows = car_images.map((img, idx) => ({
          car_id: inserted.id,
          storage_path: img.storage_path || `cars/${inserted.id}/${idx}.jpg`,
          url: img.url,
          alt_text: img.alt_text || inserted.title,
          sort_order: idx,
          is_cover: Boolean(img.is_cover ?? idx === 0),
        }));
        const { error: imgErr } = await supabase.from('car_images').insert(rows);
        if (imgErr) throw new Error(imgErr.message);
      }
      const { data: fullCar } = await supabase
        .from('cars')
        .select('*, car_images(*)')
        .eq('id', inserted.id)
        .single();
      return { car: (fullCar || inserted) as Car };
    }
    return apiJson('/api/admin/cars', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async updateCar(token: string, id: string, payload: Partial<Car>): Promise<{ car: Car }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { car_images, ...carFields } = payload;
      const updatePatch: Record<string, unknown> = { ...carFields };
      if (carFields.status === 'sold') updatePatch.sold_at = new Date().toISOString();
      else if (carFields.status) updatePatch.sold_at = null;

      const { error } = await supabase.from('cars').update(updatePatch).eq('id', id);
      if (error) throw new Error(error.message);

      if (Array.isArray(car_images)) {
        await supabase.from('car_images').delete().eq('car_id', id);
        if (car_images.length > 0) {
          const rows = car_images.map((img, idx) => ({
            car_id: id,
            storage_path: img.storage_path || `cars/${id}/${idx}.jpg`,
            url: img.url,
            alt_text: img.alt_text || carFields.title || 'Vehicle photo',
            sort_order: idx,
            is_cover: Boolean(img.is_cover ?? idx === 0),
          }));
          const { error: imgErr } = await supabase.from('car_images').insert(rows);
          if (imgErr) throw new Error(imgErr.message);
        }
      }

      const { data: updated, error: fetchErr } = await supabase
        .from('cars')
        .select('*, car_images(*)')
        .eq('id', id)
        .single();
      if (fetchErr || !updated) throw new Error(fetchErr?.message || 'Unable to load updated car.');
      return { car: updated as Car };
    }
    return apiJson(`/api/admin/cars/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async deleteCar(token: string, id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data: imgs } = await supabase
        .from('car_images')
        .select('storage_path')
        .eq('car_id', id);
      if (imgs?.length) {
        const paths = imgs.map((i) => i.storage_path).filter((p) => p && !p.startsWith('http'));
        if (paths.length) await supabase.storage.from('car-images').remove(paths).catch(() => {});
      }
      const { error } = await supabase.from('cars').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    await apiJson(`/api/admin/cars/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  async bulkCars(
    token: string,
    ids: string[],
    action: 'mark_sold' | 'feature' | 'unfeature'
  ): Promise<void> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const patch =
        action === 'mark_sold'
          ? { status: 'sold', sold_at: new Date().toISOString() }
          : action === 'feature'
            ? { is_featured: true }
            : { is_featured: false };
      const { error } = await supabase.from('cars').update(patch).in('id', ids);
      if (error) throw new Error(error.message);
      return;
    }
    await apiJson('/api/admin/cars/bulk', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ ids, action }),
    });
  },

  async getInquiries(token: string): Promise<{ items: Inquiry[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*, cars(title)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return {
        items: ((data || []) as (Inquiry & { cars?: { title?: string } })[]).map((i) => ({
          ...i,
          car_title: i.cars?.title ?? null,
        })),
      };
    }
    return apiJson('/api/admin/inquiries', { headers: authHeaders(token) });
  },

  async updateInquiry(token: string, id: string, payload: Partial<Inquiry>): Promise<{ item: Inquiry }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('inquiries')
        .update(payload)
        .eq('id', id)
        .select('*, cars(title)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to update inquiry.');
      const row = data as Inquiry & { cars?: { title?: string } };
      return { item: { ...row, car_title: row.cars?.title ?? null } };
    }
    return apiJson(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async getTestDrives(token: string): Promise<{ items: TestDrive[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('test_drives')
        .select('*, cars(title, slug)')
        .order('preferred_date', { ascending: true });
      if (error) throw new Error(error.message);
      return {
        items: ((data || []) as (TestDrive & { cars?: { title?: string; slug?: string } })[]).map(
          (d) => ({ ...d, car_title: d.cars?.title, car_slug: d.cars?.slug })
        ),
      };
    }
    return apiJson('/api/admin/test-drives', { headers: authHeaders(token) });
  },

  async updateTestDrive(token: string, id: string, payload: Partial<TestDrive>): Promise<{ item: TestDrive }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('test_drives')
        .update(payload)
        .eq('id', id)
        .select('*, cars(title, slug)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to update test drive.');
      const row = data as TestDrive & { cars?: { title?: string; slug?: string } };
      return { item: { ...row, car_title: row.cars?.title, car_slug: row.cars?.slug } };
    }
    return apiJson(`/api/admin/test-drives/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async getTokenPayments(token: string): Promise<{ items: TokenPayment[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('token_payments')
        .select('*, cars(title, slug)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return {
        items: ((data || []) as (TokenPayment & { cars?: { title?: string; slug?: string } })[]).map(
          (p) => ({ ...p, car_title: p.cars?.title, car_slug: p.cars?.slug })
        ),
      };
    }
    return apiJson('/api/admin/token-payments', { headers: authHeaders(token) });
  },

  async updateTokenPayment(
    token: string,
    id: string,
    payload: {
      action?: 'verify' | 'reject' | 'refund' | 'reserve_car';
      transaction_id?: string;
      failure_reason?: string;
      admin_notes?: string;
    }
  ): Promise<{ item: TokenPayment }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const now = new Date().toISOString();
      const { data: current, error: curErr } = await supabase
        .from('token_payments')
        .select('*')
        .eq('id', id)
        .single();
      if (curErr || !current) throw new Error(curErr?.message || 'Token payment not found.');

      if (payload.action === 'reserve_car') {
        if (current.status !== 'paid') {
          throw new Error('Only verified (paid) token bookings can reserve a vehicle.');
        }
        const { error: carErr } = await supabase
          .from('cars')
          .update({ status: 'reserved' })
          .eq('id', current.car_id);
        if (carErr) throw new Error(carErr.message);
      }

      const patch: Record<string, unknown> = {};
      if (payload.transaction_id !== undefined) patch.transaction_id = payload.transaction_id;
      if (payload.admin_notes !== undefined) patch.admin_notes = payload.admin_notes;
      if (payload.action === 'verify') {
        patch.status = 'paid';
        patch.verified_at = now;
        patch.failure_reason = null;
      } else if (payload.action === 'reject') {
        patch.status = 'rejected';
        patch.failure_reason = payload.failure_reason || 'Transaction could not be verified.';
      } else if (payload.action === 'refund') {
        patch.status = 'refunded';
        patch.refunded_at = now;
      }

      const { data: updated, error: upErr } =
        Object.keys(patch).length > 0
          ? await supabase
              .from('token_payments')
              .update(patch)
              .eq('id', id)
              .select('*, cars(title, slug)')
              .single()
          : await supabase
              .from('token_payments')
              .select('*, cars(title, slug)')
              .eq('id', id)
              .single();
      if (upErr || !updated) throw new Error(upErr?.message || 'Unable to update payment.');
      const row = updated as TokenPayment & { cars?: { title?: string; slug?: string } };
      return { item: { ...row, car_title: row.cars?.title, car_slug: row.cars?.slug } };
    }
    return apiJson(`/api/admin/token-payments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async getTradeIns(token: string): Promise<{ items: TradeInRequest[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('trade_in_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      const list = (data || []) as TradeInRequest[];
      const withUrls = await Promise.all(
        list.map(async (item) => ({
          ...item,
          photos: await storageService.resolveTradeInPhotoUrls(item.photos || []),
        }))
      );
      return { items: withUrls };
    }
    return apiJson('/api/admin/trade-ins', { headers: authHeaders(token) });
  },

  async updateTradeIn(token: string, id: string, payload: Partial<TradeInRequest>): Promise<{ item: TradeInRequest }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('trade_in_requests')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to update trade-in.');
      const item = data as TradeInRequest;
      return {
        item: {
          ...item,
          photos: await storageService.resolveTradeInPhotoUrls(item.photos || []),
        },
      };
    }
    return apiJson(`/api/admin/trade-ins/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async getChatbot(token: string): Promise<{
    faqs: FaqItem[];
    chatbot_settings: ChatbotSettings;
    leads: ChatLead[];
  }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const [fRes, cRes, lRes] = await Promise.all([
        supabase.from('faqs').select('*').order('sort_order'),
        supabase.from('chatbot_settings').select('*').eq('id', 1).single(),
        supabase
          .from('chat_leads')
          .select('*, cars(title)')
          .order('created_at', { ascending: false }),
      ]);
      if (fRes.error) throw new Error(fRes.error.message);
      return {
        faqs: (fRes.data || []) as FaqItem[],
        chatbot_settings: cRes.data as ChatbotSettings,
        leads: ((lRes.data || []) as (ChatLead & { cars?: { title?: string } })[]).map((l) => ({
          ...l,
          interested_car_title: l.cars?.title ?? null,
        })),
      };
    }
    return apiJson('/api/admin/chatbot', { headers: authHeaders(token) });
  },

  async createFaq(token: string, payload: Partial<FaqItem>): Promise<{ faq: FaqItem }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('faqs').insert(payload).select('*').single();
      if (error || !data) throw new Error(error?.message || 'Unable to create FAQ.');
      return { faq: data as FaqItem };
    }
    return apiJson('/api/admin/faqs', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async updateFaq(token: string, id: string, payload: Partial<FaqItem>): Promise<{ faq: FaqItem }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('faqs')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to update FAQ.');
      return { faq: data as FaqItem };
    }
    return apiJson(`/api/admin/faqs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async deleteFaq(token: string, id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('faqs').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    await apiJson(`/api/admin/faqs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  async updateChatbotSettings(
    token: string,
    payload: Partial<ChatbotSettings>
  ): Promise<{ chatbot_settings: ChatbotSettings }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('chatbot_settings')
        .update(payload)
        .eq('id', 1)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to update chatbot settings.');
      return { chatbot_settings: data as ChatbotSettings };
    }
    return apiJson('/api/admin/chatbot-settings', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async getSettings(token: string): Promise<{ site_settings: SiteSettings; banners: Banner[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const [sRes, bRes] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 1).single(),
        supabase.from('banners').select('*').order('sort_order'),
      ]);
      if (sRes.error) throw new Error(sRes.error.message);
      return {
        site_settings: sRes.data as SiteSettings,
        banners: (bRes.data || []) as Banner[],
      };
    }
    return apiJson('/api/admin/settings', { headers: authHeaders(token) });
  },

  async updateSettings(token: string, payload: Partial<SiteSettings>): Promise<{ site_settings: SiteSettings }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('site_settings')
        .update(payload)
        .eq('id', 1)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Unable to save site settings.');
      return { site_settings: data as SiteSettings };
    }
    return apiJson('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  async updateBanners(token: string, banners: Banner[]): Promise<{ banners: Banner[] }> {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      await supabase.from('banners').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      if (banners.length > 0) {
        const rows = banners.map((b, i) => ({
          title: b.title,
          subtitle: b.subtitle,
          image_url: b.image_url,
          link_url: b.link_url,
          sort_order: i + 1,
          is_active: b.is_active,
        }));
        const { error } = await supabase.from('banners').insert(rows);
        if (error) throw new Error(error.message);
      }
      const { data } = await supabase.from('banners').select('*').order('sort_order');
      return { banners: (data || []) as Banner[] };
    }
    return apiJson('/api/admin/banners', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ banners }),
    });
  },
};

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const escape = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
