import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { paymentService } from '../../services/api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { formatDate, formatPKR, normalizePakistaniPhone, whatsappUrl } from '../../lib/format';
import type { TokenPayment } from '../../types/database';

export default function BookingConfirmation() {
  const { bookingRef } = useParams<{ bookingRef: string }>();
  const location = useLocation();
  const { siteSettings } = useSiteSettings();

  const statePhone = (location.state as { phone?: string } | null)?.phone || '';
  const storedPhone = (() => {
    try {
      return bookingRef ? sessionStorage.getItem(`elite_booking_phone_${bookingRef}`) || '' : '';
    } catch {
      return '';
    }
  })();

  const [phone, setPhone] = useState(statePhone || storedPhone);
  const [phonePromptInput, setPhonePromptInput] = useState('+92');
  const [loading, setLoading] = useState(Boolean(statePhone || storedPhone));
  const [error, setError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [referenceSubmitting, setReferenceSubmitting] = useState(false);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [booking, setBooking] = useState<{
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
  } | null>(null);

  const loadStatus = useCallback(async (targetPhone: string) => {
    if (!bookingRef || !targetPhone) return;
    setError(null);
    try {
      const data = await paymentService.getStatus(bookingRef, normalizePakistaniPhone(targetPhone));
      setBooking(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to retrieve booking status.');
    } finally {
      setLoading(false);
    }
  }, [bookingRef]);

  useEffect(() => {
    document.title = `Booking ${bookingRef || ''} — ${siteSettings.showroom_name}`;
    if (phone) {
      loadStatus(phone);
    }
  }, [bookingRef, phone, loadStatus, siteSettings.showroom_name]);

  // Poll every 5 seconds while pending
  useEffect(() => {
    if (!phone || !booking || booking.status !== 'pending') return;
    const timer = setInterval(() => {
      loadStatus(phone);
    }, 5000);
    return () => clearInterval(timer);
  }, [phone, booking, loadStatus]);

  const handlePhoneVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePakistaniPhone(phonePromptInput);
    setPhone(norm);
    setLoading(true);
    loadStatus(norm);
  };

  if (!phone) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handlePhoneVerify} className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
          <h1 className="font-serif text-2xl font-bold text-[#F5F2EA]">Verify Booking Access</h1>
          <p className="text-xs text-[#9A978F]">
            Enter the mobile number used for booking <strong className="text-[#C9A24B]">{bookingRef}</strong>.
          </p>
          <input
            type="tel"
            required
            dir="ltr"
            value={phonePromptInput}
            onChange={(e) => setPhonePromptInput(e.target.value)}
            placeholder="+923001234567"
            className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
            Check Booking Status
          </button>
        </form>
      </div>
    );
  }

  if (loading) {
    return <div className="max-w-2xl mx-auto px-4 py-16 text-center text-sm text-[#9A978F]">Checking booking status...</div>;
  }

  if (error || !booking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#E5534B]/40">
          <h1 className="font-serif text-2xl font-bold text-[#F5F2EA] mb-2">Booking Not Found</h1>
          <p className="text-sm text-[#9A978F] mb-6">{error}</p>
          <Link to="/" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = booking.status === 'paid';
  const isPending = booking.status === 'pending';
  const isFailed = booking.status === 'failed' || booking.status === 'rejected';
  const isRefunded = booking.status === 'refunded';
  const recipientAccount = booking.method === 'jazzcash'
    ? siteSettings.jazzcash_account
    : siteSettings.easypaisa_account;

  const handleSubmitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) return;
    setReferenceSubmitting(true);
    setReferenceError(null);
    try {
      await paymentService.submitTransaction(booking.booking_ref, normalizePakistaniPhone(phone), transactionId.trim());
      setBooking((current) => current ? { ...current, transaction_id: transactionId.trim() } : current);
      setTransactionId('');
    } catch (err: unknown) {
      setReferenceError(err instanceof Error ? err.message : 'Unable to submit transaction reference.');
    } finally {
      setReferenceSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 md:py-16">
      <div
        className={`p-8 rounded-2xl bg-[#141416] border space-y-6 ${
          isPaid
            ? 'border-[#3DBE7A]/50'
            : isPending
              ? 'border-[#E0A93B]/50'
              : isFailed
                ? 'border-[#E5534B]/50'
                : 'border-[#2A2A2E]'
        }`}
      >
        <div className="text-center space-y-3">
          <div
            className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
              isPaid
                ? 'bg-[#3DBE7A]/15 text-[#3DBE7A]'
                : isPending
                  ? 'bg-[#E0A93B]/15 text-[#E0A93B]'
                  : isFailed
                    ? 'bg-[#E5534B]/15 text-[#E5534B]'
                    : 'bg-[#1A1A1D] text-[#C9A24B]'
            }`}
          >
            <span className="material-symbols-outlined text-4xl" aria-hidden="true">
              {isPaid ? 'verified' : isPending ? 'schedule' : isFailed ? 'error' : 'undo'}
            </span>
          </div>

          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">
            {isPaid
              ? 'Reservation Confirmed'
              : isPending
                ? 'Pending Verification'
                : isFailed
                  ? 'Payment Failed'
                  : 'Booking Refunded'}
          </h1>

          <p className="text-sm text-[#9A978F] max-w-md mx-auto">
            {isPaid
              ? 'Your token payment has been verified. Our showroom team is preparing your vehicle and documentation.'
              : isPending
                ? booking.transaction_id
                  ? 'Your wallet transaction reference has been received. The showroom team will verify it and update this booking. This page refreshes automatically.'
                  : 'Your booking reference is ready. Transfer the token amount to the showroom account below, then submit your wallet transaction reference.'
                : isFailed
                  ? booking.failure_reason || 'The transaction could not be verified. Please retry or contact support.'
                  : 'This booking token has been refunded to your account.'}
          </p>
        </div>

        <dl className="p-5 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-[#9A978F]">Booking ID</dt>
            <dd className="font-bold text-[#C9A24B] tabular-nums">{booking.booking_ref}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#9A978F]">Vehicle</dt>
            <dd className="font-semibold text-[#F5F2EA] text-end">{booking.car_title}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#9A978F]">Token Amount</dt>
            <dd className="font-bold text-[#F5F2EA] tabular-nums" dir="ltr">{formatPKR(booking.amount_pkr)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#9A978F]">Method</dt>
            <dd className="capitalize text-[#F5F2EA]">{booking.method}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#9A978F]">Date</dt>
            <dd className="text-[#F5F2EA]">{formatDate(booking.created_at)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#9A978F]">Stored Status</dt>
            <dd className="uppercase font-semibold text-xs text-[#E6C77A]">{booking.status}</dd>
          </div>
        </dl>

        {isPending && (
          <section className="p-5 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/40 space-y-3">
            <h2 className="font-semibold text-[#E6C77A]">Complete your wallet transfer</h2>
            <p className="text-sm text-[#9A978F]">
              Send exactly <strong className="text-[#F5F2EA]">{formatPKR(booking.amount_pkr)}</strong> using {booking.method === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} to the showroom receiving account:
            </p>
            <p className="text-lg font-bold text-[#F5F2EA]" dir="ltr">{recipientAccount || 'Receiving account not configured'}</p>
            {booking.transaction_id ? (
              <p className="text-sm text-[#3DBE7A]">Transaction reference submitted: <strong>{booking.transaction_id}</strong>. Awaiting showroom verification.</p>
            ) : recipientAccount?.trim() ? (
              <form onSubmit={handleSubmitTransaction} className="space-y-3">
                <label htmlFor="wallet-transaction-id" className="block text-xs text-[#9A978F]">
                  Wallet transaction ID / TID / reference number
                </label>
                <input
                  id="wallet-transaction-id"
                  type="text"
                  required
                  minLength={4}
                  maxLength={100}
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter the transaction reference from your wallet receipt"
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
                {referenceError && <p className="text-xs text-[#E5534B]">{referenceError}</p>}
                <button
                  type="submit"
                  disabled={referenceSubmitting || transactionId.trim().length < 4}
                  className="w-full h-11 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold disabled:opacity-50"
                >
                  {referenceSubmitting ? 'Submitting reference...' : 'Submit transaction reference'}
                </button>
              </form>
            ) : (
              <p className="text-sm text-[#E5534B]">The showroom has not configured its receiving wallet account. Please contact support before sending money.</p>
            )}
          </section>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 no-print">
          {isPaid && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold"
            >
              Download / Print Receipt
            </button>
          )}
          {isPending && (
            <button
              type="button"
              onClick={() => loadStatus(phone)}
              className="px-5 py-2.5 rounded-xl border border-[#C9A24B] text-[#C9A24B] text-sm font-semibold"
            >
              Refresh Status
            </button>
          )}
          {isFailed && booking.car_slug && (
            <Link
              to={`/reserve/${booking.car_slug}`}
              className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold"
            >
              Try Again
            </Link>
          )}
          {(isPending || isFailed || isRefunded) && (
            <a
              href={whatsappUrl(
                siteSettings.whatsapp_number,
                `Assalam-o-Alaikum, I need help with Booking ID ${booking.booking_ref}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-[#3DBE7A] text-sm font-semibold"
            >
              WhatsApp Support
            </a>
          )}
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl border border-[#2A2A2E] text-[#F5F2EA] text-sm font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
