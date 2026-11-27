import { useEffect } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { applyDocumentLanguage } from '../../i18n';
import { FloatingWidgets } from '../chat/ChatWidget';

export function CheckoutLayout() {
  const { i18n } = useTranslation();
  const { siteSettings } = useSiteSettings();
  const lang = (i18n.language === 'ur' ? 'ur' : 'en') as 'en' | 'ur';

  useEffect(() => {
    applyDocumentLanguage(lang, false);
  }, [lang]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-[#F5F2EA]">
      <header className="h-16 bg-[#141416] border-b border-[#2A2A2E] no-print">
        <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-serif text-xl font-bold text-[#F5F2EA] flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[#C9A24B] text-2xl" aria-hidden="true">
              directions_car
            </span>
            <span>{siteSettings.showroom_name}</span>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] text-xs font-medium text-[#3DBE7A]">
            <span className="material-symbols-outlined text-base" aria-hidden="true">lock</span>
            <span>256-Bit Encrypted Checkout</span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <FloatingWidgets />
    </div>
  );
}
