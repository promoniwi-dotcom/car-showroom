import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { carsService, inquiriesService } from '../../services/api';
import { useCompare } from '../../hooks/useCompare';
import { useToast } from '../../hooks/useToast';
import { formatKm, formatPKR, isValidPakistaniPhone, normalizePakistaniPhone } from '../../lib/format';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import type { Car } from '../../types/database';

export default function CompareCars() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slugs, removeCompare, setCompareSlugs, toggleCompare } = useCompare();
  const { showToast } = useToast();

  const [cars, setCars] = useState<Car[]>([]);
  const [allCars, setAllCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [inquiryCar, setInquiryCar] = useState<Car | null>(null);
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('+92');

  const queryParamSlugs = searchParams.get('cars');

  useEffect(() => {
    document.title = 'Compare Cars — Elite Motors';
    if (queryParamSlugs) {
      const list = queryParamSlugs.split(',').filter(Boolean).slice(0, 3);
      if (list.length > 0) setCompareSlugs(list);
    }
  }, [queryParamSlugs, setCompareSlugs]);

  useEffect(() => {
    setLoading(true);
    carsService
      .list({ limit: 50 })
      .then((res) => {
        setAllCars(res.items);
        const selected = slugs
          .map((s) => res.items.find((c) => c.slug === s))
          .filter((c): c is Car => Boolean(c));
        setCars(selected);
      })
      .finally(() => setLoading(false));
  }, [slugs]);

  const bestMetrics = useMemo(() => {
    if (cars.length < 2) return null;
    const minPrice = Math.min(...cars.map((c) => c.price_pkr));
    const minMileage = Math.min(...cars.map((c) => c.mileage_km));
    const maxScore = Math.max(...cars.map((c) => c.inspection_score || 0));
    return { minPrice, minMileage, maxScore };
  }, [cars]);

  const handleQuickInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryCar) return;
    const phone = normalizePakistaniPhone(inqPhone);
    if (!inqName.trim() || !isValidPakistaniPhone(phone)) {
      showToast('Enter valid name and Pakistani phone (+923XXXXXXXXX).', 'error');
      return;
    }
    try {
      await inquiriesService.submit({
        p_car_id: inquiryCar.id,
        p_name: inqName.trim(),
        p_phone: phone,
        p_subject: 'car_availability_pricing',
        p_message: `Compare inquiry for ${inquiryCar.title}`,
      });
      showToast('Inquiry submitted!', 'success');
      setInquiryCar(null);
      setInqName('');
      setInqPhone('+92');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to send inquiry.', 'error');
    }
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-[#9A978F]">Loading comparison...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#F5F2EA]">Compare Vehicles</h1>
          <p className="text-sm text-[#9A978F] mt-1">Side-by-side comparison of up to 3 showroom cars.</p>
        </div>
        {cars.length < 3 && (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A]"
          >
            Add Another Car
          </button>
        )}
      </div>

      {cars.length < 2 ? (
        <EmptyState
          icon="compare_arrows"
          title="Select at least 2 cars to compare"
          description="Add vehicles from the showroom inventory to compare pricing, mileage, inspection scores, and specifications."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold"
              >
                Pick Cars Now
              </button>
              <Link
                to="/cars"
                className="px-5 py-2.5 rounded-xl border border-[#2A2A2E] text-sm font-semibold text-[#F5F2EA]"
              >
                Browse Cars
              </Link>
            </div>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#2A2A2E] bg-[#141416]">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#2A2A2E]">
                <th className="p-4 w-48 text-xs font-semibold text-[#9A978F] align-top">Specification</th>
                {cars.map((c) => (
                  <th key={c.id} className="p-4 align-top">
                    <div className="space-y-3">
                      <img
                        src={c.car_images?.[0]?.url}
                        alt={c.title}
                        className="w-full h-36 object-cover rounded-xl bg-[#0B0B0C]"
                      />
                      <Link to={`/cars/${c.slug}`} className="block font-serif text-base font-semibold text-[#F5F2EA] hover:text-[#C9A24B]">
                        {c.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          removeCompare(c.slug);
                          setSearchParams(new URLSearchParams());
                        }}
                        className="text-xs text-[#E5534B] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-[#2A2A2E]">
              <tr>
                <td className="p-4 text-[#9A978F]">Price</td>
                {cars.map((c) => (
                  <td
                    key={c.id}
                    className={`p-4 font-bold tabular-nums ${
                      bestMetrics && c.price_pkr === bestMetrics.minPrice ? 'text-[#3DBE7A]' : 'text-[#C9A24B]'
                    }`}
                  >
                    {formatPKR(c.price_pkr)}
                    {bestMetrics && c.price_pkr === bestMetrics.minPrice && (
                      <span className="ms-2 text-[11px] font-medium">Best Value</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Condition</td>
                {cars.map((c) => (
                  <td key={c.id} className="p-4 capitalize text-[#F5F2EA]">
                    {c.condition === 'new' ? 'Brand New' : c.is_certified ? 'Certified Used' : 'Used'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Year</td>
                {cars.map((c) => <td key={c.id} className="p-4 tabular-nums">{c.year}</td>)}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Mileage</td>
                {cars.map((c) => (
                  <td
                    key={c.id}
                    className={`p-4 tabular-nums ${
                      bestMetrics && c.mileage_km === bestMetrics.minMileage ? 'text-[#3DBE7A] font-semibold' : ''
                    }`}
                  >
                    {formatKm(c.mileage_km)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Fuel / Engine</td>
                {cars.map((c) => (
                  <td key={c.id} className="p-4 capitalize">
                    {c.fuel_type} · {c.engine_detail || (c.engine_cc ? `${c.engine_cc} cc` : 'EV')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Transmission</td>
                {cars.map((c) => <td key={c.id} className="p-4">{c.transmission_detail || c.transmission}</td>)}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Inspection Score</td>
                {cars.map((c) => (
                  <td
                    key={c.id}
                    className={`p-4 tabular-nums font-semibold ${
                      bestMetrics && (c.inspection_score || 0) === bestMetrics.maxScore ? 'text-[#3DBE7A]' : 'text-[#F5F2EA]'
                    }`}
                  >
                    {c.inspection_score ? `${c.inspection_score} / 10` : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 text-[#9A978F]">Actions</td>
                {cars.map((c) => (
                  <td key={c.id} className="p-4">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setInquiryCar(c)}
                        className="px-3 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold"
                      >
                        Inquire
                      </button>
                      {c.status !== 'sold' && (
                        <Link
                          to={`/test-drive?car=${c.slug}`}
                          className="px-3 py-2 rounded-xl border border-[#C9A24B] text-[#C9A24B] text-xs font-semibold text-center"
                        >
                          Book Test Drive
                        </Link>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Inventory Picker Modal */}
      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Select a Vehicle to Compare">
        <div className="space-y-2.5">
          {allCars.map((c) => {
            const selected = slugs.includes(c.slug);
            return (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#F5F2EA] truncate">{c.title}</div>
                  <div className="text-xs text-[#C9A24B] tabular-nums">{formatPKR(c.price_pkr)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = toggleCompare(c.slug);
                    if (res.limitReached) showToast('Maximum 3 cars can be compared.', 'error');
                    else if (slugs.length + 1 >= 3) setPickerOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    selected ? 'bg-[#C9A24B] text-[#0B0B0C]' : 'border border-[#C9A24B] text-[#C9A24B]'
                  }`}
                >
                  {selected ? 'Selected' : 'Add'}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Quick Inquiry Modal */}
      <Modal open={Boolean(inquiryCar)} onClose={() => setInquiryCar(null)} title={`Inquire: ${inquiryCar?.title || ''}`}>
        <form onSubmit={handleQuickInquiry} className="space-y-4">
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={inqName}
              onChange={(e) => setInqName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Phone (+92) *</label>
            <input
              type="tel"
              required
              value={inqPhone}
              onChange={(e) => setInqPhone(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold">
            Submit Inquiry
          </button>
        </form>
      </Modal>
    </div>
  );
}
