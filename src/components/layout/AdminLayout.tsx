import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { applyDocumentLanguage } from '../../i18n';
import { Drawer } from '../ui/Drawer';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/cars', label: 'Cars', icon: 'directions_car', end: true },
  { to: '/admin/cars/new', label: 'Add Car', icon: 'add_circle', end: false },
  { to: '/admin/inquiries', label: 'Inquiries & Leads', icon: 'mail', end: false },
  { to: '/admin/test-drives', label: 'Test Drives', icon: 'event_available', end: false },
  { to: '/admin/token-payments', label: 'Token Payments', icon: 'payments', end: false },
  { to: '/admin/trade-ins', label: 'Trade-in Requests', icon: 'swap_horiz', end: false },
  { to: '/admin/chatbot', label: 'Chatbot', icon: 'smart_toy', end: false },
  { to: '/admin/settings', label: 'Site Settings', icon: 'settings', end: false },
];

export function AdminLayout() {
  const { email, logout } = useAuth();
  const { siteSettings } = useSiteSettings();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Admin panel is always LTR English
  useEffect(() => {
    applyDocumentLanguage('en', true);
    return () => {
      // Restore saved public language when leaving admin
    };
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const renderLinks = (onClickItem?: () => void) => (
    <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {ADMIN_NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onClickItem}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#C9A24B] text-[#0B0B0C] font-semibold'
                : 'text-[#9A978F] hover:text-[#F5F2EA] hover:bg-[#1A1A1D]'
            }`
          }
        >
          <span className="material-symbols-outlined text-xl" aria-hidden="true">{item.icon}</span>
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#E5534B] hover:bg-[#E5534B]/10 transition-colors mt-4"
      >
        <span className="material-symbols-outlined text-xl" aria-hidden="true">logout</span>
        <span>Logout</span>
      </button>
    </nav>
  );

  const currentNav = ADMIN_NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to))) || {
    label: 'Owner Admin',
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F2EA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#141416] border-r border-[#2A2A2E] shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-[#2A2A2E] flex items-center justify-between">
          <Link to="/admin" className="font-serif text-lg font-bold text-[#F5F2EA] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#C9A24B]" aria-hidden="true">directions_car</span>
            <span>{siteSettings.showroom_name}</span>
          </Link>
        </div>
        <div className="px-5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#C9A24B]">
          Owner Admin
        </div>
        {renderLinks()}
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#141416] border-b border-[#2A2A2E] px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-10 h-10 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#F5F2EA]"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">menu</span>
            </button>
            <h1 className="font-serif text-lg md:text-xl font-semibold text-[#F5F2EA] truncate">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2A2A2E] bg-[#1A1A1D] text-xs font-medium text-[#F5F2EA] hover:border-[#C9A24B]"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">open_in_new</span>
              <span>View Showroom</span>
            </Link>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs text-[#9A978F]">
              <span className="material-symbols-outlined text-base text-[#C9A24B]" aria-hidden="true">
                account_circle
              </span>
              <span className="hidden sm:inline truncate max-w-[160px]">{email || 'Owner'}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Admin Slide-In Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`${siteSettings.showroom_name} · Owner Admin`}
        side="left"
      >
        <div className="-m-5">{renderLinks(() => setDrawerOpen(false))}</div>
      </Drawer>
    </div>
  );
}
