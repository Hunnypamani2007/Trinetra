import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

export function SettingsPage() {
  const { settings, updateSettings, clearAllLocalData } = useWorkspace();
  const [confirmClear, setConfirmClear] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8D546B]">Workspace Controls</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">Settings</h1>
        <p className="text-sm text-[#65525C]">
          Configure privacy-by-default handling, report disclaimers, and local data deletion.
        </p>
      </div>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-[#2C1B26]">
          Privacy &amp; Processing Preferences
        </h2>

        <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#2C1B26]">
              Auto-clear uploaded media previews on exit
            </p>
            <p className="text-xs text-[#65525C] mt-0.5">
              Prevents sensitive image previews from persisting in browser storage after closing
              the session.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoClearPreviewsOnExit}
            onChange={(e) => updateSettings({ autoClearPreviewsOnExit: e.target.checked })}
            className="mt-1 h-4 w-4 accent-[#8D546B]"
          />
        </label>

        <label className="flex items-start justify-between gap-4 py-2 border-t border-[#EEDEE2] cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#2C1B26]">
              Require explicit consent before server-side analysis
            </p>
            <p className="text-xs text-[#65525C] mt-0.5">
              Prompts confirmation before sending media bytes to server-side ML or Gemini API
              endpoints in Stages 3–5.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.consentBeforeServerUpload}
            onChange={(e) => updateSettings({ consentBeforeServerUpload: e.target.checked })}
            className="mt-1 h-4 w-4 accent-[#8D546B]"
          />
        </label>

        <label className="flex items-start justify-between gap-4 py-2 border-t border-[#EEDEE2] cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#2C1B26]">
              Include AI uncertainty &amp; limitation notes in exports
            </p>
            <p className="text-xs text-[#65525C] mt-0.5">
              Ensures every printed PDF or JSON report preserves model limitation disclaimers.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.includeUncertaintyDisclaimerInExports}
            onChange={(e) =>
              updateSettings({ includeUncertaintyDisclaimerInExports: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-[#8D546B]"
          />
        </label>
      </section>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#2C1B26]">
          User-Controlled Data Deletion
        </h2>
        <p className="text-sm text-[#65525C] leading-relaxed">
          Remove all saved forensic reports, Digital Evidence Vault records, and incident
          documentation from this browser and your synced private workspace immediately.
        </p>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-[#7A2E44] bg-[#FDF2F4] border border-[#E5B8C4] hover:bg-[#F9E4E9] rounded-full transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-[#9E3F5A]" aria-hidden="true" />
            Delete All Workspace Data
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#FDF2F4] border border-[#E5B8C4]">
            <span className="text-xs font-medium text-[#7A2E44]">
              Confirm permanent deletion of all saved workspace records?
            </span>
            <button
              type="button"
              onClick={async () => {
                await clearAllLocalData();
                navigate('/');
              }}
              className="px-4 py-1.5 text-xs font-medium text-white bg-[#9E3F5A] hover:bg-[#823048] rounded-full cursor-pointer"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-4 py-1.5 text-xs font-medium text-[#2C1B26] bg-white border border-[#EEDEE2] hover:bg-[#FAF1EE] rounded-full cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
