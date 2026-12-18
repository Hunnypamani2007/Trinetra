import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Printer, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { IncidentRecord } from '../types/trinetra';

export function IncidentDocumentationPage() {
  const { incidents, addIncident, deleteIncident } = useWorkspace();

  const [incidentDate, setIncidentDate] = useState('');
  const [platform, setPlatform] = useState('');
  const [description, setDescription] = useState('');
  const [urlsInput, setUrlsInput] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    if (!incidentDate) {
      setError('Please select the date when the incident occurred or was discovered.');
      return;
    }
    if (platform.trim().length < 2) {
      setError('Please specify the platform or website where the incident occurred.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please provide a factual description (at least 15 characters).');
      return;
    }

    const parsedUrls = urlsInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    const record: IncidentRecord = {
      id: `INC-${Date.now().toString(36).toUpperCase()}`,
      caseReference: `INC-${new Date().getFullYear()}-${incidents.length + 1}`,
      incidentDate,
      platform: platform.trim(),
      description: description.trim(),
      urls: parsedUrls,
      evidenceReference: evidenceReference.trim(),
      additionalNotes: additionalNotes.trim(),
      createdAt: new Date().toISOString(),
    };

    addIncident(record);
    setIncidentDate('');
    setPlatform('');
    setDescription('');
    setUrlsInput('');
    setEvidenceReference('');
    setAdditionalNotes('');
    setSavedMessage(`Incident log ${record.caseReference} saved privately.`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5B6D52]">Module 02 · Cyber-Harassment Assistance</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Incident Documentation
          </h1>
          <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
            Record factual details of online harassment, impersonation, or suspected image misuse
            to support platform reporting or formal cybercrime complaints.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] rounded-full transition-colors whitespace-nowrap shrink-0 no-print cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          Print Documentation
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-5 no-print">
          <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Log Incident Details</h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
            >
              <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {savedMessage && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EFF3E8] border border-[#C6D4B8] text-sm text-[#3B4A34]">
              <CheckCircle2 className="w-4 h-4 text-[#5B6D52] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{savedMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inc-date" className="block text-xs font-medium text-[#2C1B26] mb-1">
                  Incident Date
                </label>
                <input
                  id="inc-date"
                  type="date"
                  required
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
                />
              </div>
              <div>
                <label
                  htmlFor="inc-platform"
                  className="block text-xs font-medium text-[#2C1B26] mb-1"
                >
                  Platform / Service
                </label>
                <input
                  id="inc-platform"
                  type="text"
                  required
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  placeholder="e.g. Instagram, WhatsApp, Website"
                  className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="inc-desc" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Incident Description
              </label>
              <textarea
                id="inc-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe objectively what occurred, usernames involved, and dates/times observed."
                className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <div>
              <label htmlFor="inc-urls" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Relevant URLs (one per line or comma-separated)
              </label>
              <textarea
                id="inc-urls"
                rows={2}
                value={urlsInput}
                onChange={(e) => setUrlsInput(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <div>
              <label htmlFor="inc-ev" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Evidence Reference (Vault ID or Report ID)
              </label>
              <input
                id="inc-ev"
                type="text"
                value={evidenceReference}
                onChange={(e) => setEvidenceReference(e.target.value)}
                placeholder="e.g. CASE-2026-01 / RPT-..."
                className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <div>
              <label htmlFor="inc-notes" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Additional Notes
              </label>
              <textarea
                id="inc-notes"
                rows={2}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Platform ticket numbers, witnesses, or safety actions already taken."
                className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors cursor-pointer"
            >
              Save Incident Documentation
            </button>
          </form>
        </section>

        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-[#EFF3E8] border border-[#D6E0CD] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              Responsible Evidence Preservation Guidance
            </h2>
            <ul className="space-y-2 text-sm text-[#4D5D45] leading-relaxed list-disc pl-5">
              <li>Capture full-screen screenshots showing visible URLs, usernames, and timestamps.</li>
              <li>Copy exact profile or post URLs before blocking or reporting an account.</li>
              <li>Keep original unedited files alongside SHA-256 digests when possible.</li>
              <li>
                Do not engage directly with harassers; use platform reporting tools and official
                cybercrime portals.
              </li>
            </ul>
          </div>

          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4 print-only-surface">
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              Documented Incidents ({incidents.length})
            </h2>
            {incidents.length === 0 ? (
              <p className="text-sm text-[#65525C]">
                No incidents documented yet. Logged entries remain private to your workspace.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEDEE2]">
                {incidents.map((inc) => (
                  <li key={inc.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-[#2C1B26]">
                        {inc.caseReference} · {inc.platform}
                      </p>
                      <p className="text-xs text-[#8E7B84] tabular-nums">
                        Date: {inc.incidentDate}
                      </p>
                      <p className="text-xs text-[#65525C] leading-relaxed">{inc.description}</p>
                      {inc.urls.length > 0 && (
                        <p className="font-mono text-[11px] text-[#8D546B] break-all">
                          {inc.urls.join(', ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteIncident(inc.id)}
                      aria-label={`Delete ${inc.caseReference}`}
                      className="p-2 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] transition-colors shrink-0 no-print cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
