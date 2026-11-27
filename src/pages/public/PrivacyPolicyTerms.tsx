import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings';

export default function PrivacyPolicyTerms() {
  const { siteSettings } = useSiteSettings();
  const location = useLocation();
  const [tab, setTab] = useState<'privacy' | 'terms'>(location.hash === '#terms' ? 'terms' : 'privacy');

  useEffect(() => {
    document.title = `Privacy Policy & Terms — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-10 md:py-16">
      <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA] mb-6">
        Privacy Policy &amp; Terms of Service
      </h1>

      <div className="flex gap-2 mb-8">
        <button
          type="button"
          onClick={() => setTab('privacy')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold border ${
            tab === 'privacy'
              ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
              : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
          }`}
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => setTab('terms')}
          className={`px-5 py-2.5 rounded-xl text-sm font-semibold border ${
            tab === 'terms'
              ? 'bg-[#C9A24B] text-[#0B0B0C] border-[#C9A24B]'
              : 'bg-[#141416] border-[#2A2A2E] text-[#F5F2EA]'
          }`}
        >
          Terms &amp; Token Policy
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <aside className="md:col-span-4 p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] md:sticky md:top-24 text-xs space-y-2">
          <div className="font-semibold text-[#C9A24B] mb-2">Contents</div>
          <a href="#section-1" className="block text-[#9A978F] hover:text-[#F5F2EA]">1. Information We Collect</a>
          <a href="#section-2" className="block text-[#9A978F] hover:text-[#F5F2EA]">2. Booking Tokens &amp; Refunds</a>
          <a href="#section-3" className="block text-[#9A978F] hover:text-[#F5F2EA]">3. Inspection &amp; Pricing</a>
        </aside>

        <article className="md:col-span-8 p-6 md:p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-6 text-sm text-[#9A978F] leading-relaxed">
          {tab === 'privacy' ? (
            <>
              <section id="section-1">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">1. Information We Collect</h2>
                <p>
                  {siteSettings.showroom_name} collects only the contact details you voluntarily submit for vehicle inquiries, test drive appointments, booking token reservations, and trade-in valuations. Wishlist and comparison shortlists remain strictly in your browser storage.
                </p>
              </section>
              <section id="section-2">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">2. How We Use Contact Details</h2>
                <p>
                  Your phone number (+92) and optional email/CNIC are used solely to verify bookings, arrange test drives, and prepare biometric ownership transfer documents. We never sell client information to third parties.
                </p>
              </section>
              <section id="section-3">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">3. Contact &amp; Data Requests</h2>
                <p>
                  To request updates or deletion of your inquiry records, email {siteSettings.contact_email} or call {siteSettings.contact_phone}.
                </p>
              </section>
            </>
          ) : (
            <>
              <section id="section-1">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">1. Vehicle Reservations &amp; Tokens</h2>
                <p>
                  {siteSettings.refund_policy_text} Token reservations enter Pending Verification until verified by our accounting desk or payment provider.
                </p>
              </section>
              <section id="section-2">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">2. Test Drive Eligibility</h2>
                <p>
                  All test drivers must present an original valid driving license prior to driving any showroom vehicle.
                </p>
              </section>
              <section id="section-3">
                <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">3. EMI Estimates</h2>
                <p>
                  Monthly installment projections on the EMI Calculator are indicative estimates subject to formal bank credit approval.
                </p>
              </section>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
