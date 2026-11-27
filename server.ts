import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { z } from 'zod';
import { store } from './serverStore';
import { normalizePakistaniPhone, isValidPakistaniPhone, slugify } from './src/lib/format';
import { makeStudioCarVisual } from './src/config/images';
import type { FaqItem } from './src/types/database';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.use(express.json({ limit: '6mb' }));

// Simple per-IP throttle for public submissions
const submitThrottle = new Map<string, number>();
function checkThrottle(req: Request, res: Response, key: string): boolean {
  const ip = req.ip || 'local';
  const id = `${ip}:${key}`;
  const last = submitThrottle.get(id) || 0;
  if (Date.now() - last < 1500) {
    res.status(429).json({ error: 'Please wait a moment before submitting again.' });
    return false;
  }
  submitThrottle.set(id, Date.now());
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = token ? store.verifyToken(token) : null;
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  (req as Request & { adminEmail?: string }).adminEmail = session.sub;
  next();
}

// ---------- PUBLIC READ ENDPOINTS ----------
app.get('/api/public/bootstrap', (_req, res) => {
  res.json({
    site_settings: {
      ...store.siteSettings,
      // Keep jazzcash/easypaisa wallet strings private on general bootstrap unless needed
      jazzcash_account: store.siteSettings.jazzcash_account,
      easypaisa_account: store.siteSettings.easypaisa_account,
    },
    chatbot_settings: store.chatbotSettings,
    banners: store.banners.filter((b) => b.is_active).sort((a, b) => a.sort_order - b.sort_order),
    testimonials: store.testimonials
      .filter((t) => t.is_published)
      .sort((a, b) => a.sort_order - b.sort_order),
    team_members: store.teamMembers
      .filter((m) => m.is_active)
      .sort((a, b) => a.sort_order - b.sort_order),
    faqs: store.faqs.filter((f) => f.is_enabled).sort((a, b) => a.sort_order - b.sort_order),
  });
});

app.get('/api/public/cars', (req, res) => {
  const {
    condition,
    brand,
    model,
    maxPrice,
    yearFrom,
    yearTo,
    fuel,
    transmission,
    city,
    bodyType,
    q,
    sort = 'newest',
    featured,
    page = '1',
    limit = '9',
    ids,
    slugs,
  } = req.query as Record<string, string | undefined>;

  let list = store.cars.filter((c) => c.is_published);

  if (ids) {
    const idSet = new Set(ids.split(',').filter(Boolean));
    list = list.filter((c) => idSet.has(c.id));
  }
  if (slugs) {
    const slugSet = new Set(slugs.split(',').filter(Boolean));
    list = list.filter((c) => slugSet.has(c.slug));
  }
  if (condition && (condition === 'new' || condition === 'used')) {
    list = list.filter((c) => c.condition === condition);
  }
  if (brand) {
    list = list.filter((c) => c.brand.toLowerCase() === brand.toLowerCase());
  }
  if (model) {
    list = list.filter((c) => c.model.toLowerCase().includes(model.toLowerCase()));
  }
  if (maxPrice && Number(maxPrice) > 0) {
    list = list.filter((c) => c.price_pkr <= Number(maxPrice));
  }
  if (yearFrom && Number(yearFrom) > 0) {
    list = list.filter((c) => c.year >= Number(yearFrom));
  }
  if (yearTo && Number(yearTo) > 0) {
    list = list.filter((c) => c.year <= Number(yearTo));
  }
  if (fuel) {
    list = list.filter((c) => c.fuel_type === fuel);
  }
  if (transmission) {
    list = list.filter((c) => c.transmission === transmission);
  }
  if (city) {
    list = list.filter((c) => c.city.toLowerCase() === city.toLowerCase());
  }
  if (bodyType) {
    list = list.filter((c) => c.body_type === bodyType);
  }
  if (featured === 'true') {
    list = list.filter((c) => c.is_featured);
  }
  if (q && q.trim()) {
    const query = q.trim().toLowerCase();
    list = list.filter((c) =>
      `${c.title} ${c.brand} ${c.model} ${c.variant || ''} ${c.city}`.toLowerCase().includes(query)
    );
  }

  list = [...list].sort((a, b) => {
    switch (sort) {
      case 'price_asc':
        return a.price_pkr - b.price_pkr;
      case 'price_desc':
        return b.price_pkr - a.price_pkr;
      case 'mileage_asc':
        return a.mileage_km - b.mileage_km;
      default:
        return b.created_at.localeCompare(a.created_at) || b.year - a.year;
    }
  });

  const total = list.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 9));
  const start = (pageNum - 1) * pageSize;
  const items = list.slice(start, start + pageSize);

  res.json({ items, total, page: pageNum, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

app.get('/api/public/cars/:slug', (req, res) => {
  const car = store.cars.find((c) => c.slug === req.params.slug && c.is_published);
  if (!car) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }
  const similar = store.cars
    .filter(
      (c) =>
        c.is_published &&
        c.id !== car.id &&
        (c.brand === car.brand || c.body_type === car.body_type)
    )
    .slice(0, 3);
  res.json({ car, similar });
});

// ---------- PUBLIC RPC ENDPOINTS (05_Backend_Schema.md) ----------
app.post('/api/rpc/increment_car_view', (req, res) => {
  const { p_car_id } = req.body || {};
  const car = store.cars.find((c) => c.id === p_car_id && c.is_published);
  if (car) {
    car.view_count += 1;
  }
  res.json({ ok: true });
});

const inquirySchema = z.object({
  p_car_id: z.string().nullable().optional(),
  p_name: z.string().trim().min(2).max(120),
  p_phone: z.string().trim(),
  p_email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  p_subject: z
    .enum([
      'car_availability_pricing',
      'bank_financing_emi',
      'trade_in_valuation',
      'showroom_visit',
      'general',
    ])
    .optional()
    .default('general'),
  p_message: z.string().trim().max(2000).optional().default(''),
  p_source: z.enum(['website_form', 'whatsapp', 'ai_chatbot']).optional().default('website_form'),
  website_hp: z.string().optional(),
});

app.post('/api/rpc/submit_inquiry', (req, res) => {
  if (!checkThrottle(req, res, 'inquiry')) return;
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all required inquiry fields.' });
  }
  if (parsed.data.website_hp) {
    return res.status(400).json({ error: 'Spam check failed.' });
  }
  const phone = normalizePakistaniPhone(parsed.data.p_phone);
  if (!isValidPakistaniPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid Pakistani mobile number (+923XXXXXXXXX).' });
  }
  const car = parsed.data.p_car_id ? store.cars.find((c) => c.id === parsed.data.p_car_id) : null;
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  store.inquiries.unshift({
    id,
    car_id: car ? car.id : null,
    car_title: car ? car.title : null,
    name: parsed.data.p_name,
    phone,
    email: parsed.data.p_email || null,
    subject: parsed.data.p_subject,
    message: parsed.data.p_message || null,
    source: parsed.data.p_source,
    status: 'new',
    internal_notes: null,
    created_at: now,
    updated_at: now,
  });
  res.json({ id });
});

const testDriveSchema = z.object({
  p_car_id: z.string().min(1),
  p_full_name: z.string().trim().min(2).max(120),
  p_phone: z.string().trim(),
  p_email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  p_preferred_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  p_time_slot: z.enum(['10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM']),
  p_location_type: z.enum(['showroom', 'home']),
  p_notes: z.string().trim().max(1000).optional().nullable(),
  p_license_consent: z.literal(true),
  website_hp: z.string().optional(),
});

app.post('/api/rpc/submit_test_drive', (req, res) => {
  if (!checkThrottle(req, res, 'test-drive')) return;
  const parsed = testDriveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please check all test drive booking details and license consent.' });
  }
  if (parsed.data.website_hp) return res.status(400).json({ error: 'Spam check failed.' });

  const phone = normalizePakistaniPhone(parsed.data.p_phone);
  if (!isValidPakistaniPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid Pakistani mobile number (+923XXXXXXXXX).' });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (parsed.data.p_preferred_date < todayStr) {
    return res.status(400).json({ error: 'Preferred date must be today or later.' });
  }

  const car = store.cars.find((c) => c.id === parsed.data.p_car_id && c.is_published);
  if (!car) return res.status(404).json({ error: 'Selected vehicle not found.' });
  if (car.status === 'sold') {
    return res.status(409).json({ error: 'This vehicle has already been sold.' });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  store.testDrives.unshift({
    id,
    car_id: car.id,
    car_title: car.title,
    car_slug: car.slug,
    full_name: parsed.data.p_full_name,
    phone,
    email: parsed.data.p_email || null,
    preferred_date: parsed.data.p_preferred_date,
    time_slot: parsed.data.p_time_slot,
    location_type: parsed.data.p_location_type,
    notes: parsed.data.p_notes || null,
    status: 'pending',
    admin_notes: null,
    license_consent: true,
    created_at: now,
    updated_at: now,
  });
  res.json({ id });
});

const tokenPaymentSchema = z.object({
  p_car_id: z.string().min(1),
  p_full_name: z.string().trim().min(2).max(120),
  p_phone: z.string().trim(),
  p_cnic: z.string().trim().max(25).optional().nullable(),
  p_email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  p_method: z.enum(['jazzcash', 'easypaisa']),
  p_wallet_number: z.string().trim(),
  p_terms_accepted: z.literal(true),
  website_hp: z.string().optional(),
});

app.post('/api/rpc/submit_token_payment', (req, res) => {
  if (!checkThrottle(req, res, 'token-payment')) return;
  const parsed = tokenPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all reservation fields and accept refund terms.' });
  }
  if (parsed.data.website_hp) return res.status(400).json({ error: 'Spam check failed.' });

  const phone = normalizePakistaniPhone(parsed.data.p_phone);
  const wallet = normalizePakistaniPhone(parsed.data.p_wallet_number);
  if (!isValidPakistaniPhone(phone) || !isValidPakistaniPhone(wallet)) {
    return res.status(400).json({ error: 'Enter valid Pakistani mobile & wallet numbers (+923XXXXXXXXX).' });
  }

  const car = store.cars.find((c) => c.id === parsed.data.p_car_id && c.is_published);
  if (!car) return res.status(404).json({ error: 'Vehicle not found.' });
  if (car.status !== 'available') {
    return res.status(409).json({ error: 'This vehicle is no longer available for token booking.' });
  }

  const now = new Date().toISOString();
  const booking_ref = store.nextBookingRef();
  const amount_pkr = store.siteSettings.token_amount_pkr;

  store.tokenPayments.unshift({
    id: crypto.randomUUID(),
    booking_ref,
    car_id: car.id,
    car_title: car.title,
    car_slug: car.slug,
    full_name: parsed.data.p_full_name,
    phone,
    cnic: parsed.data.p_cnic || null,
    email: parsed.data.p_email || null,
    method: parsed.data.p_method,
    wallet_number: wallet,
    amount_pkr,
    transaction_id: null,
    status: 'pending',
    failure_reason: null,
    terms_accepted: true,
    verified_at: null,
    refunded_at: null,
    admin_notes: null,
    created_at: now,
    updated_at: now,
  });

  res.json({ booking_ref, amount_pkr, status: 'pending' });
});

app.post('/api/rpc/get_token_payment_status', (req, res) => {
  const { p_booking_ref, p_phone } = req.body || {};
  if (!p_booking_ref || !p_phone) {
    return res.status(400).json({ error: 'Booking reference and phone number are required.' });
  }
  const normalizedPhone = normalizePakistaniPhone(String(p_phone));
  const row = store.tokenPayments.find(
    (tp) => tp.booking_ref === String(p_booking_ref).trim() && tp.phone === normalizedPhone
  );
  if (!row) {
    return res.status(404).json({ error: 'Booking record not found for that phone number.' });
  }
  const car = store.cars.find((c) => c.id === row.car_id);
  res.json({
    booking_ref: row.booking_ref,
    status: row.status,
    amount_pkr: row.amount_pkr,
    method: row.method,
    car_title: car?.title || row.car_title || 'Reserved Vehicle',
    car_id: row.car_id,
    car_slug: car?.slug || row.car_slug || '',
    created_at: row.created_at,
    failure_reason: row.failure_reason,
  });
});

const tradeInSchema = z.object({
  full_name: z.string().trim().min(2),
  phone: z.string().trim(),
  email: z.string().trim().email().optional().or(z.literal('')).nullable(),
  brand: z.string().trim().min(1),
  model: z.string().trim().min(1),
  variant: z.string().trim().optional().nullable(),
  year: z.coerce.number().int().min(1980).max(2027),
  mileage_km: z.coerce.number().int().min(0).max(1_500_000).optional().nullable(),
  fuel_type: z.enum(['petrol', 'hybrid', 'diesel', 'electric']).optional().nullable(),
  transmission: z.enum(['automatic', 'manual']).optional().nullable(),
  color: z.string().trim().optional().nullable(),
  city: z.string().trim().optional().nullable(),
  registration_city: z.string().trim().optional().nullable(),
  expected_price_pkr: z.coerce.number().int().positive().optional().nullable(),
  condition: z.enum(['excellent', 'good', 'fair']).optional().nullable(),
  accident_history: z.boolean().default(false),
  wants_trade_for_new: z.boolean().default(false),
  photos: z.array(z.string()).max(8).default([]),
  website_hp: z.string().optional(),
});

app.post('/api/rpc/submit_trade_in', (req, res) => {
  if (!checkThrottle(req, res, 'trade-in')) return;
  const parsed = tradeInSchema.safeParse(req.body?.p_payload || req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all required vehicle & contact fields.' });
  }
  if (parsed.data.website_hp) return res.status(400).json({ error: 'Spam check failed.' });

  const phone = normalizePakistaniPhone(parsed.data.phone);
  if (!isValidPakistaniPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid Pakistani mobile number (+923XXXXXXXXX).' });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  store.tradeInRequests.unshift({
    id,
    full_name: parsed.data.full_name,
    phone,
    email: parsed.data.email || null,
    brand: parsed.data.brand,
    model: parsed.data.model,
    variant: parsed.data.variant || null,
    year: parsed.data.year,
    mileage_km: parsed.data.mileage_km ?? null,
    fuel_type: parsed.data.fuel_type ?? null,
    transmission: parsed.data.transmission ?? null,
    color: parsed.data.color || null,
    city: parsed.data.city || null,
    registration_city: parsed.data.registration_city || null,
    expected_price_pkr: parsed.data.expected_price_pkr ?? null,
    condition: parsed.data.condition ?? null,
    accident_history: parsed.data.accident_history,
    wants_trade_for_new: parsed.data.wants_trade_for_new,
    photos: parsed.data.photos.slice(0, 8),
    status: 'new',
    offer_amount_pkr: null,
    offer_message: null,
    internal_notes: null,
    created_at: now,
    updated_at: now,
  });
  res.json({ id });
});

const chatLeadSchema = z.object({
  p_name: z.string().trim().max(120).optional().nullable(),
  p_phone: z.string().trim(),
  p_budget_pkr_max: z.number().int().positive().optional().nullable(),
  p_interested_car_id: z.string().optional().nullable(),
  p_language: z.enum(['en', 'ur']).default('en'),
  p_conversation: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string(),
        at: z.string(),
      })
    )
    .max(50)
    .default([]),
});

app.post('/api/rpc/submit_chat_lead', (req, res) => {
  if (!checkThrottle(req, res, 'chat-lead')) return;
  const parsed = chatLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid name and Pakistani phone number.' });
  }
  const phone = normalizePakistaniPhone(parsed.data.p_phone);
  if (!isValidPakistaniPhone(phone)) {
    return res.status(400).json({ error: 'Please enter a valid Pakistani mobile number (+923XXXXXXXXX).' });
  }

  const car = parsed.data.p_interested_car_id
    ? store.cars.find((c) => c.id === parsed.data.p_interested_car_id)
    : null;
  const now = new Date().toISOString();
  const inquiryId = crypto.randomUUID();
  store.inquiries.unshift({
    id: inquiryId,
    car_id: car ? car.id : null,
    car_title: car ? car.title : null,
    name: parsed.data.p_name || 'AI Chat Visitor',
    phone,
    email: null,
    subject: 'general',
    message: parsed.data.p_budget_pkr_max
      ? `Chatbot callback request (Budget up to PKR ${parsed.data.p_budget_pkr_max.toLocaleString('en-US')})`
      : 'Chatbot callback request',
    source: 'ai_chatbot',
    status: 'new',
    internal_notes: null,
    created_at: now,
    updated_at: now,
  });

  const leadId = crypto.randomUUID();
  store.chatLeads.unshift({
    id: leadId,
    name: parsed.data.p_name || null,
    phone,
    budget_pkr_max: parsed.data.p_budget_pkr_max ?? null,
    interested_car_id: car ? car.id : null,
    interested_car_title: car ? car.title : null,
    language: parsed.data.p_language,
    conversation: parsed.data.p_conversation,
    inquiry_id: inquiryId,
    created_at: now,
  });
  res.json({ id: leadId, inquiry_id: inquiryId });
});

// ---------- PAYMENTS GATEWAY STUB (02_TRD.md Section 10) ----------
app.post('/api/payments/initiate', (_req, res) => {
  res.status(501).json({
    configured: false,
    message:
      'Live JazzCash / Easypaisa merchant credentials are not configured yet. Your booking stays safely in Pending Verification until our showroom team verifies your transaction.',
  });
});

app.post('/api/payments/callback', (_req, res) => {
  res.status(501).json({
    configured: false,
    message: 'Payment webhook callback requires live merchant credentials.',
  });
});

// ---------- GEMINI AI CONCIERGE WITH THINKING MODE (gemini-4-hydrogen) ----------
const chatApiSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(20)
    .optional(),
  language: z.enum(['en', 'ur']).optional(),
  // Legacy shape compatibility
  message: z.string().trim().min(1).max(1500).optional(),
  lang: z.enum(['en', 'ur']).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1500),
      })
    )
    .max(20)
    .optional(),
});

app.post('/api/chat', async (req, res) => {
  const parsed = chatApiSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'bad_request', reply: 'Please enter a valid question.' });
  }

  const normalizedMessages = parsed.data.messages?.length
    ? parsed.data.messages
    : parsed.data.message
      ? [
          ...(parsed.data.history || []).map((h) => ({ role: h.role, content: h.text })),
          { role: 'user' as const, content: parsed.data.message },
        ]
      : [];

  if (!normalizedMessages.length || normalizedMessages[normalizedMessages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'bad_request', reply: 'Last message must be from the user.' });
  }

  const lang = parsed.data.language || parsed.data.lang || 'en';
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(503).json({
      error: 'not_configured',
      reply:
        'Gemini AI key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets, or use the Quick Showroom Search & FAQs mode.',
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const inventorySummary = store.cars
      .filter((c) => c.is_published)
      .map(
        (c) =>
          `- [${c.slug}] ${c.title} | ${c.condition.toUpperCase()} | Status: ${c.status} | Price: PKR ${c.price_pkr.toLocaleString('en-US')} | Mileage: ${c.mileage_km} km | Fuel: ${c.fuel_type} | Body: ${c.body_type} | City: ${c.city} | Inspection: ${c.inspection_score ?? 'N/A'}/10`
      )
      .join('\n');

    const faqSummary = store.faqs
      .filter((f) => f.is_enabled)
      .map((f) => `Q: ${f.question_en}\nA: ${f.answer_en}`)
      .join('\n\n');

    const systemInstruction = `You are "Elite Assistant", the friendly automotive concierge of ${store.siteSettings.showroom_name} (${store.siteSettings.address}), a luxury car showroom in Pakistan.
Reply in the same language and script the customer used (English -> English, Urdu script -> Urdu script, Roman Urdu -> Roman Urdu). UI hint: ${lang}.
Use ONLY the live showroom inventory and policies below—never invent cars or prices that are not listed.
For complex comparisons, financing math, total cost of ownership, or multi-criteria recommendations, reason carefully through the buyer's priorities (budget in PKR, fuel economy, resale in Pakistan, city, family size, condition).
Keep replies concise (2-4 sentences). When recommending cars from inventory, include their exact slug in brackets like [slug:toyota-corolla-altis-grande-2022-lahore] at the end of the mention so the UI can show interactive car cards. You may reference internal routes like /cars, /test-drive?car=<slug>, /reserve/<slug>, /sell-your-car, /emi-calculator, /faq, or /contact.
Token booking amount: PKR ${store.siteSettings.token_amount_pkr.toLocaleString('en-US')} (refundable within ${store.siteSettings.token_refund_hours} hours).
Default bank financing reference rate: ${store.siteSettings.default_interest_rate}% APR (indicative, subject to bank approval).
WhatsApp Concierge: ${store.siteSettings.contact_phone}.

LIVE INVENTORY:
${inventorySummary}

SHOWROOM FAQS:
${faqSummary}`;

    const historyTurns = normalizedMessages.slice(0, -1);
    const lastUserMessage = normalizedMessages[normalizedMessages.length - 1].content;
    const conversationPrompt = historyTurns
      .map((h) => `${h.role === 'user' ? 'Customer' : 'Concierge'}: ${h.content}`)
      .join('\n');

    const fullContents = conversationPrompt
      ? `${conversationPrompt}\nCustomer: ${lastUserMessage}`
      : lastUserMessage;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: fullContents,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    });

    const rawText = response.text || '';
    const slugMatches = Array.from(rawText.matchAll(/\[slug:([a-z0-9-]+)\]/gi)).map((m) => m[1]);
    const cleanReply = rawText.replace(/\[slug:[a-z0-9-]+\]/gi, '').replace(/\s{2,}/g, ' ').trim();
    const matchedCars = store.cars
      .filter((c) => c.is_published && slugMatches.includes(c.slug))
      .slice(0, 3);

    const cars = matchedCars.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      year: c.year,
      condition: c.condition,
      price_pkr: c.price_pkr,
      mileage_km: c.mileage_km,
      fuel_type: c.fuel_type,
      transmission: c.transmission,
      city: c.city,
      image_url: c.car_images?.[0]?.url ?? null,
      car_images: c.car_images,
    }));

    res.json({
      reply: cleanReply || 'I am happy to help you compare vehicles or schedule a showroom visit.',
      cars,
      handoff: store.chatbotSettings.handoff_to_whatsapp,
      leadSaved: false,
      language: lang,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI service error.';
    res.status(502).json({
      error: 'assistant_unavailable',
      reply: `AI Concierge encountered an issue: ${message}`,
    });
  }
});

// ---------- ADMIN AUTH ENDPOINTS ----------
app.get('/api/auth/status', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = token ? store.verifyToken(token) : null;
  res.json({
    hasConfiguredAdmin: store.hasConfiguredAdmin(),
    usesEnvPasscode: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    authenticated: Boolean(session),
    email: session?.sub || null,
  });
});

const authCredsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

app.post('/api/auth/claim', (req, res) => {
  const parsed = authCredsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid email and a password of at least 6 characters.' });
  }
  const claimed = store.claimAdmin(parsed.data.email, parsed.data.password);
  if (!claimed) {
    return res.status(409).json({ error: 'Owner admin account is already configured. Please sign in.' });
  }
  const token = store.issueToken(parsed.data.email.toLowerCase().trim());
  res.json({ token, email: parsed.data.email.toLowerCase().trim() });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = authCredsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Enter a valid email and password.' });
  }
  if (!store.hasConfiguredAdmin()) {
    return res.status(409).json({ error: 'Admin account not initialized yet. Claim owner access first.' });
  }
  const ok = store.verifyAdminLogin(parsed.data.email, parsed.data.password);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }
  const token = store.issueToken(parsed.data.email.toLowerCase().trim());
  res.json({ token, email: parsed.data.email.toLowerCase().trim() });
});

app.post('/api/auth/password', requireAdmin, (req, res) => {
  const { newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  if (process.env.ADMIN_PASSCODE?.trim()) {
    return res.status(400).json({
      error: 'Passcode is controlled by ADMIN_PASSCODE in Settings > Secrets.',
    });
  }
  store.updateAdminPassword(newPassword);
  res.json({ ok: true });
});

// ---------- PROTECTED ADMIN ENDPOINTS ----------
app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const stats = store.getDashboardStats();
  const topViewedCars = [...store.cars]
    .sort((a, b) => b.view_count - a.view_count)
    .slice(0, 5);
  res.json({
    stats,
    topViewedCars,
    recentInquiries: store.inquiries.slice(0, 5),
    upcomingDrives: store.testDrives.slice(0, 5),
    latestPayments: store.tokenPayments.slice(0, 5),
  });
});

// Admin Cars CRUD
app.get('/api/admin/cars', requireAdmin, (_req, res) => {
  res.json({ items: store.cars });
});

app.post('/api/admin/cars', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.brand || !body.model || !body.price_pkr) {
    return res.status(400).json({ error: 'Title, brand, model, and price are required.' });
  }
  const id = `car-${crypto.randomUUID().slice(0, 8)}`;
  const baseSlug = body.slug?.trim() || slugify(`${body.title} ${body.city || 'lahore'}`);
  let uniqueSlug = baseSlug;
  let suffix = 2;
  while (store.cars.some((c) => c.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${suffix++}`;
  }
  const now = new Date().toISOString();
  const bodyType = body.body_type || 'sedan';
  const images =
    Array.isArray(body.car_images) && body.car_images.length > 0
      ? body.car_images.map((img: Record<string, unknown>, idx: number) => ({
          id: String(img.id || `${id}-img-${idx}`),
          car_id: id,
          storage_path: String(img.storage_path || `cars/${id}/${idx}.jpg`),
          url: String(img.url),
          alt_text: String(img.alt_text || body.title),
          sort_order: idx,
          is_cover: Boolean(img.is_cover ?? idx === 0),
          created_at: now,
        }))
      : [
          {
            id: `${id}-img-0`,
            car_id: id,
            storage_path: `cars/${id}/cover.svg`,
            url: makeStudioCarVisual({ brand: body.brand, model: body.model, bodyType }),
            alt_text: body.title,
            sort_order: 0,
            is_cover: true,
            created_at: now,
          },
        ];

  const newCar = {
    id,
    slug: uniqueSlug,
    title: String(body.title),
    brand: String(body.brand),
    model: String(body.model),
    variant: body.variant ? String(body.variant) : null,
    year: Number(body.year) || 2024,
    condition: body.condition === 'new' ? 'new' : 'used',
    is_certified: Boolean(body.is_certified ?? true),
    price_pkr: Number(body.price_pkr),
    status: body.status || 'available',
    is_featured: Boolean(body.is_featured),
    is_published: Boolean(body.is_published),
    mileage_km: Number(body.mileage_km) || 0,
    fuel_type: body.fuel_type || 'petrol',
    transmission: body.transmission || 'automatic',
    transmission_detail: body.transmission_detail || null,
    engine_cc: body.engine_cc ? Number(body.engine_cc) : null,
    engine_detail: body.engine_detail || null,
    power: body.power || null,
    color: body.color || null,
    body_type: bodyType,
    registration_city: body.registration_city || null,
    city: body.city || 'Lahore',
    location_label: body.location_label || 'Gulberg III Showroom, Lahore',
    ownership: body.ownership || '1st Owner',
    assembly: body.assembly || 'Local',
    features: Array.isArray(body.features) ? body.features : [],
    description: body.description || null,
    description_ur: body.description_ur || null,
    inspection_score: body.inspection_score ? Number(body.inspection_score) : null,
    inspection_date: body.inspection_date || null,
    inspection_report_url: body.inspection_report_url || null,
    video_url: body.video_url || null,
    view_count: 0,
    sold_at: body.status === 'sold' ? now : null,
    created_at: now,
    updated_at: now,
    car_images: images,
  } as typeof store.cars[number];

  store.cars.unshift(newCar);
  res.json({ car: newCar });
});

app.put('/api/admin/cars/:id', requireAdmin, (req, res) => {
  const idx = store.cars.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vehicle not found.' });
  const existing = store.cars[idx];
  const body = req.body || {};
  const now = new Date().toISOString();
  const nextStatus = body.status || existing.status;

  const updated = {
    ...existing,
    ...body,
    id: existing.id,
    sold_at: nextStatus === 'sold' ? existing.sold_at || now : null,
    updated_at: now,
  };
  store.cars[idx] = updated;
  res.json({ car: updated });
});

app.delete('/api/admin/cars/:id', requireAdmin, (req, res) => {
  store.cars = store.cars.filter((c) => c.id !== req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/cars/bulk', requireAdmin, (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Select at least one vehicle.' });
  }
  const now = new Date().toISOString();
  for (const car of store.cars) {
    if (!ids.includes(car.id)) continue;
    if (action === 'mark_sold') {
      car.status = 'sold';
      car.sold_at = car.sold_at || now;
    } else if (action === 'feature') {
      car.is_featured = true;
    } else if (action === 'unfeature') {
      car.is_featured = false;
    }
    car.updated_at = now;
  }
  res.json({ ok: true });
});

// Admin Inquiries
app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  res.json({ items: store.inquiries });
});

app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  const item = store.inquiries.find((i) => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Inquiry not found.' });
  if (req.body.status) item.status = req.body.status;
  if (req.body.internal_notes !== undefined) item.internal_notes = req.body.internal_notes;
  item.updated_at = new Date().toISOString();
  res.json({ item });
});

// Admin Test Drives
app.get('/api/admin/test-drives', requireAdmin, (_req, res) => {
  res.json({ items: store.testDrives });
});

app.patch('/api/admin/test-drives/:id', requireAdmin, (req, res) => {
  const item = store.testDrives.find((d) => d.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Test drive booking not found.' });
  if (req.body.status) item.status = req.body.status;
  if (req.body.preferred_date) item.preferred_date = req.body.preferred_date;
  if (req.body.time_slot) item.time_slot = req.body.time_slot;
  if (req.body.admin_notes !== undefined) item.admin_notes = req.body.admin_notes;
  item.updated_at = new Date().toISOString();
  res.json({ item });
});

// Admin Token Payments
app.get('/api/admin/token-payments', requireAdmin, (_req, res) => {
  res.json({ items: store.tokenPayments });
});

app.patch('/api/admin/token-payments/:id', requireAdmin, (req, res) => {
  const item = store.tokenPayments.find((t) => t.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Token payment not found.' });
  const now = new Date().toISOString();
  const { action, transaction_id, failure_reason, admin_notes } = req.body || {};

  if (transaction_id !== undefined) item.transaction_id = transaction_id;
  if (admin_notes !== undefined) item.admin_notes = admin_notes;

  if (action === 'verify') {
    item.status = 'paid';
    item.verified_at = now;
    item.failure_reason = null;
  } else if (action === 'reject') {
    item.status = 'rejected';
    item.failure_reason = failure_reason || 'Transaction could not be verified.';
  } else if (action === 'refund') {
    item.status = 'refunded';
    item.refunded_at = now;
  } else if (action === 'reserve_car') {
    if (item.status !== 'paid') {
      return res.status(400).json({ error: 'Only verified (paid) token bookings can reserve a vehicle.' });
    }
    const car = store.cars.find((c) => c.id === item.car_id);
    if (car) {
      car.status = 'reserved';
      car.updated_at = now;
    }
  }
  item.updated_at = now;
  res.json({ item });
});

// Admin Trade-Ins
app.get('/api/admin/trade-ins', requireAdmin, (_req, res) => {
  res.json({ items: store.tradeInRequests });
});

app.patch('/api/admin/trade-ins/:id', requireAdmin, (req, res) => {
  const item = store.tradeInRequests.find((t) => t.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Trade-in request not found.' });
  const { status, offer_amount_pkr, offer_message, internal_notes } = req.body || {};
  if (status) item.status = status;
  if (offer_amount_pkr !== undefined) item.offer_amount_pkr = offer_amount_pkr;
  if (offer_message !== undefined) item.offer_message = offer_message;
  if (internal_notes !== undefined) item.internal_notes = internal_notes;
  item.updated_at = new Date().toISOString();
  res.json({ item });
});

// Admin Chatbot Knowledge & Leads
app.get('/api/admin/chatbot', requireAdmin, (_req, res) => {
  res.json({
    faqs: store.faqs,
    chatbot_settings: store.chatbotSettings,
    leads: store.chatLeads,
  });
});

app.post('/api/admin/faqs', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!body.question_en || !body.answer_en || !body.category) {
    return res.status(400).json({ error: 'Category, English question, and English answer are required.' });
  }
  const faq: FaqItem = {
    id: `faq-${crypto.randomUUID().slice(0, 8)}`,
    category: body.category,
    question_en: String(body.question_en),
    question_ur: body.question_ur ? String(body.question_ur) : null,
    answer_en: String(body.answer_en),
    answer_ur: body.answer_ur ? String(body.answer_ur) : null,
    is_enabled: Boolean(body.is_enabled ?? true),
    sort_order: store.faqs.length + 1,
    created_at: new Date().toISOString(),
  };
  store.faqs.push(faq);
  res.json({ faq });
});

app.put('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  const faq = store.faqs.find((f) => f.id === req.params.id);
  if (!faq) return res.status(404).json({ error: 'FAQ not found.' });
  Object.assign(faq, req.body, { id: faq.id });
  res.json({ faq });
});

app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
  store.faqs = store.faqs.filter((f) => f.id !== req.params.id);
  res.json({ ok: true });
});

app.put('/api/admin/chatbot-settings', requireAdmin, (req, res) => {
  store.chatbotSettings = {
    ...store.chatbotSettings,
    ...req.body,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  res.json({ chatbot_settings: store.chatbotSettings });
});

// Admin Site Settings & Banners
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({
    site_settings: store.siteSettings,
    banners: store.banners,
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  store.siteSettings = {
    ...store.siteSettings,
    ...req.body,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  res.json({ site_settings: store.siteSettings });
});

app.put('/api/admin/banners', requireAdmin, (req, res) => {
  if (Array.isArray(req.body?.banners)) {
    store.banners = req.body.banners;
  }
  res.json({ banners: store.banners });
});

// ---------- VITE / STATIC HOSTING ----------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Elite Motors server running on http://localhost:${PORT}`);
  });
}

startServer();
