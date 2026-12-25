import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lock,
  Upload,
} from 'lucide-react';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';
import { auth } from '../firebase';
import { AssessmentLabel, ForensicReport, InvestigationCapabilities } from '../types/trinetra';
import {
  buildPreliminaryReport,
  formatBytes,
  inspectImageFile,
  validateImageSignature,
  validateMediaFile,
} from '../utils/mediaInspector';
import { readFileAsBase64 } from '../utils/photoForensics';

interface ServerImageAnalyzeResponse {
  analyzedAt: string;
  verdict: 'ai_generated' | 'likely_real' | 'inconclusive';
  verdictLabel: 'AI-Generated' | 'Likely Real' | 'Inconclusive';
  dedicatedAi: {
    status: 'completed' | 'unavailable';
    provider: string | null;
    displayLabel: string;
    aiGeneratedScorePercent: number | null;
    deepfakeScorePercent: number | null;
    note: string;
  };
  metadata: {
    sha256: string;
    mimeType: string;
    byteLength: number;
    width?: number;
    height?: number;
    cameraMake?: string;
    cameraModel?: string;
    software?: string;
    dateTimeOriginal?: string;
    c2paMarkerDetected: boolean;
    aiToolKeywordsFound: string[];
    anomalies: string[];
    summaryNotes: string[];
  };
  simpleExplanation: string;
  missingEnvVars: string[];
}

interface CleanImageResult {
  verdict: 'ai_generated' | 'likely_real' | 'inconclusive';
  verdictLabel: 'AI-Generated' | 'Likely Real' | 'Inconclusive';
  aiGeneratedScorePercent: number | null;
  deepfakeScorePercent: number | null;
  detectorProvider: string | null;
  detectorStatusLabel: string;
  simpleExplanation: string;
  missingEnvVars: string[];
  report: ForensicReport;
}

function mapVerdictToAssessmentLabel(
  verdict: 'ai_generated' | 'likely_real' | 'inconclusive',
  hasDetectorScore: boolean
): AssessmentLabel {
  if (!hasDetectorScore) return 'Inconclusive — further verification required';
  if (verdict === 'ai_generated') return 'Possible AI-generated content';
  if (verdict === 'likely_real') return 'No strong manipulation indicators detected';
  return 'Inconclusive — further verification required';
}

export function ImageAnalysisPage() {
  const { addReport, isGoogleAuthenticated } = useWorkspace();
  const [capabilities, setCapabilities] = useState<InvestigationCapabilities | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<CleanImageResult | null>(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/investigation/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: InvestigationCapabilities | null) => {
        if (active && data) setCapabilities(data);
      })
      .catch(() => {
        // Backend may be unreachable on static-only hosts
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    setShowTechnicalDetails(false);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file, 'image');
    if (!validation.valid) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(validation.error || 'Invalid image file.');
      return;
    }

    const sig = await validateImageSignature(file);
    if (!sig.valid) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(sig.error || 'Invalid image file signature.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!selectedFile || !previewUrl) return;
    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setShowTechnicalDetails(false);

    try {
      const localMeta = await inspectImageFile(selectedFile, previewUrl);
      let serverData: ServerImageAnalyzeResponse | null = null;
      let notice = '';

      if (isGoogleAuthenticated && auth.currentUser && consentGranted) {
        try {
          const [idToken, imagePayload] = await Promise.all([
            auth.currentUser.getIdToken(),
            readFileAsBase64(selectedFile),
          ]);

          const res = await fetch('/api/media/analyze-image', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              consentGranted: true,
              image: imagePayload,
            }),
          });

          if (res.ok) {
            serverData = (await res.json()) as ServerImageAnalyzeResponse;
          } else {
            const errJson = (await res.json().catch(() => ({}))) as { error?: string };
            notice = errJson.error || `Server detection returned HTTP ${res.status}.`;
          }
        } catch {
          notice =
            'Backend detection server could not be reached. Local file verification completed; server AI detection was not executed.';
        }
      } else if (!isGoogleAuthenticated) {
        notice =
          'Sign in with Google and grant consent to run real server-side AI and deepfake detection.';
      } else if (!consentGranted) {
        notice =
          'Consent was not checked, so the image stayed in your browser and was not sent to the server or any external detector.';
      }

      const ai = serverData?.dedicatedAi;
      const hasScore =
        ai?.status === 'completed' &&
        (ai.aiGeneratedScorePercent !== null || ai.deepfakeScorePercent !== null);
      const verdict = serverData?.verdict ?? 'inconclusive';
      const verdictLabel = serverData?.verdictLabel ?? 'Inconclusive';
      const missingVars =
        serverData?.missingEnvVars ?? capabilities?.missingEnvVars?.sightengine ?? [];

      const detectorStatusLabel = hasScore
        ? 'Detector Score Returned'
        : serverData
          ? 'Not Available'
          : 'Not Executed';

      const simpleExplanation =
        serverData?.simpleExplanation ||
        notice ||
        'Local file signature and SHA-256 checks passed. No AI or deepfake detector was executed.';

      const extraObservations = [
        'Binary file signature verified for JPEG, PNG, or WebP.',
        ...(serverData?.metadata.c2paMarkerDetected
          ? ['C2PA / JUMBF provenance marker detected (requires external cryptographic verifier).']
          : []),
        ...(serverData?.metadata.anomalies || []),
        ...(serverData?.metadata.summaryNotes || []),
      ];

      const baseReport = buildPreliminaryReport('image', localMeta, extraObservations);
      const report: ForensicReport = {
        ...baseReport,
        title: `Image Analysis — ${selectedFile.name}`,
        assessmentLabel: mapVerdictToAssessmentLabel(verdict, Boolean(hasScore)),
        detectorOutput: hasScore
          ? `${ai!.provider}: AI-generated ${ai!.aiGeneratedScorePercent ?? '—'}% · Deepfake ${ai!.deepfakeScorePercent ?? '—'}%.`
          : `${detectorStatusLabel}: ${ai?.note || notice}`,
        manipulationIndicators: hasScore
          ? [
              `AI-generated likelihood estimate: ${ai!.aiGeneratedScorePercent ?? 'Not returned'}${ai!.aiGeneratedScorePercent !== null ? '%' : ''}.`,
              `Deepfake / manipulation estimate: ${ai!.deepfakeScorePercent ?? 'Not returned'}${ai!.deepfakeScorePercent !== null ? '%' : ''}.`,
              ai!.note,
            ]
          : baseReport.manipulationIndicators,
        geminiExplanationStatus: serverData
          ? 'Plain-English explanation generated from executed findings (store: false).'
          : 'Not executed (local inspection only).',
      };

      setResult({
        verdict,
        verdictLabel,
        aiGeneratedScorePercent: ai?.aiGeneratedScorePercent ?? null,
        deepfakeScorePercent: ai?.deepfakeScorePercent ?? null,
        detectorProvider: ai?.provider ?? null,
        detectorStatusLabel,
        simpleExplanation,
        missingEnvVars: missingVars,
        report,
      });
      addReport(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze the selected image.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const verdictStyle =
    result?.verdict === 'ai_generated'
      ? 'bg-[#FDF2F4] border-[#E5B8C4] text-[#7A2E44]'
      : result?.verdict === 'likely_real'
        ? 'bg-[#EFF3E8] border-[#C6D4B8] text-[#3B4A34]'
        : 'bg-[#FAF1EE] border-[#EEDEE2] text-[#65525C]';

  const VerdictIcon =
    result?.verdict === 'ai_generated'
      ? AlertTriangle
      : result?.verdict === 'likely_real'
        ? CheckCircle2
        : HelpCircle;

  return (
    <div className="space-y-7 max-w-5xl">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8D546B]">Module 01 · Media Authenticity</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Image Analysis
        </h1>
        <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
          Check an image for AI-generation and deepfake indicators. Upload JPG, PNG, or WebP files
          up to 10 MB.
        </p>
      </div>

      {/* Concise detector status notice */}
      {capabilities && !capabilities.dedicatedAiDetectorConfigured && (
        <div className="bg-[#FAF1EE] border border-[#EEDEE2] rounded-2xl p-4 text-xs text-[#65525C] leading-relaxed">
          <strong className="text-[#2C1B26]">Detector Credentials Not Configured:</strong> Real
          AI-generated and deepfake detection is currently <strong>Not Available</strong>. Set{' '}
          <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#EEDEE2]">
            SIGHTENGINE_API_USER
          </code>{' '}
          and{' '}
          <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#EEDEE2]">
            SIGHTENGINE_API_SECRET
          </code>{' '}
          (or{' '}
          <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#EEDEE2]">
            HIVE_API_KEY
          </code>
          ) on the server to enable live detector scores. No scores are fabricated.
        </div>
      )}

      {!isGoogleAuthenticated && (
        <div className="bg-[#FCEBF0]/65 border border-[#F0D5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#65525C]">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#8D546B] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Sign in with Google to run server-side AI detection. Without sign-in, only browser
              file checks run locally.
            </span>
          </div>
          <Link
            to="/login"
            className="px-4 py-1.5 font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full whitespace-nowrap"
          >
            Sign in with Google
          </Link>
        </div>
      )}

      {/* Upload & Preview */}
      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <label
              htmlFor="image-upload-input"
              className="flex flex-col items-center justify-center border border-dashed border-[#D8BEC8] bg-[#FAF1EE]/65 hover:bg-[#FCEBF0]/60 rounded-2xl p-7 text-center cursor-pointer transition-colors"
            >
              <Upload className="w-6 h-6 text-[#8D546B] mb-2" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#2C1B26]">
                {selectedFile ? selectedFile.name : 'Select an image file'}
              </span>
              <span className="text-xs text-[#65525C] mt-1">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · Ready to inspect`
                  : 'JPG, PNG, WEBP · Max 10 MB'}
              </span>
              <input
                id="image-upload-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#65525C] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="mt-0.5 accent-[#8D546B]"
              />
              <span>
                I consent to sending this image temporarily in memory to our server and configured
                detection provider (Sightengine / Hive) for analysis. No images are stored on disk
                or used for training.
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
              >
                <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedFile || isAnalyzing}
              onClick={() => void handleAnalyze()}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors cursor-pointer"
            >
              {isAnalyzing ? 'Analyzing Image…' : 'Analyze Image'}
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl border border-[#EEDEE2] bg-[#FAF1EE]/50 flex items-center justify-center overflow-hidden">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Uploaded preview for image analysis"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <p className="text-xs text-[#8E7B84] px-6 text-center">
                  Preview appears once a valid image is selected.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Result Card (default view) */}
      {result && (
        <section className="bg-white border border-[#EEDEE2] rounded-3xl p-6 sm:p-7 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#8E7B84]">Analysis Result</p>
              <h2 className="font-display text-2xl font-semibold text-[#2C1B26]">
                {result.verdictLabel}
              </h2>
            </div>

            <span
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-semibold ${verdictStyle}`}
            >
              <VerdictIcon className="w-4 h-4" aria-hidden="true" />
              {result.verdictLabel}
            </span>
          </div>

          {/* Genuine detector likelihoods only */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FCEBF0]/55 border border-[#F0D5DF]">
              <p className="text-xs text-[#8E7B84]">Estimated AI-Generated Likelihood</p>
              <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {result.aiGeneratedScorePercent !== null
                  ? `${result.aiGeneratedScorePercent}%`
                  : result.detectorStatusLabel}
              </p>
              {result.detectorProvider && (
                <p className="text-[11px] text-[#65525C] mt-1">{result.detectorProvider}</p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF1EE]/75 border border-[#EEDEE2]">
              <p className="text-xs text-[#8E7B84]">Deepfake / Manipulation Estimate</p>
              <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {result.deepfakeScorePercent !== null
                  ? `${result.deepfakeScorePercent}%`
                  : result.detectorStatusLabel}
              </p>
              <p className="text-[11px] text-[#65525C] mt-1">
                Automated scores are estimates, never proof.
              </p>
            </div>
          </div>

          <p className="text-sm text-[#65525C] leading-relaxed">{result.simpleExplanation}</p>

          {result.aiGeneratedScorePercent === null &&
            result.deepfakeScorePercent === null &&
            result.missingEnvVars.length > 0 && (
              <p className="text-xs text-[#7A2E44] bg-[#FDF2F4] border border-[#E5B8C4] rounded-xl px-3.5 py-2.5">
                Missing server environment variable(s):{' '}
                <code className="font-mono">{result.missingEnvVars.join(', ')}</code>
              </p>
            )}

          <div className="pt-2 border-t border-[#EEDEE2] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowTechnicalDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] hover:bg-[#F3E5E9] rounded-full transition-colors cursor-pointer"
            >
              {showTechnicalDetails ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  Hide Technical Details
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  View Technical Details
                </>
              )}
            </button>

            <Link
              to={`/reports?id=${result.report.id}`}
              className="text-xs font-semibold text-[#8D546B] hover:underline underline-offset-4"
            >
              Open Full Report
            </Link>
          </div>
        </section>
      )}

      {/* Collapsible Technical Report */}
      {result && showTechnicalDetails && <ReportDocumentView report={result.report} />}
    </div>
  );
}
