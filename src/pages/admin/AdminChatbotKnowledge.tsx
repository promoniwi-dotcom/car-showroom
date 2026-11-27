import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/api';
import { FAQ_CATEGORIES } from '../../config/constants';
import { formatDate, formatPKR, whatsappUrl } from '../../lib/format';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import type { ChatbotSettings, ChatLead, FaqCategory, FaqItem } from '../../types/database';

export default function AdminChatbotKnowledge() {
  const { token } = useAuth();
  const { refreshBootstrap } = useSiteSettings();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'knowledge' | 'leads'>('knowledge');
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [settings, setSettings] = useState<ChatbotSettings | null>(null);
  const [leads, setLeads] = useState<ChatLead[]>([]);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState<'all' | FaqCategory>('all');
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [faqForm, setFaqForm] = useState({
    category: 'buying' as FaqCategory,
    question_en: '',
    question_ur: '',
    answer_en: '',
    answer_ur: '',
    is_enabled: true,
  });

  const [activeLead, setActiveLead] = useState<ChatLead | null>(null);

  useEffect(() => {
    document.title = 'Chatbot Knowledge & Leads — Elite Motors Admin';
    if (!token) return;
    setLoading(true);
    adminService
      .getChatbot(token)
      .then((res) => {
        setFaqs(res.faqs);
        setSettings(res.chatbot_settings);
        setLeads(res.leads);
      })
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load chatbot data.', 'error'))
      .finally(() => setLoading(false));
  }, [token, showToast]);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((f) => (categoryFilter === 'all' ? true : f.category === categoryFilter));
  }, [faqs, categoryFilter]);

  const openAddFaq = () => {
    setEditingFaq(null);
    setFaqForm({
      category: 'buying',
      question_en: '',
      question_ur: '',
      answer_en: '',
      answer_ur: '',
      is_enabled: true,
    });
    setFaqModalOpen(true);
  };

  const openEditFaq = (faq: FaqItem) => {
    setEditingFaq(faq);
    setFaqForm({
      category: faq.category,
      question_en: faq.question_en,
      question_ur: faq.question_ur || '',
      answer_en: faq.answer_en,
      answer_ur: faq.answer_ur || '',
      is_enabled: faq.is_enabled,
    });
    setFaqModalOpen(true);
  };

  const handleSaveFaq = async () => {
    if (!token || !faqForm.question_en.trim() || !faqForm.answer_en.trim()) {
      showToast('English question and answer are required.', 'error');
      return;
    }
    try {
      if (editingFaq) {
        const res = await adminService.updateFaq(token, editingFaq.id, faqForm);
        setFaqs((prev) => prev.map((f) => (f.id === editingFaq.id ? res.faq : f)));
        showToast('FAQ updated.', 'success');
      } else {
        const res = await adminService.createFaq(token, faqForm);
        setFaqs((prev) => [...prev, res.faq]);
        showToast('FAQ added.', 'success');
      }
      setFaqModalOpen(false);
      await refreshBootstrap();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save FAQ.', 'error');
    }
  };

  const handleToggleFaq = async (faq: FaqItem) => {
    if (!token) return;
    try {
      const res = await adminService.updateFaq(token, faq.id, { is_enabled: !faq.is_enabled });
      setFaqs((prev) => prev.map((f) => (f.id === faq.id ? res.faq : f)));
      await refreshBootstrap();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to toggle FAQ.', 'error');
    }
  };

  const handleDeleteFaq = async (id: string) => {
    if (!token) return;
    try {
      await adminService.deleteFaq(token, id);
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      showToast('FAQ deleted.', 'info');
      await refreshBootstrap();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to delete FAQ.', 'error');
    }
  };

  const handleSaveSettings = async () => {
    if (!token || !settings) return;
    try {
      const res = await adminService.updateChatbotSettings(token, {
        greeting_en: settings.greeting_en,
        greeting_ur: settings.greeting_ur,
        handoff_to_whatsapp: settings.handoff_to_whatsapp,
        bilingual_enabled: settings.bilingual_enabled,
      });
      setSettings(res.chatbot_settings);
      await refreshBootstrap();
      showToast('Assistant settings saved.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save assistant settings.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl bg-[#141416] border border-[#2A2A2E] p-1">
          <button
            type="button"
            onClick={() => setTab('knowledge')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'knowledge' ? 'bg-[#C9A24B] text-[#0B0B0C]' : 'text-[#9A978F] hover:text-[#F5F2EA]'
            }`}
          >
            FAQs & Assistant Settings ({faqs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('leads')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold ${
              tab === 'leads' ? 'bg-[#C9A24B] text-[#0B0B0C]' : 'text-[#9A978F] hover:text-[#F5F2EA]'
            }`}
          >
            Chat Leads ({leads.length})
          </button>
        </div>

        {tab === 'knowledge' && (
          <button
            type="button"
            onClick={openAddFaq}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">add</span>
            Add FAQ
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#9A978F]">
          Loading chatbot knowledge base...
        </div>
      ) : tab === 'knowledge' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* FAQ List */}
          <div className="xl:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  categoryFilter === 'all'
                    ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                    : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
                }`}
              >
                All Categories
              </button>
              {FAQ_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    categoryFilter === cat.value
                      ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                      : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
                  }`}
                >
                  {cat.labelEn}
                </button>
              ))}
            </div>

            {filteredFaqs.length === 0 ? (
              <EmptyState icon="quiz" title="No FAQs in this category" description="Click Add FAQ to create one." />
            ) : (
              <div className="space-y-3">
                {filteredFaqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#C9A24B] font-semibold">
                          {FAQ_CATEGORIES.find((c) => c.value === faq.category)?.labelEn || faq.category}
                        </span>
                        <h3 className="text-sm font-semibold text-[#F5F2EA] mt-1">{faq.question_en}</h3>
                        {faq.question_ur && (
                          <p className="text-xs text-[#9A978F] mt-0.5" dir="rtl">
                            {faq.question_ur}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleFaq(faq)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            faq.is_enabled
                              ? 'bg-[#3DBE7A]/15 text-[#3DBE7A] border-[#3DBE7A]/30'
                              : 'bg-[#1A1A1D] text-[#9A978F] border-[#2A2A2E]'
                          }`}
                        >
                          {faq.is_enabled ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditFaq(faq)}
                          aria-label="Edit FAQ"
                          className="w-8 h-8 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#F5F2EA] hover:border-[#C9A24B]"
                        >
                          <span className="material-symbols-outlined text-base" aria-hidden="true">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFaq(faq.id)}
                          aria-label="Delete FAQ"
                          className="w-8 h-8 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#E5534B] hover:border-[#E5534B]"
                        >
                          <span className="material-symbols-outlined text-base" aria-hidden="true">delete</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#9A978F] leading-relaxed">{faq.answer_en}</p>
                    {faq.answer_ur && (
                      <p className="text-xs text-[#9A978F]/80 leading-relaxed" dir="rtl">
                        {faq.answer_ur}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assistant Settings Card */}
          <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5 space-y-4 h-fit">
            <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">Assistant Behavior</h2>
            {settings && (
              <>
                <div>
                  <label className="block text-xs text-[#9A978F] mb-1.5">English Greeting</label>
                  <textarea
                    rows={3}
                    value={settings.greeting_en}
                    onChange={(e) => setSettings({ ...settings, greeting_en: e.target.value })}
                    className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9A978F] mb-1.5">Urdu Greeting (اردو)</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={settings.greeting_ur}
                    onChange={(e) => setSettings({ ...settings, greeting_ur: e.target.value })}
                    className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                  />
                </div>
                <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] cursor-pointer">
                  <span className="text-xs text-[#F5F2EA]">Show WhatsApp Handoff Button</span>
                  <input
                    type="checkbox"
                    checked={settings.handoff_to_whatsapp}
                    onChange={(e) => setSettings({ ...settings, handoff_to_whatsapp: e.target.checked })}
                    className="accent-[#C9A24B]"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] cursor-pointer">
                  <span className="text-xs text-[#F5F2EA]">Enable Bilingual UR/EN Replies</span>
                  <input
                    type="checkbox"
                    checked={settings.bilingual_enabled}
                    onChange={(e) => setSettings({ ...settings, bilingual_enabled: e.target.checked })}
                    className="accent-[#C9A24B]"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="w-full py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
                >
                  Save Assistant Settings
                </button>
              </>
            )}
          </div>
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon="forum"
          title="No chat leads yet"
          description="Visitors who request a callback inside the AI Concierge will appear here."
        />
      ) : (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm text-left">
            <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
              <tr>
                <th className="p-4">Visitor</th>
                <th className="p-4">Budget Max</th>
                <th className="p-4">Vehicle Interest</th>
                <th className="p-4">Language</th>
                <th className="p-4">Messages</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2E]">
              {leads.map((l) => (
                <tr key={l.id} onClick={() => setActiveLead(l)} className="hover:bg-[#1A1A1D] cursor-pointer">
                  <td className="p-4">
                    <div className="font-semibold text-[#F5F2EA]">{l.name || 'Chat Visitor'}</div>
                    <div className="text-xs text-[#9A978F]" dir="ltr">{l.phone}</div>
                  </td>
                  <td className="p-4 text-xs text-[#F5F2EA]" dir="ltr">
                    {l.budget_pkr_max ? formatPKR(l.budget_pkr_max) : '—'}
                  </td>
                  <td className="p-4 text-xs text-[#C9A24B]">{l.interested_car_title || 'General Inquiry'}</td>
                  <td className="p-4 text-xs uppercase text-[#9A978F]">{l.language}</td>
                  <td className="p-4 text-xs text-[#9A978F]">{l.conversation.length} msgs</td>
                  <td className="p-4 text-xs text-[#9A978F]">{formatDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit FAQ Modal */}
      <Modal
        open={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title={editingFaq ? 'Edit FAQ Entry' : 'Add FAQ Entry'}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4 text-sm">
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Category</label>
            <select
              value={faqForm.category}
              onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value as FaqCategory })}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            >
              {FAQ_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.labelEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Question (English)</label>
            <input
              type="text"
              value={faqForm.question_en}
              onChange={(e) => setFaqForm({ ...faqForm, question_en: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Question (Urdu — Optional)</label>
            <input
              type="text"
              dir="rtl"
              value={faqForm.question_ur}
              onChange={(e) => setFaqForm({ ...faqForm, question_ur: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Answer (English)</label>
            <textarea
              rows={3}
              value={faqForm.answer_en}
              onChange={(e) => setFaqForm({ ...faqForm, answer_en: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Answer (Urdu — Optional)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={faqForm.answer_ur}
              onChange={(e) => setFaqForm({ ...faqForm, answer_ur: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#F5F2EA] cursor-pointer">
            <input
              type="checkbox"
              checked={faqForm.is_enabled}
              onChange={(e) => setFaqForm({ ...faqForm, is_enabled: e.target.checked })}
              className="accent-[#C9A24B]"
            />
            Publish this FAQ on website and AI knowledge base
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFaqModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#9A978F]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveFaq}
              className="px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
            >
              Save FAQ
            </button>
          </div>
        </div>
      </Modal>

      {/* Chat Lead Transcript Drawer */}
      <Drawer
        open={Boolean(activeLead)}
        onClose={() => setActiveLead(null)}
        title={`Chat Lead · ${activeLead?.name || activeLead?.phone || ''}`}
      >
        {activeLead && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-1.5">
              <div className="font-semibold">{activeLead.name || 'Chat Visitor'}</div>
              <div className="text-xs text-[#C9A24B]" dir="ltr">{activeLead.phone}</div>
              {activeLead.budget_pkr_max && (
                <div className="text-xs text-[#9A978F]">Budget Max: {formatPKR(activeLead.budget_pkr_max)}</div>
              )}
              {activeLead.interested_car_title && (
                <div className="text-xs text-[#9A978F]">Vehicle: {activeLead.interested_car_title}</div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs text-[#9A978F] font-semibold">Transcript</div>
              {activeLead.conversation.length === 0 ? (
                <p className="text-xs text-[#9A978F]">No conversation transcript recorded.</p>
              ) : (
                activeLead.conversation.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl text-xs ${
                      m.role === 'user'
                        ? 'bg-[#C9A24B]/15 border border-[#C9A24B]/30 text-[#F5F2EA]'
                        : 'bg-[#1A1A1D] border border-[#2A2A2E] text-[#9A978F]'
                    }`}
                  >
                    <div className="font-semibold uppercase text-[10px] mb-1 text-[#C9A24B]">{m.role}</div>
                    <div>{m.text}</div>
                  </div>
                ))
              )}
            </div>

            <a
              href={whatsappUrl(
                activeLead.phone,
                `Assalam-o-Alaikum ${activeLead.name || ''}, following up on your Elite Motors concierge inquiry.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-2.5 rounded-xl bg-[#3DBE7A]/20 border border-[#3DBE7A]/40 text-[#3DBE7A] text-xs font-semibold text-center"
            >
              Follow Up on WhatsApp
            </a>
          </div>
        )}
      </Drawer>
    </div>
  );
}
