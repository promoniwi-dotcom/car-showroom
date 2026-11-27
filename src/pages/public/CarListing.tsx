import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { carsService } from '../../services/api';
import { CAR_BRANDS, PAKISTAN_CITIES, BUDGET_PRESETS_PKR } from '../../config/constants';
import { CarCard } from '../../components/cars/CarCard';
import { CarCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { Drawer } from '../../components/ui/Drawer';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import type { Car } from '../../types/database';

export default function CarListing() {
  const { t, i18n } = useTranslation();
  const { siteSettings } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [cars, setCars] = useState<Car[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const filters = useMemo(
    () => ({
      condition: searchParams.get('condition') || '',
      brand: searchParams.get('brand') || '',
      model: searchParams.get('model') || '',
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      yearFrom: searchParams.get('yearFrom') ? Number(searchParams.get('yearFrom')) : undefined,
      yearTo: searchParams.get('yearTo') ? Number(searchParams.get('yearTo')) : undefined,
      fuel: searchParams.get('fuel') || '',
      transmission: searchParams.get('transmission') || '',
      city: searchParams.get('city') || '',
      bodyType: searchParams.get('bodyType') || '',
      q: searchParams.get('q') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page')) || 1,
    }),
    [searchParams]
  );

  useEffect(() => {
    document.title = `Cars Inventory — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  const fetchCars = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await carsService.list({ ...filters, limit: 9 });
      setCars(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const updateParam = (key: string, value: string | number | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (value === undefined || value === '' || value === 0) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchParams(new URLSearchParams());
  };

  const filterFormContent = (
    <div className="space-y-4">
      <div>
        <label htmlFor="f-search" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          Search Keyword
        </label>
        <input
          id="f-search"
          type="search"
          value={filters.q}
          onChange={(e) => updateParam('q', e.target.value)}
          placeholder="Corolla, Civic, Fortuner..."
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        />
      </div>

      <div>
        <label htmlFor="f-condition" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          {t('hero.condition')}
        </label>
        <select
          id="f-condition"
          value={filters.condition}
          onChange={(e) => updateParam('condition', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">{t('hero.allConditions')}</option>
          <option value="new">{t('hero.new')}</option>
          <option value="used">{t('hero.used')}</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-brand" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          {t('hero.brand')}
        </label>
        <select
          id="f-brand"
          value={filters.brand}
          onChange={(e) => updateParam('brand', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">{t('hero.allBrands')}</option>
          {CAR_BRANDS.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-body" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          Body Type
        </label>
        <select
          id="f-body"
          value={filters.bodyType}
          onChange={(e) => updateParam('bodyType', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">All Body Types</option>
          <option value="sedan">Sedan</option>
          <option value="suv">SUV</option>
          <option value="crossover">Crossover</option>
          <option value="hatchback">Hatchback</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-budget" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          {t('hero.budget')}
        </label>
        <select
          id="f-budget"
          value={filters.maxPrice || ''}
          onChange={(e) => updateParam('maxPrice', e.target.value ? Number(e.target.value) : undefined)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          {BUDGET_PRESETS_PKR.map((p) => (
            <option key={p.value} value={p.value || ''}>
              {lang === 'ur' ? p.labelUr : p.labelEn}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="f-yfrom" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
            Year From
          </label>
          <input
            id="f-yfrom"
            type="number"
            min={2010}
            max={2026}
            value={filters.yearFrom || ''}
            onChange={(e) => updateParam('yearFrom', e.target.value ? Number(e.target.value) : undefined)}
            placeholder="2018"
            className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          />
        </div>
        <div>
          <label htmlFor="f-yto" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
            Year To
          </label>
          <input
            id="f-yto"
            type="number"
            min={2010}
            max={2026}
            value={filters.yearTo || ''}
            onChange={(e) => updateParam('yearTo', e.target.value ? Number(e.target.value) : undefined)}
            placeholder="2026"
            className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="f-fuel" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          Fuel Type
        </label>
        <select
          id="f-fuel"
          value={filters.fuel}
          onChange={(e) => updateParam('fuel', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">All Fuel Types</option>
          <option value="petrol">Petrol</option>
          <option value="hybrid">Hybrid</option>
          <option value="electric">Electric</option>
          <option value="diesel">Diesel</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-trans" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          Transmission
        </label>
        <select
          id="f-trans"
          value={filters.transmission}
          onChange={(e) => updateParam('transmission', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">All Transmissions</option>
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-city" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
          City
        </label>
        <select
          id="f-city"
          value={filters.city}
          onChange={(e) => updateParam('city', e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        >
          <option value="">All Cities</option>
          {PAKISTAN_CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={clearAll}
        className="w-full py-2.5 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#9A978F] hover:text-[#F5F2EA] hover:border-[#C9A24B]"
      >
        {t('cars.clearAll')}
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">{t('cars.title')}</h1>
          <p className="text-sm text-[#9A978F] mt-1 tabular-nums">
            {t('cars.showingCount', { count: total })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm font-medium text-[#F5F2EA]"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">tune</span>
            <span>{t('cars.filters')}</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-[#9A978F] hidden sm:inline">
              {t('cars.sortBy')}
            </label>
            <select
              id="sort-select"
              value={filters.sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            >
              <option value="newest">{t('cars.sortNewest')}</option>
              <option value="price_asc">{t('cars.sortPriceAsc')}</option>
              <option value="price_desc">{t('cars.sortPriceDesc')}</option>
              <option value="mileage_asc">{t('cars.sortMileageAsc')}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] sticky top-24">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">{t('cars.filters')}</h2>
          </div>
          {filterFormContent}
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          {error ? (
            <EmptyState
              icon="error"
              title="Could not load inventory"
              description={error}
              action={
                <button
                  type="button"
                  onClick={fetchCars}
                  className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold"
                >
                  Retry
                </button>
              }
            />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => <CarCardSkeleton key={i} />)}
            </div>
          ) : cars.length === 0 ? (
            <EmptyState
              icon="directions_car"
              title={t('cars.noMatch')}
              description={t('cars.noMatchDesc')}
              action={
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold"
                >
                  {t('cars.resetFilters')}
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {cars.map((car) => <CarCard key={car.id} car={car} />)}
              </div>
              <Pagination
                page={filters.page}
                totalPages={totalPages}
                onPageChange={(nextPage) => updateParam('page', nextPage)}
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Sheet */}
      <Drawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title={t('cars.filters')}
        side="bottom"
      >
        {filterFormContent}
      </Drawer>
    </div>
  );
}
