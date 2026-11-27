import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { carsService } from '../../services/api';
import { useWishlist } from '../../hooks/useWishlist';
import { useToast } from '../../hooks/useToast';
import { CarCard } from '../../components/cars/CarCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import type { Car } from '../../types/database';

export default function Wishlist() {
  const [searchParams] = useSearchParams();
  const { slugs, clearWishlist } = useWishlist();
  const { showToast } = useToast();

  const [savedCars, setSavedCars] = useState<Car[]>([]);
  const [recommended, setRecommended] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const sharedIds = searchParams.get('ids');
  const activeSlugs = sharedIds ? sharedIds.split(',').filter(Boolean) : slugs;

  useEffect(() => {
    document.title = 'Wishlist — Elite Motors';
    setLoading(true);
    Promise.all([
      activeSlugs.length > 0 ? carsService.list({ slugs: activeSlugs, limit: 24 }) : Promise.resolve({ items: [] }),
      carsService.list({ featured: true, limit: 3 }),
    ])
      .then(([savedRes, recRes]) => {
        setSavedCars(savedRes.items);
        setRecommended(recRes.items.filter((c) => !activeSlugs.includes(c.slug)));
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugs.join(','), sharedIds]);

  const handleShareWishlist = async () => {
    const shareUrl = `${window.location.origin}/wishlist?ids=${activeSlugs.join(',')}`;
    await navigator.clipboard.writeText(shareUrl).catch(() => {});
    showToast('Shareable wishlist link copied!', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">Saved Vehicles</h1>
          <p className="text-sm text-[#9A978F] mt-1">
            {sharedIds ? 'Viewing shared showroom shortlist' : 'Your personal shortlist stored in this browser.'}
          </p>
        </div>

        {activeSlugs.length > 0 && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleShareWishlist}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B]"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">share</span>
              <span>Share Wishlist</span>
            </button>
            {!sharedIds && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#E5534B]"
              >
                Clear All
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-sm text-[#9A978F]">Loading saved vehicles...</div>
      ) : savedCars.length === 0 ? (
        <EmptyState
          icon="favorite_border"
          title="No saved cars yet"
          description="Tap the heart icon on any vehicle in our showroom to keep track of your favorites."
          action={
            <Link to="/cars" className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
              Browse Cars
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedCars.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      )}

      {recommended.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl font-bold text-[#F5F2EA] mb-6">You May Also Like</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommended.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
        </section>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear Wishlist?">
        <p className="text-sm text-[#9A978F] mb-6">Remove all saved cars from your wishlist?</p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmClear(false)}
            className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              clearWishlist();
              setConfirmClear(false);
              showToast('Wishlist cleared.', 'info');
            }}
            className="px-4 py-2 rounded-xl bg-[#E5534B] text-[#0B0B0C] text-sm font-semibold"
          >
            Clear All
          </button>
        </div>
      </Modal>
    </div>
  );
}
