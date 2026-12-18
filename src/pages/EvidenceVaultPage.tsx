import React, { useState } from 'react';
import { AlertCircle, Download, FolderLock, Search, Trash2, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { EvidenceItem } from '../types/trinetra';
import { computeSha256, formatBytes, validateMediaFile } from '../utils/mediaInspector';

export function EvidenceVaultPage() {
  const { evidence, addEvidence, deleteEvidence, settings } = useWorkspace();

  const [caseReference, setCaseReference] = useState('');
  const [title, setTitle] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [description, setDescription] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<EvidenceItem | null>(null);

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file, 'image');
    if (!validation.valid) {
      setError(validation.error || 'Unsupported reference image.');
      return;
    }

    setAttachedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Please enter an evidence title (at least 3 characters).');
      return;
    }
    if (!incidentDate) {
      setError('Please select the incident date.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide a clear evidence description (at least 10 characters).');
      return;
    }

    let sha256: string | undefined;
    if (attachedFile) {
      sha256 = await computeSha256(attachedFile);
    }

    const newItem: EvidenceItem = {
      id: `EVD-${Date.now().toString(36).toUpperCase()}`,
      caseReference: caseReference.trim() || `CASE-${new Date().getFullYear()}-${evidence.length + 1}`,
      title: title.trim(),
      description: description.trim(),
      incidentDate,
      createdAt: new Date().toISOString(),
      fileName: attachedFile?.name,
      fileType: attachedFile?.type,
      fileSizeBytes: attachedFile?.size,
      sha256,
      previewDataUrl,
    };

    addEvidence(newItem);
    setCaseReference('');
    setTitle('');
    setIncidentDate('');
    setDescription('');
    setAttachedFile(null);
    setPreviewDataUrl(undefined);
  };

  const handleExportVaultJson = () => {
    const payload = evidence.map(({ previewDataUrl: _omit, ...meta }) => meta);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trinetra_evidence_vault_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = evidence.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.caseReference.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5B6D52]">Module 02 · Private Evidence Preservation</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Digital Evidence Vault
          </h1>
          <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
            Store case references, incident dates, descriptions, and SHA-256 digests privately.
            {settings.autoClearPreviewsOnExit
              ? ' Image previews stay in memory only and are not written to persistent local storage.'
              : ''}
          </p>
        </div>

        <button
          type="button"
          disabled={evidence.length === 0}
          onClick={handleExportVaultJson}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] disabled:opacity-50 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export Vault Index
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Add Evidence Form */}
        <section className="lg:col-span-5 bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
            Add Evidence Record
          </h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
            >
              <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSaveEvidence} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ev-case" className="block text-xs font-medium text-[#2C1B26] mb-1">
                  Case Reference
                </label>
                <input
                  id="ev-case"
                  type="text"
                  value={caseReference}
                  onChange={(e) => setCaseReference(e.target.value)}
                  placeholder="e.g. CASE-2026-01"
                  className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
                />
              </div>
              <div>
                <label htmlFor="ev-date" className="block text-xs font-medium text-[#2C1B26] mb-1">
                  Incident Date
                </label>
                <input
                  id="ev-date"
                  type="date"
                  required
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ev-title" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Evidence Title
              </label>
              <input
                id="ev-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Screenshot of impersonation profile"
                className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <div>
              <label htmlFor="ev-desc" className="block text-xs font-medium text-[#2C1B26] mb-1">
                Description &amp; Context
              </label>
              <textarea
                id="ev-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Record where the content appeared, visible account handle, and timestamp details."
                className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-file"
                className="flex items-center justify-center gap-2 border border-dashed border-[#B7C7A9] bg-[#EFF3E8]/60 hover:bg-[#EFF3E8] rounded-xl p-4 text-xs font-medium text-[#2C1B26] cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
                <span>
                  {attachedFile
                    ? `${attachedFile.name} (${formatBytes(attachedFile.size)})`
                    : 'Attach reference image (optional, hashed locally)'}
                </span>
                <input
                  id="ev-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFileAttach}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors cursor-pointer"
            >
              Save to Private Vault
            </button>
          </form>
        </section>

        {/* Vault List & Preview */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
                Saved Evidence ({filtered.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#8E7B84] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search case or title…"
                  aria-label="Search evidence vault"
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="py-12 text-center space-y-2 border-t border-[#EEDEE2]">
                <FolderLock className="w-6 h-6 text-[#8E7B84] mx-auto" aria-hidden="true" />
                <p className="text-sm text-[#65525C]">
                  {evidence.length === 0
                    ? 'Your Digital Evidence Vault is empty. Add your first record on the left.'
                    : 'No evidence records match your search.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EEDEE2]">
                {filtered.map((item) => (
                  <li key={item.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="font-medium text-sm text-[#2C1B26] hover:text-[#5B6D52] hover:underline text-left cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <p className="text-xs text-[#8E7B84] tabular-nums">
                        {item.caseReference} · Incident {item.incidentDate}
                      </p>
                      <p className="text-xs text-[#65525C] line-clamp-2">{item.description}</p>
                      {item.sha256 && (
                        <p className="font-mono text-[11px] text-[#8E7B84] truncate">
                          SHA-256: {item.sha256}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        deleteEvidence(item.id);
                        if (selectedItem?.id === item.id) setSelectedItem(null);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="p-2 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selectedItem && (
            <div className="bg-white border border-[#D6E0CD] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-[#2C1B26]">
                  {selectedItem.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="text-xs font-semibold text-[#5B6D52] hover:underline cursor-pointer"
                >
                  Close preview
                </button>
              </div>
              <p className="text-xs text-[#65525C] tabular-nums">
                {selectedItem.caseReference} · Incident Date: {selectedItem.incidentDate}
              </p>
              <p className="text-sm text-[#2C1B26] leading-relaxed">{selectedItem.description}</p>
              {selectedItem.previewDataUrl ? (
                <img
                  src={selectedItem.previewDataUrl}
                  alt={selectedItem.title}
                  className="max-h-72 rounded-xl border border-[#EEDEE2] object-contain bg-[#FAF1EE]/50"
                />
              ) : (
                <p className="text-xs text-[#8E7B84]">
                  No image preview stored (either text-only record or auto-cleared per privacy
                  settings).
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
