import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowRight, ChevronDown, Home, Menu, User, X } from 'lucide-react';
import { TrinetraLogo } from '../components/TrinetraLogo';
import { useWorkspace } from '../context/WorkspaceContext';

function PublicNavbarActions() {
  const { isGoogleAuthenticated, isStage1SessionActive, profile } = useWorkspace();
  const isSignedIn = isGoogleAuthenticated || isStage1SessionActive;

  if (isSignedIn) {
    return (
      <div className="hidden sm:flex items-center gap-4">
        <Link
          to="/profile"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#2C1B26] hover:text-[#8D546B] transition-colors max-w-[160px]"
          title={profile.email}
        >
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt=""
              className="w-6 h-6 rounded-full object-cover border border-[#EEDEE2] shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <User className="w-4 h-4 text-[#65525C] shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{profile.displayName}</span>
        </Link>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap"
        >
          Workspace
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="hidden sm:flex items-center gap-4">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2C1B26] hover:text-[#8D546B] transition-colors"
      >
        <User className="w-4 h-4 text-[#65525C]" aria-hidden="true" />
        Login
      </Link>
      <Link
        to="/register"
        className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
      >
        Get Started
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function PublicMobileAuthLinks({ onNavigate }: { onNavigate: () => void }) {
  const { isGoogleAuthenticated, isStage1SessionActive } = useWorkspace();
  const isSignedIn = isGoogleAuthenticated || isStage1SessionActive;

  if (isSignedIn) {
    return (
      <>
        <Link
          to="/profile"
          onClick={onNavigate}
          className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#FAF1EE]"
        >
          Profile &amp; Account
        </Link>
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="block text-center mt-2 px-4 py-2.5 rounded-full text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B]"
        >
          Open Workspace
        </Link>
      </>
    );
  }

  return (
    <>
      <Link
        to="/login"
        onClick={onNavigate}
        className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#FAF1EE]"
      >
        Login
      </Link>
      <Link
        to="/register"
        onClick={onNavigate}
        className="block text-center mt-2 px-4 py-2.5 rounded-full text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B]"
      >
        Get Started
      </Link>
    </>
  );
}

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'media' | 'safety' | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF6F3] text-[#2C1B26]">
      {/* White Top Navbar with subtle border */}
      <header className="sticky top-0 z-40 pt-3 px-4 sm:px-6 lg:px-8 no-print">
        <div className="max-w-7xl mx-auto bg-white/95 backdrop-blur-sm border border-[#EEDEE2] rounded-2xl shadow-[0_4px_20px_rgba(44,27,38,0.04)] px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark */}
          <TrinetraLogo size="sm" to="/" />

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#65525C]"
          >
            <Link
              to="/#top"
              className="inline-flex items-center gap-1.5 text-[#2C1B26] font-semibold border-b-2 border-[#8D546B] py-1 whitespace-nowrap shrink-0"
            >
              <Home className="w-3.5 h-3.5 text-[#8D546B]" aria-hidden="true" />
              Home
            </Link>
            <Link
              to="/#about"
              className="hover:text-[#8D546B] transition-colors whitespace-nowrap shrink-0 py-1"
            >
              About
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('media')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'media' ? null : 'media'))}
                aria-expanded={openDropdown === 'media'}
                className="inline-flex items-center gap-1 hover:text-[#8D546B] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Media Intelligence
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openDropdown === 'media' && (
                <div className="absolute left-0 top-full pt-2 w-60 z-50">
                  <div className="bg-white border border-[#EEDEE2] rounded-2xl shadow-lg p-2 space-y-1">
                    <Link
                      to="/media-intelligence"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#FAF1EE] hover:text-[#8D546B]"
                    >
                      Overview Workspace
                    </Link>
                    <Link
                      to="/media-intelligence/image"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#FAF1EE] hover:text-[#8D546B]"
                    >
                      Image Analysis
                    </Link>
                    <Link
                      to="/media-intelligence/video"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#FAF1EE] hover:text-[#8D546B]"
                    >
                      Video Analysis
                    </Link>
                    <Link
                      to="/media-intelligence/audio"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#FAF1EE] hover:text-[#8D546B]"
                    >
                      Audio Analysis
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('safety')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'safety' ? null : 'safety'))}
                aria-expanded={openDropdown === 'safety'}
                className="inline-flex items-center gap-1 hover:text-[#5B6D52] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Women&apos;s Safety
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openDropdown === 'safety' && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-white border border-[#EEDEE2] rounded-2xl shadow-lg p-2 space-y-1">
                    <Link
                      to="/womens-safety"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#EFF3E8] hover:text-[#5B6D52]"
                    >
                      Safety Overview
                    </Link>
                    <Link
                      to="/womens-safety/image-investigation"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#EFF3E8] hover:text-[#5B6D52]"
                    >
                      Personal Image Investigation
                    </Link>
                    <Link
                      to="/womens-safety/evidence-vault"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#EFF3E8] hover:text-[#5B6D52]"
                    >
                      Digital Evidence Vault
                    </Link>
                    <Link
                      to="/womens-safety/incident-documentation"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#EFF3E8] hover:text-[#5B6D52]"
                    >
                      Incident Documentation
                    </Link>
                    <Link
                      to="/resources"
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2C1B26] hover:bg-[#EFF3E8] hover:text-[#5B6D52]"
                    >
                      Emergency Resources (India)
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Login + Primary CTA (Muted Plum) */}
          <div className="flex items-center gap-4 shrink-0">
            <PublicNavbarActions />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#EEDEE2] bg-[#FAF1EE] text-[#2C1B26] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-w-7xl mx-auto mt-2 rounded-2xl border border-[#EEDEE2] bg-white shadow-lg px-4 py-4 space-y-2">
            <Link
              to="/#top"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#FAF1EE]"
            >
              Home
            </Link>
            <Link
              to="/#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#FAF1EE]"
            >
              About
            </Link>
            <Link
              to="/media-intelligence"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#FAF1EE]"
            >
              Media Intelligence
            </Link>
            <Link
              to="/womens-safety"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#2C1B26] hover:bg-[#EFF3E8]"
            >
              Women&apos;s Safety
            </Link>
            <PublicMobileAuthLinks onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#EEDEE2] bg-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-2 space-y-4">
              <TrinetraLogo size="sm" to="/" />
              <p className="text-sm text-[#65525C] max-w-md leading-relaxed">
                TRINETRA is an intelligent digital media authenticity and women&apos;s digital
                privacy platform built around transparency, consent-based processing, and respect
                for evidence integrity.
              </p>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-3">Platform</h3>
              <ul className="space-y-2 text-sm text-[#65525C]">
                <li>
                  <Link to="/media-intelligence" className="hover:text-[#8D546B]">
                    Media Authenticity Intelligence
                  </Link>
                </li>
                <li>
                  <Link to="/womens-safety" className="hover:text-[#5B6D52]">
                    Women&apos;s Digital Safety
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#8D546B]">
                    Privacy Center
                  </Link>
                </li>
                <li>
                  <Link to="/resources" className="hover:text-[#5B6D52]">
                    Help &amp; Emergency Resources
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-3">
                India Support Helplines
              </h3>
              <ul className="space-y-2 text-sm text-[#65525C]">
                <li>
                  <a
                    href="https://cybercrime.gov.in"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#8D546B] underline underline-offset-4 decoration-[#D8BEC8]"
                  >
                    cybercrime.gov.in
                  </a>
                </li>
                <li>Emergency Helpline: 112</li>
                <li>Women Helpline: 181</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#EEDEE2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E7B84]">
            <p>&copy; {new Date().getFullYear()} TRINETRA. Private-by-default digital safety.</p>
            <p>
              Preliminary inspection never replaces legal counsel or certified forensic review.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
