import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
          Terms &amp; Booking Policy
        </button>
      </div>

      <article className="p-6 md:p-8 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-6 text-sm text-[#9A978F] leading-relaxed">
        {tab === 'privacy' ? (
          <>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Information you submit</h2>
              <p>
                When you use this website, you may submit your name, phone number, email address, vehicle
                preferences, test-drive requests, trade-in details and photos, booking references, wallet
                transaction references, or messages sent to the showroom assistant. Do not send passwords,
                wallet PINs, one-time codes, or identity documents through the chat.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">How information is used</h2>
              <p>
                Submitted information is used to respond to enquiries, review trade-in requests, arrange
                requested viewings or test drives, and check booking payments. Public vehicle listings and
                showroom settings are displayed to visitors. Private trade-in photos and customer requests
                are intended for showroom administration.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Website service providers</h2>
              <p>
                The website uses Supabase for database, account, and file-storage services and Cloudflare
                for website hosting and, when enabled, AI assistant processing. Messages sent to the
                assistant are processed by the configured AI service to generate a response.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Questions or data requests</h2>
              <p>
                To ask about information you have submitted or request a correction, contact the showroom
                through the <Link to="/contact" className="text-[#E6C77A] underline">Contact page</Link>.
                The showroom may need to verify your identity before acting on a request.
              </p>
            </section>
          </>
        ) : (
          <>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Vehicle listings and availability</h2>
              <p>
                Vehicle information, prices, and availability can change. A website listing or enquiry does
                not by itself confirm that a vehicle is available or reserved. Confirm the current details
                with the showroom before making a purchase decision.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Manual wallet payments and booking status</h2>
              <p>
                Token bookings remain Pending Verification until the showroom verifies the submitted
                transaction reference. Do not transfer money unless the receiving account and amount have
                been published by the showroom and independently confirmed with its team. Never share a
                wallet PIN or one-time password.
              </p>
              <p className="mt-3">
                {siteSettings.refund_policy_text?.trim()
                  ? siteSettings.refund_policy_text
                  : 'Refund terms have not yet been published on this website. Confirm the applicable refund terms with the showroom before making a token payment.'}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Test-drive requests</h2>
              <p>
                A test-drive request is not a confirmed appointment. The showroom must confirm the vehicle,
                date, time, and location. Drivers must hold a valid driving licence and may be asked to
                present it before a test drive.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-xl font-semibold text-[#F5F2EA] mb-2">Finance estimates</h2>
              <p>
                EMI calculator results are estimates for comparison only. They are not a financing offer or
                approval. Confirm rates, fees, eligibility, and final terms directly with the relevant
                financial institution.
              </p>
            </section>
          </>
        )}
        <p className="border-t border-[#2A2A2E] pt-4 text-xs">
          This notice describes the website's current workflows. The showroom owner should review and
          approve the final legal wording, contact details, data-retention practices, and refund policy
          before production launch.
        </p>
      </article>
    </div>
  );
}
