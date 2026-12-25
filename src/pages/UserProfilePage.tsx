import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

export function UserProfilePage() {
  const { profile, isGoogleAuthenticated, updateProfile } = useWorkspace();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [region, setRegion] = useState(profile.region);
  const [preferredLanguage, setPreferredLanguage] = useState(profile.preferredLanguage);
  const [saved, setSaved] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setRegion(profile.region);
    setPreferredLanguage(profile.preferredLanguage);
    setAvatarFailed(false);
  }, [profile.displayName, profile.region, profile.preferredLanguage, profile.photoURL]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || 'Workspace Reviewer',
      region: region.trim() || 'India',
      preferredLanguage,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8D546B]">Account Identity</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          User Profile
        </h1>
        <p className="text-sm text-[#65525C]">
          {isGoogleAuthenticated
            ? 'Signed in with Google. Your profile preferences sync privately to your Firestore workspace.'
            : 'Manage your local preview display preferences, or sign in with Google to sync across devices.'}
        </p>
      </div>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-6">
        {isGoogleAuthenticated && (
          <div className="flex items-center gap-4 pb-5 border-b border-[#EEDEE2]">
            {profile.photoURL && !avatarFailed ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                onError={() => setAvatarFailed(true)}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-[#EEDEE2] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] text-lg font-semibold flex items-center justify-center shrink-0">
                {(profile.displayName || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-[#2C1B26] truncate">{profile.displayName}</p>
              <p className="text-xs text-[#65525C] truncate">{profile.email}</p>
              {profile.uid && (
                <p className="text-[11px] font-mono text-[#8E7B84] truncate">
                  UID: {profile.uid}
                </p>
              )}
            </div>
          </div>
        )}

        {saved && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-[#EFF3E8] border border-[#C6D4B8] text-sm text-[#3B4A34]">
            <CheckCircle2 className="w-4 h-4 text-[#5B6D52] shrink-0" aria-hidden="true" />
            <span>
              {isGoogleAuthenticated
                ? 'Profile preferences saved to your account.'
                : 'Profile preferences updated locally.'}
            </span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-[#2C1B26] mb-1.5">
              Display Name / Alias
            </label>
            <input
              id="prof-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-[#2C1B26] mb-1.5">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={profile.email}
              disabled
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF1EE] border border-[#EEDEE2] rounded-xl text-[#8E7B84]"
            />
            <p className="text-xs text-[#8E7B84] mt-1">
              {isGoogleAuthenticated
                ? 'Verified via Google Sign-In.'
                : 'Sign in with Google from the Login page to link a verified email.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-region"
                className="block text-sm font-medium text-[#2C1B26] mb-1.5"
              >
                Region (for Helpline Guidance)
              </label>
              <input
                id="prof-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
              />
            </div>

            <div>
              <label
                htmlFor="prof-lang"
                className="block text-sm font-medium text-[#2C1B26] mb-1.5"
              >
                Preferred Language
              </label>
              <select
                id="prof-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (planned)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      </section>
    </div>
  );
}
