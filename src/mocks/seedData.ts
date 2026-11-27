import {
  DEMO_CAR_PHOTOS,
  IMG_HERO_BANNER,
  IMG_LUXURY_INTERIOR,
  IMG_SHOWROOM_GALLERY,
  makeStudioCarVisual,
  makeTeamAvatar,
} from '../config/images';
import type {
  Banner,
  Car,
  ChatbotSettings,
  ChatLead,
  FaqItem,
  Inquiry,
  SiteSettings,
  TeamMember,
  TestDrive,
  Testimonial,
  TokenPayment,
  TradeInRequest,
} from '../types/database';

const nowIso = new Date('2026-11-20T10:00:00.000Z').toISOString();

function buildCarImages(
  carId: string,
  brand: string,
  model: string,
  bodyType: Car['body_type'],
  paintHex: string
) {
  const coverUrl =
    DEMO_CAR_PHOTOS[carId] ||
    makeStudioCarVisual({ brand, model, bodyType, paintHex, angle: 'front-three-quarter' });
  return [
    {
      id: `${carId}-img-1`,
      car_id: carId,
      storage_path: `cars/${carId}/front.jpg`,
      url: coverUrl,
      alt_text: `${brand} ${model} exterior studio front three-quarter view`,
      sort_order: 0,
      is_cover: true,
      created_at: nowIso,
    },
    {
      id: `${carId}-img-2`,
      car_id: carId,
      storage_path: `cars/${carId}/interior.jpg`,
      url: IMG_LUXURY_INTERIOR,
      alt_text: `${brand} ${model} interior cockpit view`,
      sort_order: 1,
      is_cover: false,
      created_at: nowIso,
    },
    {
      id: `${carId}-img-3`,
      car_id: carId,
      storage_path: `cars/${carId}/showroom.jpg`,
      url: IMG_SHOWROOM_GALLERY,
      alt_text: `${brand} ${model} showroom & inspection bay`,
      sort_order: 2,
      is_cover: false,
      created_at: nowIso,
    },
  ];
}

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  id: 1,
  showroom_name: 'Elite Motors',
  tagline: 'Luxury Showroom',
  logo_url: null,
  contact_phone: '',
  whatsapp_number: '',
  contact_email: '',
  address: '',
  map_url: '',
  working_hours: [],
  social_links: {},
  jazzcash_account: '',
  easypaisa_account: '',
  token_amount_pkr: 50_000,
  token_refund_hours: 48,
  refund_policy_text:
    '',
  default_interest_rate: 16.5,
  seo_title: 'Elite Motors — Luxury & Certified Cars in Pakistan',
  seo_description:
    'Browse current vehicle listings, request a test drive, or contact the showroom.',
  updated_at: nowIso,
};

export const INITIAL_CHATBOT_SETTINGS: ChatbotSettings = {
  id: 1,
  greeting_en:
    'Assalam-o-Alaikum! Welcome to Elite Motors. I can recommend vehicles in PKR by your budget, answer showroom FAQs, or arrange a test drive.',
  greeting_ur:
    'السلام علیکم! ایلیٹ موٹرز میں خوش آمدید۔ میں آپ کے بجٹ کے مطابق پی کے آر میں گاڑیاں تجویز کر سکتا ہوں، سوالات کے جوابات دے سکتا ہوں، یا ٹیسٹ ڈرائیو بک کر سکتا ہوں۔',
  handoff_to_whatsapp: true,
  bilingual_enabled: true,
  updated_at: nowIso,
};

export const INITIAL_BANNERS: Banner[] = [];

export const INITIAL_TEAM_MEMBERS: TeamMember[] = [];

export const INITIAL_TESTIMONIALS: Testimonial[] = [];

export const INITIAL_FAQS: FaqItem[] = [];

export const INITIAL_CARS: Car[] = [];

export const INITIAL_INQUIRIES: Inquiry[] = [];

export const INITIAL_TEST_DRIVES: TestDrive[] = [];

export const INITIAL_TOKEN_PAYMENTS: TokenPayment[] = [];

export const INITIAL_TRADE_INS: TradeInRequest[] = [];

export const INITIAL_CHAT_LEADS: ChatLead[] = [];
