import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { carsService } from '../../services/api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { BODY_TYPE_TILES, BUDGET_PRESETS_PKR, CAR_BRANDS } from '../../config/constants';
import { IMG_HERO_BANNER } from '../../config/images';
import { CarCard } from '../../components/cars/CarCard';
import { CarCardSkeleton } from '../../components/ui/Skeleton';
import type { Car } from '../../types/database';

export default function Home() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { siteSettings, testimonials } = useSiteSettings();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const [featuredCars, setFeaturedCars] = useState<Car[]>([]);
  const [latestCars, setLatestCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);

  const [condition, setCondition] = useState('');
  const [brand, setBrand] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    document.title = siteSettings.seo_title || `${siteSettings.showroom_name} — Luxury Car Showroom`;
  }, [siteSettings.seo_title, siteSettings.showroom_name]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      carsService.list({ featured: true, limit: 6 }),
      carsService.list({ sort: 'newest', limit: 3 }),
    ])
      .then(([featRes, latRes]) => {
        if (!active) return;
        setFeaturedCars(featRes.items);
        setLatestCars(latRes.items);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (condition) sp.set('condition', condition);
    if (brand) sp.set('brand', brand);
    if (maxPrice && Number(maxPrice) > 0) sp.set('maxPrice', maxPrice);
    navigate(`/cars${sp.toString() ? `?${sp.toString()}` : ''}`);
  };

  const whyItems = [
    { icon: 'verified', title: t('home.why1Title'), desc: t('home.why1Desc') },
    { icon: 'description', title: t('home.why2Title'), desc: t('home.why2Desc') },
    { icon: 'shield', title: t('home.why3Title'), desc: t('home.why3Desc') },
    { icon: 'account_balance', title: t('home.why4Title'), desc: t('home.why4Desc') },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#2A2A2E] bg-[#0B0B0C]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C9A24B] mb-3">
              {t('hero.kicker')}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F5F2EA] leading-tight mb-4 [text-wrap:balance]">
              {t('hero.title')}
            </h1>
            <p className="text-base text-[#9A978F] leading-relaxed mb-8 max-w-xl">
              {t('hero.subtitle')}
            </p>

            {/* Hero Search Form */}
            <form
              onSubmit={handleHeroSearch}
              className="p-4 rounded-2xl bg-[#141416] border border-[#2A2A2E] grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <div>
                <label htmlFor="hero-condition" className="block text-[11px] font-semibold text-[#9A978F] mb-1">
                  {t('hero.condition')}
                </label>
                <select
                  id="hero-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                >
                  <option value="">{t('hero.allConditions')}</option>
                  <option value="new">{t('hero.new')}</option>
                  <option value="used">{t('hero.used')}</option>
                </select>
              </div>

              <div>
                <label htmlFor="hero-brand" className="block text-[11px] font-semibold text-[#9A978F] mb-1">
                  {t('hero.brand')}
                </label>
                <select
                  id="hero-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                >
                  <option value="">{t('hero.allBrands')}</option>
                  {CAR_BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hero-budget" className="block text-[11px] font-semibold text-[#9A978F] mb-1">
                  {t('hero.budget')}
                </label>
                <select
                  id="hero-budget"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                >
                  {BUDGET_PRESETS_PKR.map((p) => (
                    <option key={p.value} value={p.value || ''}>
                      {lang === 'ur' ? p.labelUr : p.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="sm:col-span-3 h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] transition-colors gold-glow flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-xl" aria-hidden="true">search</span>
                <span>{t('hero.searchBtn')}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 flex items-stretch">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#2A2A2E] bg-[#141416] min-h-[260px]">
              <img
                src={IMG_HERO_BANNER}
                alt={`${siteSettings.showroom_name} Flagship Showroom`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#C9A24B]">{siteSettings.tagline}</div>
                  <div className="text-sm text-[#F5F2EA]">{siteSettings.address}</div>
                </div>
                <Link
                  to="/cars"
                  className="px-3.5 py-2 rounded-xl bg-[#141416]/90 border border-[#C9A24B]/50 text-xs font-semibold text-[#E6C77A] hover:bg-[#C9A24B] hover:text-[#0B0B0C] transition-colors whitespace-nowrap shrink-0"
                >
                  {t('hero.viewAll')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Collection */}
      {(loading || featuredCars.length > 0) && (
      <section className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-2">
              {t('home.featuredTitle')}
            </h2>
            <p className="text-sm text-[#9A978F] max-w-2xl">{t('home.featuredSubtitle')}</p>
          </div>
          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C9A24B] hover:text-[#E6C77A] whitespace-nowrap shrink-0"
          >
            <span>{t('hero.viewAll')}</span>
            <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <CarCardSkeleton key={i} />)
            : featuredCars.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      </section>
      )}

      {/* Browse by Body Type */}
      <section className="bg-[#141416] border-y border-[#2A2A2E]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-14">
          <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-6">
            {t('home.bodyTypeTitle')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {BODY_TYPE_TILES.map((tile) => (
              <Link
                key={tile.value}
                to={`/cars?${tile.queryKey}=${tile.value}`}
                className="p-5 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] hover:border-[#C9A24B] transition-colors flex flex-col justify-between group"
              >
                <span className="material-symbols-outlined text-3xl text-[#C9A24B] mb-4" aria-hidden="true">
                  {tile.value === 'electric' ? 'bolt' : 'directions_car'}
                </span>
                <div>
                  <div className="font-serif text-lg font-semibold text-[#F5F2EA] group-hover:text-[#E6C77A]">
                    {lang === 'ur' ? tile.labelUr : tile.labelEn}
                  </div>
                  <div className="text-xs text-[#9A978F] mt-0.5">{tile.subtitleEn}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-8">
          {t('home.whyTitle')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {whyItems.map((item) => (
            <div key={item.icon} className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
              <div className="w-11 h-11 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#C9A24B] mb-4">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">{item.icon}</span>
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#F5F2EA] mb-2">{item.title}</h3>
              <p className="text-sm text-[#9A978F] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest Arrivals */}
      {(loading || latestCars.length > 0) ? (
        <section className="max-w-7xl mx-auto px-4 md:px-6 pb-12 md:pb-16">
          <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-8">
            {t('home.latestTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <CarCardSkeleton key={i} />)
              : latestCars.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
        </section>
      ) : (
        <section className="max-w-7xl mx-auto px-4 md:px-6 pb-12 md:pb-16">
          <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-center space-y-3">
            <h2 className="font-serif text-xl md:text-2xl font-bold text-[#F5F2EA]">
              {lang === 'ur' ? 'گاڑیوں کی فہرست جلد اپ ڈیٹ ہوگی' : 'Our vehicle inventory is being updated'}
            </h2>
            <p className="text-sm text-[#9A978F]">
              {lang === 'ur'
                ? 'موجودہ دستیاب گاڑیوں کے بارے میں معلومات کے لیے ہم سے رابطہ کریں۔'
                : 'Contact our showroom for information about currently available vehicles.'}
            </p>
            <Link to="/contact" className="inline-flex px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              {lang === 'ur' ? 'رابطہ کریں' : 'Contact the showroom'}
            </Link>
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-[#141416] border-y border-[#2A2A2E]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-8">
              {t('home.testimonialsTitle')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((item) => (
                <article key={item.id} className="p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] flex flex-col">
                  <div className="flex items-center gap-1 text-[#C9A24B] mb-3" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <span key={idx} className="material-symbols-outlined text-base" aria-hidden="true">star</span>
                    ))}
                  </div>
                  <p className="text-sm text-[#F5F2EA] leading-relaxed flex-1 mb-4">“{item.body}”</p>
                  <div className="pt-3 border-t border-[#2A2A2E]">
                    <div className="text-sm font-semibold text-[#F5F2EA]">{item.customer_name}</div>
                    {item.car_label && <div className="text-xs text-[#9A978F]">{item.car_label}</div>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sell Your Car CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-12 md:pt-16">
        <div className="p-8 md:p-12 rounded-2xl bg-[#1A1A1D] border border-[#C9A24B]/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-2">
              {t('home.sellBannerTitle')}
            </h2>
            <p className="text-sm md:text-base text-[#9A978F]">{t('home.sellBannerDesc')}</p>
          </div>
          <Link
            to="/sell-your-car"
            className="px-6 py-3.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] transition-colors gold-glow whitespace-nowrap shrink-0"
          >
            {t('home.sellBannerBtn')}
          </Link>
        </div>
      </section>
    </div>
  );
}
