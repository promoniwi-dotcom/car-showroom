import type { BodyType, Car, CarCondition, FaqItem, FuelType } from '../types/database';
import { calculateEmi } from './emi';
import { formatPKR } from './format';

export interface CarSuggestionCriteria {
  budgetMax?: number;
  bodyType?: BodyType;
  fuelType?: FuelType;
  condition?: CarCondition;
  brand?: string;
  limit?: number;
}

export function suggestCarsFromInventory(cars: Car[], criteria: CarSuggestionCriteria): Car[] {
  const limit = criteria.limit ?? 3;
  return cars
    .filter((c) => c.is_published && c.status !== 'sold')
    .filter((c) => (criteria.budgetMax ? c.price_pkr <= criteria.budgetMax : true))
    .filter((c) => (criteria.bodyType ? c.body_type === criteria.bodyType : true))
    .filter((c) => (criteria.fuelType ? c.fuel_type === criteria.fuelType : true))
    .filter((c) => (criteria.condition ? c.condition === criteria.condition : true))
    .filter((c) =>
      criteria.brand ? c.brand.toLowerCase().includes(criteria.brand.toLowerCase()) : true
    )
    .sort((a, b) => {
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return b.price_pkr - a.price_pkr;
    })
    .slice(0, limit);
}

export function matchFaqs(faqs: FaqItem[], query: string, lang: 'en' | 'ur'): FaqItem[] {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return [];
  const tokens = normalized.split(/[^\p{L}\p{N}]+/u).filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const scored = faqs
    .filter((f) => f.is_enabled)
    .map((faq) => {
      const hay = [
        faq.question_en,
        faq.answer_en,
        faq.question_ur || '',
        faq.answer_ur || '',
        faq.category.replace('_', ' '),
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      for (const t of tokens) {
        if (hay.includes(t)) score += 2;
      }
      const primaryQ = (lang === 'ur' && faq.question_ur ? faq.question_ur : faq.question_en).toLowerCase();
      if (primaryQ.includes(normalized)) score += 5;
      return { faq, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((s) => s.faq);
}

export function parseBudgetFromText(text: string): number | undefined {
  const lower = text.toLowerCase().replace(/,/g, '');
  const croreMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:crore|cr)\b/i);
  if (croreMatch) return Math.round(Number(croreMatch[1]) * 10_000_000);
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|lacs)\b/i);
  if (lakhMatch) return Math.round(Number(lakhMatch[1]) * 100_000);
  const pkrMatch = lower.match(/(?:pkr|rs\.?)\s*(\d{6,9})\b/i);
  if (pkrMatch) return Math.round(Number(pkrMatch[1]));
  return undefined;
}

export function buildStage1Reply(params: {
  query: string;
  lang: 'en' | 'ur';
  cars: Car[];
  faqs: FaqItem[];
  defaultInterestRate: number;
  handoffToWhatsApp: boolean;
}): {
  reply: string;
  cars: Car[];
  handoff: boolean;
  showCallbackPrompt: boolean;
} {
  const q = params.query.toLowerCase();
  const budgetMax = parseBudgetFromText(params.query);

  const bodyType: BodyType | undefined = q.includes('suv')
    ? 'suv'
    : q.includes('sedan')
      ? 'sedan'
      : q.includes('hatchback')
        ? 'hatchback'
        : q.includes('crossover')
          ? 'crossover'
          : undefined;

  const fuelType: FuelType | undefined = q.includes('hybrid')
    ? 'hybrid'
    : q.includes('electric') || /\bev\b/.test(q)
      ? 'electric'
      : q.includes('diesel')
        ? 'diesel'
        : q.includes('petrol')
          ? 'petrol'
          : undefined;

  const condition: CarCondition | undefined = /\bnew\b/.test(q)
    ? 'new'
    : /\bused\b/.test(q)
      ? 'used'
      : undefined;

  const knownBrands = ['toyota', 'honda', 'kia', 'byd', 'suzuki', 'mercedes', 'hyundai', 'mg'];
  const brand = knownBrands.find((b) => q.includes(b));

  // 1. EMI / installment inquiry
  if ((q.includes('emi') || q.includes('installment') || q.includes('kist') || q.includes('financ')) && budgetMax) {
    const emi = calculateEmi({
      carPricePkr: budgetMax,
      downPaymentPercent: 30,
      tenureYears: 5,
      annualInterestRate: params.defaultInterestRate,
    });
    return {
      reply:
        params.lang === 'ur'
          ? `${formatPKR(budgetMax)} کی گاڑی پر 30% ڈاؤن پیمنٹ اور 5 سال کے لیے تخمینی ماہانہ قسط تقریباً ${formatPKR(emi.monthlyInstallment)} ہوگی۔ مزید تفصیل کے لیے /emi-calculator دیکھیں۔`
          : `For a ${formatPKR(budgetMax)} vehicle with 30% down over 5 years (${params.defaultInterestRate}% indicative rate), the estimated monthly installment is ${formatPKR(emi.monthlyInstallment)}. You can customize terms on /emi-calculator.`,
      cars: [],
      handoff: false,
      showCallbackPrompt: true,
    };
  }

  // 2. Inventory search intent
  if (budgetMax || bodyType || fuelType || condition || brand || q.includes('car') || q.includes('gari')) {
    const matchedCars = suggestCarsFromInventory(params.cars, {
      budgetMax,
      bodyType,
      fuelType,
      condition,
      brand,
      limit: 3,
    });
    if (matchedCars.length > 0) {
      return {
        reply:
          params.lang === 'ur'
            ? `آپ کی ضرورت کے مطابق ہمارے شوروم میں دستیاب بہترین گاڑیاں نیچے موجود ہیں۔ ٹیسٹ ڈرائیو کے لیے /test-drive پر جا سکتے ہیں یا کال بیک کی درخواست کریں۔`
            : `Here are the best available vehicles in our showroom matching your request. You can inspect details below, book via /test-drive, or request a callback.`,
        cars: matchedCars,
        handoff: false,
        showCallbackPrompt: true,
      };
    }
  }

  // 3. FAQ match
  const matchedFaqs = matchFaqs(params.faqs, params.query, params.lang);
  if (matchedFaqs.length > 0) {
    const best = matchedFaqs[0];
    return {
      reply: params.lang === 'ur' && best.answer_ur ? best.answer_ur : best.answer_en,
      cars: [],
      handoff: params.handoffToWhatsApp,
      showCallbackPrompt: true,
    };
  }

  // 4. Test drive / sell / token intent
  if (q.includes('test drive') || q.includes('drive')) {
    return {
      reply:
        params.lang === 'ur'
          ? 'آپ گلبرگ III شوروم یا گھر پر ٹیسٹ ڈرائیو /test-drive سے بک کر سکتے ہیں۔'
          : 'You can schedule a showroom visit or Lahore home test drive directly on /test-drive, or request a callback below.',
      cars: [],
      handoff: false,
      showCallbackPrompt: true,
    };
  }

  if (q.includes('sell') || q.includes('trade')) {
    return {
      reply:
        params.lang === 'ur'
          ? 'اپنی گاڑی بیچنے یا ٹریڈ ان کرنے کے لیے /sell-your-car پر تفصیلات درج کریں، 24 گھنٹے میں آفر مل جائے گی۔'
          : 'Submit your car details and photos on /sell-your-car to receive a transparent showroom valuation within 24 hours.',
      cars: [],
      handoff: false,
      showCallbackPrompt: true,
    };
  }

  // 5. Helpful default with handoff
  return {
    reply:
      params.lang === 'ur'
        ? 'میں آپ کو بجٹ کے مطابق گاڑی تجویز کر سکتا ہوں، اقساط کی معلومات دے سکتا ہوں، یا ہماری ٹیم سے رابطہ کروا سکتا ہوں۔ براہ کرم اپنا بجٹ یا سوال لکھیں، یا واٹس ایپ پر بات کریں۔'
        : 'I can help you browse cars on /cars, estimate monthly installments on /emi-calculator, or book a visit on /test-drive. Share your budget in PKR or request a callback with our concierge.',
    cars: [],
    handoff: params.handoffToWhatsApp,
    showCallbackPrompt: true,
  };
}

const ALLOWED_INTERNAL_PATH_REGEX =
  /(\/(?:cars(?:\/[a-z0-9-]+)?|test-drive(?:\?car=[a-z0-9-]+)?|reserve\/[a-z0-9-]+|sell-your-car|emi-calculator|faq|contact))/gi;

export type TextSegment =
  | { type: 'text'; value: string }
  | { type: 'link'; value: string; to: string };

/** Splits plain text into text and safe internal router link segments per 07_AI_Workers.md Section 8. */
export function splitChatbotTextWithLinks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(ALLOWED_INTERNAL_PATH_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, idx) });
    }
    const path = match[1];
    segments.push({ type: 'link', value: path, to: path });
    lastIndex = idx + path.length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return segments;
}
