import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { carsService, inquiriesService } from '../../services/api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useWishlist } from '../../hooks/useWishlist';
import { useCompare } from '../../hooks/useCompare';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import { useToast } from '../../hooks/useToast';
import { calculateEmi } from '../../lib/emi';
import { formatKm, formatPKR, isValidPakistaniPhone, normalizePakistaniPhone, whatsappUrl } from '../../lib/format';
import { CarCard } from '../../components/cars/CarCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import type { Car } from '../../types/database';

export default function CarDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const { siteSettings } = useSiteSettings();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isCompared, toggleCompare } = useCompare();
  const { slugs: recentSlugs, recordViewed } = useRecentlyViewed();
  const { showToast } = useToast();

  const [car, setCar] = useState<Car | null>(null);
  const [similar, setSimilar] = useState<Car[]>([]);
  const [recentCars, setRecentCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mediaMode, setMediaMode] = useState<'photos' | '360' | 'video'>('photos');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'specs' | 'features' | 'inspection'>('overview');

  // Quick Inquiry form
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('+92');
  const [inqMessage, setInqMessage] = useState('');
  const [inqHp, setInqHp] = useState('');
  const [inqSubmitting, setInqSubmitting] = useState(false);
  const [inqSent, setInqSent] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setActivePhotoIdx(0);
    setMediaMode('photos');

    carsService
      .getBySlug(slug)
      .then((res) => {
        if (!active) return;
        setCar(res.car);
        setSimilar(res.similar);
        document.title = `${res.car.title} — ${siteSettings.showroom_name}`;
        carsService.incrementView(res.car.id);
        recordViewed(res.car.slug);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Vehicle not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    const others = recentSlugs.filter((s) => s !== slug).slice(0, 3);
    if (others.length === 0) {
      setRecentCars([]);
      return;
    }
    carsService
      .list({ slugs: others, limit: 3 })
      .then((res) => setRecentCars(res.items))
      .catch(() => {});
  }, [recentSlugs, slug]);

  const emiEstimate = useMemo(() => {
    if (!car) return null;
    return calculateEmi({
      carPricePkr: car.price_pkr,
      downPaymentPercent: 30,
      tenureYears: 5,
      annualInterestRate: siteSettings.default_interest_rate,
    });
  }, [car, siteSettings.default_interest_rate]);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!car) return;
    const phone = normalizePakistaniPhone(inqPhone);
    if (!inqName.trim() || !isValidPakistaniPhone(phone)) {
      showToast('Enter your name and valid Pakistani number (+923XXXXXXXXX).', 'error');
      return;
    }
    setInqSubmitting(true);
    try {
      await inquiriesService.submit({
        p_car_id: car.id,
        p_name: inqName.trim(),
        p_phone: phone,
        p_subject: 'car_availability_pricing',
        p_message: inqMessage.trim() || `Interested in ${car.title}`,
        p_source: 'website_form',
        website_hp: inqHp,
      });
      setInqSent(true);
      setInqName('');
      setInqPhone('+92');
      setInqMessage('');
      showToast('Thank you! We will contact you shortly.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to send inquiry.', 'error');
    } finally {
      setInqSubmitting(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share && car) {
      try {
        await navigator.share({ title: car.title, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url).catch(() => {});
    showToast('Vehicle link copied to clipboard.', 'success');
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 animate-pulse space-y-6">
        <div className="h-8 w-1/2 bg-[#1A1A1D] rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-96 bg-[#1A1A1D] rounded-2xl" />
          <div className="lg:col-span-5 h-96 bg-[#1A1A1D] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-16">
        <EmptyState
          icon="directions_car"
          title="Vehicle Not Found"
          description={error || 'This vehicle may have been removed or is currently unavailable.'}
          action={
            <Link to="/cars" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              Browse Inventory
            </Link>
          }
        />
      </div>
    );
  }

  const images = car.car_images || [];
  const activeImg = images[activePhotoIdx]?.url || images[0]?.url;
  const saved = isWishlisted(car.slug);
  const compared = isCompared(car.slug);
  const isAvailable = car.status === 'available';

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs text-[#9A978F] mb-5 flex items-center gap-2">
        <Link to="/" className="hover:text-[#C9A24B]">Home</Link>
        <span>/</span>
        <Link to="/cars" className="hover:text-[#C9A24B]">Cars</Link>
        <span>/</span>
        <span className="text-[#F5F2EA] truncate">{car.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Gallery & Tabs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-hidden">
            {/* Media Mode Tabs */}
            <div className="px-4 py-3 border-b border-[#2A2A2E] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['photos', '360', 'video'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setMediaMode(mode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      mediaMode === mode
                        ? 'bg-[#C9A24B] text-[#0B0B0C]'
                        : 'bg-[#1A1A1D] text-[#9A978F] hover:text-[#F5F2EA]'
                    }`}
                  >
                    {mode === 'photos' ? t('detail.gallery') : mode === '360' ? t('detail.view360') : t('detail.video')}
                  </button>
                ))}
              </div>
              {mediaMode === 'photos' && activeImg && (
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  aria-label="Open fullscreen gallery"
                  className="inline-flex items-center gap-1 text-xs text-[#9A978F] hover:text-[#C9A24B]"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">fullscreen</span>
                  <span>Fullscreen</span>
                </button>
              )}
            </div>

            {mediaMode === 'photos' ? (
              <>
                <div className="aspect-[16/10] bg-[#0B0B0C] relative">
                  {activeImg && (
                    <img
                      src={activeImg}
                      alt={car.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                {images.length > 1 && (
                  <div className="p-3 flex items-center gap-2 overflow-x-auto bg-[#141416]">
                    {images.map((img, idx) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`w-20 h-14 rounded-lg overflow-hidden border-2 shrink-0 ${
                          idx === activePhotoIdx ? 'border-[#C9A24B]' : 'border-[#2A2A2E] opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={img.alt_text || car.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : mediaMode === '360' ? (
              <div className="aspect-[16/10] flex flex-col items-center justify-center p-8 text-center bg-[#0B0B0C]">
                <span className="material-symbols-outlined text-4xl text-[#C9A24B] mb-2" aria-hidden="true">
                  360
                </span>
                <p className="text-sm font-semibold text-[#F5F2EA]">Interactive 360° Walkaround Coming Soon</p>
                <p className="text-xs text-[#9A978F] mt-1">
                  Request a live WhatsApp video walkaround of this vehicle from our showroom floor.
                </p>
              </div>
            ) : (
              <div className="aspect-[16/10] flex flex-col items-center justify-center p-8 text-center bg-[#0B0B0C]">
                <span className="material-symbols-outlined text-4xl text-[#C9A24B] mb-2" aria-hidden="true">
                  play_circle
                </span>
                {car.video_url ? (
                  <a
                    href={car.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold"
                  >
                    Watch Showroom Walkaround Video
                  </a>
                ) : (
                  <p className="text-sm text-[#9A978F]">Walkaround video available upon WhatsApp request.</p>
                )}
              </div>
            )}
          </div>

          {/* Detail Tabs */}
          <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-hidden">
            <div className="flex border-b border-[#2A2A2E] overflow-x-auto">
              {(
                [
                  { id: 'overview', label: t('detail.overview') },
                  { id: 'specs', label: t('detail.specs') },
                  { id: 'features', label: t('detail.features') },
                  { id: 'inspection', label: t('detail.inspection') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDetailTab(tab.id)}
                  className={`px-5 py-3.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    detailTab === tab.id
                      ? 'border-[#C9A24B] text-[#C9A24B]'
                      : 'border-transparent text-[#9A978F] hover:text-[#F5F2EA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {detailTab === 'overview' && (
                <div className="space-y-4">
                  <p className="text-sm text-[#F5F2EA] leading-relaxed">{car.description}</p>
                  {car.description_ur && (
                    <p className="text-sm text-[#9A978F] leading-relaxed" dir="rtl">
                      {car.description_ur}
                    </p>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { label: 'Year', val: car.year },
                      { label: 'Mileage', val: formatKm(car.mileage_km) },
                      { label: 'Fuel', val: car.fuel_type },
                      { label: 'City', val: car.city },
                    ].map((chip) => (
                      <div key={chip.label} className="p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E]">
                        <div className="text-[11px] text-[#9A978F]">{chip.label}</div>
                        <div className="text-sm font-semibold text-[#F5F2EA] capitalize tabular-nums">{chip.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detailTab === 'specs' && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                  {[
                    ['Brand / Model', `${car.brand} ${car.model} ${car.variant || ''}`],
                    ['Body Type', car.body_type],
                    ['Engine', car.engine_detail || (car.engine_cc ? `${car.engine_cc} cc` : 'Electric')],
                    ['Power', car.power || '—'],
                    ['Transmission', car.transmission_detail || car.transmission],
                    ['Exterior Color', car.color || '—'],
                    ['Registration City', car.registration_city || '—'],
                    ['Ownership', car.ownership || '—'],
                    ['Assembly', car.assembly || '—'],
                    ['Location', car.location_label || car.city],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between py-2 border-b border-[#2A2A2E]">
                      <dt className="text-[#9A978F]">{k}</dt>
                      <dd className="font-medium text-[#F5F2EA] capitalize">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {detailTab === 'features' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {car.features.map((feat) => (
                    <div key={feat} className="flex items-center gap-2 text-sm text-[#F5F2EA]">
                      <span className="material-symbols-outlined text-lg text-[#C9A24B]" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === 'inspection' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E]">
                    <div>
                      <div className="text-xs text-[#9A978F]">200-Point Elite Inspection Score</div>
                      <div className="text-2xl font-bold text-[#C9A24B] tabular-nums">
                        {car.inspection_score ? `${car.inspection_score} / 10` : 'Verified'}
                      </div>
                      {car.inspection_date && (
                        <div className="text-xs text-[#9A978F]">Inspected on {car.inspection_date}</div>
                      )}
                    </div>
                    {car.inspection_report_url ? (
                      <a
                        href={car.inspection_report_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={`${car.slug}-inspection-report.pdf`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A]"
                      >
                        <span className="material-symbols-outlined text-base" aria-hidden="true">download</span>
                        <span>Download Inspection Report PDF</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A]"
                      >
                        <span className="material-symbols-outlined text-base" aria-hidden="true">download</span>
                        <span>Print / Save Inspection PDF</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      ['Engine & Transmission', '9.8/10'],
                      ['Suspension & Brakes', '9.6/10'],
                      ['Exterior Paint & Body', '9.5/10'],
                      ['Electronics & A/C', '9.9/10'],
                    ].map(([area, score]) => (
                      <div key={area} className="p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E]">
                        <div className="text-[#9A978F] mb-1">{area}</div>
                        <div className="text-sm font-bold text-[#3DBE7A] tabular-nums">{score}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Purchase & Action Column */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  car.status === 'sold'
                    ? 'bg-[#E5534B] text-[#0B0B0C]'
                    : car.status === 'reserved'
                      ? 'bg-[#E0A93B] text-[#0B0B0C]'
                      : 'bg-[#3DBE7A]/15 text-[#3DBE7A] border border-[#3DBE7A]/40'
                }`}
              >
                {car.status === 'sold' ? t('cars.sold') : car.status === 'reserved' ? t('cars.reserved') : t('cars.available')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const added = toggleWishlist(car.slug);
                    showToast(added ? 'Saved to Wishlist' : 'Removed from Wishlist', 'info');
                  }}
                  aria-label="Save to wishlist"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                    saved ? 'border-[#C9A24B] bg-[#C9A24B] text-[#0B0B0C]' : 'border-[#2A2A2E] text-[#F5F2EA]'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">
                    {saved ? 'favorite' : 'favorite_border'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = toggleCompare(car.slug);
                    if (res.limitReached) showToast('You can compare up to 3 cars', 'error');
                    else showToast(res.added ? 'Added to Compare' : 'Removed from Compare', 'info');
                  }}
                  aria-label="Compare vehicle"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                    compared ? 'border-[#C9A24B] bg-[#C9A24B]/20 text-[#E6C77A]' : 'border-[#2A2A2E] text-[#F5F2EA]'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">compare_arrows</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share vehicle"
                  className="w-9 h-9 rounded-xl border border-[#2A2A2E] text-[#F5F2EA] flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">share</span>
                </button>
              </div>
            </div>

            <div>
              <h1 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] leading-snug mb-2">
                {car.title}
              </h1>
              <div className="text-3xl font-bold text-[#C9A24B] tabular-nums" dir="ltr">
                {formatPKR(car.price_pkr)}
              </div>
            </div>

            {emiEstimate && (
              <div className="p-3.5 rounded-xl bg-[#141416] border border-[#2A2A2E] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-[#9A978F]">{t('detail.estimatedEmi')}</div>
                  <div className="text-sm font-bold text-[#F5F2EA] tabular-nums" dir="ltr">
                    {formatPKR(emiEstimate.monthlyInstallment)} / mo
                  </div>
                </div>
                <Link
                  to={`/emi-calculator?car=${car.slug}`}
                  className="text-xs font-semibold text-[#C9A24B] hover:text-[#E6C77A] whitespace-nowrap"
                >
                  {t('detail.openEmiCalc')}
                </Link>
              </div>
            )}

            {!isAvailable && (
              <div className="p-3.5 rounded-xl bg-[#E5534B]/15 border border-[#E5534B]/40 text-xs text-[#F5F2EA]">
                {car.status === 'sold'
                  ? t('detail.soldNotice')
                  : 'This vehicle is currently reserved with a pending/verified token.'}
              </div>
            )}

            <div className="space-y-2.5">
              {isAvailable ? (
                <Link
                  to={`/reserve/${car.slug}`}
                  className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] transition-colors gold-glow flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-xl" aria-hidden="true">payments</span>
                  <span>{t('detail.bookToken')} ({formatPKR(siteSettings.token_amount_pkr)})</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full h-12 rounded-xl bg-[#2A2A2E] text-[#9A978F] text-sm font-semibold cursor-not-allowed"
                >
                  {car.status === 'sold' ? 'Vehicle Sold' : 'Vehicle Reserved'}
                </button>
              )}

              {car.status !== 'sold' && (
                <Link
                  to={`/test-drive?car=${car.slug}`}
                  className="w-full h-11 rounded-xl border border-[#C9A24B] text-[#C9A24B] text-sm font-semibold hover:bg-[#C9A24B]/10 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">event_available</span>
                  <span>{t('detail.bookDrive')}</span>
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={whatsappUrl(
                    siteSettings.whatsapp_number,
                    `Assalam-o-Alaikum, I am interested in ${car.title} (${window.location.href})`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-[#3DBE7A] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">chat</span>
                  <span>{t('detail.whatsapp')}</span>
                </a>
                <a
                  href={`tel:${(siteSettings.contact_phone || '+923008459200').replace(/\s+/g, '')}`}
                  className="h-11 rounded-xl bg-[#141416] border border-[#2A2A2E] text-[#F5F2EA] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-lg text-[#C9A24B]" aria-hidden="true">call</span>
                  <span>{t('detail.call')}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Quick Inquiry Form */}
          <form
            id="quick-inquiry"
            onSubmit={handleInquiry}
            className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-3"
          >
            <h2 className="font-serif text-xl font-semibold text-[#F5F2EA]">{t('detail.quickInquiry')}</h2>
            {inqSent && (
              <div className="p-3 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-xs text-[#3DBE7A]">
                Thank you! Our concierge will contact you shortly.
              </div>
            )}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={inqHp}
              onChange={(e) => setInqHp(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />
            <div>
              <label htmlFor="qi-name" className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
              <input
                id="qi-name"
                type="text"
                required
                value={inqName}
                onChange={(e) => setInqName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label htmlFor="qi-phone" className="block text-xs text-[#9A978F] mb-1">Phone (+92) *</label>
              <input
                id="qi-phone"
                type="tel"
                required
                value={inqPhone}
                onChange={(e) => setInqPhone(e.target.value)}
                dir="ltr"
                className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <div>
              <label htmlFor="qi-msg" className="block text-xs text-[#9A978F] mb-1">Message</label>
              <textarea
                id="qi-msg"
                rows={3}
                value={inqMessage}
                onChange={(e) => setInqMessage(e.target.value)}
                placeholder={`Ask about ${car.brand} ${car.model}...`}
                className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>
            <button
              type="submit"
              disabled={inqSubmitting}
              className="w-full h-11 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
            >
              {inqSubmitting ? 'Sending...' : t('detail.sendInquiry')}
            </button>
          </form>
        </aside>
      </div>

      {/* Similar Vehicles */}
      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl font-bold text-[#F5F2EA] mb-6">{t('detail.similar')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similar.map((s) => <CarCard key={s.id} car={s} />)}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentCars.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-2xl font-bold text-[#F5F2EA] mb-6">{t('detail.recentlyViewed')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentCars.map((r) => <CarCard key={r.id} car={r} />)}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox */}
      <Modal open={fullscreenOpen} onClose={() => setFullscreenOpen(false)} title={car.title} maxWidthClass="max-w-4xl">
        {activeImg && (
          <img src={activeImg} alt={car.title} className="w-full rounded-xl object-contain max-h-[70vh]" />
        )}
      </Modal>
    </div>
  );
}
