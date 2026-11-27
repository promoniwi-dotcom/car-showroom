export type CarCondition = 'new' | 'used';
export type CarStatus = 'available' | 'reserved' | 'sold';
export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric';
export type TransmissionType = 'automatic' | 'manual';
export type BodyType = 'sedan' | 'suv' | 'hatchback' | 'crossover' | 'coupe' | 'pickup' | 'other';

export type InquirySubject =
  | 'car_availability_pricing'
  | 'bank_financing_emi'
  | 'trade_in_valuation'
  | 'showroom_visit'
  | 'general';
export type InquirySource = 'website_form' | 'whatsapp' | 'ai_chatbot';
export type InquiryStatus = 'new' | 'contacted' | 'closed';

export type TestDriveTimeSlot = '10:00 AM' | '12:00 PM' | '2:00 PM' | '4:00 PM' | '6:00 PM';
export type TestDriveLocationType = 'showroom' | 'home';
export type TestDriveStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type PaymentMethod = 'jazzcash' | 'easypaisa';
export type TokenPaymentStatus = 'pending' | 'paid' | 'failed' | 'rejected' | 'refunded';

export type TradeInCondition = 'excellent' | 'good' | 'fair';
export type TradeInStatus = 'new' | 'evaluating' | 'offer_sent' | 'closed';

export type FaqCategory =
  | 'buying'
  | 'test_drive'
  | 'payments_token'
  | 'installments'
  | 'trade_in'
  | 'documents';

export interface WorkingHourRow {
  label: string;
  hours: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
}

export interface SiteSettings {
  id: 1;
  showroom_name: string;
  tagline: string | null;
  logo_url: string | null;
  contact_phone: string | null;
  whatsapp_number: string | null;
  contact_email: string | null;
  address: string | null;
  map_url: string | null;
  working_hours: WorkingHourRow[];
  social_links: SocialLinks;
  jazzcash_account: string | null;
  easypaisa_account: string | null;
  token_amount_pkr: number;
  token_refund_hours: number;
  refund_policy_text: string | null;
  default_interest_rate: number;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
}

export interface ChatbotSettings {
  id: 1;
  greeting_en: string;
  greeting_ur: string;
  handoff_to_whatsapp: boolean;
  bilingual_enabled: boolean;
  updated_at: string;
}

export interface Banner {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role_title: string | null;
  photo_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Testimonial {
  id: string;
  customer_name: string;
  rating: number;
  body: string;
  car_label: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question_en: string;
  question_ur: string | null;
  answer_en: string;
  answer_ur: string | null;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
}

export interface CarImage {
  id: string;
  car_id: string;
  storage_path: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
}

export interface Car {
  id: string;
  slug: string;
  title: string;
  brand: string;
  model: string;
  variant: string | null;
  year: number;
  condition: CarCondition;
  is_certified: boolean;
  price_pkr: number;
  status: CarStatus;
  is_featured: boolean;
  is_published: boolean;
  mileage_km: number;
  fuel_type: FuelType;
  transmission: TransmissionType;
  transmission_detail: string | null;
  engine_cc: number | null;
  engine_detail: string | null;
  power: string | null;
  color: string | null;
  body_type: BodyType;
  registration_city: string | null;
  city: string;
  location_label: string | null;
  ownership: string | null;
  assembly: string | null;
  features: string[];
  description: string | null;
  description_ur: string | null;
  inspection_score: number | null;
  inspection_date: string | null;
  inspection_report_url: string | null;
  video_url: string | null;
  view_count: number;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
  car_images?: CarImage[];
}

export interface Inquiry {
  id: string;
  car_id: string | null;
  car_title?: string | null;
  name: string;
  phone: string;
  email: string | null;
  subject: InquirySubject | null;
  message: string | null;
  source: InquirySource;
  status: InquiryStatus;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestDrive {
  id: string;
  car_id: string;
  car_title?: string;
  car_slug?: string;
  full_name: string;
  phone: string;
  email: string | null;
  preferred_date: string;
  time_slot: TestDriveTimeSlot;
  location_type: TestDriveLocationType;
  notes: string | null;
  status: TestDriveStatus;
  admin_notes: string | null;
  license_consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface TokenPayment {
  id: string;
  booking_ref: string;
  car_id: string;
  car_title?: string;
  car_slug?: string;
  full_name: string;
  phone: string;
  cnic: string | null;
  email: string | null;
  method: PaymentMethod;
  wallet_number: string;
  amount_pkr: number;
  transaction_id: string | null;
  status: TokenPaymentStatus;
  failure_reason: string | null;
  terms_accepted: boolean;
  verified_at: string | null;
  refunded_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TradeInRequest {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  brand: string;
  model: string;
  variant: string | null;
  year: number;
  mileage_km: number | null;
  fuel_type: FuelType | null;
  transmission: TransmissionType | null;
  color: string | null;
  city: string | null;
  registration_city: string | null;
  expected_price_pkr: number | null;
  condition: TradeInCondition | null;
  accident_history: boolean;
  wants_trade_for_new: boolean;
  photos: string[];
  status: TradeInStatus;
  offer_amount_pkr: number | null;
  offer_message: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageEntry {
  role: 'user' | 'assistant';
  text: string;
  at: string;
}

export interface ChatLead {
  id: string;
  name: string | null;
  phone: string;
  budget_pkr_max: number | null;
  interested_car_id: string | null;
  interested_car_title?: string | null;
  language: 'en' | 'ur';
  conversation: ChatMessageEntry[];
  inquiry_id: string | null;
  created_at: string;
}

export interface AdminDashboardStats {
  total_cars: number;
  available: number;
  sold: number;
  reserved: number;
  new_inquiries: number;
  pending_drives: number;
  pending_tokens: number;
  inquiries_30d: { date: string; count: number }[];
  cars_by_body_type: { body_type: BodyType; count: number }[];
}
