import React, { useEffect, useState } from 'react';
import { INQUIRY_SUBJECTS } from '../../config/constants';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { useToast } from '../../hooks/useToast';
import { inquiriesService } from '../../services/api';
import { isValidPakistaniPhone, normalizePakistaniPhone, whatsappUrl } from '../../lib/format';
import type { InquirySubject } from '../../types/database';

export default function ContactUs() {
  const { siteSettings } = useSiteSettings();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+92');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState<InquirySubject>('car_availability_pricing');
  const [message, setMessage] = useState('');
  const [hp, setHp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = `Contact Us — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normPhone = normalizePakistaniPhone(phone);
    if (!name.trim() || !isValidPakistaniPhone(normPhone)) {
      showToast('Please enter your name and valid Pakistani phone (+923XXXXXXXXX).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await inquiriesService.submit({
        p_name: name.trim(),
        p_phone: normPhone,
        p_email: email.trim() || null,
        p_subject: subject,
        p_message: message.trim(),
        p_source: 'website_form',
        website_hp: hp,
      });
      setSent(true);
      setName('');
      setPhone('+92');
      setEmail('');
      setMessage('');
      showToast('Thank you! We will contact you shortly.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-16">
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA] mb-2">Contact Concierge</h1>
      <p className="text-sm text-[#9A978F] mb-8">
        Reach our showroom team directly by phone, WhatsApp, or visit us in person.
      </p>

      {/* Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <a
          href={`tel:${(siteSettings.contact_phone || '').replace(/\s+/g, '')}`}
          className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] hover:border-[#C9A24B] transition-colors"
        >
          <span className="material-symbols-outlined text-2xl text-[#C9A24B] mb-2" aria-hidden="true">call</span>
          <div className="text-xs text-[#9A978F]">Direct Phone</div>
          <div className="text-sm font-semibold text-[#F5F2EA] mt-1" dir="ltr">{siteSettings.contact_phone}</div>
        </a>

        <a
          href={whatsappUrl(siteSettings.whatsapp_number)}
          target="_blank"
          rel="noopener noreferrer"
          className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] hover:border-[#3DBE7A] transition-colors"
        >
          <span className="material-symbols-outlined text-2xl text-[#3DBE7A] mb-2" aria-hidden="true">chat</span>
          <div className="text-xs text-[#9A978F]">WhatsApp Concierge</div>
          <div className="text-sm font-semibold text-[#F5F2EA] mt-1" dir="ltr">{siteSettings.contact_phone}</div>
        </a>

        <a
          href={`mailto:${siteSettings.contact_email || ''}`}
          className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] hover:border-[#C9A24B] transition-colors"
        >
          <span className="material-symbols-outlined text-2xl text-[#C9A24B] mb-2" aria-hidden="true">mail</span>
          <div className="text-xs text-[#9A978F]">Email</div>
          <div className="text-sm font-semibold text-[#F5F2EA] mt-1 truncate">{siteSettings.contact_email}</div>
        </a>

        <div className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
          <span className="material-symbols-outlined text-2xl text-[#C9A24B] mb-2" aria-hidden="true">location_on</span>
          <div className="text-xs text-[#9A978F]">Showroom Address</div>
          <div className="text-xs font-medium text-[#F5F2EA] mt-1 leading-relaxed">{siteSettings.address}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#F5F2EA]">Send a Message</h2>
          {sent && (
            <div className="p-3.5 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-xs text-[#3DBE7A]">
              Thank you! Your inquiry has been logged and our team will contact you shortly.
            </div>
          )}
          <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} className="hidden" aria-hidden="true" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Full Name *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Phone (+92) *</label>
              <input type="tel" required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Email (Optional)</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
            </div>
            <div>
              <label className="block text-xs text-[#9A978F] mb-1">Subject</label>
              <select value={subject} onChange={(e) => setSubject(e.target.value as InquirySubject)} className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]">
                {INQUIRY_SUBJECTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.labelEn}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#9A978F] mb-1">Message</label>
            <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full p-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]" />
          </div>
          <button type="submit" disabled={submitting} className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50">
            {submitting ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
            <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-4">Showroom Working Hours</h2>
            <dl className="space-y-3 text-sm">
              {siteSettings.working_hours.map((row) => (
                <div key={row.label} className="flex justify-between gap-4 pb-2 border-b border-[#2A2A2E]">
                  <dt className="text-[#9A978F]">{row.label}</dt>
                  <dd className="font-medium text-[#F5F2EA] text-end">{row.hours}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E] space-y-3">
            <h3 className="font-serif text-lg font-semibold text-[#F5F2EA]">Directions to Showroom</h3>
            <p className="text-xs text-[#9A978F] leading-relaxed">{siteSettings.address}</p>
            {siteSettings.map_url && (
              <a
                href={siteSettings.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-xs font-semibold"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">directions</span>
                <span>Get Directions</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
