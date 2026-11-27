import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Car } from '../../types/database';
import { formatKm, formatPKR } from '../../lib/format';
import { useWishlist } from '../../hooks/useWishlist';
import { useCompare } from '../../hooks/useCompare';
import { useToast } from '../../hooks/useToast';

interface CarCardProps {
  car: Car;
}

export function CarCard({ car }: CarCardProps) {
  const { t } = useTranslation();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isCompared, toggleCompare } = useCompare();
  const { showToast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);

  const coverImage =
    car.car_images?.find((img) => img.is_cover)?.url ||
    car.car_images?.[0]?.url ||
    '';

  const saved = isWishlisted(car.slug);
  const compared = isCompared(car.slug);

  const statusConfig =
    car.status === 'sold'
      ? { label: t('cars.sold'), cls: 'bg-[#E5534B] text-[#0B0B0C]' }
      : car.status === 'reserved'
        ? { label: t('cars.reserved'), cls: 'bg-[#E0A93B] text-[#0B0B0C]' }
        : { label: t('cars.available'), cls: 'bg-[#0B0B0C]/85 backdrop-blur-md text-[#3DBE7A] border border-[#3DBE7A]/60' };

  return (
    <article className="group rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#C9A24B]/50">
      <div className="relative aspect-[16/10] bg-[#141416] overflow-hidden">
        <Link to={`/cars/${car.slug}`} className="block w-full h-full">
          {coverImage && !imgFailed ? (
            <img
              src={coverImage}
              alt={car.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1A1D] to-[#0B0B0C] p-4 text-center">
              <span className="material-symbols-outlined text-4xl text-[#C9A24B] mb-2" aria-hidden="true">
                directions_car
              </span>
              <span className="text-xs text-[#9A978F]">{car.title}</span>
            </div>
          )}
        </Link>

        {/* Top scrim & subtle single status label */}
        <div className="absolute top-3 start-3 flex items-center gap-2 pointer-events-none">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${statusConfig.cls}`}>
            {statusConfig.label}
          </span>
          {car.is_featured && car.status === 'available' && (
            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#C9A24B] text-[#0B0B0C]">
              {t('cars.featured')}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            const added = toggleWishlist(car.slug);
            showToast(added ? `Saved ${car.brand} ${car.model} to Wishlist` : `Removed from Wishlist`, 'info');
          }}
          aria-label={saved ? `Remove ${car.title} from wishlist` : `Save ${car.title} to wishlist`}
          className={`absolute top-3 end-3 w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors ${
            saved
              ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
              : 'bg-[#0B0B0C]/70 text-[#F5F2EA] border-[#2A2A2E] hover:border-[#C9A24B]'
          }`}
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">
            {saved ? 'favorite' : 'favorite_border'}
          </span>
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="text-xs text-[#9A978F] mb-1.5 flex items-center gap-1.5">
          <span>{car.condition === 'new' ? t('cars.brandNew') : car.is_certified ? t('cars.certified') : t('hero.used')}</span>
          <span aria-hidden="true">·</span>
          <span>{car.city}</span>
          {car.inspection_score && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#C9A24B] font-medium">{car.inspection_score}/10</span>
            </>
          )}
        </div>

        <Link
          to={`/cars/${car.slug}`}
          className="font-serif text-lg font-semibold text-[#F5F2EA] hover:text-[#E6C77A] transition-colors line-clamp-2 mb-2"
        >
          {car.title}
        </Link>

        <div className="text-xl font-bold text-[#C9A24B] tabular-nums mb-3" dir="ltr">
          {formatPKR(car.price_pkr)}
        </div>

        <div className="text-xs text-[#9A978F] flex flex-wrap items-center gap-x-2 gap-y-1 pb-4 border-b border-[#2A2A2E] tabular-nums">
          <span>{car.year}</span>
          <span aria-hidden="true">·</span>
          <span>{formatKm(car.mileage_km)}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{car.fuel_type}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{car.transmission}</span>
        </div>

        <div className="pt-4 mt-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              const res = toggleCompare(car.slug);
              if (res.limitReached) {
                showToast('You can compare up to 3 cars', 'error');
              } else {
                showToast(
                  res.added ? `Added ${car.model} to Compare` : `Removed ${car.model} from Compare`,
                  'info'
                );
              }
            }}
            aria-label={compared ? `Remove ${car.title} from compare` : `Add ${car.title} to compare`}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              compared
                ? 'border-[#C9A24B] bg-[#C9A24B]/15 text-[#E6C77A]'
                : 'border-[#2A2A2E] bg-[#141416] text-[#9A978F] hover:text-[#F5F2EA] hover:border-[#C9A24B]/50'
            }`}
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              {compared ? 'check_box' : 'compare_arrows'}
            </span>
            <span>{t('cars.compare')}</span>
          </button>

          <Link
            to={`/cars/${car.slug}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#C9A24B] text-[#0B0B0C] hover:bg-[#E6C77A] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t('cars.viewDetails')}</span>
            <span className="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
