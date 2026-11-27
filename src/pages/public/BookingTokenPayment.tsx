import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { carsService, paymentService } from '../../services/api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { formatPKR, isValidPakistaniPhone, normalizePakistaniPhone } from '../../lib/format';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Car } from '../../types/database';

export default function BookingTokenPayment() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const carQuery = searchParams.get('car') || searchParams.get('carId') || '';
  const targetRef = slug || carQuery;
  const navigate = useNavigate();
  const { siteSettings } = useSiteSettings();
  const { showToast } = useToast();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2>(1);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+92');
  const [cnic, setCnic] = useState('');
  const [email, setEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [method, setMethod] = useState<'jazzcash' | 'easypaisa'>('jazzcash');
  const [walletNumber, setWalletNumber] = useState('03');
  const [hp, setHp] = useState('');
  const [processing, setProcessing] = useState(false);
  const [waitingMessage, setWaitingMessage] = useState<string | null>(null);
  const recipientAccount = method === 'jazzcash' ? siteSettings.jazzcash_account : siteSettings.easypaisa_account;

  useEffect(() => {
    document.title = 'Booking Token Payment — Elite Motors';
    setLoading(true);
    if (targetRef) {
      carsService
        .getBySlug(targetRef)
        .then((res) => setCar(res.car))
        .catch(async () => {
          const all = await carsService.list({ limit: 30 }).catch(() => ({ items: [] as Car[] }));
          const match = all.items.find((c) => c.id === targetRef || c.slug === targetRef) || null;
          setCar(match);
        })
        .finally(() => setLoading(false));
    } else {
      carsService
        .list({ limit: 20 })
        .then((res) => {
          setCar(res.items.find((c) => c.status === 'available') || null);
        })
        .catch(() => setCar(null))
        .finally(() => setLoading(false));
    }
  }, [targetRef]);

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePakistaniPhone(phone);
    if (!fullName.trim() || !isValidPakistaniPhone(norm)) {
      showToast('Enter full name and valid Pakistani mobile (+923XXXXXXXXX).', 'error');
      return;
    }
    if (!termsAccepted) {
      showToast('Please accept the booking token refund policy.', 'error');
      return;
    }
    setWalletNumber(norm);
    setStep(2);
  };

  const handlePayToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!car) return;
    if (!recipientAccount?.trim()) {
      showToast(`The showroom's ${method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} receiving account is not configured yet. Please contact the showroom.`, 'error');
      return;
    }
    const normPhone = normalizePakistaniPhone(phone);
    const normWallet = normalizePakistaniPhone(walletNumber);
    if (!isValidPakistaniPhone(normWallet)) {
      showToast('Enter a valid JazzCash / Easypaisa wallet mobile number (+923XXXXXXXXX).', 'error');
      return;
    }

    setProcessing(true);
    setWaitingMessage('Creating booking reference...');
    try {
      const created = await paymentService.createTokenPayment({
        p_car_id: car.id,
        p_full_name: fullName.trim(),
        p_phone: normPhone,
        p_cnic: cnic.trim() || null,
        p_email: email.trim() || null,
        p_method: method,
        p_wallet_number: normWallet,
        p_terms_accepted: true,
        website_hp: hp,
      });

      setWaitingMessage('Booking reference created. Complete the wallet transfer on the confirmation page.');

      try {
        sessionStorage.setItem(`elite_booking_phone_${created.booking_ref}`, normPhone);
      } catch {
        // ignore
      }

      setTimeout(() => {
        navigate(`/booking/confirmation/${created.booking_ref}`, {
          state: { phone: normPhone },
        });
      }, 1100);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to initiate token payment.', 'error');
      setProcessing(false);
      setWaitingMessage(null);
    }
  };

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-[#9A978F]">Loading vehicle reservation...</div>;
  }

  if (!car || car.status !== 'available') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon="lock"
          title="Vehicle Not Available for Reservation"
          description="This car is no longer available for token booking. Explore similar certified vehicles in our showroom."
          action={
            <Link to="/cars" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              Browse Available Cars
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-10">
      {/* 3-Step Stepper */}
      <div className="flex items-center justify-center gap-4 mb-10 text-xs font-semibold">
        {[
          { num: 1, label: '1. Your Details', active: step >= 1 },
          { num: 2, label: '2. Wallet Payment', active: step >= 2 },
          { num: 3, label: '3. Confirmation', active: false },
        ].map((s, idx) => (
          <React.Fragment key={s.num}>
            <div
              className={`px-3.5 py-2 rounded-xl border ${
                s.active
                  ? 'bg-[#C9A24B]/15 border-[#C9A24B] text-[#E6C77A]'
                  : 'bg-[#141416] border-[#2A2A2E] text-[#9A978F]'
              }`}
            >
              {s.label}
            </div>
            {idx < 2 && <div className="w-8 h-px bg-[#2A2A2E] hidden sm:block" />}
          </React.Fragment>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
          {step === 1 ? (
            <form onSubmit={handleStep1} className="space-y-4">
              <h1 className="font-serif text-2xl font-bold text-[#F5F2EA] mb-2">Reservation Details</h1>
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <div>
                <label htmlFor="tp-name" className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
                <input
                  id="tp-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tp-phone" className="block text-xs text-[#9A978F] mb-1">Mobile (+92) *</label>
                  <input
                    id="tp-phone"
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                  />
                </div>
                <div>
                  <label htmlFor="tp-cnic" className="block text-xs text-[#9A978F] mb-1">CNIC (Optional)</label>
                  <input
                    id="tp-cnic"
                    type="text"
                    value={cnic}
                    onChange={(e) => setCnic(e.target.value)}
                    placeholder="35202-XXXXXXX-X"
                    className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="tp-email" className="block text-xs text-[#9A978F] mb-1">Email (Optional)</label>
                <input
                  id="tp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs text-[#9A978F] leading-relaxed">
                <strong className="text-[#E6C77A] block mb-1">
                  {siteSettings.token_refund_hours}-Hour Refund Guarantee
                </strong>
                {siteSettings.refund_policy_text}
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#F5F2EA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-[#2A2A2E] bg-[#0B0B0C] text-[#C9A24B]"
                />
                <span>I agree to the booking token terms and {siteSettings.token_refund_hours}-hour refund policy.</span>
              </label>

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A]"
              >
                Continue to Payment
              </button>
            </form>
          ) : (
            <form onSubmit={handlePayToken} className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-serif text-2xl font-bold text-[#F5F2EA]">Select Mobile Wallet</h1>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs text-[#C9A24B] hover:underline"
                >
                  Edit Details
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMethod('jazzcash')}
                  className={`p-4 rounded-xl border text-start transition-colors ${
                    method === 'jazzcash'
                      ? 'bg-[#C9A24B]/15 border-[#C9A24B]'
                      : 'bg-[#0B0B0C] border-[#2A2A2E]'
                  }`}
                >
                  <div className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#E5534B] text-[#0B0B0C] text-[10px] font-bold mb-2">
                    JC
                  </div>
                  <div className="text-sm font-semibold text-[#F5F2EA]">JazzCash</div>
                  <div className="text-xs text-[#9A978F]">Mobile Account</div>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('easypaisa')}
                  className={`p-4 rounded-xl border text-start transition-colors ${
                    method === 'easypaisa'
                      ? 'bg-[#C9A24B]/15 border-[#C9A24B]'
                      : 'bg-[#0B0B0C] border-[#2A2A2E]'
                  }`}
                >
                  <div className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#3DBE7A] text-[#0B0B0C] text-[10px] font-bold mb-2">
                    EP
                  </div>
                  <div className="text-sm font-semibold text-[#F5F2EA]">Easypaisa</div>
                  <div className="text-xs text-[#9A978F]">Mobile Wallet</div>
                </button>
              </div>

              <div>
                <label htmlFor="tp-wallet" className="block text-xs text-[#9A978F] mb-1">
                  Your {method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} Wallet Number *
                </label>
                <input
                  id="tp-wallet"
                  type="tel"
                  required
                  dir="ltr"
                  value={walletNumber}
                  onChange={(e) => setWalletNumber(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/40 space-y-2 text-sm">
                <p className="font-semibold text-[#E6C77A]">Showroom receiving account</p>
                <p className="text-xs text-[#9A978F]">After your booking reference is created, transfer the exact token amount to this account. You will enter the transaction reference on the next screen.</p>
                <p className="text-lg font-bold text-[#F5F2EA]" dir="ltr">{recipientAccount || 'Not configured'}</p>
                {!recipientAccount?.trim() && (
                  <p className="text-xs text-[#E5534B]">The showroom has not configured this receiving account yet. Booking is disabled until it is added in Admin Settings.</p>
                )}
              </div>

              {waitingMessage && (
                <div className="p-4 rounded-xl bg-[#E0A93B]/15 border border-[#E0A93B]/40 text-xs text-[#F5F2EA] flex items-center gap-3">
                  <span className="material-symbols-outlined text-xl text-[#E0A93B] animate-spin" aria-hidden="true">
                    progress_activity
                  </span>
                  <span>{waitingMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={processing || !recipientAccount?.trim()}
                className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
              >
                {processing
                  ? 'Processing Request...'
                  : `Pay Token Amount (${formatPKR(siteSettings.token_amount_pkr)})`}
              </button>
            </form>
          )}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-5 p-5 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-4">
          <img
            src={car.car_images?.[0]?.url}
            alt={car.title}
            className="w-full aspect-[16/10] object-cover rounded-xl bg-[#0B0B0C]"
          />
          <h2 className="font-serif text-lg font-bold text-[#F5F2EA]">{car.title}</h2>
          <div className="space-y-2 pt-3 border-t border-[#2A2A2E] text-sm">
            <div className="flex justify-between">
              <span className="text-[#9A978F]">Vehicle Asking Price</span>
              <span className="font-semibold tabular-nums" dir="ltr">{formatPKR(car.price_pkr)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9A978F]">Refundable Token Due Now</span>
              <span className="font-bold text-[#C9A24B] tabular-nums" dir="ltr">
                {formatPKR(siteSettings.token_amount_pkr)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
