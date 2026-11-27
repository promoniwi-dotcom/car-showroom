import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPKR, formatKm, normalizePakistaniPhone, isValidPakistaniPhone, slugify } from './format';
import { calculateEmi } from './emi';
import {
  buildStage1Reply,
  matchFaqs,
  parseBudgetFromText,
  splitChatbotTextWithLinks,
  suggestCarsFromInventory,
} from './chatbotEngine';
import type { Car, FaqItem } from '../types/database';

test('formatPKR and formatKm format numbers with comma separators', () => {
  assert.equal(formatPKR(8950000), 'PKR 8,950,000');
  assert.equal(formatPKR(0), 'PKR 0');
  assert.equal(formatKm(18400), '18,400 km');
});

test('Pakistani phone normalization and validation handles 03xx, 923xx, +923xx', () => {
  assert.equal(normalizePakistaniPhone('0300-8459200'), '+923008459200');
  assert.equal(normalizePakistaniPhone('923214458901'), '+923214458901');
  assert.equal(normalizePakistaniPhone('+92 300 1234567'), '+923001234567');
  assert.equal(isValidPakistaniPhone('03008459200'), true);
  assert.equal(isValidPakistaniPhone('+923008459200'), true);
  assert.equal(isValidPakistaniPhone('12345'), false);
  assert.equal(isValidPakistaniPhone('+14155551234'), false);
});

test('slugify creates clean SEO slugs', () => {
  assert.equal(slugify('Toyota Corolla Altis 1.8 Grande 2022 Lahore'), 'toyota-corolla-altis-18-grande-2022-lahore');
});

test('calculateEmi computes accurate reducing-balance schedule ending at 0', () => {
  const result = calculateEmi({
    carPricePkr: 10_000_000,
    downPaymentPercent: 30,
    tenureYears: 5,
    annualInterestRate: 16.5,
  });

  assert.equal(result.downPaymentAmount, 3_000_000);
  assert.equal(result.principalAmount, 7_000_000);
  assert.equal(result.tenureMonths, 60);
  assert.equal(result.schedule.length, 5);
  assert.equal(result.schedule[4].remainingBalance, 0);
  assert.ok(result.monthlyInstallment > 160_000 && result.monthlyInstallment < 185_000);
  assert.equal(result.totalPayableWithLoan, result.principalAmount + result.totalInterest);
});

test('calculateEmi handles 0% interest rate cleanly', () => {
  const result = calculateEmi({
    carPricePkr: 6_000_000,
    downPaymentPercent: 50,
    tenureYears: 3,
    annualInterestRate: 0,
  });
  assert.equal(result.principalAmount, 3_000_000);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.schedule[2].remainingBalance, 0);
});

test('suggestCarsFromInventory filters out sold and unpublished vehicles', () => {
  const sampleCars = [
    { id: '1', is_published: true, status: 'available', price_pkr: 8_000_000, body_type: 'sedan', fuel_type: 'petrol', condition: 'used', is_featured: true, brand: 'Toyota' },
    { id: '2', is_published: true, status: 'sold', price_pkr: 7_000_000, body_type: 'sedan', fuel_type: 'petrol', condition: 'used', is_featured: false, brand: 'Honda' },
    { id: '3', is_published: false, status: 'available', price_pkr: 6_000_000, body_type: 'sedan', fuel_type: 'petrol', condition: 'used', is_featured: false, brand: 'Suzuki' },
    { id: '4', is_published: true, status: 'available', price_pkr: 12_000_000, body_type: 'suv', fuel_type: 'hybrid', condition: 'new', is_featured: false, brand: 'Kia' },
  ] as unknown as Car[];

  const results = suggestCarsFromInventory(sampleCars, { budgetMax: 9_000_000 });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, '1');
});

test('matchFaqs finds relevant enabled FAQs', () => {
  const faqs: FaqItem[] = [
    {
      id: 'f1',
      category: 'payments_token',
      question_en: 'Is the booking token refundable?',
      question_ur: 'کیا ٹوکن رقم واپس مل سکتی ہے؟',
      answer_en: 'Yes, within 48 hours of payment.',
      answer_ur: 'جی ہاں 48 گھنٹوں میں۔',
      is_enabled: true,
      sort_order: 1,
      created_at: '',
    },
    {
      id: 'f2',
      category: 'buying',
      question_en: 'Hidden disabled FAQ',
      question_ur: null,
      answer_en: 'Should not appear',
      answer_ur: null,
      is_enabled: false,
      sort_order: 2,
      created_at: '',
    },
  ];
  const matched = matchFaqs(faqs, 'booking token refundable', 'en');
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, 'f1');
});

test('parseBudgetFromText converts lakh, crore, and raw PKR amounts accurately', () => {
  assert.equal(parseBudgetFromText('35 lakh mein koi SUV hai?'), 3_500_000);
  assert.equal(parseBudgetFromText('Budget is 1.5 crore max'), 15_000_000);
  assert.equal(parseBudgetFromText('Under PKR 8500000'), 8_500_000);
});

test('buildStage1Reply suggests matching cars and EMI estimates offline', () => {
  const sampleCars = [
    {
      id: 'c1',
      slug: 'kia-sportage-awd-2022-lahore',
      title: 'Kia Sportage AWD 2022',
      brand: 'Kia',
      is_published: true,
      status: 'available',
      price_pkr: 8_900_000,
      body_type: 'suv',
      fuel_type: 'petrol',
      condition: 'used',
      is_featured: true,
    },
  ] as unknown as Car[];

  const carRes = buildStage1Reply({
    query: 'Show me SUV under 95 lakh',
    lang: 'en',
    cars: sampleCars,
    faqs: [],
    defaultInterestRate: 16.5,
    handoffToWhatsApp: true,
  });
  assert.equal(carRes.cars.length, 1);

  const emiRes = buildStage1Reply({
    query: 'EMI for 50 lakh',
    lang: 'en',
    cars: sampleCars,
    faqs: [],
    defaultInterestRate: 16.5,
    handoffToWhatsApp: true,
  });
  assert.ok(emiRes.reply.includes('/emi-calculator'));
});

test('splitChatbotTextWithLinks auto-links allowed internal paths only', () => {
  const segs = splitChatbotTextWithLinks('Book via /test-drive?car=civic-rs or see /emi-calculator.');
  assert.deepEqual(
    segs.map((s) => s.type),
    ['text', 'link', 'text', 'link', 'text']
  );
  assert.equal(segs[1].type === 'link' && segs[1].to, '/test-drive?car=civic-rs');
});

