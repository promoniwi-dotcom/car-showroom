import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { IMG_SHOWROOM_GALLERY } from '../../config/images';

export default function AboutUs() {
  const { siteSettings, teamMembers, testimonials } = useSiteSettings();

  useEffect(() => {
    document.title = `About Us — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-16 space-y-16">
      {/* Story & Showroom Visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C9A24B]">Our Heritage</p>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#F5F2EA]">
            Redefining Automotive Trust in Pakistan
          </h1>
          <p className="text-base text-[#9A978F] leading-relaxed">
            Founded in Lahore, {siteSettings.showroom_name} pairs boutique hospitality with engineering rigor. Every pre-owned vehicle is subjected to a documented 200-point diagnostic inspection, paint-depth check, and excise file verification before reaching our showroom floor.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4">
            {[
              { val: '200+', label: 'Inspection Points' },
              { val: '1,400+', label: 'Cars Delivered' },
              { val: '48 Hrs', label: 'Token Protection' },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-2xl bg-[#141416] border border-[#2A2A2E]">
                <div className="text-2xl font-bold text-[#C9A24B] tabular-nums">{stat.val}</div>
                <div className="text-xs text-[#9A978F] mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6">
          <img
            src={IMG_SHOWROOM_GALLERY}
            alt={`${siteSettings.showroom_name} Showroom Lounge`}
            referrerPolicy="no-referrer"
            className="w-full rounded-2xl border border-[#2A2A2E] object-cover"
          />
        </div>
      </section>

      {/* Team */}
      <section>
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-6">Leadership &amp; Specialists</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamMembers.map((member) => (
            <article key={member.id} className="p-5 rounded-2xl bg-[#141416] border border-[#2A2A2E] text-center">
              {member.photo_url && (
                <img
                  src={member.photo_url}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 mx-auto rounded-2xl object-cover mb-4 border border-[#2A2A2E]"
                />
              )}
              <h3 className="font-serif text-lg font-semibold text-[#F5F2EA]">{member.name}</h3>
              <p className="text-xs text-[#C9A24B] mt-1">{member.role_title}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {testimonials.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#F5F2EA] mb-6">Client Voices</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.id} className="p-6 rounded-2xl bg-[#1A1A1D] border border-[#2A2A2E]">
                <p className="text-sm text-[#F5F2EA] leading-relaxed mb-4">“{t.body}”</p>
                <div className="text-sm font-semibold text-[#C9A24B]">{t.customer_name}</div>
                {t.car_label && <div className="text-xs text-[#9A978F]">{t.car_label}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="p-8 rounded-2xl bg-[#1A1A1D] border border-[#C9A24B]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#F5F2EA]">Visit Our Flagship Showroom</h2>
          <p className="text-sm text-[#9A978F] mt-1">{siteSettings.address}</p>
        </div>
        <Link
          to="/contact"
          className="px-6 py-3 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold whitespace-nowrap shrink-0"
        >
          Contact Concierge
        </Link>
      </section>
    </div>
  );
}
