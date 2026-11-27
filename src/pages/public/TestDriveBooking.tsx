import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { carsService, testDrivesService } from '../../services/api';
import { TEST_DRIVE_TIME_SLOTS } from '../../config/constants';
import { formatPKR, isValidPakistaniPhone, normalizePakistaniPhone } from '../../lib/format';
import { useToast } from '../../hooks/useToast';
import type { Car, TestDriveTimeSlot } from '../../types/database';

const toLocalDateInput = (date: Date) => {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
};

export default function TestDriveBooking() {
  const [searchParams] = useSearchParams();
  const carSlugParam = searchParams.get('car') || '';
  const { showToast } = useToast();

  const [cars, setCars] = useState<Car[]>([]);
  const [selectedSlug, setSelectedSlug] = useState(carSlugParam);
  const [loadingCars, setLoadingCars] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+92');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => toLocalDateInput(new Date()));
  const [timeSlot, setTimeSlot] = useState<TestDriveTimeSlot>('12:00 PM');
  const [locationType, setLocationType] = useState<'showroom' | 'home'>('showroom');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Book a Test Drive';
    carsService
      .list({ limit: 50 })
      .then((res) => {
        setCars(res.items);
        if (!carSlugParam && res.items.length > 0) {
          const firstAvail = res.items.find((c) => c.status !== 'sold') || res.items[0];
          setSelectedSlug(firstAvail.slug);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load vehicle inventory.'))
      .finally(() => setLoadingCars(false));
  }, [carSlugParam]);

  const selectedCar = cars.find((c) => c.slug === selectedSlug) || null;
  const isSold = selectedCar?.status === 'sold';
  const todayStr = toLocalDateInput(new Date());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedCar) {
      setError('Please select a vehicle.');
      return;
    }
    if (isSold) {
      setError('This vehicle is already sold. Please choose another available car.');
      return;
    }
    const normalizedPhone = normalizePakistaniPhone(phone);
    if (!fullName.trim() || !isValidPakistaniPhone(normalizedPhone)) {
      setError('Please enter your full name and a valid Pakistani phone number (+923XXXXXXXXX).');
      return;
    }
    if (!consent) {
      setError('Please confirm that you hold a valid driving license.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await testDrivesService.submit({
        p_car_id: selectedCar.id,
        p_full_name: fullName.trim(),
        p_phone: normalizedPhone,
        p_email: email.trim() || null,
        p_preferred_date: preferredDate,
        p_time_slot: timeSlot,
        p_location_type: locationType,
        p_notes: notes.trim() || null,
        p_license_consent: true,
        website_hp: hp,
      });
      setSubmittedId(res.id);
      showToast('Test drive request submitted!', 'success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to book test drive.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!loadingCars && cars.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-[#F5F2EA]">
            {error ? 'Vehicle inventory is unavailable' : 'No vehicles are currently listed'}
          </h1>
          <p className="text-sm text-[#9A978F]">
            {error || 'Please contact the showroom for current availability. Test-drive requests can be submitted once a vehicle is listed.'}
          </p>
          <Link to="/contact" className="inline-flex px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
            Contact the showroom
          </Link>
        </div>
      </div>
    );
  }

  if (submittedId && selectedCar) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#3DBE7A]/50 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#3DBE7A]/15 text-[#3DBE7A] flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">check_circle</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">Test Drive Requested</h1>
          <p className="text-sm text-[#9A978F]">
            We have scheduled your request for <strong className="text-[#F5F2EA]">{selectedCar.title}</strong> on{' '}
            <strong className="text-[#C9A24B]">{preferredDate} at {timeSlot}</strong> ({locationType === 'home' ? 'Home Test Drive' : 'Showroom Visit'}).
            The showroom team will contact you to confirm availability and timing.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link to="/" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              Back to Home
            </Link>
            <Link to="/cars" className="px-5 py-2.5 rounded-xl border border-[#2A2A2E] text-sm font-semibold text-[#F5F2EA]">
              Browse Cars
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA] mb-2">Book a Test Drive</h1>
      <p className="text-sm text-[#9A978F] mb-8">
        Request a showroom visit or ask the team whether a home test drive is available in your area.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-5"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-[#E5534B]/15 border border-[#E5534B]/40 text-sm text-[#F5F2EA]">
              {error}
            </div>
          )}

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
            <label htmlFor="td-car" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
              Select Vehicle *
            </label>
            <select
              id="td-car"
              disabled={loadingCars}
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            >
              {cars.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.title} — {formatPKR(c.price_pkr)} ({c.status.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {isSold && (
            <div className="p-3.5 rounded-xl bg-[#E5534B]/15 border border-[#E5534B]/40 text-xs text-[#F5F2EA]">
              This vehicle is marked as Sold. Please pick another available vehicle above.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="td-name" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                Full Name *
              </label>
              <input
                id="td-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            <div>
              <label htmlFor="td-phone" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                Phone (+92) *
              </label>
              <input
                id="td-phone"
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+923001234567"
                className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="td-email" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                Email (Optional)
              </label>
              <input
                id="td-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            <div>
              <label htmlFor="td-date" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                Preferred Date *
              </label>
              <input
                id="td-date"
                type="date"
                required
                min={todayStr}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9A978F] mb-2">Preferred Time Slot *</span>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {TEST_DRIVE_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                    timeSlot === slot
                      ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                      : 'bg-[#0B0B0C] border-[#2A2A2E] text-[#F5F2EA] hover:border-[#C9A24B]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#9A978F] mb-2">Location *</span>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'showroom', label: 'Showroom Visit' },
                  { id: 'home', label: 'Home Test Drive (subject to availability)' },
                ] as const
              ).map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setLocationType(loc.id)}
                  className={`p-3 rounded-xl border text-xs font-semibold text-start transition-colors ${
                    locationType === loc.id
                      ? 'bg-[#C9A24B]/15 border-[#C9A24B] text-[#E6C77A]'
                      : 'bg-[#0B0B0C] border-[#2A2A2E] text-[#9A978F]'
                  }`}
                >
                  {loc.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="td-notes" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              id="td-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred route or pickup address..."
              className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#9A978F] cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded border-[#2A2A2E] bg-[#0B0B0C] text-[#C9A24B]"
            />
            <span>I confirm I possess a valid driving license and will carry it for the test drive.</span>
          </label>

          <button
            type="submit"
            disabled={submitting || isSold}
            className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-40 transition-colors"
          >
            {submitting ? 'Submitting Booking...' : 'Confirm Test Drive Request'}
          </button>
        </form>

        {/* Vehicle Summary Card */}
        <aside className="lg:col-span-5">
          {selectedCar && (
            <div className="p-5 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-4">
              <img
                src={selectedCar.car_images?.[0]?.url}
                alt={selectedCar.title}
                className="w-full aspect-[16/10] object-cover rounded-xl bg-[#0B0B0C]"
              />
              <div>
                <div className="text-xs text-[#9A978F]">{selectedCar.city}</div>
                <h2 className="font-serif text-xl font-bold text-[#F5F2EA]">{selectedCar.title}</h2>
                <div className="text-xl font-bold text-[#C9A24B] tabular-nums mt-1" dir="ltr">
                  {formatPKR(selectedCar.price_pkr)}
                </div>
              </div>
              <Link
                to={`/cars/${selectedCar.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C9A24B] hover:underline"
              >
                <span>View Full Specifications</span>
                <span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
