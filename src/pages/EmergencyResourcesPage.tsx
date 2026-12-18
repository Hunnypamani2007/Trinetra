import { ExternalLink, PhoneCall, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export function EmergencyResourcesPage() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="bg-gradient-to-br from-[#EFF3E8] to-[#F6F8F2] border border-[#D6E0CD] rounded-3xl p-6 sm:p-8 space-y-3">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#D6E0CD] text-[#5B6D52]">
          Module 02 · Support &amp; Reporting
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Help and Emergency Resources
        </h1>
        <p className="text-sm sm:text-base text-[#65525C] leading-relaxed">
          If you are experiencing online harassment, impersonation, or non-consensual sharing of
          images, you are not alone. Use the verified India-specific reporting channels and safety
          guidance below.
        </p>
      </div>

      {/* Verified India Helplines */}
      <section aria-label="Official India Helplines" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <article className="bg-white border border-[#D6E0CD] rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#5B6D52]">Official Portal</p>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
              National Cyber Crime Reporting Portal
            </h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Report cybercrime, online harassment, and non-consensual media sharing to law
              enforcement in India.
            </p>
          </div>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors whitespace-nowrap"
          >
            Visit cybercrime.gov.in
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </article>

        <article className="bg-white border border-[#F0D5DF] rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#8D546B]">Immediate Safety</p>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Emergency: 112</h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              National emergency response number across India for immediate police, fire, or
              personal safety assistance.
            </p>
          </div>
          <a
            href="tel:112"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap"
          >
            <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
            Call 112
          </a>
        </article>

        <article className="bg-white border border-[#D6E0CD] rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#5B6D52]">24×7 Support</p>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
              Women Helpline: 181
            </h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Dedicated women&apos;s helpline in India providing crisis support, guidance, and
              referral to local support services.
            </p>
          </div>
          <a
            href="tel:181"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] rounded-full transition-colors whitespace-nowrap"
          >
            <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
            Call 181
          </a>
        </article>
      </section>

      {/* Responsible Guidance */}
      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
            Supportive, Practical Steps
          </h2>
        </div>

        <ul className="space-y-2.5 text-sm text-[#65525C] leading-relaxed list-disc pl-5">
          <li>
            Preserve URLs, profile handles, message logs, and unedited screenshots in your{' '}
            <Link to="/womens-safety/evidence-vault" className="text-[#5B6D52] font-medium underline">
              Digital Evidence Vault
            </Link>{' '}
            before blocking accounts or deleting threads.
          </li>
          <li>
            Use{' '}
            <Link
              to="/womens-safety/incident-documentation"
              className="text-[#5B6D52] font-medium underline"
            >
              Incident Documentation
            </Link>{' '}
            to keep dates and platform details organized when filing a complaint on{' '}
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noreferrer"
              className="text-[#8D546B] font-medium underline"
            >
              cybercrime.gov.in
            </a>
            .
          </li>
          <li>
            TRINETRA helps organize and verify technical evidence, but cannot automatically remove
            content from third-party platforms or guarantee identification of perpetrators.
          </li>
        </ul>
      </section>
    </div>
  );
}
