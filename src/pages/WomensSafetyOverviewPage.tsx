import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch, FileText, FolderLock, LifeBuoy, Lock } from 'lucide-react';
import { PastelEditorialImage } from '../components/PastelEditorialImage';
import { useWorkspace } from '../context/WorkspaceContext';
import womensSafetyImg from '../assets/images/trinetra_womens_safety_1797517936430.jpg';

export function WomensSafetyOverviewPage() {
  const { evidence, incidents, investigations } = useWorkspace();

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-br from-[#EFF3E8] to-[#F6F8F2] border border-[#D6E0CD] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#D6E0CD] text-[#5B6D52]">
            Module 02 · Women&apos;s Safety
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Women&apos;s Digital Safety &amp; Privacy
          </h1>
          <p className="text-sm sm:text-base text-[#65525C] max-w-2xl leading-relaxed">
            Investigate suspected photo misuse, preserve digital evidence safely in your private
            workspace, document cyber-harassment incidents, and access verified support channels.
          </p>
        </div>
        <div className="w-full md:w-52 shrink-0 aspect-[4/3] rounded-2xl overflow-hidden border border-[#D6E0CD] bg-white">
          <PastelEditorialImage
            src={womensSafetyImg}
            alt="Women's Digital Safety & Privacy editorial artwork"
            fallbackTitle="Women's Digital Safety & Privacy"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF3E8] border border-[#D6E0CD] text-[#5B6D52] flex items-center justify-center">
              <FileSearch className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
              Photo Misuse Investigation
            </h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Dual-track check for same-person verification, AI/manipulation screening, ELA,
              RGB pixel comparison, and metadata inspection with an 8-section report.
            </p>
            <p className="text-xs text-[#8E7B84] tabular-nums">
              {investigations.length} saved investigation{investigations.length === 1 ? '' : 's'}
            </p>
          </div>
          <Link
            to="/womens-safety/image-investigation"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6D52] hover:underline underline-offset-4"
          >
            Start Photo Investigation
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF3E8] border border-[#D6E0CD] text-[#5B6D52] flex items-center justify-center">
              <FolderLock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
              Digital Evidence Vault
            </h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Organize private case references, incident dates, descriptions, and SHA-256 checksums
              with full owner control over deletion and export.
            </p>
            <p className="text-xs text-[#8E7B84] tabular-nums">
              {evidence.length} saved evidence record{evidence.length === 1 ? '' : 's'}
            </p>
          </div>
          <Link
            to="/womens-safety/evidence-vault"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6D52] hover:underline underline-offset-4"
          >
            Open Evidence Vault
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF3E8] border border-[#D6E0CD] text-[#5B6D52] flex items-center justify-center">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
              Incident Documentation
            </h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Create structured timelines of online harassment, impersonation, or non-consensual
              sharing, including platform names and preserved URLs.
            </p>
            <p className="text-xs text-[#8E7B84] tabular-nums">
              {incidents.length} documented incident{incidents.length === 1 ? '' : 's'}
            </p>
          </div>
          <Link
            to="/womens-safety/incident-documentation"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6D52] hover:underline underline-offset-4"
          >
            Document an Incident
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              Help &amp; Emergency Resources (India)
            </h2>
          </div>
          <p className="text-sm text-[#65525C] leading-relaxed">
            Direct links to the National Cyber Crime Reporting Portal (cybercrime.gov.in), Emergency
            112, and Women Helpline 181, along with safe reporting guidance.
          </p>
          <Link
            to="/resources"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B6D52] hover:underline underline-offset-4"
          >
            View Support Resources
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="bg-white border border-[#F0D5DF] rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              Privacy &amp; Dignity Commitments
            </h2>
          </div>
          <p className="text-sm text-[#65525C] leading-relaxed">
            No public facial search, no database of women&apos;s faces, private-by-default storage,
            and zero AI training on uploaded media without explicit consent.
          </p>
          <Link
            to="/privacy"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8D546B] hover:underline underline-offset-4"
          >
            Open Privacy Center
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
