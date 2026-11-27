import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService, downloadCsv } from '../../services/api';
import { formatDate, whatsappUrl } from '../../lib/format';
import { Drawer } from '../../components/ui/Drawer';
import type { Inquiry, InquirySource, InquiryStatus } from '../../types/database';

export default function AdminInquiriesLeads() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<Inquiry[]>([]);
  const [statusTab, setStatusTab] = useState<'all' | InquiryStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<'' | InquirySource>('');
  const [activeItem, setActiveItem] = useState<Inquiry | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  const load = () => {
    if (!token) return;
    adminService.getInquiries(token).then((res) => setItems(res.items));
  };

  useEffect(() => {
    document.title = 'Inquiries & Leads — Elite Motors Admin';
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (statusTab !== 'all' && i.status !== statusTab) return false;
      if (sourceFilter && i.source !== sourceFilter) return false;
      return true;
    });
  }, [items, statusTab, sourceFilter]);

  const updateItem = async (id: string, patch: Partial<Inquiry>) => {
    if (!token) return;
    const res = await adminService.updateInquiry(token, id, patch);
    setItems((prev) => prev.map((x) => (x.id === id ? res.item : x)));
    if (activeItem?.id === id) setActiveItem(res.item);
    showToast('Inquiry updated.', 'success');
  };

  const handleExportCsv = () => {
    downloadCsv(
      'elite-motors-inquiries.csv',
      ['Date', 'Name', 'Phone', 'Source', 'Status', 'Vehicle', 'Message'],
      filtered.map((i) => [
        i.created_at,
        i.name,
        i.phone,
        i.source,
        i.status,
        i.car_title || '',
        i.message || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'new', 'contacted', 'closed'] as const).map((st) => {
            const count = st === 'all' ? items.length : items.filter((i) => i.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusTab(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border capitalize ${
                  statusTab === st
                    ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                    : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
            className="h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
          >
            <option value="">All Sources</option>
            <option value="website_form">Website Form</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="ai_chatbot">AI Chatbot</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B]"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm text-left">
          <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Vehicle / Subject</th>
              <th className="p-4">Source</th>
              <th className="p-4">Status</th>
              <th className="p-4">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2E]">
            {filtered.map((inq) => (
              <tr
                key={inq.id}
                onClick={() => {
                  setActiveItem(inq);
                  setNotesDraft(inq.internal_notes || '');
                }}
                className="hover:bg-[#1A1A1D] cursor-pointer"
              >
                <td className="p-4">
                  <div className="font-semibold text-[#F5F2EA]">{inq.name}</div>
                  <div className="text-xs text-[#9A978F]" dir="ltr">{inq.phone}</div>
                </td>
                <td className="p-4 text-xs text-[#F5F2EA] max-w-xs truncate">
                  {inq.car_title || inq.message || inq.subject}
                </td>
                <td className="p-4 text-xs capitalize text-[#9A978F]">{inq.source.replace('_', ' ')}</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase bg-[#1A1A1D] text-[#C9A24B]">
                    {inq.status}
                  </span>
                </td>
                <td className="p-4 text-xs text-[#9A978F]">{formatDate(inq.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Drawer
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={`Lead: ${activeItem?.name || ''}`}
      >
        {activeItem && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-2">
              <div className="text-xs text-[#9A978F]">Phone</div>
              <div className="font-semibold" dir="ltr">{activeItem.phone}</div>
              {activeItem.car_title && (
                <>
                  <div className="text-xs text-[#9A978F] pt-2">Vehicle</div>
                  <div className="text-[#C9A24B] font-semibold">{activeItem.car_title}</div>
                </>
              )}
              <div className="text-xs text-[#9A978F] pt-2">Message</div>
              <p className="text-sm text-[#F5F2EA]">{activeItem.message || '—'}</p>
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Status</label>
              <select
                value={activeItem.status}
                onChange={(e) => updateItem(activeItem.id, { status: e.target.value as InquiryStatus })}
                className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Internal Notes</label>
              <textarea
                rows={4}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => updateItem(activeItem.id, { internal_notes: notesDraft })}
                className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            <div className="flex gap-3">
              <a
                href={`tel:${activeItem.phone}`}
                className="flex-1 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold text-center"
              >
                Call Client
              </a>
              <a
                href={whatsappUrl(activeItem.phone, `Assalam-o-Alaikum ${activeItem.name}, following up from Elite Motors.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 rounded-xl bg-[#3DBE7A]/20 border border-[#3DBE7A]/40 text-[#3DBE7A] text-xs font-semibold text-center"
              >
                WhatsApp
              </a>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
