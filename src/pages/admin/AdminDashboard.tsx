import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { adminService } from '../../services/api';
import { formatDate, formatPKR } from '../../lib/format';
import type { AdminDashboardStats, Car, Inquiry, TestDrive, TokenPayment } from '../../types/database';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    stats: AdminDashboardStats;
    topViewedCars: Car[];
    recentInquiries: Inquiry[];
    upcomingDrives: TestDrive[];
    latestPayments: TokenPayment[];
  } | null>(null);

  useEffect(() => {
    document.title = 'Admin Dashboard — Elite Motors';
    if (!token) return;
    setLoading(true);
    adminService
      .getDashboard(token)
      .then(setData)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return <div className="text-sm text-[#9A978F]">Loading dashboard metrics...</div>;
  }

  if (error || !data) {
    return <div className="p-4 rounded-xl bg-[#E5534B]/15 border border-[#E5534B]/40 text-sm">{error}</div>;
  }

  const { stats, topViewedCars, recentInquiries, upcomingDrives, latestPayments } = data;

  const statCards = [
    { label: 'Total Cars', val: stats.total_cars, to: '/admin/cars', color: 'text-[#F5F2EA]' },
    { label: 'Available', val: stats.available, to: '/admin/cars', color: 'text-[#3DBE7A]' },
    { label: 'Sold', val: stats.sold, to: '/admin/cars', color: 'text-[#C9A24B]' },
    { label: 'New Inquiries', val: stats.new_inquiries, to: '/admin/inquiries', color: 'text-[#E0A93B]' },
    { label: 'Pending Drives', val: stats.pending_drives, to: '/admin/test-drives', color: 'text-[#C9A24B]' },
    { label: 'Pending Tokens', val: stats.pending_tokens, to: '/admin/token-payments', color: 'text-[#E0A93B]' },
  ];

  // Chart 1: Inquiries 30d SVG Line
  const maxInq = Math.max(4, ...stats.inquiries_30d.map((d) => d.count));
  const linePoints = stats.inquiries_30d
    .map((pt, idx) => {
      const x = (idx / Math.max(1, stats.inquiries_30d.length - 1)) * 280 + 10;
      const y = 90 - (pt.count / maxInq) * 70;
      return `${x},${y}`;
    })
    .join(' ');

  // Chart 2: Cars by Body Type Donut
  const totalBodyCount = Math.max(
    1,
    stats.cars_by_body_type.reduce((sum, b) => sum + b.count, 0)
  );
  const donutColors = ['#C9A24B', '#3DBE7A', '#E0A93B', '#9A978F', '#E5534B'];
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  let offsetAccum = 0;

  // Chart 3: Top Viewed Cars Max
  const maxViews = Math.max(1, ...topViewedCars.map((c) => c.view_count));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/cars/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A]"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">add_circle</span>
            <span>Add New Car</span>
          </Link>
          <Link
            to="/admin/inquiries"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2A2A2E] bg-[#141416] text-xs font-semibold text-[#F5F2EA] hover:border-[#C9A24B]"
          >
            <span>View Inquiries</span>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="p-4 rounded-2xl bg-[#141416] border border-[#2A2A2E] hover:border-[#C9A24B] transition-colors"
          >
            <div className="text-xs text-[#9A978F] mb-1">{s.label}</div>
            <div className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.val}</div>
          </Link>
        ))}
      </div>

      {/* 3 Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Inquiries Trend */}
        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
          <h2 className="font-serif text-base font-semibold text-[#F5F2EA] mb-4">Inquiries (Recent Trend)</h2>
          <svg viewBox="0 0 300 105" className="w-full h-36" aria-label="Inquiries trend chart">
            <line x1="10" y1="90" x2="290" y2="90" stroke="#2A2A2E" strokeWidth="1" />
            <polyline fill="none" stroke="#C9A24B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={linePoints} />
            {stats.inquiries_30d.map((pt, idx) => {
              const x = (idx / Math.max(1, stats.inquiries_30d.length - 1)) * 280 + 10;
              const y = 90 - (pt.count / maxInq) * 70;
              return <circle key={pt.date} cx={x} cy={y} r="3" fill="#E6C77A" />;
            })}
          </svg>
        </div>

        {/* Chart 2: Cars by Body Type Donut */}
        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
          <h2 className="font-serif text-base font-semibold text-[#F5F2EA] mb-4">Cars by Body Type</h2>
          <div className="flex items-center gap-5">
            <svg viewBox="0 0 110 110" className="w-28 h-28 -rotate-90 shrink-0" aria-label="Body type donut chart">
              {stats.cars_by_body_type.map((seg, i) => {
                const segLen = (seg.count / totalBodyCount) * circ;
                const dashOffset = -offsetAccum;
                offsetAccum += segLen;
                return (
                  <circle
                    key={seg.body_type}
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    stroke={donutColors[i % donutColors.length]}
                    strokeWidth="14"
                    strokeDasharray={`${segLen} ${circ}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
            </svg>
            <div className="space-y-1.5 text-xs flex-1">
              {stats.cars_by_body_type.map((seg, i) => (
                <div key={seg.body_type} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 capitalize text-[#F5F2EA]">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: donutColors[i % donutColors.length] }} />
                    {seg.body_type}
                  </span>
                  <span className="font-semibold tabular-nums text-[#9A978F]">{seg.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 3: Top Viewed Cars */}
        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
          <h2 className="font-serif text-base font-semibold text-[#F5F2EA] mb-4">Top Viewed Cars</h2>
          <div className="space-y-3">
            {topViewedCars.map((car) => {
              const pct = Math.round((car.view_count / maxViews) * 100);
              return (
                <div key={car.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#F5F2EA] truncate pe-2">{car.brand} {car.model}</span>
                    <span className="tabular-nums text-[#C9A24B] font-semibold">{car.view_count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1A1A1D] overflow-hidden">
                    <div className="h-full bg-[#C9A24B] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold">Recent Inquiries</h2>
            <Link to="/admin/inquiries" className="text-xs text-[#C9A24B] hover:underline">All</Link>
          </div>
          {recentInquiries.map((inq) => (
            <div key={inq.id} className="p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs space-y-1">
              <div className="flex justify-between font-semibold">
                <span>{inq.name}</span>
                <span className="uppercase text-[#C9A24B]">{inq.status}</span>
              </div>
              <div className="text-[#9A978F] truncate">{inq.car_title || inq.message}</div>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold">Upcoming Test Drives</h2>
            <Link to="/admin/test-drives" className="text-xs text-[#C9A24B] hover:underline">All</Link>
          </div>
          {upcomingDrives.map((td) => (
            <div key={td.id} className="p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs space-y-1">
              <div className="flex justify-between font-semibold">
                <span>{td.full_name}</span>
                <span className="uppercase text-[#E0A93B]">{td.status}</span>
              </div>
              <div className="text-[#9A978F]">{td.preferred_date} · {td.time_slot}</div>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold">Latest Token Payments</h2>
            <Link to="/admin/token-payments" className="text-xs text-[#C9A24B] hover:underline">All</Link>
          </div>
          {latestPayments.map((tp) => (
            <div key={tp.id} className="p-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs space-y-1">
              <div className="flex justify-between font-semibold">
                <span>{tp.booking_ref} · {tp.full_name}</span>
                <span className="uppercase text-[#3DBE7A]">{tp.status}</span>
              </div>
              <div className="text-[#9A978F] tabular-nums">{formatPKR(tp.amount_pkr)} · {formatDate(tp.created_at)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
