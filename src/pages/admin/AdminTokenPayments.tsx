import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService, downloadCsv } from '../../services/api';
import { formatDate, formatPKR, whatsappUrl } from '../../lib/format';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import type { TokenPayment, TokenPaymentStatus } from '../../types/database';

const PAYMENT_BADGE: Record<TokenPaymentStatus, string> = {
  paid: 'bg-[#3DBE7A]/15 text-[#3DBE7A] border-[#3DBE7A]/30',
  pending: 'bg-[#E0A93B]/15 text-[#E0A93B] border-[#E0A93B]/30',
  failed: 'bg-[#E5534B]/15 text-[#E5534B] border-[#E5534B]/30',
  rejected: 'bg-[#E5534B]/15 text-[#E5534B] border-[#E5534B]/30',
  refunded: 'bg-[#9A978F]/15 text-[#9A978F] border-[#9A978F]/30',
};

export default function AdminTokenPayments() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<TokenPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | TokenPaymentStatus>('all');
  const [activeItem, setActiveItem] = useState<TokenPayment | null>(null);
  const [txDraft, setTxDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  const [rejectTarget, setRejectTarget] = useState<TokenPayment | null>(null);
  const [rejectReason, setRejectReason] = useState('Transaction reference could not be verified.');
  const [refundTarget, setRefundTarget] = useState<TokenPayment | null>(null);

  useEffect(() => {
    document.title = 'Token Payments — Elite Motors Admin';
    if (!token) return;
    setLoading(true);
    adminService
      .getTokenPayments(token)
      .then((res) => setItems(res.items))
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load token payments.', 'error'))
      .finally(() => setLoading(false));
  }, [token, showToast]);

  const summary = useMemo(() => {
    const paidSum = items.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount_pkr, 0);
    const pendingList = items.filter((p) => p.status === 'pending');
    const pendingSum = pendingList.reduce((s, p) => s + p.amount_pkr, 0);
    const refundedSum = items.filter((p) => p.status === 'refunded').reduce((s, p) => s + p.amount_pkr, 0);
    return {
      paidSum,
      pendingCount: pendingList.length,
      pendingSum,
      refundedSum,
    };
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter));
  }, [items, statusFilter]);

  const openDetail = (p: TokenPayment) => {
    setActiveItem(p);
    setTxDraft(p.transaction_id || '');
    setNotesDraft(p.admin_notes || '');
  };

  const runAction = async (
    id: string,
    payload: {
      action?: 'verify' | 'reject' | 'refund' | 'reserve_car';
      transaction_id?: string;
      failure_reason?: string;
      admin_notes?: string;
    },
    successMsg: string
  ) => {
    if (!token) return;
    try {
      const res = await adminService.updateTokenPayment(token, id, payload);
      setItems((prev) => prev.map((x) => (x.id === id ? res.item : x)));
      if (activeItem?.id === id) setActiveItem(res.item);
      showToast(successMsg, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'elite-motors-token-payments.csv',
      ['Booking Ref', 'Customer', 'Phone', 'Vehicle', 'Method', 'Wallet', 'Amount PKR', 'Transaction ID', 'Status', 'Created At'],
      filtered.map((p) => [
        p.booking_ref,
        p.full_name,
        p.phone,
        p.car_title || p.car_id,
        p.method,
        p.wallet_number,
        p.amount_pkr,
        p.transaction_id || '',
        p.status,
        p.created_at,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5">
          <div className="text-xs text-[#9A978F] uppercase tracking-wider">Total Verified Received</div>
          <div className="font-serif text-2xl font-bold text-[#3DBE7A] mt-2" dir="ltr">
            {formatPKR(summary.paidSum)}
          </div>
          <div className="text-xs text-[#9A978F] mt-1">Cleared JazzCash & Easypaisa tokens</div>
        </div>
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5">
          <div className="text-xs text-[#9A978F] uppercase tracking-wider">Pending Verification</div>
          <div className="font-serif text-2xl font-bold text-[#E0A93B] mt-2" dir="ltr">
            {summary.pendingCount} ({formatPKR(summary.pendingSum)})
          </div>
          <div className="text-xs text-[#9A978F] mt-1">Awaiting showroom transaction match</div>
        </div>
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5">
          <div className="text-xs text-[#9A978F] uppercase tracking-wider">Refunded Tokens</div>
          <div className="font-serif text-2xl font-bold text-[#F5F2EA] mt-2" dir="ltr">
            {formatPKR(summary.refundedSum)}
          </div>
          <div className="text-xs text-[#9A978F] mt-1">Returned within 48h policy</div>
        </div>
      </div>

      {/* Filters & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'paid', 'rejected', 'failed', 'refunded'] as const).map((st) => {
            const count = st === 'all' ? items.length : items.filter((p) => p.status === st).length;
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
                {st} ({count})
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="px-4 py-2.5 rounded-xl border border-[#C9A24B] text-xs font-semibold text-[#C9A24B]"
        >
          Export CSV
        </button>
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#9A978F]">
          Loading token bookings...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="payments"
          title="No token payments match this filter"
          description="Token reservation requests from JazzCash and Easypaisa will appear here."
        />
      ) : (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm text-left">
            <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
              <tr>
                <th className="p-4">Booking Ref</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Vehicle</th>
                <th className="p-4">Wallet & Amount</th>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2E]">
              {filtered.map((p) => (
                <tr key={p.id} onClick={() => openDetail(p)} className="hover:bg-[#1A1A1D] cursor-pointer">
                  <td className="p-4 font-mono text-xs font-semibold text-[#C9A24B]">{p.booking_ref}</td>
                  <td className="p-4">
                    <div className="font-semibold text-[#F5F2EA]">{p.full_name}</div>
                    <div className="text-xs text-[#9A978F]" dir="ltr">{p.phone}</div>
                  </td>
                  <td className="p-4 text-xs text-[#F5F2EA] max-w-[200px] truncate">{p.car_title || p.car_id}</td>
                  <td className="p-4">
                    <div className="text-xs font-semibold text-[#F5F2EA]" dir="ltr">{formatPKR(p.amount_pkr)}</div>
                    <div className="text-[11px] uppercase text-[#9A978F]">
                      {p.method} · <span dir="ltr">{p.wallet_number}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-[#9A978F]">{p.transaction_id || 'Pending entry'}</td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase border ${
                        PAYMENT_BADGE[p.status]
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-[#9A978F]">{formatDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment Verification Drawer */}
      <Drawer
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={`Booking ${activeItem?.booking_ref || ''}`}
      >
        {activeItem && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#9A978F]">Status</span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold uppercase border ${
                    PAYMENT_BADGE[activeItem.status]
                  }`}
                >
                  {activeItem.status}
                </span>
              </div>
              <div className="text-xs text-[#9A978F] pt-1">Vehicle</div>
              <div className="font-semibold text-[#C9A24B]">{activeItem.car_title || activeItem.car_id}</div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <div className="text-xs text-[#9A978F]">Customer</div>
                  <div className="font-semibold">{activeItem.full_name}</div>
                  <div className="text-xs text-[#9A978F]" dir="ltr">{activeItem.phone}</div>
                </div>
                <div>
                  <div className="text-xs text-[#9A978F]">Payment</div>
                  <div className="font-semibold" dir="ltr">{formatPKR(activeItem.amount_pkr)}</div>
                  <div className="text-xs uppercase text-[#9A978F]">
                    {activeItem.method} ({activeItem.wallet_number})
                  </div>
                </div>
              </div>
              {activeItem.cnic && (
                <div className="pt-2">
                  <div className="text-xs text-[#9A978F]">CNIC</div>
                  <div className="font-mono text-xs" dir="ltr">{activeItem.cnic}</div>
                </div>
              )}
              {activeItem.failure_reason && (
                <div className="pt-2 text-xs text-[#E5534B]">
                  Reason: {activeItem.failure_reason}
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className="p-4 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] space-y-1.5 text-xs">
              <div className="font-semibold text-[#F5F2EA] mb-1">Verification Timeline</div>
              <div className="text-[#9A978F]">Created: {formatDate(activeItem.created_at)}</div>
              {activeItem.verified_at && (
                <div className="text-[#3DBE7A]">Verified Paid: {formatDate(activeItem.verified_at)}</div>
              )}
              {activeItem.refunded_at && (
                <div className="text-[#9A978F]">Refunded: {formatDate(activeItem.refunded_at)}</div>
              )}
            </div>

            {/* Transaction ID & Notes */}
            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">JazzCash / Easypaisa Transaction ID</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={txDraft}
                  onChange={(e) => setTxDraft(e.target.value)}
                  placeholder="e.g. JC-84920144"
                  className="flex-1 h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm font-mono text-[#F5F2EA]"
                />
                <button
                  type="button"
                  onClick={() => runAction(activeItem.id, { transaction_id: txDraft }, 'Transaction ID saved.')}
                  className="px-3 rounded-xl border border-[#2A2A2E] bg-[#1A1A1D] text-xs font-semibold text-[#F5F2EA]"
                >
                  Save
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Admin Verification Notes</label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => runAction(activeItem.id, { admin_notes: notesDraft }, 'Notes saved.')}
                className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              {activeItem.status !== 'paid' && activeItem.status !== 'refunded' && (
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      activeItem.id,
                      { action: 'verify', transaction_id: txDraft || undefined },
                      'Payment verified as Paid.'
                    )
                  }
                  className="w-full py-2.5 rounded-xl bg-[#3DBE7A] text-[#0B0B0C] text-xs font-bold"
                >
                  Mark as Verified (Paid)
                </button>
              )}

              <button
                type="button"
                disabled={activeItem.status !== 'paid'}
                onClick={() =>
                  runAction(activeItem.id, { action: 'reserve_car' }, 'Vehicle status updated to Reserved.')
                }
                className="w-full py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Reserve Vehicle in Inventory
              </button>
              {activeItem.status !== 'paid' && (
                <p className="text-[11px] text-[#9A978F]">
                  Vehicle reservation is unlocked only after token payment is verified as Paid.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                {activeItem.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => setRejectTarget(activeItem)}
                    className="py-2.5 rounded-xl border border-[#E5534B]/40 text-[#E5534B] text-xs font-semibold"
                  >
                    Reject
                  </button>
                )}
                {activeItem.status === 'paid' && (
                  <button
                    type="button"
                    onClick={() => setRefundTarget(activeItem)}
                    className="py-2.5 rounded-xl border border-[#9A978F]/40 text-[#F5F2EA] text-xs font-semibold"
                  >
                    Mark Refunded
                  </button>
                )}
                <a
                  href={whatsappUrl(
                    activeItem.phone,
                    `Assalam-o-Alaikum ${activeItem.full_name}, regarding your Elite Motors token booking ${activeItem.booking_ref}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 rounded-xl bg-[#3DBE7A]/20 border border-[#3DBE7A]/40 text-[#3DBE7A] text-xs font-semibold text-center"
                >
                  WhatsApp Client
                </a>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Reject Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Token Payment"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#9A978F]">
            Specify why booking <span className="text-[#F5F2EA] font-mono">{rejectTarget?.booking_ref}</span> could not be verified:
          </p>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#9A978F]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!rejectTarget) return;
                await runAction(
                  rejectTarget.id,
                  { action: 'reject', failure_reason: rejectReason },
                  'Token payment marked as Rejected.'
                );
                setRejectTarget(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#E5534B] text-white text-xs font-semibold"
            >
              Confirm Reject
            </button>
          </div>
        </div>
      </Modal>

      {/* Refund Confirmation Modal */}
      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title="Confirm Token Refund"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#F5F2EA]">
            Mark booking <span className="font-mono text-[#C9A24B]">{refundTarget?.booking_ref}</span> (
            {refundTarget ? formatPKR(refundTarget.amount_pkr) : ''}) as refunded?
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRefundTarget(null)}
              className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#9A978F]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!refundTarget) return;
                await runAction(refundTarget.id, { action: 'refund' }, 'Booking marked as Refunded.');
                setRefundTarget(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold"
            >
              Confirm Refund
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
