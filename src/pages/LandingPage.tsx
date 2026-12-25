import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  FileSearch,
  FileText,
  FolderLock,
  Lock,
  Play,
  Search,
  Shield,
  ShieldCheck,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { PastelEditorialImage } from '../components/PastelEditorialImage';
import heroSerenityImg from '../assets/images/trinetra_hero_serenity_1797517940327.jpg';
import mediaIntelligenceImg from '../assets/images/trinetra_media_intelligence_1797517933032.jpg';
import womensSafetyImg from '../assets/images/trinetra_womens_safety_1797517936430.jpg';

export function LandingPage() {
  return (
    <div id="top" className="bg-[#FCF6F3]">
      {/* Hero Section: Soft Ivory & Blush Editorial Canvas */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FAF3F0] via-[#FCF6F3] to-[#FCEBF0]/65 border-b border-[#EEDEE2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:pt-14 lg:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1
                className="font-display font-semibold tracking-tight text-[#2C1B26] leading-[1.1]"
                style={{ fontSize: 'clamp(2.4rem, 4.3vw, 3.65rem)', textWrap: 'balance' }}
              >
                See Beyond the{' '}
                <span className="font-serif italic font-semibold text-[#8D546B] underline decoration-[#D8BEC8] decoration-2 underline-offset-8">
                  Surface.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#65525C] leading-relaxed max-w-xl">
                An intelligent platform to investigate digital media authenticity and strengthen
                digital privacy.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full shadow-xs transition-colors whitespace-nowrap shrink-0"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#modules"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-medium text-[#8D546B] bg-white border border-[#DEC8D0] hover:bg-[#FAF1EE] rounded-full transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 text-[#8D546B]" aria-hidden="true" />
                  Explore Platform
                </a>
              </div>
            </div>

            {/* Same Hero Illustration without unnecessary animation */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-[#EEDEE2] bg-[#FAF1EE] shadow-xs aspect-[4/3]">
                <PastelEditorialImage
                  src={heroSerenityImg}
                  alt="Serene editorial portrait representing calm digital protection across images, audio, and personal privacy"
                  fallbackTitle="TRINETRA Digital Forensics & Privacy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Bottom Trust Strip */}
          <div className="mt-10 bg-white/90 border border-[#EEDEE2] text-[#65525C] rounded-2xl px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm font-medium">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#8D546B] shrink-0" aria-hidden="true" />
              <span>Private-by-default evidence handling</span>
            </div>
            <span className="hidden sm:inline-block h-4 w-px bg-[#EEDEE2]" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#8D546B] shrink-0" aria-hidden="true" />
              <span>Transparent AI limitations</span>
            </div>
            <span className="hidden sm:inline-block h-4 w-px bg-[#EEDEE2]" aria-hidden="true" />
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#5B6D52] shrink-0" aria-hidden="true" />
              <span>No public facial search database</span>
            </div>
          </div>
        </div>
      </section>

      {/* Two Equally Important Core Modules */}
      <section id="modules" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Module 1: Media Authenticity Intelligence (Soft Blush Card) */}
          <article
            id="media-intelligence"
            className="bg-gradient-to-br from-[#FCEBF0] to-[#FAF3F0] border border-[#F0D5DF] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6"
          >
            <div className="flex-1 space-y-4">
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#EEDEE2] text-[#8D546B]">
                Media Intelligence
              </span>
              <h2 className="font-display text-2xl sm:text-[1.7rem] font-semibold text-[#2C1B26] leading-tight">
                Media Authenticity Intelligence
              </h2>
              <p className="text-sm text-[#65525C] leading-relaxed">
                Investigate images, videos and audio for potential AI generation and manipulation.
              </p>
              <div className="pt-1">
                <Link
                  to="/media-intelligence"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap"
                >
                  Analyze Media
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="w-full sm:w-48 md:w-52 shrink-0 aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden border border-[#EEDEE2] bg-white">
              <PastelEditorialImage
                src={mediaIntelligenceImg}
                alt="Editorial illustration showing image, video, and audio inspection cards"
                fallbackTitle="Media Authenticity Intelligence"
                className="w-full h-full object-cover"
              />
            </div>
          </article>

          {/* Module 2: Women's Digital Safety & Privacy (Soft Sage Card) */}
          <article
            id="womens-safety"
            className="bg-gradient-to-br from-[#EFF3E8] to-[#F6F8F2] border border-[#D6E0CD] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6"
          >
            <div className="flex-1 space-y-4">
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#D6E0CD] text-[#5B6D52]">
                Women&apos;s Safety
              </span>
              <h2 className="font-display text-2xl sm:text-[1.7rem] font-semibold text-[#2C1B26] leading-tight">
                Women&apos;s Digital Safety &amp; Privacy
              </h2>
              <p className="text-sm text-[#65525C] leading-relaxed">
                Investigate suspected photo misuse, preserve digital evidence and access
                responsible digital safety guidance.
              </p>
              <div className="pt-1">
                <Link
                  to="/womens-safety"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors whitespace-nowrap"
                >
                  Get Support
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="w-full sm:w-48 md:w-52 shrink-0 aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden border border-[#D6E0CD] bg-white">
              <PastelEditorialImage
                src={womensSafetyImg}
                alt="Editorial shield illustration with serene woman silhouette and botanical leaves"
                fallbackTitle="Women's Digital Safety & Privacy"
                className="w-full h-full object-cover"
              />
            </div>
          </article>
        </div>
      </section>

      {/* How It Works (4-Step Flow) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26] tracking-tight">
            How It Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          <div className="flex items-start gap-3.5 bg-white border border-[#EEDEE2] rounded-2xl p-5">
            <div className="w-11 h-11 rounded-full bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center shrink-0">
              <UploadCloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h3 className="font-display text-sm font-semibold text-[#2C1B26]">1. Upload</h3>
              <p className="text-xs text-[#65525C] leading-relaxed">
                Add your media file (image, video or audio) or comparison photo.
              </p>
            </div>
            <ChevronRight className="hidden md:block w-4 h-4 text-[#C2A9B2] shrink-0 self-center" aria-hidden="true" />
          </div>

          <div className="flex items-start gap-3.5 bg-white border border-[#EEDEE2] rounded-2xl p-5">
            <div className="w-11 h-11 rounded-full bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center shrink-0">
              <Search className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h3 className="font-display text-sm font-semibold text-[#2C1B26]">2. Analyze</h3>
              <p className="text-xs text-[#65525C] leading-relaxed">
                Inspect hashes, headers, streams, and visual manipulation indicators.
              </p>
            </div>
            <ChevronRight className="hidden md:block w-4 h-4 text-[#C2A9B2] shrink-0 self-center" aria-hidden="true" />
          </div>

          <div className="flex items-start gap-3.5 bg-white border border-[#EEDEE2] rounded-2xl p-5">
            <div className="w-11 h-11 rounded-full bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h3 className="font-display text-sm font-semibold text-[#2C1B26]">3. Get Report</h3>
              <p className="text-xs text-[#65525C] leading-relaxed">
                Receive a structured, plain-language report with clear limitations.
              </p>
            </div>
            <ChevronRight className="hidden md:block w-4 h-4 text-[#C2A9B2] shrink-0 self-center" aria-hidden="true" />
          </div>

          <div className="flex items-start gap-3.5 bg-white border border-[#D6E0CD] rounded-2xl p-5">
            <div className="w-11 h-11 rounded-full bg-[#EFF3E8] border border-[#D6E0CD] text-[#5B6D52] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h3 className="font-display text-sm font-semibold text-[#2C1B26]">4. Stay Informed</h3>
              <p className="text-xs text-[#65525C] leading-relaxed">
                Preserve evidence safely and make informed choices in the digital world.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why TRINETRA + Privacy Commitments */}
      <section className="py-16 bg-[#FAF1EE]/75 border-y border-[#EEDEE2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-[#8D546B]">Why TRINETRA &amp; Privacy Commitments</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26] tracking-tight">
              Built around dignity, restraint and verifiable facts
            </h2>
            <p className="text-sm sm:text-base text-[#65525C] leading-relaxed">
              Digital manipulation and non-consensual image misuse affect real lives. TRINETRA
              avoids sensationalism, never claims impossible certainty, and protects the privacy of
              every file you review.
            </p>
            <div className="pt-2">
              <Link
                to="/privacy"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#8D546B] hover:underline underline-offset-4"
              >
                Read the Privacy Center commitments
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2">
              <Lock className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#2C1B26]">
                Private-by-Default Storage
              </h3>
              <p className="text-sm text-[#65525C] leading-relaxed">
                Your evidence records and forensic reports remain scoped strictly to your account
                with one-click user-controlled deletion.
              </p>
            </div>

            <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2">
              <Shield className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#2C1B26]">
                No Database of Women&apos;s Faces
              </h3>
              <p className="text-sm text-[#65525C] leading-relaxed">
                TRINETRA performs no public facial scraping or biometric indexing, and never trains
                models on private uploaded media without explicit consent.
              </p>
            </div>

            <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2">
              <FileSearch className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#2C1B26]">
                Honest Uncertainty Reporting
              </h3>
              <p className="text-sm text-[#65525C] leading-relaxed">
                Absence of detected anomalies never proves media is genuine. Every report states
                limitations clearly alongside observations.
              </p>
            </div>

            <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-2">
              <FolderLock className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#2C1B26]">
                Direct India Support Links
              </h3>
              <p className="text-sm text-[#65525C] leading-relaxed">
                Immediate access to National Cyber Crime Reporting Portal, Emergency 112, and Women
                Helpline 181 without false promises.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-br from-[#FCEBF0]/60 to-white border border-[#EEDEE2] rounded-3xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium text-[#8D546B]">About TRINETRA</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
              Designed for calm clarity in high-stress situations
            </h2>
            <p className="text-sm sm:text-base text-[#65525C] leading-relaxed">
              Whether verifying suspicious media before sharing or preserving documentation during an
              online harassment incident, TRINETRA provides structured tools built for everyday
              reliability on standard laptops and mobile devices.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/login"
              className="px-6 py-2.5 text-sm font-medium text-[#2C1B26] bg-white border border-[#EEDEE2] hover:bg-[#FAF1EE] rounded-full transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
