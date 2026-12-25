import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { TrinetraLogo } from '../components/TrinetraLogo';
import { useWorkspace } from '../context/WorkspaceContext';

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getReadableAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  if (code.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before finishing. Please try again.';
  }
  if (code.includes('cancelled-popup-request')) {
    return 'Another sign-in popup was opened, cancelling the previous request. Please try again.';
  }
  if (code.includes('popup-blocked')) {
    return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }
  if (code.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized for Google Sign-In. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code.includes('operation-not-allowed')) {
    return 'Google Sign-In is not enabled for this Firebase project. Enable Google under Firebase Console → Authentication → Sign-in method.';
  }
  if (code.includes('account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method.';
  }
  if (code.includes('user-disabled')) {
    return 'This Google account has been disabled in Firebase Authentication.';
  }
  if (code.includes('network-request-failed')) {
    return 'Network error while connecting to Google Sign-In. Please check your connection and try again.';
  }
  if (code.includes('invalid-api-key') || code.includes('app-not-authorized')) {
    return 'Firebase Authentication configuration is not authorized for this application. Please verify the Firebase project setup.';
  }
  if (code.includes('internal-error')) {
    return 'Google Sign-In encountered an unexpected authentication error. Please try again in a moment.';
  }
  return err instanceof Error && err.message
    ? err.message
    : 'Unable to complete Google Sign-In. Please try again.';
}

function GoogleAuthCard({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, enterStage1Preview, isGoogleAuthenticated } = useWorkspace();
  const [consentChecked, setConsentChecked] = useState(mode === 'login');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isGoogleAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isGoogleAuthenticated, navigate]);

  const handleGoogleSignIn = async () => {
    setError(null);
    if (mode === 'register' && !consentChecked) {
      setError('Please acknowledge the privacy-by-default notice before creating your workspace.');
      return;
    }

    setIsLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getReadableAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-[#FCF6F3]">
      <div className="w-full max-w-md bg-white border border-[#EEDEE2] rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_rgba(44,27,38,0.05)]">
        <div className="space-y-3">
          <TrinetraLogo size="sm" to="/" />
          <h1 className="font-display text-2xl font-semibold text-[#2C1B26]">
            {mode === 'login' ? 'Sign in to TRINETRA' : 'Create your TRINETRA workspace'}
          </h1>
          <p className="text-sm text-[#65525C] leading-relaxed">
            {mode === 'login'
              ? "Sign in securely with your Google account to access Media Authenticity Intelligence and Women's Digital Safety tools."
              : 'Your forensic reports, Digital Evidence Vault records, and incident logs stay private to your Google account.'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FCEBF0]/70 border border-[#F0D5DF] p-4 flex items-start gap-2.5 text-xs text-[#2C1B26]">
          <ShieldCheck className="w-4 h-4 text-[#8D546B] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[#65525C] leading-relaxed">
            TRINETRA uses verified <strong className="text-[#2C1B26]">Google Sign-In</strong>. We
            never store raw personal image previews in cloud databases or share your workspace data.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
          >
            <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'register' && (
          <label className="flex items-start gap-2.5 text-xs text-[#65525C] leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 rounded border-[#EEDEE2] accent-[#8D546B]"
            />
            <span>
              I understand TRINETRA processes files strictly on consent and does not guarantee
              automated content removal or offender identification.
            </span>
          </label>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-5 inline-flex items-center justify-center gap-3 text-sm font-medium text-[#2C1B26] bg-white border border-[#DEC8D0] hover:bg-[#FAF1EE] disabled:opacity-60 rounded-full shadow-xs transition-colors cursor-pointer"
          >
            <GoogleMark />
            <span>{isLoading ? 'Connecting to Google…' : 'Continue with Google'}</span>
          </button>

          <div className="relative py-1 flex items-center">
            <div className="flex-1 border-t border-[#EEDEE2]" />
            <span className="px-3 text-[11px] text-[#8E7B84]">or</span>
            <div className="flex-1 border-t border-[#EEDEE2]" />
          </div>

          <button
            type="button"
            onClick={() => {
              enterStage1Preview();
              navigate('/dashboard');
            }}
            className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-xs font-medium text-[#8D546B] bg-[#FCEBF0]/60 border border-[#F0D5DF] hover:bg-[#FCEBF0] rounded-full transition-colors cursor-pointer"
          >
            <span>Continue in Local Preview (Browser Only)</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-center text-[#65525C]">
          {mode === 'login' ? (
            <>
              New to TRINETRA?{' '}
              <Link to="/register" className="font-semibold text-[#8D546B] hover:underline">
                Get Started
              </Link>
            </>
          ) : (
            <>
              Already have a workspace?{' '}
              <Link to="/login" className="font-semibold text-[#8D546B] hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export function LoginPage() {
  return <GoogleAuthCard mode="login" />;
}

export function RegisterPage() {
  return <GoogleAuthCard mode="register" />;
}

export function ResetPasswordPage() {
  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-[#FCF6F3]">
      <div className="w-full max-w-md bg-white border border-[#EEDEE2] rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_rgba(44,27,38,0.05)]">
        <div className="space-y-3">
          <TrinetraLogo size="sm" to="/" />
          <h1 className="font-display text-2xl font-semibold text-[#2C1B26]">
            Google Account Recovery
          </h1>
          <p className="text-sm text-[#65525C] leading-relaxed">
            TRINETRA signs you in using your Google account, so your password is never stored on
            TRINETRA servers. To recover or update your Google password, visit Google Account
            Recovery directly.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <a
            href="https://accounts.google.com/signin/recovery"
            target="_blank"
            rel="noreferrer"
            className="w-full text-center py-2.5 px-4 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
          >
            Open Google Account Recovery
          </a>
          <Link
            to="/login"
            className="w-full text-center py-2.5 px-4 text-sm font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] hover:bg-[#F3E5E9] rounded-full transition-colors"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
