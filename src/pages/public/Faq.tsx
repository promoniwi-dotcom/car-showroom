import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FAQ_CATEGORIES } from '../../config/constants';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { whatsappUrl } from '../../lib/format';
import type { FaqCategory } from '../../types/database';

export default function Faq() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { i18n } = useTranslation();
  const { faqs, siteSettings } = useSiteSettings();
  const lang = i18n.language === 'ur' ? 'ur' : 'en';

  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const selectedCat = (searchParams.get('category') || '') as FaqCategory | '';

  useEffect(() => {
    document.title = `Frequently Asked Questions — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  const filtered = useMemo(() => {
    return faqs.filter((f) => {
      if (selectedCat && f.category !== selectedCat) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${f.question_en} ${f.answer_en} ${f.question_ur || ''} ${f.answer_ur || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [faqs, selectedCat, query]);

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-10 md:py-16">
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA] mb-2">Frequently Asked Questions</h1>
      <p className="text-sm text-[#9A978F] mb-8">
        Clear answers on 200-point inspections, booking tokens, test drives, bank installments, and trade-ins.
      </p>

      <div className="space-y-4 mb-8">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions..."
          className="w-full h-11 px-4 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSearchParams(new URLSearchParams())}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              !selectedCat ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]' : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
            }`}
          >
            All Categories
          </button>
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSearchParams({ category: cat.value })}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                selectedCat === cat.value
                  ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                  : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
              }`}
            >
              {lang === 'ur' ? cat.labelUr : cat.labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((faq) => {
          const isOpen = openId === faq.id;
          const qText = lang === 'ur' && faq.question_ur ? faq.question_ur : faq.question_en;
          const aText = lang === 'ur' && faq.answer_ur ? faq.answer_ur : faq.answer_en;
          return (
            <div key={faq.id} className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-medium text-[#F5F2EA] hover:bg-[#1A1A1D]"
              >
                <span className="text-sm md:text-base">{qText}</span>
                <span className="material-symbols-outlined text-xl text-[#C9A24B] shrink-0" aria-hidden="true">
                  {isOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-[#9A978F] leading-relaxed border-t border-[#2A2A2E] pt-3">
                  {aText}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">Still have questions?</h2>
          <p className="text-xs text-[#9A978F]">Chat with our AI Automotive Concierge or message us on WhatsApp.</p>
        </div>
        <a
          href={whatsappUrl(siteSettings.whatsapp_number, 'Hello Elite Motors, I have a question.')}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-xl bg-[#3DBE7A] text-[#0B0B0C] text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Chat on WhatsApp
        </a>
      </div>
    </div>
  );
}
