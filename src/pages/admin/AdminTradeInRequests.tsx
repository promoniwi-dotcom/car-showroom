import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService, storageService } from '../../services/api';
import { formatDate, formatPKR, whatsappUrl } from '../../lib/format';
import { Drawer } from '../../components/ui/Drawer';
import { EmptyState } from '../../components/ui/EmptyState';
import type { TradeInRequest, TradeInStatus } from '../../types/database';

const STATUS_BADGE: Record<TradeInStatus, string> = {
  new: 'bg-[#E0A93B]/15 text-[#E0A93B] border-[#E0A93B]/30',
  evaluating: 'bg-[#C9A24B]/15 text-[#C9A24B] border-[#C9A24B]/30',
  offer_sent: 'bg-[#3DBE7A]/15 text-[#3DBE7A] border-[#3DBE7A]/30',
  closed: 'bg-[#9A978F]/15 text-[#9A978F] border-[#9A978F]/30',
};

export default function AdminTradeInRequests() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<TradeInRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | TradeInStatus>('all');
  const [activeItem, setActiveItem] = useState<TradeInRequest | null>(null);
  const [resolvedPhotos, setResolvedPhotos] = useState<string[]>([]);

  const [offerAmount, setOfferAmount] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  useEffect(() => {
    document.title = 'Trade-in Requests — Elite Motors Admin';
    if (!token) return;
    setLoading(true);
    adminService
      .getTradeIns(token)
      .then((res) => setItems(res.items))
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load trade-in requests.', 'error'))
      .finally(() => setLoading(false));
  }, [token, showToast]);

  const filtered = useMemo(() => {
    return items.filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter));
  }, [items, statusFilter]);

  const openDetail = (item: TradeInRequest) => {
    setActiveItem(item);
    setResolvedPhotos(item.photos || []);
    if (item.photos && item.photos.length > 0) {
      storageService.resolveTradeInPhotoUrls(item.photos).then(setResolvedPhotos).catch(() => {});
    }
    setOfferAmount(item.offer_amount_pkr ? String(item.offer_amount_pkr) : '');
    setOfferMessage(
      item.offer_message ||
        `Based on initial specifications for your ${item.year} ${item.brand} ${item.model}, our preliminary showroom offer is subject to physical 200-point inspection.`
    );
    setNotesDraft(item.internal_notes || '');
  };

  const updateItem = async (id: string, patch: Partial<TradeInRequest>, msg = 'Trade-in updated.') => {
    if (!token) return;
    try {
      const res = await adminService.updateTradeIn(token, id, patch);
      setItems((prev) => prev.map((x) => (x.id === id ? res.item : x)));
      if (activeItem?.id === id) setActiveItem(res.item);
      showToast(msg, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update trade-in.', 'error');
    }
  };

  const handleSendOffer = async () => {
    if (!activeItem) return;
    const numericOffer = Number(offerAmount);
    if (!numericOffer || numericOffer <= 0) {
      showToast('Enter a valid PKR offer amount.', 'error');
      return;
    }
    await updateItem(
      activeItem.id,
      {
        status: 'offer_sent',
        offer_amount_pkr: numericOffer,
        offer_message: offerMessage,
      },
      'Valuation offer recorded and status set to Offer Sent.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(['all', 'new', 'evaluating', 'offer_sent', 'closed'] as const).map((st) => {
          const count = st === 'all' ? items.length : items.filter((t) => t.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border capitalize ${
                statusFilter === st
                  ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                  : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
              }`}
            >
              {st.replace('_', ' ')} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#9A978F]">
          Loading trade-in requests...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="swap_horiz"
          title="No trade-in submissions"
          description="Requests submitted from the Sell / Trade-in page will appear here."
        />
      ) : (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm text-left">
            <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
              <tr>
                <th className="p-4">Seller</th>
                <th className="p-4">Vehicle</th>
                <th className="p-4">City & Mileage</th>
                <th className="p-4">Expected Ask</th>
                <th className="p-4">Offer</th>
                <th className="p-4">Status</th>
                <th className="p-4">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2E]">
              {filtered.map((t) => (
                <tr key={t.id} onClick={() => openDetail(t)} className="hover:bg-[#1A1A1D] cursor-pointer">
                  <td className="p-4">
                    <div className="font-semibold text-[#F5F2EA]">{t.full_name}</div>
                    <div className="text-xs text-[#9A978F]" dir="ltr">{t.phone}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-semibold text-[#F5F2EA]">
                      {t.year} {t.brand} {t.model} {t.variant || ''}
                    </div>
                    <div className="text-xs text-[#9A978F] capitalize">
                      {t.condition || 'good'} · {t.wants_trade_for_new ? 'Wants Trade-In' : 'Outright Sale'}
                    </div>
                  </td>
                  <td className="p-4 text-xs text-[#9A978F]">
                    <div>{t.city || '—'}</div>
                    <div dir="ltr">{t.mileage_km ? `${t.mileage_km.toLocaleString('en-US')} km` : '—'}</div>
                  </td>
                  <td className="p-4 text-xs font-semibold text-[#F5F2EA]" dir="ltr">
                    {t.expected_price_pkr ? formatPKR(t.expected_price_pkr) : '—'}
                  </td>
                  <td className="p-4 text-xs font-semibold text-[#C9A24B]" dir="ltr">
                    {t.offer_amount_pkr ? formatPKR(t.offer_amount_pkr) : 'Not sent'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase border ${
                        STATUS_BADGE[t.status]
                      }`}
                    >
                      {t.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-[#9A978F]">{formatDate(t.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail & Valuation Drawer */}
      <Drawer
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={activeItem ? `${activeItem.year} ${activeItem.brand} ${activeItem.model}` : 'Trade-in'}
      >
        {activeItem && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F5F2EA]">{activeItem.full_name}</span>
                <span className="text-xs text-[#C9A24B]" dir="ltr">{activeItem.phone}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <span className="text-[#9A978F]">Mileage: </span>
                  <span dir="ltr">{activeItem.mileage_km ? `${activeItem.mileage_km.toLocaleString('en-US')} km` : '—'}</span>
                </div>
                <div>
                  <span className="text-[#9A978F]">Expected: </span>
                  <span dir="ltr">{activeItem.expected_price_pkr ? formatPKR(activeItem.expected_price_pkr) : '—'}</span>
                </div>
                <div>
                  <span className="text-[#9A978F]">City: </span>
                  <span>{activeItem.city || '—'}</span>
                </div>
                <div>
                  <span className="text-[#9A978F]">Registered: </span>
                  <span>{activeItem.registration_city || '—'}</span>
                </div>
                <div>
                  <span className="text-[#9A978F]">Accident History: </span>
                  <span>{activeItem.accident_history ? 'Reported' : 'None reported'}</span>
                </div>
                <div>
                  <span className="text-[#9A978F]">Intent: </span>
                  <span>{activeItem.wants_trade_for_new ? 'Upgrade / Trade-In' : 'Cash Sale'}</span>
                </div>
              </div>
            </div>

            {/* Photos */}
            {resolvedPhotos.length > 0 && (
              <div>
                <div className="text-xs text-[#9A978F] mb-2">Uploaded Photos ({resolvedPhotos.length})</div>
                <div className="grid grid-cols-3 gap-2">
                  {resolvedPhotos.map((src, idx) => (
                    <img
                      key={idx}
                      src={src}
                      alt={`Seller vehicle ${idx + 1}`}
                      className="w-full h-20 object-cover rounded-lg border border-[#2A2A2E]"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Status */}
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Evaluation Status</label>
              <select
                value={activeItem.status}
                onChange={(e) => updateItem(activeItem.id, { status: e.target.value as TradeInStatus })}
                className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              >
                <option value="new">New</option>
                <option value="evaluating">Evaluating</option>
                <option value="offer_sent">Offer Sent</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {/* Send Offer Box */}
            <div className="p-4 rounded-xl bg-[#0B0B0C] border border-[#C9A24B]/30 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#C9A24B]">Send Showroom Offer</div>
              <div>
                <label className="block text-xs text-[#9A978F] mb-1">Offer Amount (PKR)</label>
                <input
                  type="number"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  placeholder="e.g. 6850000"
                  className="w-full h-10 px-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9A978F] mb-1">Offer Message</label>
                <textarea
                  rows={3}
                  value={offerMessage}
                  onChange={(e) => setOfferMessage(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#141416] border border-[#2A2A2E] text-xs text-[#F5F2EA]"
                />
              </div>
              <button
                type="button"
                onClick={handleSendOffer}
                className="w-full py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold"
              >
                Save & Mark Offer Sent
              </button>
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Internal Evaluation Notes</label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => updateItem(activeItem.id, { internal_notes: notesDraft }, 'Notes saved.')}
                className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            <div className="flex gap-3">
              <a
                href={`tel:${activeItem.phone}`}
                className="flex-1 py-2.5 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-[#F5F2EA] text-xs font-semibold text-center"
              >
                Call Seller
              </a>
              <a
                href={whatsappUrl(
                  activeItem.phone,
                  `Assalam-o-Alaikum ${activeItem.full_name}, regarding your ${activeItem.year} ${activeItem.brand} ${activeItem.model} valuation at Elite Motors.${
                    offerAmount ? ` Our preliminary offer is ${formatPKR(Number(offerAmount))}.` : ''
                  }`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 rounded-xl bg-[#3DBE7A]/20 border border-[#3DBE7A]/40 text-[#3DBE7A] text-xs font-semibold text-center"
              >
                Send via WhatsApp
              </a>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
