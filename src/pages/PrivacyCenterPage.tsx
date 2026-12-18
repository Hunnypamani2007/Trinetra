import { Link } from 'react-router-dom';
import { EyeOff, Lock, ShieldCheck, Trash2 } from 'lucide-react';

export function PrivacyCenterPage() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="bg-gradient-to-br from-[#FCEBF0] to-[#FAF3F0] border border-[#F0D5DF] rounded-3xl p-6 sm:p-8 space-y-3">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#EEDEE2] text-[#8D546B]">
          Privacy &amp; Ethics Governance
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Privacy Center
        </h1>
        <p className="text-sm sm:text-base text-[#65525C] leading-relaxed">
          TRINETRA is engineered around strict data minimization, user-owned evidence control, and
          explicit boundaries on facial and personal media processing.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2.5">
          <Lock className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2C1B26]">
            Private-by-Default Storage
          </h2>
          <p className="text-sm text-[#65525C] leading-relaxed">
            Uploaded files are inspected ephemerally without permanent media retention by default.
            Saved vault records and reports belong exclusively to the authenticated owner.
          </p>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2.5">
          <EyeOff className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2C1B26]">
            No Public Facial Search or Face Database
          </h2>
          <p className="text-sm text-[#65525C] leading-relaxed">
            TRINETRA does not maintain any searchable database of women&apos;s faces, perform open
            web facial scraping, or attempt to identify individuals from imagery.
          </p>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2.5">
          <ShieldCheck className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2C1B26]">
            Consent-Based Processing &amp; Zero Unconsented Training
          </h2>
          <p className="text-sm text-[#65525C] leading-relaxed">
            Media submitted for inspection is never used to train AI or machine learning models
            without explicit, opt-in user consent.
          </p>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2.5">
          <Trash2 className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#2C1B26]">
            User-Controlled Deletion
          </h2>
          <p className="text-sm text-[#65525C] leading-relaxed">
            You can delete individual reports, evidence entries, incident logs, or wipe your entire
            local workspace at any time from Settings.
          </p>
        </article>
      </div>

      <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#65525C]">
          Manage preview retention or clear all workspace records directly in Settings.
        </p>
        <Link
          to="/settings"
          className="px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap shrink-0"
        >
          Open Settings
        </Link>
      </div>
    </div>
  );
}
