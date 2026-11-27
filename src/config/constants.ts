import type { BodyType, FaqCategory, InquirySubject, TestDriveTimeSlot } from '../types/database';

export const PAKISTAN_CITIES = [
  'Lahore',
  'Islamabad',
  'Karachi',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
] as const;

export const CAR_BRANDS = [
  'Toyota',
  'Honda',
  'Kia',
  'BYD',
  'Suzuki',
  'Mercedes-Benz',
  'BMW',
  'Hyundai',
  'MG',
  'Changan',
] as const;

export const CAR_FEATURES_CATALOG = [
  'Sunroof / Panoramic Roof',
  'ABS + EBD',
  'Dual Front & Curtain Airbags',
  'Adaptive Cruise Control',
  '360° Surround Camera',
  'Apple CarPlay & Android Auto',
  'Leather Upholstery',
  'Push Start & Smart Key',
  'Dual-Zone Climate Control',
  'Lane Keep Assist',
  'Wireless Charging Pad',
  'LED Matrix Headlamps',
  'Parking Sensors',
  'Ventilated Seats',
  'Heated Seats',
  'Paddle Shifters',
] as const;

export const TEST_DRIVE_TIME_SLOTS: TestDriveTimeSlot[] = [
  '10:00 AM',
  '12:00 PM',
  '2:00 PM',
  '4:00 PM',
  '6:00 PM',
];

export const FAQ_CATEGORIES: { value: FaqCategory; labelEn: string; labelUr: string }[] = [
  { value: 'buying', labelEn: 'Buying', labelUr: 'خریداری' },
  { value: 'test_drive', labelEn: 'Test Drive', labelUr: 'ٹیسٹ ڈرائیو' },
  { value: 'payments_token', labelEn: 'Payments & Token', labelUr: 'ادائیگی اور ٹوکن' },
  { value: 'installments', labelEn: 'Installments', labelUr: 'اقساط' },
  { value: 'trade_in', labelEn: 'Trade-in', labelUr: 'تبادلہ / فروخت' },
  { value: 'documents', labelEn: 'Documents', labelUr: 'دستاویزات' },
];

export const INQUIRY_SUBJECTS: { value: InquirySubject; labelEn: string; labelUr: string }[] = [
  { value: 'car_availability_pricing', labelEn: 'Car Availability & Pricing', labelUr: 'گاڑی کی دستیابی اور قیمت' },
  { value: 'bank_financing_emi', labelEn: 'Bank Financing & EMI', labelUr: 'بینک فنانسنگ اور اقساط' },
  { value: 'trade_in_valuation', labelEn: 'Trade-In & Valuation', labelUr: 'گاڑی کی قیمت اور تبادلہ' },
  { value: 'showroom_visit', labelEn: 'Showroom Visit', labelUr: 'شوروم وزٹ' },
  { value: 'general', labelEn: 'General Inquiry', labelUr: 'عمومی معلومات' },
];

export const BODY_TYPE_TILES: {
  value: BodyType | 'electric';
  labelEn: string;
  labelUr: string;
  subtitleEn: string;
  queryKey: 'bodyType' | 'fuel';
}[] = [
  { value: 'sedan', labelEn: 'Sedan', labelUr: 'سیڈان', subtitleEn: 'Executive & Saloons', queryKey: 'bodyType' },
  { value: 'suv', labelEn: 'SUV', labelUr: 'ایس یو وی', subtitleEn: '4x4 & Full-Size', queryKey: 'bodyType' },
  { value: 'hatchback', labelEn: 'Hatchback', labelUr: 'ہیچ بیک', subtitleEn: 'Urban Agility', queryKey: 'bodyType' },
  { value: 'crossover', labelEn: 'Crossover', labelUr: 'کراس اوور', subtitleEn: 'Hybrid & Compact SUVs', queryKey: 'bodyType' },
  { value: 'electric', labelEn: 'Electric', labelUr: 'الیکٹرک', subtitleEn: 'Zero-Emission EVs', queryKey: 'fuel' },
];

export const BUDGET_PRESETS_PKR = [
  { labelEn: 'Up to PKR 60 Lac', labelUr: '60 لاکھ تک', value: 6_000_000 },
  { labelEn: 'Up to PKR 1 Crore', labelUr: '1 کروڑ تک', value: 10_000_000 },
  { labelEn: 'Up to PKR 1.5 Crore', labelUr: '1.5 کروڑ تک', value: 15_000_000 },
  { labelEn: 'Up to PKR 2.5 Crore', labelUr: '2.5 کروڑ تک', value: 25_000_000 },
  { labelEn: 'All Budgets', labelUr: 'تمام بجٹ', value: 0 },
];
