import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch,
  FolderLock,
  Info,
  Printer,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { PhotoMetadataSnapshot, PhotoMisuseInvestigation } from '../types/trinetra';
import { formatBytes } from '../utils/mediaInspector';
import { downloadInvestigationJson } from '../utils/photoForensics';
import { TrinetraLogo } from './TrinetraLogo';

interface InvestigationReportViewProps {
  investigation: PhotoMisuseInvestigation;
  onDelete?: (id: string) => void;
}

function StatusBadge({ status, label }: { status: 'completed' | 'unavailable'; label: string }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#EFF3E8] border border-[#C6D4B8] text-[#3B4A34]">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#5B6D52]" aria-hidden="true" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#FAF1EE] border border-[#E5C9D2] text-[#7A2E44]">
      <AlertTriangle className="w-3.5 h-3.5 text-[#9E3F5A]" aria-hidden="true" />
      {label}
    </span>
  );
}

function MetadataCard({ label, meta }: { label: string; meta?: PhotoMetadataSnapshot }) {
  if (!meta) {
    return (
      <div className="p-4 rounded-xl bg-[#FAF1EE]/50 border border-[#EEDEE2] text-xs text-[#65525C]">
        <p className="font-semibold text-[#2C1B26] mb-1">{label}</p>
        <p>Detailed metadata snapshot not retained for this saved summary.</p>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-[#FAF1EE]/50 border border-[#EEDEE2] space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-[#2C1B26]">{label}</p>
        <span className="font-mono text-[11px] text-[#8E7B84]">{meta.mimeType}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
        <div>
          <dt className="text-[#8E7B84]">File</dt>
          <dd className="text-[#2C1B26] break-all font-medium">{meta.fileName}</dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">Size</dt>
          <dd className="font-mono text-[#2C1B26] tabular-nums">{formatBytes(meta.fileSizeBytes)}</dd>
        </div>
        {meta.dimensions && (
          <div>
            <dt className="text-[#8E7B84]">Dimensions</dt>
            <dd className="font-mono text-[#2C1B26] tabular-nums">{meta.dimensions}</dd>
          </div>
        )}
        <div>
          <dt className="text-[#8E7B84]">C2PA / JUMBF</dt>
          <dd className="text-[#2C1B26]">{meta.c2paMarkerDetected ? 'Marker present' : 'Not found'}</dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">Camera</dt>
          <dd className="text-[#2C1B26]">
            {[meta.cameraMake, meta.cameraModel].filter(Boolean).join(' ') || 'Not present'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">Software</dt>
          <dd className="text-[#2C1B26] break-words">{meta.software || 'Not present'}</dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">Capture Date</dt>
          <dd className="font-mono text-[11px] text-[#2C1B26] break-all">
            {meta.dateTimeOriginal || 'Not present'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">Modified Date</dt>
          <dd className="font-mono text-[11px] text-[#2C1B26] break-all">
            {meta.modifyDate || 'Not present'}
          </dd>
        </div>
        <div>
          <dt className="text-[#8E7B84]">GPS Metadata</dt>
          <dd className="text-[#2C1B26]">
            {meta.hasGpsData ? 'Present (withheld)' : 'Not present'}
          </dd>
        </div>
        {meta.digitalSourceType && (
          <div>
            <dt className="text-[#8E7B84]">Digital Source</dt>
            <dd className="text-[#2C1B26] break-all">{meta.digitalSourceType}</dd>
          </div>
        )}
      </dl>
      <div>
        <p className="text-[#8E7B84] mb-0.5">SHA-256</p>
        <p className="font-mono text-[11px] text-[#2C1B26] break-all">{meta.sha256}</p>
      </div>
      {meta.pngTextKeys.length > 0 && (
        <p className="text-[#65525C]">
          <strong className="text-[#2C1B26]">PNG text keys:</strong> {meta.pngTextKeys.join(', ')}
        </p>
      )}
      {meta.anomalies.length > 0 && (
        <ul className="list-disc pl-4 space-y-1 text-[#7A2E44]">
          {meta.anomalies.map((a, idx) => (
            <li key={idx}>{a}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function InvestigationReportView({ investigation, onDelete }: InvestigationReportViewProps) {
  const formattedDate = new Date(investigation.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 sm:p-8 shadow-xs space-y-8 print-only-surface">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#EEDEE2]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <TrinetraLogo size="sm" to="" />
            <span className="text-xs font-mono text-[#5B6D52] tabular-nums">{investigation.id}</span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EFF3E8] border border-[#D6E0CD] text-[#4D5D45]">
              Photo Misuse Investigation
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2C1B26]">
            {investigation.title}
          </h2>
          <p className="text-xs text-[#65525C] tabular-nums">
            Women&apos;s Digital Safety Module · Generated {formattedDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => downloadInvestigationJson(investigation)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] rounded-full hover:bg-[#F3E5E9] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5B6D52] rounded-full hover:bg-[#4D5D45] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(investigation.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#7A2E44] bg-[#FDF2F4] border border-[#E5B8C4] rounded-full hover:bg-[#F9E4E9] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete Report
            </button>
          )}
        </div>
      </header>

      {investigation.ephemeralMediaOnly && (
        <div className="p-3.5 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2] flex items-start gap-2.5 text-xs text-[#65525C]">
          <Info className="w-4 h-4 text-[#8D546B] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            For your privacy, raw photographs and generated heatmaps are never retained in the cloud.
            Re-upload both images to regenerate visual comparison maps.
          </p>
        </div>
      )}

      {/* 1. Face Similarity Assessment */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#5B6D52]">Section 1</p>
            <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
              Face Similarity Assessment
            </h3>
          </div>
          <StatusBadge
            status={investigation.faceSimilarity.status}
            label={investigation.faceSimilarity.displayLabel}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
            <p className="text-xs text-[#8E7B84]">Dedicated Embedding Score</p>
            <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
              {investigation.faceSimilarity.similarityScore !== null
                ? `${investigation.faceSimilarity.similarityScore}`
                : investigation.faceSimilarity.displayLabel}
            </p>
            <p className="text-[11px] text-[#65525C] mt-1">
              Provider: {investigation.faceSimilarity.provider}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2]">
            <p className="text-xs text-[#8E7B84]">Faces Detected (Orig / Susp)</p>
            <p className="font-display text-xl font-semibold text-[#2C1B26] tabular-nums mt-1">
              {investigation.faceSimilarity.originalFacesDetected ?? '—'} /{' '}
              {investigation.faceSimilarity.suspiciousFacesDetected ?? '—'}
            </p>
            <p className="text-[11px] text-[#65525C] mt-1">
              {investigation.faceSimilarity.qualityAssessment.comparisonFeasible === null
                ? 'Feasibility reviewed visually when online'
                : investigation.faceSimilarity.qualityAssessment.comparisonFeasible
                  ? 'Visual comparison feasible'
                  : 'Limited visibility / caution advised'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#EFF3E8]/70 border border-[#D6E0CD] text-xs text-[#3B4A34] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[#5B6D52] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Similarity ≠ Identity:</strong> Facial comparison never confirms legal
              identity or identifies unknown individuals.
            </p>
          </div>
        </div>

        <p className="text-sm text-[#65525C] leading-relaxed">
          {investigation.faceSimilarity.summary}
        </p>

        {investigation.faceSimilarity.thresholds && (
          <p className="text-xs font-mono text-[#65525C]">
            Face++ Reference Thresholds — 1e-3: {investigation.faceSimilarity.thresholds.e3 ?? '—'} ·
            1e-4: {investigation.faceSimilarity.thresholds.e4 ?? '—'} · 1e-5:{' '}
            {investigation.faceSimilarity.thresholds.e5 ?? '—'}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#65525C]">
          <div className="p-3.5 rounded-xl bg-white border border-[#EEDEE2]">
            <p className="font-semibold text-[#2C1B26] mb-1">Original Image Visibility &amp; Quality</p>
            <p>{investigation.faceSimilarity.qualityAssessment.originalQuality}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-[#EEDEE2]">
            <p className="font-semibold text-[#2C1B26] mb-1">Suspicious Image Visibility &amp; Quality</p>
            <p>{investigation.faceSimilarity.qualityAssessment.suspiciousQuality}</p>
          </div>
        </div>

        {investigation.faceSimilarity.visualNotes.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#2C1B26] mb-1.5">
              Non-Identifying Visual Quality &amp; Pose Observations
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-[#65525C]">
              {investigation.faceSimilarity.visualNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 2. AI-Generation Assessment */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#8D546B]">Section 2</p>
            <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
              AI-Generation Assessment (Suspicious Image)
            </h3>
          </div>
          <StatusBadge
            status={investigation.aiGeneration.status}
            label={investigation.aiGeneration.displayLabel}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#FCEBF0]/60 border border-[#F0D5DF]">
            <p className="text-xs text-[#8E7B84]">Dedicated AI-Generated Detector Score</p>
            <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
              {investigation.aiGeneration.aiGeneratedScorePercent !== null
                ? `${investigation.aiGeneration.aiGeneratedScorePercent}%`
                : investigation.aiGeneration.displayLabel}
            </p>
            <p className="text-[11px] text-[#65525C] mt-1">
              Provider: {investigation.aiGeneration.provider}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2] text-xs text-[#65525C] leading-relaxed">
            <p className="font-semibold text-[#2C1B26] mb-1">Independent Analysis Standard</p>
            <p>
              RGB difference percentages from Section 4 are <strong>never</strong> interpreted as
              AI-generation probability.
            </p>
          </div>
        </div>

        <p className="text-sm text-[#65525C] leading-relaxed">
          {investigation.aiGeneration.summary}
        </p>

        {investigation.aiGeneration.qualitativeIndicators.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#2C1B26] mb-1.5">
              Qualitative Visual Explanation (Gemini — Non-Probabilistic)
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-[#65525C]">
              {investigation.aiGeneration.qualitativeIndicators.map((ind, idx) => (
                <li key={idx}>{ind}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 3. Image Manipulation Assessment */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#8D546B]">Section 3</p>
            <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
              Image Manipulation Assessment
            </h3>
          </div>
          <StatusBadge
            status={investigation.manipulation.status}
            label={investigation.manipulation.displayLabel}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5 space-y-3">
            <div className="p-4 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
              <p className="text-xs text-[#8E7B84]">Dedicated Deepfake Model Score</p>
              <p className="font-display text-xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {investigation.manipulation.deepfakeScorePercent !== null
                  ? `${investigation.manipulation.deepfakeScorePercent}%`
                  : investigation.manipulation.displayLabel}
              </p>
              <p className="text-[11px] text-[#65525C] mt-1">
                Provider: {investigation.manipulation.provider}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2] text-xs space-y-1">
              <p className="font-semibold text-[#2C1B26]">
                JPEG Error Level Analysis (ELA) Residuals
              </p>
              <p className="text-[#65525C] tabular-nums">
                Mean residual: <strong>{investigation.manipulation.elaMeanResidual}</strong> · Max:{' '}
                <strong>{investigation.manipulation.elaMaxResidual || '—'}</strong>
              </p>
              <p className="text-[#8E7B84] leading-relaxed">
                Bright spots show differing JPEG re-compression error levels only; edges, textures,
                and platform re-saving also affect ELA.
              </p>
            </div>
          </div>

          <div className="md:col-span-7 space-y-3">
            {investigation.manipulation.elaHeatmapDataUrl ? (
              <div className="space-y-1.5">
                <img
                  src={investigation.manipulation.elaHeatmapDataUrl}
                  alt="Error Level Analysis compression residual heatmap of suspicious image"
                  className="w-full max-h-72 object-contain rounded-xl border border-[#EEDEE2] bg-[#1E141A]"
                />
                <p className="text-[11px] text-[#8E7B84]">
                  Suspicious image re-compressed at fixed JPEG quality 0.90 (residual magnified 12×).
                </p>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-[#FAF1EE]/50 border border-[#EEDEE2] text-xs text-[#65525C]">
                Visual ELA heatmap is only held transiently in browser memory and is omitted from
                persisted cloud records.
              </div>
            )}
          </div>
        </div>

        <p className="text-sm text-[#65525C] leading-relaxed">
          {investigation.manipulation.summary}
        </p>

        {investigation.manipulation.qualitativeIndicators.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[#2C1B26] mb-1.5">
              Observable Editing &amp; Compositing Cues
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-[#65525C]">
              {investigation.manipulation.qualitativeIndicators.map((ind, idx) => (
                <li key={idx}>{ind}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 4. Pixel-Level Comparison */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div>
          <p className="text-xs font-medium text-[#5B6D52]">Section 4</p>
          <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
            Pixel-Level Comparison (RGB Grid)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
            <p className="text-xs text-[#8E7B84]">Mean RGB Difference</p>
            <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
              {investigation.pixelComparison.meanRgbDifferencePercent}%
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
            <p className="text-xs text-[#8E7B84]">Changed Region Ratio</p>
            <p className="font-display text-2xl font-semibold text-[#8D546B] tabular-nums mt-1">
              {investigation.pixelComparison.changedRegionRatioPercent}%
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
            <p className="text-xs text-[#8E7B84]">Binary SHA-256 Match</p>
            <p className="font-display text-lg font-semibold text-[#2C1B26] mt-1">
              {investigation.exactBinaryMatch ? 'Identical File' : 'Different Bytes'}
            </p>
          </div>
        </div>

        {investigation.aspectRatioMismatch && (
          <div className="p-3.5 rounded-xl bg-[#FAF1EE] border border-[#E5C9D2] text-xs text-[#7A2E44]">
            Aspect ratios differ significantly between the two images; resizing to a shared grid
            naturally increases pixel-level difference even without malicious editing.
          </div>
        )}

        <p className="text-sm text-[#65525C] leading-relaxed">
          {investigation.pixelComparison.note}
        </p>
      </section>

      {/* 5. Metadata Findings */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#5B6D52]">Section 5</p>
            <h3 className="font-display text-lg font-semibold text-[#2C1B26]">Metadata Findings</h3>
          </div>
          <span className="text-xs text-[#65525C] tabular-nums">
            {investigation.metadataFindings.anomalyCount} anomaly flag(s) · C2PA:{' '}
            {investigation.metadataFindings.c2paDetected ? 'Marker detected' : 'Not detected'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <MetadataCard
            label="Original / Reference Photograph"
            meta={investigation.metadataFindings.original}
          />
          <MetadataCard
            label="Suspicious Photograph"
            meta={investigation.metadataFindings.suspicious}
          />
        </div>

        {investigation.metadataFindings.findingsSummary.length > 0 && (
          <ul className="list-disc pl-5 space-y-1 text-sm text-[#65525C]">
            {investigation.metadataFindings.findingsSummary.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
      </section>

      {/* 6. Evidence and Highlighted Regions */}
      <section className="space-y-4 pb-6 border-b border-[#EEDEE2]">
        <div>
          <p className="text-xs font-medium text-[#8D546B]">Section 6</p>
          <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
            Evidence and Highlighted Regions
          </h3>
        </div>

        {(investigation.pixelComparison.diffHeatmapDataUrl ||
          investigation.pixelComparison.annotatedDiffDataUrl) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {investigation.pixelComparison.diffHeatmapDataUrl && (
              <figure className="space-y-1.5">
                <img
                  src={investigation.pixelComparison.diffHeatmapDataUrl}
                  alt="Normalized RGB pixel difference map"
                  className="w-full rounded-xl border border-[#EEDEE2] bg-[#FAF1EE]"
                />
                <figcaption className="text-xs text-[#65525C]">
                  RGB Difference Heatmap (magenta pixels exceed intensity delta threshold).
                </figcaption>
              </figure>
            )}
            {investigation.pixelComparison.annotatedDiffDataUrl && (
              <figure className="space-y-1.5">
                <img
                  src={investigation.pixelComparison.annotatedDiffDataUrl}
                  alt="Suspicious image annotated with high-difference bounding boxes"
                  className="w-full rounded-xl border border-[#EEDEE2] bg-[#FAF1EE]"
                />
                <figcaption className="text-xs text-[#65525C]">
                  Annotated Bounding Boxes marking clustered changed regions (R1–R6).
                </figcaption>
              </figure>
            )}
          </div>
        )}

        <ul className="list-disc pl-5 space-y-1 text-sm text-[#65525C]">
          {investigation.evidenceRegions.regionsSummary.map((s, idx) => (
            <li key={idx}>{s}</li>
          ))}
        </ul>
      </section>

      {/* 7. Overall Investigation Summary */}
      <section className="space-y-3 pb-6 border-b border-[#EEDEE2]">
        <div>
          <p className="text-xs font-medium text-[#5B6D52]">Section 7</p>
          <h3 className="font-display text-lg font-semibold text-[#2C1B26]">
            Overall Investigation Summary
          </h3>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl bg-[#EFF3E8]/55 border border-[#D6E0CD] text-sm text-[#2C1B26] leading-relaxed">
          {investigation.overallSummary}
        </div>
      </section>

      {/* 8. Limitations and Recommended Next Steps */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-2.5">
          <div>
            <p className="text-xs font-medium text-[#8D546B]">Section 8A</p>
            <h3 className="font-display text-base font-semibold text-[#2C1B26]">
              Limitations &amp; Uncertainty
            </h3>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#65525C] leading-relaxed">
            {investigation.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-[#5B6D52]">Section 8B</p>
            <h3 className="font-display text-base font-semibold text-[#2C1B26]">
              Recommended Next Steps
            </h3>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#65525C] leading-relaxed">
            {investigation.nextSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2.5 pt-2 no-print">
            <Link
              to="/womens-safety/evidence-vault"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] rounded-full"
            >
              <FolderLock className="w-3.5 h-3.5" aria-hidden="true" />
              Save to Evidence Vault
            </Link>
            <Link
              to="/womens-safety/incident-documentation"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#8D546B] bg-[#FCEBF0] border border-[#F0D5DF] hover:bg-[#F7DCE4] rounded-full"
            >
              <FileSearch className="w-3.5 h-3.5" aria-hidden="true" />
              Document Incident
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
