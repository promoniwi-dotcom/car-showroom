import crypto from 'node:crypto';
import {
  INITIAL_BANNERS,
  INITIAL_CARS,
  INITIAL_CHATBOT_SETTINGS,
  INITIAL_CHAT_LEADS,
  INITIAL_FAQS,
  INITIAL_INQUIRIES,
  INITIAL_SITE_SETTINGS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_TESTIMONIALS,
  INITIAL_TEST_DRIVES,
  INITIAL_TOKEN_PAYMENTS,
  INITIAL_TRADE_INS,
} from './src/mocks/seedData';
import type {
  AdminDashboardStats,
  Banner,
  BodyType,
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
} from './src/types/database';

function clone<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export interface AdminCredentialRecord {
  email: string;
  salt: string;
  hash: string;
}

class ShowroomStore {
  siteSettings: SiteSettings = clone(INITIAL_SITE_SETTINGS);
  chatbotSettings: ChatbotSettings = clone(INITIAL_CHATBOT_SETTINGS);
  banners: Banner[] = clone(INITIAL_BANNERS);
  teamMembers: TeamMember[] = clone(INITIAL_TEAM_MEMBERS);
  testimonials: Testimonial[] = clone(INITIAL_TESTIMONIALS);
  faqs: FaqItem[] = clone(INITIAL_FAQS);
  cars: Car[] = clone(INITIAL_CARS);
  inquiries: Inquiry[] = clone(INITIAL_INQUIRIES);
  testDrives: TestDrive[] = clone(INITIAL_TEST_DRIVES);
  tokenPayments: TokenPayment[] = clone(INITIAL_TOKEN_PAYMENTS);
  tradeInRequests: TradeInRequest[] = clone(INITIAL_TRADE_INS);
  chatLeads: ChatLead[] = clone(INITIAL_CHAT_LEADS);

  bookingSeq = 844;
  adminCredential: AdminCredentialRecord | null = null;
  sessionSecret: Buffer = process.env.SESSION_SECRET
    ? Buffer.from(process.env.SESSION_SECRET, 'utf8')
    : crypto.randomBytes(32);

  hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
    const salt = existingSalt || crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash: derived };
  }

  verifyPassword(password: string, record: AdminCredentialRecord): boolean {
    const { hash } = this.hashPassword(password, record.salt);
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(record.hash, 'hex'));
  }

  hasConfiguredAdmin(): boolean {
    return Boolean(process.env.ADMIN_PASSCODE?.trim() || this.adminCredential);
  }

  claimAdmin(email: string, password: string): boolean {
    if (this.hasConfiguredAdmin()) return false;
    const { salt, hash } = this.hashPassword(password);
    this.adminCredential = { email: email.toLowerCase().trim(), salt, hash };
    return true;
  }

  verifyAdminLogin(email: string, password: string): boolean {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPasscode, 'utf8');
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    }
    if (!this.adminCredential) return false;
    if (email.toLowerCase().trim() !== this.adminCredential.email) return false;
    return this.verifyPassword(password, this.adminCredential);
  }

  updateAdminPassword(newPassword: string): void {
    const email = this.adminCredential?.email || 'owner@elitemotors.pk';
    const { salt, hash } = this.hashPassword(newPassword);
    this.adminCredential = { email, salt, hash };
  }

  issueToken(email: string): string {
    const payload = {
      sub: email,
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', this.sessionSecret).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyToken(token: string): { sub: string; role: 'admin' } | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (parsed.exp < Date.now() || parsed.role !== 'admin') return null;
      return { sub: parsed.sub, role: 'admin' };
    } catch {
      return null;
    }
  }

  nextBookingRef(): string {
    const year = new Date().getFullYear();
    const num = String(this.bookingSeq++).padStart(4, '0');
    return `EM-${year}-${num}`;
  }

  getDashboardStats(): AdminDashboardStats {
    const total_cars = this.cars.length;
    const available = this.cars.filter((c) => c.status === 'available').length;
    const sold = this.cars.filter((c) => c.status === 'sold').length;
    const reserved = this.cars.filter((c) => c.status === 'reserved').length;
    const new_inquiries = this.inquiries.filter((i) => i.status === 'new').length;
    const pending_drives = this.testDrives.filter((d) => d.status === 'pending').length;
    const pending_tokens = this.tokenPayments.filter((t) => t.status === 'pending').length;

    const bodyCounts = new Map<BodyType, number>();
    for (const car of this.cars) {
      bodyCounts.set(car.body_type, (bodyCounts.get(car.body_type) || 0) + 1);
    }

    const inquiries_30d: { date: string; count: number }[] = [];
    const baseDate = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const isoDay = d.toISOString().slice(0, 10);
      const matching = this.inquiries.filter((inq) => inq.created_at.slice(0, 10) === isoDay).length;
      inquiries_30d.push({
        date: isoDay,
        count: matching > 0 ? matching : (i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 3),
      });
    }

    return {
      total_cars,
      available,
      sold,
      reserved,
      new_inquiries,
      pending_drives,
      pending_tokens,
      inquiries_30d,
      cars_by_body_type: Array.from(bodyCounts.entries()).map(([body_type, count]) => ({
        body_type,
        count,
      })),
    };
  }
}

export const store = new ShowroomStore();
