import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { setAppLanguage } from '../../i18n';
import { carsService, chatService, type ChatCardItem } from '../../services/api';
import {
  buildStage1Reply,
  splitChatbotTextWithLinks,
  suggestCarsFromInventory,
} from '../../lib/chatbotEngine';
import {
  formatPKR,
  isValidPakistaniPhone,
  normalizePakistaniPhone,
  whatsappUrl,
} from '../../lib/format';
import { BUDGET_PRESETS_PKR } from '../../config/constants';
import type { Car, ChatMessageEntry } from '../../types/database';

interface RichMessage extends ChatMessageEntry {
  cars?: ChatCardItem[];
  showBudgetChips?: boolean;
  showCallbackPrompt?: boolean;
  showWhatsAppHandoff?: boolean;
  error?: boolean;
}

export function FloatingWidgets() {
  const { t, i18n } = useTranslation();
  const { siteSettings, chatbotSettings, faqs } = useSiteSettings();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(true);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [inventoryCache, setInventoryCache] = useState<Car[]>([]);
  const [lastBudget, setLastBudget] = useState<number | null>(null);
  const [lastCarId, setLastCarId] = useState<string | null>(null);

  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('+92');
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  const lang = (i18n.language === 'ur' ? 'ur' : 'en') as 'en' | 'ur';
  const scrollRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<RichMessage[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(false), 6000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const greeting = lang === 'ur' ? chatbotSettings.greeting_ur : chatbotSettings.greeting_en;
    setMessages((prev) => {
      if (prev.length === 0) {
        return [{ role: 'assistant', text: greeting, at: new Date().toISOString() }];
      }
      return prev;
    });
  }, [chatbotSettings.greeting_en, chatbotSettings.greeting_ur, lang]);

  useEffect(() => {
    if (open && inventoryCache.length === 0) {
      carsService
        .list({ limit: 50 })
        .then((res) => setInventoryCache(res.items))
        .catch(() => {});
    }
  }, [open, inventoryCache.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking, showLeadForm]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const appendMessage = (msg: RichMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const ensureInventory = async (): Promise<Car[]> => {
    if (inventoryCache.length > 0) return inventoryCache;
    const res = await carsService.list({ limit: 50 }).catch(() => ({ items: [] as Car[] }));
    setInventoryCache(res.items);
    return res.items;
  };

  const handleBudgetSelect = async (budgetMax: number, label: string) => {
    const now = new Date().toISOString();
    appendMessage({ role: 'user', text: label, at: now });
    setLastBudget(budgetMax || null);

    const list = await ensureInventory();
    const suggestions = suggestCarsFromInventory(list, {
      budgetMax: budgetMax || undefined,
      limit: 3,
    });

    if (suggestions.length > 0) {
      setLastCarId(suggestions[0].id);
      appendMessage({
        role: 'assistant',
        text:
          lang === 'ur'
            ? `آپ کے بجٹ کے مطابق دستیاب بہترین گاڑیاں یہ ہیں:`
            : `Here are the top available vehicles matching your budget:`,
        cars: suggestions,
        showCallbackPrompt: true,
        at: new Date().toISOString(),
      });
    } else {
      appendMessage({
        role: 'assistant',
        text:
          lang === 'ur'
            ? `اس بجٹ میں فی الحال کوئی گاڑی دستیاب نہیں۔ براہ کرم کال بیک کی درخواست کریں یا واٹس ایپ پر بات کریں۔`
            : `No current units fall strictly under that budget. Request a callback and our sourcing desk will locate one for you.`,
        showCallbackPrompt: true,
        showWhatsAppHandoff: chatbotSettings.handoff_to_whatsapp,
        at: new Date().toISOString(),
      });
    }
  };

  const handleQuickAction = (kind: 'budget' | 'faq' | 'drive') => {
    const now = new Date().toISOString();
    if (kind === 'budget') {
      appendMessage({ role: 'user', text: t('chat.quickBudget'), at: now });
      appendMessage({
        role: 'assistant',
        text:
          lang === 'ur'
            ? 'براہ کرم اپنا زیادہ سے زیادہ بجٹ منتخب کریں:'
            : 'Select your preferred maximum budget in PKR:',
        showBudgetChips: true,
        at: new Date().toISOString(),
      });
    } else if (kind === 'faq') {
      appendMessage({ role: 'user', text: t('chat.quickFaq'), at: now });
      const topFaqs = faqs.slice(0, 3);
      const summary = topFaqs
        .map(
          (f) =>
            `• ${lang === 'ur' && f.question_ur ? f.question_ur : f.question_en}\n${lang === 'ur' && f.answer_ur ? f.answer_ur : f.answer_en}`
        )
        .join('\n\n');
      appendMessage({
        role: 'assistant',
        text: summary || 'Ask any question about inspections, booking tokens, or financing.',
        showWhatsAppHandoff: chatbotSettings.handoff_to_whatsapp,
        at: new Date().toISOString(),
      });
    } else {
      appendMessage({ role: 'user', text: t('chat.quickDrive'), at: now });
      appendMessage({
        role: 'assistant',
        text:
          lang === 'ur'
            ? 'ٹیسٹ ڈرائیو بک کرنے کے لیے /test-drive پر جائیں یا نیچے کال بیک کی درخواست کریں۔'
            : 'You can schedule a showroom visit or Lahore home test drive on /test-drive, or leave your number for an immediate callback.',
        showCallbackPrompt: true,
        at: new Date().toISOString(),
      });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;

    setInput('');
    const userMsg: RichMessage = { role: 'user', text, at: new Date().toISOString() };
    const prevMessages = messages;
    setMessages((prev) => [...prev, userMsg]);
    setThinking(true);

    try {
      const outcome = await chatService.sendMessage(
        prevMessages.slice(-19).map((m) => ({ role: m.role, content: m.text })),
        text,
        lang
      );

      if (outcome.status === 'ok') {
        if (outcome.data.cars?.[0]) {
          setLastCarId(outcome.data.cars[0].id);
        }
        if (outcome.data.leadSaved) {
          setShowLeadForm(false);
        }
        appendMessage({
          role: 'assistant',
          text: outcome.data.reply,
          cars: outcome.data.cars,
          showCallbackPrompt: !outcome.data.leadSaved,
          showWhatsAppHandoff: outcome.data.handoff && chatbotSettings.handoff_to_whatsapp,
          at: new Date().toISOString(),
        });
        return;
      }

      if (outcome.status === 'rate_limited') {
        appendMessage({
          role: 'assistant',
          text:
            lang === 'ur'
              ? 'براہ کرم ایک لمحہ انتظار کریں اور دوبارہ کوشش کریں۔'
              : 'Please wait a moment and try again.',
          error: true,
          showWhatsAppHandoff: chatbotSettings.handoff_to_whatsapp,
          at: new Date().toISOString(),
        });
        return;
      }

      if (outcome.status === 'client_error') {
        appendMessage({
          role: 'assistant',
          text: outcome.message,
          error: true,
          showWhatsAppHandoff: chatbotSettings.handoff_to_whatsapp,
          at: new Date().toISOString(),
        });
        return;
      }

      // Silent Stage 1 local fallback (when /api/chat returns 404/501/502/503 or is offline)
      const list = await ensureInventory();
      const stage1 = buildStage1Reply({
        query: text,
        lang,
        cars: list,
        faqs,
        defaultInterestRate: siteSettings.default_interest_rate,
        handoffToWhatsApp: chatbotSettings.handoff_to_whatsapp,
      });
      if (stage1.cars[0]) {
        setLastCarId(stage1.cars[0].id);
      }
      appendMessage({
        role: 'assistant',
        text: stage1.reply,
        cars: stage1.cars,
        showCallbackPrompt: stage1.showCallbackPrompt,
        showWhatsAppHandoff: stage1.handoff,
        at: new Date().toISOString(),
      });
    } finally {
      setThinking(false);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizePakistaniPhone(leadPhone);
    if (!leadName.trim() || !isValidPakistaniPhone(normalized)) {
      showToast('Enter your name and valid Pakistani number (+923XXXXXXXXX).', 'error');
      return;
    }
    setLeadSubmitting(true);
    try {
      await chatService.submitLead({
        p_name: leadName.trim(),
        p_phone: normalized,
        p_budget_pkr_max: lastBudget,
        p_interested_car_id: lastCarId,
        p_language: lang,
        p_conversation: messages.map((m) => ({ role: m.role, text: m.text, at: m.at })),
      });
      setShowLeadForm(false);
      setLeadName('');
      setLeadPhone('+92');
      appendMessage({
        role: 'assistant',
        text:
          lang === 'ur'
            ? 'شکریہ! ہماری ٹیم جلد ہی آپ کو کال کرے گی۔'
            : 'Thank you! Your callback request has been logged and our concierge will reach out shortly.',
        at: new Date().toISOString(),
      });
      showToast('Callback request submitted!', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to submit callback request.', 'error');
    } finally {
      setLeadSubmitting(false);
    }
  };

  const renderMessageText = (text: string, isUser: boolean) => {
    if (isUser) return text;
    return splitChatbotTextWithLinks(text).map((seg, i) =>
      seg.type === 'link' ? (
        <Link
          key={i}
          to={seg.to}
          onClick={() => setOpen(false)}
          className="text-[#C9A24B] underline font-semibold hover:text-[#E6C77A]"
        >
          {seg.value}
        </Link>
      ) : (
        <React.Fragment key={i}>{seg.value}</React.Fragment>
      )
    );
  };

  return (
    <>
      {/* Floating WhatsApp & AI Concierge Buttons */}
      <div className="fixed bottom-[72px] md:bottom-6 end-4 md:end-6 z-40 flex flex-col items-end gap-2.5 no-print">
        <a
          href={whatsappUrl(
            siteSettings.whatsapp_number,
            `Assalam-o-Alaikum ${siteSettings.showroom_name}, I would like assistance choosing a car.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
          className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-[#25D366] text-[#0B0B0C] shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
        >
          <span className="material-symbols-outlined text-xl md:text-2xl font-medium" aria-hidden="true">
            chat
          </span>
        </a>
        <div className="flex items-center gap-2.5">
          {showTooltip && !open && (
            <div className="hidden md:block px-3 py-1.5 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/40 text-xs text-[#F5F2EA] shadow-xl whitespace-nowrap">
              {t('chat.tooltip')}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v);
              setShowTooltip(false);
            }}
            title={t('chat.tooltip')}
            aria-label={open ? 'Close AI Automotive Concierge' : 'Open AI Automotive Concierge'}
            className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#141416] border-2 border-[#C9A24B] text-[#C9A24B] shadow-2xl flex items-center justify-center hover:bg-[#C9A24B] hover:text-[#0B0B0C] transition-colors gold-glow"
          >
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">
              {open ? 'close' : 'smart_toy'}
            </span>
          </button>
        </div>
      </div>

      {/* Chat Panel (Desktop Floating / Mobile Full Sheet) */}
      {open && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label={t('chat.title')}
          className="fixed inset-0 md:inset-auto md:bottom-24 md:end-6 z-50 md:w-[410px] md:h-[600px] md:max-h-[80vh] bg-[#141416] md:rounded-2xl border border-[#2A2A2E] shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-[#1A1A1D] border-b border-[#2A2A2E] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#C9A24B]/15 border border-[#C9A24B]/40 flex items-center justify-center text-[#C9A24B] shrink-0">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  smart_toy
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[#F5F2EA] truncate">{t('chat.title')}</h2>
                <p className="text-[11px] text-[#9A978F] truncate">{t('chat.subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {chatbotSettings.bilingual_enabled && (
                <button
                  type="button"
                  onClick={() => setAppLanguage(lang === 'en' ? 'ur' : 'en')}
                  className="px-2.5 py-1 rounded-lg border border-[#2A2A2E] bg-[#141416] text-xs font-medium text-[#C9A24B] hover:border-[#C9A24B]"
                >
                  {lang === 'en' ? 'اردو' : 'EN'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Concierge"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A978F] hover:text-[#F5F2EA]"
              >
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </div>

          {/* Quick Reply Bar */}
          <div className="px-3 py-2 border-b border-[#2A2A2E] bg-[#0B0B0C]/60 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickAction('budget')}
              className="px-2.5 py-1 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] text-[11px] text-[#F5F2EA] hover:border-[#C9A24B] whitespace-nowrap shrink-0"
            >
              {t('chat.quickBudget')}
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('faq')}
              className="px-2.5 py-1 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] text-[11px] text-[#F5F2EA] hover:border-[#C9A24B] whitespace-nowrap shrink-0"
            >
              {t('chat.quickFaq')}
            </button>
            <button
              type="button"
              onClick={() => handleQuickAction('drive')}
              className="px-2.5 py-1 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] text-[11px] text-[#F5F2EA] hover:border-[#C9A24B] whitespace-nowrap shrink-0"
            >
              {t('chat.quickDrive')}
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#C9A24B] text-[#0B0B0C] font-medium'
                      : m.error
                        ? 'bg-[#E5534B]/15 border border-[#E5534B]/40 text-[#F5F2EA]'
                        : 'bg-[#1A1A1D] border border-[#2A2A2E] text-[#F5F2EA]'
                  }`}
                >
                  {renderMessageText(m.text, m.role === 'user')}
                </div>

                {m.showBudgetChips && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                    {BUDGET_PRESETS_PKR.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() =>
                          handleBudgetSelect(preset.value, lang === 'ur' ? preset.labelUr : preset.labelEn)
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/40 text-xs font-medium text-[#E6C77A] hover:bg-[#C9A24B] hover:text-[#0B0B0C] transition-colors"
                      >
                        {lang === 'ur' ? preset.labelUr : preset.labelEn}
                      </button>
                    ))}
                  </div>
                )}

                {m.cars && m.cars.length > 0 && (
                  <div className="mt-2.5 space-y-2 w-full max-w-[92%]">
                    {m.cars.map((car) => {
                      const imgUrl = car.image_url || car.car_images?.[0]?.url;
                      return (
                        <Link
                          key={car.id}
                          to={`/cars/${car.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 p-2.5 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] hover:border-[#C9A24B] transition-colors"
                        >
                          {imgUrl && (
                            <img
                              src={imgUrl}
                              alt={car.title}
                              className="w-16 h-12 rounded-lg object-cover bg-[#0B0B0C] shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#F5F2EA] truncate">{car.title}</div>
                            <div className="text-xs font-bold text-[#C9A24B] tabular-nums" dir="ltr">
                              {formatPKR(car.price_pkr)}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#E6C77A] px-2">View</span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {(m.showCallbackPrompt || m.showWhatsAppHandoff) && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.showCallbackPrompt && (
                      <button
                        type="button"
                        onClick={() => setShowLeadForm(true)}
                        className="px-3 py-1.5 rounded-xl bg-[#1A1A1D] border border-[#C9A24B] text-xs font-medium text-[#C9A24B] hover:bg-[#C9A24B] hover:text-[#0B0B0C] transition-colors"
                      >
                        {t('chat.requestCallback')}
                      </button>
                    )}
                    {m.showWhatsAppHandoff && chatbotSettings.handoff_to_whatsapp && (
                      <a
                        href={whatsappUrl(siteSettings.whatsapp_number, 'Hello Elite Motors, I need assistance.')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-xs font-medium text-[#3DBE7A] hover:bg-[#3DBE7A] hover:text-[#0B0B0C] transition-colors"
                      >
                        {t('chat.handoff')}
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}

            {thinking && (
              <div className="flex items-center gap-2 text-xs text-[#C9A24B] bg-[#1A1A1D] border border-[#2A2A2E] rounded-xl px-3.5 py-2.5 w-fit">
                <span className="material-symbols-outlined text-base animate-spin" aria-hidden="true">
                  progress_activity
                </span>
                <span>{t('chat.thinking')}</span>
              </div>
            )}

            {showLeadForm && (
              <form
                onSubmit={handleLeadSubmit}
                className="p-3.5 rounded-xl bg-[#1A1A1D] border border-[#C9A24B]/50 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#E6C77A]">{t('chat.requestCallback')}</span>
                  <button
                    type="button"
                    onClick={() => setShowLeadForm(false)}
                    className="text-xs text-[#9A978F] hover:text-[#F5F2EA]"
                  >
                    Cancel
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                />
                <input
                  type="tel"
                  required
                  placeholder="+923001234567"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                />
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  className="w-full py-2 rounded-lg bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
                >
                  {leadSubmitting ? 'Sending...' : 'Submit Callback Request'}
                </button>
              </form>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 border-t border-[#2A2A2E] bg-[#1A1A1D] flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chat.placeholder')}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA] placeholder:text-[#9A978F]"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-[#C9A24B] text-[#0B0B0C] flex items-center justify-center hover:bg-[#E6C77A] disabled:opacity-40 shrink-0"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </section>
      )}
    </>
  );
}
