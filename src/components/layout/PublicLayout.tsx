import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useWishlist } from '../../hooks/useWishlist';
import { useCompare } from '../../hooks/useCompare';
import { applyDocumentLanguage, setAppLanguage } from '../../i18n';
import { whatsappUrl } from '../../lib/format';
import { useTheme } from '../../hooks/useTheme';
import { Drawer } from '../ui/Drawer';
import { FloatingWidgets } from '../chat/ChatWidget';

import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase';

export function PublicLayout() {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { siteSettings, error: bootstrapError, refreshBootstrap } = useSiteSettings();
  const { count: wishlistCount } = useWishlist();
  const { count: compareCount } = useCompare();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const showBootstrapError = Boolean(bootstrapError && !isSupabaseConfigured && import.meta.env.PROD && !getSupabaseClient());

  const lang = (i18n.language === 'ur' ? 'ur' : 'en') as 'en' | 'ur';

  useEffect(() => {
    applyDocumentLanguage(lang, false);
  }, [lang]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/cars', label: t('nav.cars') },
    { to: '/compare', label: compareCount > 0 ? `${t('nav.compare')} (${compareCount})` : t('nav.compare') },
    { to: '/sell-your-car', label: t('nav.sell') },
    { to: '/emi-calculator', label: t('nav.emi') },
  ];

  const isCarDetail = location.pathname.startsWith('/cars/') && location.pathname.length > 6;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-[#F5F2EA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9A24B] focus:text-[#0B0B0C] focus:font-semibold"
      >
        Skip to content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#141416]/90 backdrop-blur-md border-b border-[#2A2A2E] no-print">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="font-serif text-xl font-bold tracking-tight text-[#F5F2EA] hover:text-[#C9A24B] transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[#C9A24B] text-2xl" aria-hidden="true">
              directions_car
            </span>
            <span>{siteSettings.showroom_name}</span>
          </Link>

          {/* Zone 2: Clean Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    isActive
                      ? 'text-[#C9A24B] border-[#C9A24B]'
                      : 'text-[#9A978F] border-transparent hover:text-[#F5F2EA]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="w-10 h-10 rounded-xl border border-[#2A2A2E] bg-[#1A1A1D] text-[#F5F2EA] hover:border-[#287BFF] flex items-center justify-center transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAppLanguage(lang === 'en' ? 'ur' : 'en')}
              aria-label="Toggle language between English and Urdu"
              className="px-2.5 py-1.5 rounded-lg border border-[#2A2A2E] bg-[#1A1A1D] text-xs font-semibold text-[#F5F2EA] hover:border-[#C9A24B] whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'EN | اردو' : 'اردو | EN'}
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistCount} saved cars)`}
              className="relative w-10 h-10 rounded-xl border border-[#2A2A2E] bg-[#1A1A1D] flex items-center justify-center text-[#F5F2EA] hover:border-[#C9A24B] transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">favorite_border</span>
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C9A24B] text-[#0B0B0C] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/book-test-drive"
              className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A] transition-colors gold-glow whitespace-nowrap shrink-0"
            >
              {t('nav.bookTestDrive')}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open mobile navigation menu"
              className="lg:hidden w-10 h-10 rounded-xl border border-[#2A2A2E] bg-[#1A1A1D] flex items-center justify-center text-[#F5F2EA]"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">menu</span>
            </button>
          </div>
        </div>
      </header>

      {showBootstrapError && (
        <div role="alert" className="bg-[#E5534B]/15 border-b border-[#E5534B]/40 px-4 py-2.5 text-xs text-[#F5F2EA]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <span>Unable to connect to the live showroom backend. Check Supabase env configuration or try again.</span>
            <button
              type="button"
              onClick={() => refreshBootstrap()}
              className="px-3 py-1 rounded-lg bg-[#C9A24B] text-[#0B0B0C] font-semibold shrink-0"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#141416] border-t border-[#2A2A2E] mt-16 pb-20 md:pb-0 no-print">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="font-serif text-xl font-bold text-[#F5F2EA] mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#C9A24B]" aria-hidden="true">directions_car</span>
              <span>{siteSettings.showroom_name}</span>
            </div>
            <p className="text-sm text-[#9A978F] leading-relaxed mb-4">
              {siteSettings.tagline || 'Luxury Showroom'} · Certified new and pre-owned vehicles priced in PKR across Pakistan.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#9A978F]">
              {siteSettings.social_links.instagram && (
                <a href={siteSettings.social_links.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A24B]">
                  Instagram
                </a>
              )}
              {siteSettings.social_links.facebook && (
                <a href={siteSettings.social_links.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A24B]">
                  Facebook
                </a>
              )}
              {siteSettings.social_links.youtube && (
                <a href={siteSettings.social_links.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A24B]">
                  YouTube
                </a>
              )}
              {siteSettings.social_links.tiktok && (
                <a href={siteSettings.social_links.tiktok} target="_blank" rel="noopener noreferrer" className="hover:text-[#C9A24B]">
                  TikTok
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F5F2EA] mb-3">Showroom</h3>
            <ul className="space-y-2 text-sm text-[#9A978F]">
              <li><Link to="/cars" className="hover:text-[#C9A24B]">{t('nav.cars')}</Link></li>
              <li><Link to="/compare" className="hover:text-[#C9A24B]">{t('nav.compare')}</Link></li>
              <li><Link to="/sell-your-car" className="hover:text-[#C9A24B]">{t('nav.sell')}</Link></li>
              <li><Link to="/emi-calculator" className="hover:text-[#C9A24B]">{t('nav.emi')}</Link></li>
              <li><Link to="/book-test-drive" className="hover:text-[#C9A24B]">{t('nav.bookTestDrive')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F5F2EA] mb-3">Information</h3>
            <ul className="space-y-2 text-sm text-[#9A978F]">
              <li><Link to="/about" className="hover:text-[#C9A24B]">{t('nav.about')}</Link></li>
              <li><Link to="/contact" className="hover:text-[#C9A24B]">{t('nav.contact')}</Link></li>
              <li><Link to="/faq" className="hover:text-[#C9A24B]">{t('nav.faq')}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-[#C9A24B]">{t('nav.privacy')}</Link></li>
              <li><Link to="/admin/login" className="hover:text-[#C9A24B]">Owner Admin</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#F5F2EA] mb-3">Contact &amp; Hours</h3>
            <div className="space-y-2 text-sm text-[#9A978F]">
              {siteSettings.contact_phone && (
                <div>
                  <a href={`tel:${siteSettings.contact_phone.replace(/\s+/g, '')}`} className="hover:text-[#C9A24B]" dir="ltr">
                    {siteSettings.contact_phone}
                  </a>
                </div>
              )}
              {siteSettings.contact_email && (
                <div>
                  <a href={`mailto:${siteSettings.contact_email}`} className="hover:text-[#C9A24B]">
                    {siteSettings.contact_email}
                  </a>
                </div>
              )}
              {siteSettings.address && <p className="text-xs leading-relaxed">{siteSettings.address}</p>}
              {siteSettings.working_hours?.[0] && (
                <p className="text-xs text-[#C9A24B]">
                  {siteSettings.working_hours[0].label}: {siteSettings.working_hours[0].hours}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-[#2A2A2E] py-4 px-4 md:px-6 text-center text-xs text-[#9A978F]">
          © 2026 {siteSettings.showroom_name}. {t('brand.copyright')}
        </div>
      </footer>

      {/* Mobile Sticky Bottom Action Bar (compact height <= 56px) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#141416]/95 backdrop-blur-md border-t border-[#2A2A2E] grid grid-cols-3 no-print">
        <a
          href={`tel:${(siteSettings.contact_phone || '+923008459200').replace(/\s+/g, '')}`}
          className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#F5F2EA] border-e border-[#2A2A2E]"
        >
          <span className="material-symbols-outlined text-lg text-[#C9A24B]" aria-hidden="true">call</span>
          <span>{t('mobileBar.call')}</span>
        </a>
        <a
          href={whatsappUrl(siteSettings.whatsapp_number, `Hello ${siteSettings.showroom_name}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#3DBE7A] border-e border-[#2A2A2E]"
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">chat</span>
          <span>{t('mobileBar.whatsapp')}</span>
        </a>
        {isCarDetail ? (
          <a
            href="#quick-inquiry"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#C9A24B] text-[#0B0B0C]"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">mail</span>
            <span>{t('mobileBar.inquiry')}</span>
          </a>
        ) : (
          <Link
            to="/contact"
            className="flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#C9A24B] text-[#0B0B0C]"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">mail</span>
            <span>{t('mobileBar.inquiry')}</span>
          </Link>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      <Drawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} title={siteSettings.showroom_name} side="right">
        <nav aria-label="Mobile menu" className="flex flex-col gap-2">
          {[
            ...navItems,
            { to: '/book-test-drive', label: t('nav.bookTestDrive') },
            { to: '/wishlist', label: `${t('nav.wishlist')} (${wishlistCount})` },
            { to: '/about', label: t('nav.about') },
            { to: '/contact', label: t('nav.contact') },
            { to: '/faq', label: t('nav.faq') },
            { to: '/privacy-policy', label: t('nav.privacy') },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className="px-4 py-3 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-sm font-medium text-[#F5F2EA] hover:border-[#C9A24B]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </Drawer>

      <FloatingWidgets />
    </div>
  );
}
