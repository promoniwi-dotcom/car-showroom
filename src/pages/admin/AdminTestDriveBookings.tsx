import { useEffect, useMemo, useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/api';
import { TEST_DRIVE_TIME_SLOTS } from '../../config/constants';
import { whatsappUrl } from '../../lib/format';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import type { TestDrive, TestDriveStatus, TestDriveTimeSlot } from '../../types/database';

const STATUS_BADGE: Record<TestDriveStatus, string> = {
  pending: 'bg-[#E0A93B]/15 text-[#E0A93B] border-[#E0A93B]/30',
  confirmed: 'bg-[#3DBE7A]/15 text-[#3DBE7A] border-[#3DBE7A]/30',
  completed: 'bg-[#C9A24B]/15 text-[#C9A24B] border-[#C9A24B]/30',
  cancelled: 'bg-[#E5534B]/15 text-[#E5534B] border-[#E5534B]/30',
};

export default function AdminTestDriveBookings() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<TestDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | TestDriveStatus>('all');
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());

  const [activeItem, setActiveItem] = useState<TestDrive | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<TestDrive | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState<TestDriveTimeSlot>('12:00 PM');

  useEffect(() => {
    document.title = 'Test Drive Bookings — Elite Motors Admin';
    if (!token) return;
    setLoading(true);
    adminService
      .getTestDrives(token)
      .then((res) => setItems(res.items))
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load bookings.', 'error'))
      .finally(() => setLoading(false));
  }, [token, showToast]);

  const filtered = useMemo(() => {
    return items.filter((d) => (statusFilter === 'all' ? true : d.status === statusFilter));
  }, [items, statusFilter]);

  const updateDrive = async (id: string, patch: Partial<TestDrive>, successMsg = 'Booking updated.') => {
    if (!token) return;
    try {
      const res = await adminService.updateTestDrive(token, id, patch);
      setItems((prev) => prev.map((x) => (x.id === id ? res.item : x)));
      if (activeItem?.id === id) setActiveItem(res.item);
      showToast(successMsg, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to update booking.', 'error');
    }
  };

  const openReschedule = (item: TestDrive) => {
    setRescheduleTarget(item);
    setNewDate(item.preferred_date);
    setNewSlot(item.time_slot);
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleTarget || !newDate) return;
    await updateDrive(
      rescheduleTarget.id,
      { preferred_date: newDate, time_slot: newSlot, status: 'confirmed' },
      'Test drive rescheduled & confirmed.'
    );
    setRescheduleTarget(null);
  };

  const monthDays = useMemo(() => {
    const start = startOfMonth(calendarMonth);
    const end = endOfMonth(calendarMonth);
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  const leadingEmptyDays = useMemo(() => {
    return startOfMonth(calendarMonth).getDay();
  }, [calendarMonth]);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((st) => {
            const count = st === 'all' ? items.length : items.filter((d) => d.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
                    : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA] hover:border-[#C9A24B]/60'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-xl bg-[#141416] border border-[#2A2A2E] p-1">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'list' ? 'bg-[#C9A24B] text-[#0B0B0C]' : 'text-[#9A978F] hover:text-[#F5F2EA]'
            }`}
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">view_list</span>
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'calendar' ? 'bg-[#C9A24B] text-[#0B0B0C]' : 'text-[#9A978F] hover:text-[#F5F2EA]'
            }`}
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">calendar_month</span>
            Calendar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-sm text-[#9A978F]">
          Loading test drive bookings...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="event_busy"
          title="No test drive bookings found"
          description="Customer bookings submitted from car pages or the booking page will appear here."
        />
      ) : viewMode === 'list' ? (
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm text-left">
            <thead className="bg-[#1A1A1D] text-xs text-[#9A978F]">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Vehicle</th>
                <th className="p-4">Date & Slot</th>
                <th className="p-4">Location</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2E]">
              {filtered.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => {
                    setActiveItem(d);
                    setNotesDraft(d.admin_notes || '');
                  }}
                  className="hover:bg-[#1A1A1D] cursor-pointer"
                >
                  <td className="p-4">
                    <div className="font-semibold text-[#F5F2EA]">{d.full_name}</div>
                    <div className="text-xs text-[#9A978F]" dir="ltr">{d.phone}</div>
                  </td>
                  <td className="p-4 text-xs text-[#F5F2EA] font-medium max-w-[220px] truncate">
                    {d.car_title || d.car_id}
                  </td>
                  <td className="p-4">
                    <div className="text-xs font-semibold text-[#F5F2EA]" dir="ltr">{d.preferred_date}</div>
                    <div className="text-xs text-[#C9A24B]" dir="ltr">{d.time_slot}</div>
                  </td>
                  <td className="p-4 text-xs capitalize text-[#9A978F]">
                    {d.location_type === 'home' ? 'Home Delivery' : 'Showroom'}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase border ${
                        STATUS_BADGE[d.status]
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1.5">
                      {d.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => updateDrive(d.id, { status: 'confirmed' }, 'Booking confirmed.')}
                          className="px-2.5 py-1 rounded-lg bg-[#3DBE7A]/15 text-[#3DBE7A] text-xs font-semibold hover:bg-[#3DBE7A]/25"
                        >
                          Confirm
                        </button>
                      )}
                      {d.status !== 'completed' && d.status !== 'cancelled' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openReschedule(d)}
                            className="px-2.5 py-1 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] text-[#F5F2EA] text-xs hover:border-[#C9A24B]"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDrive(d.id, { status: 'completed' }, 'Marked as completed.')}
                            className="px-2.5 py-1 rounded-lg bg-[#C9A24B]/15 text-[#C9A24B] text-xs font-semibold hover:bg-[#C9A24B]/25"
                          >
                            Complete
                          </button>
                        </>
                      )}
                      <a
                        href={whatsappUrl(
                          d.phone,
                          `Assalam-o-Alaikum ${d.full_name}, regarding your Elite Motors test drive for ${
                            d.car_title || 'your selected vehicle'
                          } on ${d.preferred_date} at ${d.time_slot}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-[#3DBE7A]/15 text-[#3DBE7A] text-xs font-semibold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Calendar Month Grid View */
        <div className="rounded-2xl bg-[#141416] border border-[#2A2A2E] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#F5F2EA]">
              {format(calendarMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
                className="w-9 h-9 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#F5F2EA] hover:border-[#C9A24B]"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date())}
                className="px-3 h-9 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] text-xs font-semibold text-[#F5F2EA]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="w-9 h-9 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] flex items-center justify-center text-[#F5F2EA] hover:border-[#C9A24B]"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-[#9A978F] uppercase">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="py-1">{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingEmptyDays }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[92px] rounded-xl bg-[#0B0B0C]/40 border border-[#2A2A2E]/40" />
            ))}
            {monthDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const dayBookings = filtered.filter((b) => b.preferred_date === iso);
              return (
                <div
                  key={iso}
                  className="min-h-[92px] rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] p-2 flex flex-col gap-1"
                >
                  <div className="text-xs font-semibold text-[#9A978F]">{format(day, 'd')}</div>
                  <div className="space-y-1 overflow-y-auto">
                    {dayBookings.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setActiveItem(b);
                          setNotesDraft(b.admin_notes || '');
                        }}
                        className={`w-full text-left px-1.5 py-1 rounded text-[10px] font-medium truncate border ${
                          STATUS_BADGE[b.status]
                        }`}
                        title={`${b.time_slot} — ${b.full_name} (${b.car_title || ''})`}
                      >
                        {b.time_slot} · {b.full_name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        title={`Test Drive · ${activeItem?.full_name || ''}`}
      >
        {activeItem && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-2">
              <div className="text-xs text-[#9A978F]">Vehicle</div>
              <div className="font-semibold text-[#C9A24B]">{activeItem.car_title || activeItem.car_id}</div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <div className="text-xs text-[#9A978F]">Date & Slot</div>
                  <div className="font-semibold" dir="ltr">
                    {activeItem.preferred_date} · {activeItem.time_slot}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#9A978F]">Location</div>
                  <div className="font-semibold capitalize">
                    {activeItem.location_type === 'home' ? 'Home / Office' : 'Showroom'}
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <div className="text-xs text-[#9A978F]">Phone</div>
                <div className="font-semibold" dir="ltr">{activeItem.phone}</div>
              </div>
              {activeItem.notes && (
                <div className="pt-2">
                  <div className="text-xs text-[#9A978F]">Customer Notes</div>
                  <p className="text-xs text-[#F5F2EA] mt-0.5">{activeItem.notes}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Booking Status</label>
              <select
                value={activeItem.status}
                onChange={(e) => updateDrive(activeItem.id, { status: e.target.value as TestDriveStatus })}
                className="w-full h-10 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#9A978F] mb-1.5">Admin Notes</label>
              <textarea
                rows={4}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => updateDrive(activeItem.id, { admin_notes: notesDraft }, 'Notes saved.')}
                placeholder="Assign sales specialist or note driver verification..."
                className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openReschedule(activeItem)}
                className="py-2.5 rounded-xl border border-[#C9A24B] text-[#C9A24B] text-xs font-semibold"
              >
                Reschedule
              </button>
              <button
                type="button"
                onClick={() => updateDrive(activeItem.id, { status: 'cancelled' }, 'Booking cancelled.')}
                className="py-2.5 rounded-xl border border-[#E5534B]/40 text-[#E5534B] text-xs font-semibold"
              >
                Cancel Booking
              </button>
            </div>

            <div className="flex gap-3">
              <a
                href={`tel:${activeItem.phone}`}
                className="flex-1 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold text-center"
              >
                Call Client
              </a>
              <a
                href={whatsappUrl(
                  activeItem.phone,
                  `Assalam-o-Alaikum ${activeItem.full_name}, your Elite Motors test drive for ${
                    activeItem.car_title || 'the vehicle'
                  } is scheduled on ${activeItem.preferred_date} at ${activeItem.time_slot}.`
                )}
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

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Test Drive"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#9A978F] mb-1.5">Preferred Date</label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1.5">Time Slot</label>
            <select
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value as TestDriveTimeSlot)}
              className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
            >
              {TEST_DRIVE_TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="px-4 py-2 rounded-xl border border-[#2A2A2E] text-xs font-semibold text-[#9A978F]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveReschedule}
              className="px-4 py-2 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold"
            >
              Save & Confirm
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
