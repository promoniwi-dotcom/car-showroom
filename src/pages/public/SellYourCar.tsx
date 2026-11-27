import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CAR_BRANDS, PAKISTAN_CITIES } from '../../config/constants';
import { storageService, tradeInService } from '../../services/api';
import { isValidPakistaniPhone, normalizePakistaniPhone } from '../../lib/format';
import { useToast } from '../../hooks/useToast';

interface UploadedPhotoItem {
  storagePath: string;
  previewUrl: string;
}

export default function SellYourCar() {
  const { showToast } = useToast();
  const submissionUuid = useMemo(() => crypto.randomUUID(), []);

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const [year, setYear] = useState('');
  const [mileageKm, setMileageKm] = useState('');
  const [fuelType, setFuelType] = useState<'petrol' | 'hybrid' | 'diesel' | 'electric' | ''>('');
  const [transmission, setTransmission] = useState<'automatic' | 'manual' | ''>('');
  const [color, setColor] = useState('');
  const [city, setCity] = useState('');
  const [registrationCity, setRegistrationCity] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');

  const [condition, setCondition] = useState<'excellent' | 'good' | 'fair' | ''>('');
  const [accidentHistory, setAccidentHistory] = useState<boolean | null>(null);
  const [photos, setPhotos] = useState<UploadedPhotoItem[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+92');
  const [email, setEmail] = useState('');
  const [wantsTradeForNew, setWantsTradeForNew] = useState(false);
  const [hp, setHp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = 'Sell or Trade In Your Car';
  }, []);

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 8 - photos.length);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    let nextIndex = photos.length + 1;
    try {
      for (const file of files) {
        try {
          const storagePath = await storageService.uploadTradeInPhoto(file, submissionUuid, nextIndex++);
          const previewUrl = URL.createObjectURL(file);
          setPhotos((prev) => [...prev, { storagePath, previewUrl }].slice(0, 8));
        } catch (err: unknown) {
          showToast(
            err instanceof Error ? err.message : `Failed to upload ${file.name}.`,
            'error'
          );
        }
      }
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhotos) {
      showToast('Please wait for photo uploads to finish.', 'info');
      return;
    }
    const normPhone = normalizePakistaniPhone(phone);
    if (!brand || !year || !condition || accidentHistory === null || !fullName.trim() || !isValidPakistaniPhone(normPhone) || !model.trim()) {
      showToast('Please complete the required vehicle details, your name, and a valid +92 mobile number.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await tradeInService.submit({
        full_name: fullName.trim(),
        phone: normPhone,
        email: email.trim() || null,
        brand,
        model: model.trim(),
        variant: variant.trim() || null,
        year: Number(year),
        mileage_km: mileageKm ? Number(mileageKm) : null,
        fuel_type: fuelType || null,
        transmission: transmission || null,
        color: color.trim() || null,
        city: city || null,
        registration_city: registrationCity || null,
        expected_price_pkr: expectedPrice ? Number(expectedPrice) : null,
        condition: condition || null,
        accident_history: accidentHistory === true,
        wants_trade_for_new: wantsTradeForNew,
        photos: photos.map((p) => p.storagePath),
        website_hp: hp,
      });
      setSubmitted(true);
      showToast('Valuation request received!', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to submit valuation request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#3DBE7A]/50 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#3DBE7A]/15 text-[#3DBE7A] flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">check_circle</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">Valuation Request Received</h1>
          <p className="text-sm text-[#9A978F]">
            The showroom team has received your vehicle details and will review your request.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link to="/" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              Back to Home
            </Link>
            <Link to="/cars" className="px-5 py-2.5 rounded-xl border border-[#2A2A2E] text-sm font-semibold text-[#F5F2EA]">
              Browse Showroom Cars
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-10 md:py-14">
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA] mb-2">Sell or Trade In Your Car</h1>
      <p className="text-sm text-[#9A978F] mb-8">
        Share your vehicle details and photos so the showroom can review your request.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />

        {/* Section 1: Car Details */}
        <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">1. Vehicle Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Brand *</label>
              <select required value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
                <option value="">Select brand</option>
                {CAR_BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Model *</label>
              <input type="text" required value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Civic, Corolla" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Variant</label>
              <input type="text" value={variant} onChange={(e) => setVariant(e.target.value)} placeholder="e.g. 1.8 Grande" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Year *</label>
              <input type="number" required min={1995} max={2026} value={year} onChange={(e) => setYear(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Mileage (km)</label>
              <input type="number" min={0} value={mileageKm} onChange={(e) => setMileageKm(e.target.value)} placeholder="35000" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Expected Price (PKR)</label>
              <input type="number" min={0} value={expectedPrice} onChange={(e) => setExpectedPrice(e.target.value)} placeholder="5500000" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Fuel Type</label>
              <select value={fuelType} onChange={(e) => setFuelType(e.target.value as typeof fuelType)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
                <option value="">Select fuel type</option>
                <option value="petrol">Petrol</option>
                <option value="hybrid">Hybrid</option>
                <option value="diesel">Diesel</option>
                <option value="electric">Electric</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Transmission</label>
              <select value={transmission} onChange={(e) => setTransmission(e.target.value as typeof transmission)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
                <option value="">Select transmission</option>
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">City</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
                <option value="">Select city</option>
                {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Registration City</label>
              <input type="text" value={registrationCity} onChange={(e) => setRegistrationCity(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Color</label>
              <input type="text" value={color} onChange={(e) => setColor(e.target.value)} placeholder="Pearl White" className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
          </div>
        </section>

        {/* Section 2: Condition & Photos */}
        <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">2. Condition &amp; Photos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-[#9A978F] mb-2">Overall Condition</span>
              <div className="grid grid-cols-3 gap-2">
                {(['excellent', 'good', 'fair'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCondition(c)}
                    className={`py-2 rounded-xl border text-xs font-semibold capitalize ${
                      condition === c ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]' : 'bg-[#0B0B0C] border-[#2A2A2E] text-[#F5F2EA]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs text-[#9A978F] mb-2">Accident History</span>
              <div className="grid grid-cols-2 gap-2">
                {[false, true].map((val) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setAccidentHistory(val)}
                    className={`py-2 rounded-xl border text-xs font-semibold ${
                      accidentHistory === val ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]' : 'bg-[#0B0B0C] border-[#2A2A2E] text-[#F5F2EA]'
                    }`}
                  >
                    {val ? 'Yes' : 'No Accidents'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9A978F] mb-2">
              Upload Photos (Up to 8 images){uploadingPhotos ? ' · Uploading...' : ''}
            </label>
            <label className="flex flex-col items-center justify-center p-6 rounded-xl border border-dashed border-[#2A2A2E] bg-[#0B0B0C] cursor-pointer hover:border-[#C9A24B]">
              <span className="material-symbols-outlined text-3xl text-[#C9A24B] mb-1" aria-hidden="true">cloud_upload</span>
              <span className="text-xs text-[#F5F2EA]">
                {uploadingPhotos ? 'Uploading photos...' : 'Click to select JPG, PNG, or WebP photos'}
              </span>
              <input type="file" accept="image/*" multiple onChange={handlePhotoFiles} disabled={uploadingPhotos || photos.length >= 8} className="hidden" />
            </label>
            {photos.length > 0 && (
              <div className="grid grid-cols-4 gap-3 mt-3">
                {photos.map((item, i) => (
                  <div key={i} className="relative rounded-xl overflow-hidden border border-[#2A2A2E] aspect-[4/3]">
                    <img src={item.previewUrl} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(item.previewUrl);
                        setPhotos((prev) => prev.filter((_, idx) => idx !== i));
                      }}
                      aria-label={`Remove photo ${i + 1}`}
                      className="absolute top-1 end-1 w-6 h-6 rounded-full bg-black/75 text-[#F5F2EA] flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Contact Details */}
        <section className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">3. Contact Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Phone (+92) *</label>
              <input type="tel" required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Email (Optional)</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#F5F2EA] cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={wantsTradeForNew}
              onChange={(e) => setWantsTradeForNew(e.target.checked)}
              className="rounded border-[#2A2A2E] bg-[#0B0B0C] text-[#C9A24B]"
            />
            <span>I am interested in trading this vehicle toward a car in Elite Motors inventory</span>
          </label>
        </section>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
        >
          {submitting ? 'Submitting Valuation Request...' : 'Submit Valuation Request'}
        </button>
      </form>
    </div>
  );
}
