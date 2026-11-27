import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/api';
import { formatPKR } from '../../lib/format';
import { Modal } from '../../components/ui/Modal';
import type { Car } from '../../types/database';

export default function AdminCarsManagement() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Car | null>(null);

  const loadCars = () => {
    if (!token) return;
    setLoading(true);
    adminService
      .getCars(token)
      .then((res) => setCars(res.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = 'Manage Cars — Elite Motors Admin';
    loadCars();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const filtered = useMemo(() => {
    return cars.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (conditionFilter && c.condition !== conditionFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!`${c.title} ${c.brand} ${c.model} ${c.city}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [cars, search, statusFilter, conditionFilter]);

  const toggleFeatured = async (car: Car) => {
    if (!token) return;
    await adminService.updateCar(token, car.id, { is_featured: !car.is_featured });
    showToast(car.is_featured ? 'Removed from Featured' : 'Marked as Featured', 'success');
    loadCars();
  };

  const handleBulk = async (action: 'mark_sold' | 'feature') => {
    if (!token || selectedIds.length === 0) return;
    await adminService.bulkCars(token, selectedIds, action);
    setSelectedIds([]);
    showToast('Bulk action applied.', 'success');
    loadCars();
  };

  const handleDelete = async () => {
    if (!token || !deleteTarget) return;
    await adminService.deleteCar(token, deleteTarget.id);
    setDeleteTarget(null);
    showToast('Vehicle deleted.', 'info');
    loadCars();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, model, city..."
            className="h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA] w-64"
          />
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          >
            <option value="">All Conditions</option>
            <option value="new">New</option>
            <option value="used">Used</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
          </select>
        </div>

        <Link
          to="/admin/cars/new"
          className="px-4 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A]"
        >
          + Add New Car
        </Link>
      </div>

      {selectedIds.length > 0 && (
        <div className="p-3 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/40 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-[#E6C77A]">{selectedIds.length} selected</span>
          <button
            type="button"
            onClick={() => handleBulk('mark_sold')}
            className="px-3 py-1.5 rounded-lg bg-[#E5534B] text-[#0B0B0C] font-semibold"
          >
            Mark as Sold
          </button>
          <button
            type="button"
            onClick={() => handleBulk('feature')}
            className="px-3 py-1.5 rounded-lg bg-[#C9A24B] text-[#0B0B0C] font-semibold"
          >
            Feature Selected
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm text-left">
          <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
            <tr>
              <th className="p-4 w-10">
                <input
                  type="checkbox"
                  aria-label="Select all vehicles"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((c) => c.id) : [])
                  }
                />
              </th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Price</th>
              <th className="p-4">Condition</th>
              <th className="p-4">Status</th>
              <th className="p-4">Featured</th>
              <th className="p-4">Views</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2E]">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-6 text-center text-[#9A978F]">Loading vehicles...</td>
              </tr>
            ) : (
              filtered.map((car) => (
                <tr key={car.id} className="hover:bg-[#1A1A1D]/50">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      aria-label={`Select ${car.title}`}
                      checked={selectedIds.includes(car.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, car.id] : prev.filter((id) => id !== car.id)
                        )
                      }
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={car.car_images?.[0]?.url}
                        alt={car.title}
                        className="w-14 h-10 rounded-lg object-cover bg-[#0B0B0C] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F5F2EA] truncate max-w-[240px]">{car.title}</div>
                        <div className="text-xs text-[#9A978F]">
                          {car.year} · {car.city} {!car.is_published && '· DRAFT'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-semibold text-[#C9A24B] tabular-nums">{formatPKR(car.price_pkr)}</td>
                  <td className="p-4 capitalize">{car.condition}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                        car.status === 'sold'
                          ? 'bg-[#E5534B]/20 text-[#E5534B]'
                          : car.status === 'reserved'
                            ? 'bg-[#E0A93B]/20 text-[#E0A93B]'
                            : 'bg-[#3DBE7A]/20 text-[#3DBE7A]'
                      }`}
                    >
                      {car.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleFeatured(car)}
                      aria-label={`Toggle featured for ${car.title}`}
                      className={`material-symbols-outlined text-xl ${
                        car.is_featured ? 'text-[#C9A24B]' : 'text-[#9A978F]'
                      }`}
                    >
                      star
                    </button>
                  </td>
                  <td className="p-4 tabular-nums text-[#9A978F]">{car.view_count}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/cars/${car.id}/edit`}
                        className="px-3 py-1.5 rounded-lg border border-[#2A2A2E] text-xs font-semibold hover:border-[#C9A24B]"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(car)}
                        className="px-3 py-1.5 rounded-lg border border-[#E5534B]/40 text-xs font-semibold text-[#E5534B]"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Vehicle?">
        <p className="text-sm text-[#9A978F] mb-6">
          Permanently delete <strong className="text-[#F5F2EA]">{deleteTarget?.title}</strong>?
        </p>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-sm">
            Cancel
          </button>
          <button type="button" onClick={handleDelete} className="px-4 py-2 rounded-xl bg-[#E5534B] text-[#0B0B0C] text-sm font-semibold">
            Delete Vehicle
          </button>
        </div>
      </Modal>
    </div>
  );
}
