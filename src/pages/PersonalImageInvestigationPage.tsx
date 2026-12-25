import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  Lock,
  Printer,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { InvestigationReportView } from '../components/InvestigationReportView';
import { useWorkspace } from '../context/WorkspaceContext';
import { auth } from '../firebase';
import {
  InvestigationCapabilities,
  PhotoMetadataSnapshot,
  PhotoMisuseInvestigation,
} from '../types/trinetra';
import { formatBytes, validateImageSignature, validateMediaFile } from '../utils/mediaInspector';
import {
  analyzePixelComparisonAndRegions,
  computeErrorLevelAnalysis,
  downloadInvestigationJson,
  inspectClientMetadata,
  readFileAsBase64,
} from '../utils/photoForensics';

interface ServerAnalyzeResponse {
  analyzedAt: string;
  exactBinaryMatch: boolean;
  originalMetadata: Omit<PhotoMetadataSnapshot, 'fileName' | 'fileSizeBytes'> & {
    byteLength: number;
    width?: number;
    height?: number;
  };
  suspiciousMetadata: Omit<PhotoMetadataSnapshot, 'fileName' | 'fileSizeBytes'> & {
    byteLength: number;
    width?: number;
    height?: number;
  };
  dedicatedFace: {
    status: 'completed' | 'unavailable';
    provider: string | null;
    displayLabel: string;
    similarityScore: number | null;
    thresholds: { e3?: number; e4?: number; e5?: number } | null;
    originalFacesDetected: number | null;
    suspiciousFacesDetected: number | null;
    note: string;
  };
  dedicatedAi: {
    status: 'completed' | 'unavailable';
    provider: string | null;
    displayLabel: string;
    aiGeneratedScorePercent: number | null;
    deepfakeScorePercent: number | null;
    note: string;
  };
  geminiVisual: {
    status: 'completed' | 'unavailable';
    model: string;
    originalFaceCount: number | null;
    suspiciousFaceCount: number | null;
    originalQuality: string;
    suspiciousQuality: string;
    comparisonFeasible: boolean;
    feasibilityReason: string;
    lightingAngleNotes: string;
    visualComparisonNotes: string[];
    visualAiIndicators: string[];
    visualManipulationIndicators: string[];
    summaryNote: string;
    recommendedNextSteps: string[];
    errorNote?: string;
  };
}

const DEFAULT_LIMITATIONS = [
  'Facial similarity scores indicate visual likeness only and never confirm legal identity or identify unknown individuals.',
  'RGB pixel-difference percentages measure visual grid changes only and are never AI-generation probabilities.',
  'Social media and messaging platforms routinely compress images and strip EXIF metadata; missing metadata does not prove manipulation.',
  'Even when dedicated detectors report low scores or no anomalies, absence of detected artifacts never proves an image is authentic.',
  'JPEG Error Level Analysis (ELA) can highlight edges, heavy textures, or re-saved areas alongside potential edits.',
];

const DEFAULT_NEXT_STEPS = [
  'Preserve both original uncropped files alongside their SHA-256 checksums for chain-of-custody verification.',
  'If you suspect unauthorized sharing or impersonation, record the case in the Digital Evidence Vault and document platform URLs in Incident Documentation.',
  'Remember that unauthorized photo misuse can occur even when an image has zero digital edits.',
  'For urgent safety or cyber-harassment concerns in India, consult Help & Emergency Resources (112, 181, cybercrime.gov.in).',
];

export function PersonalImageInvestigationPage() {
  const { isGoogleAuthenticated, investigations, addInvestigation, deleteInvestigation } =
    useWorkspace();

  const [capabilities, setCapabilities] = useState<InvestigationCapabilities | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [suspectFile, setSuspectFile] = useState<File | null>(null);
  const [suspectUrl, setSuspectUrl] = useState<string | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [activeInvestigation, setActiveInvestigation] =
    useState<PhotoMisuseInvestigation | null>(null);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/investigation/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: InvestigationCapabilities | null) => {
        if (active && data) setCapabilities(data);
      })
      .catch(() => {
        // Server API may be offline in static-only preview
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
  }, [originalUrl]);

  useEffect(() => {
    return () => {
      if (suspectUrl) URL.revokeObjectURL(suspectUrl);
    };
  }, [suspectUrl]);

  const clearPhoto = (slot: 'original' | 'suspect') => {
    setError(null);
    if (slot === 'original') {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      setOriginalFile(null);
      setOriginalUrl(null);
    } else {
      if (suspectUrl) URL.revokeObjectURL(suspectUrl);
      setSuspectFile(null);
      setSuspectUrl(null);
    }
  };

  const clearSession = () => {
    clearPhoto('original');
    clearPhoto('suspect');
    setConsentGranted(false);
    setActiveInvestigation(null);
    setShowTechnicalDetails(false);
    setStatusMessage('Uploaded photographs and temporary previews cleared from browser memory.');
  };

  const handleSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'original' | 'suspect'
  ) => {
    setError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file, 'image');
    if (!validation.valid) {
      setError(validation.error || 'Unsupported image file.');
      return;
    }

    const sig = await validateImageSignature(file);
    if (!sig.valid) {
      setError(sig.error || 'Invalid image file signature.');
      return;
    }

    const url = URL.createObjectURL(file);
    if (slot === 'original') {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      setOriginalFile(file);
      setOriginalUrl(url);
    } else {
      if (suspectUrl) URL.revokeObjectURL(suspectUrl);
      setSuspectFile(file);
      setSuspectUrl(url);
    }
    e.target.value = '';
  };

  const handleInvestigate = async () => {
    if (!originalFile || !originalUrl || !suspectFile || !suspectUrl) {
      setError('Please upload both an original/reference photograph and a suspicious photograph.');
      return;
    }

    setIsRunning(true);
    setError(null);
    setStatusMessage('Running local pixel comparison, region clustering, ELA, and metadata checks…');

    try {
      // 1. Always run real client-side forensic analysis locally
      const [pixelRes, elaRes, clientOrigMeta, clientSuspMeta] = await Promise.all([
        analyzePixelComparisonAndRegions(originalUrl, suspectUrl),
        computeErrorLevelAnalysis(suspectUrl),
        inspectClientMetadata(originalFile),
        inspectClientMetadata(suspectFile),
      ]);

      const origDimensions = `${pixelRes.originalNaturalWidth} × ${pixelRes.originalNaturalHeight} px`;
      const suspDimensions = `${pixelRes.suspiciousNaturalWidth} × ${pixelRes.suspiciousNaturalHeight} px`;

      let serverResult: ServerAnalyzeResponse | null = null;
      let serverNotice = '';

      // 2. Call authenticated server-side analysis only with explicit consent + Google Sign-In
      const canCallServer = isGoogleAuthenticated && auth.currentUser && consentGranted;
      if (canCallServer && auth.currentUser) {
        if (originalFile.size > 10 * 1024 * 1024 || suspectFile.size > 10 * 1024 * 1024) {
          serverNotice =
            'One or both images exceed the 10 MB server-side analysis limit. Local forensic checks completed; dedicated server models skipped.';
        } else {
          setStatusMessage('Running server-side model checks in memory (no retention)…');
          try {
            const [idToken, origB64, suspB64] = await Promise.all([
              auth.currentUser.getIdToken(),
              readFileAsBase64(originalFile),
              readFileAsBase64(suspectFile),
            ]);

            const response = await fetch('/api/investigation/analyze', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                consentGranted: true,
                originalImage: origB64,
                suspiciousImage: suspB64,
                clientForensics: {
                  meanRgbDifferencePercent: pixelRes.meanRgbDifferencePercent,
                  changedRegionRatioPercent: pixelRes.changedRegionRatioPercent,
                  clusteredRegionsCount: pixelRes.regions.length,
                  elaMeanResidual: elaRes.meanResidual,
                  elaMaxResidual: elaRes.maxResidual,
                },
              }),
            });

            if (response.ok) {
              serverResult = (await response.json()) as ServerAnalyzeResponse;
            } else {
              const errData = (await response.json().catch(() => ({}))) as { error?: string };
              serverNotice =
                errData.error || `Server analysis returned HTTP ${response.status}.`;
            }
          } catch (err) {
            serverNotice =
              err instanceof Error
                ? `Server model analysis unavailable: ${err.message}`
                : 'Server model analysis endpoint could not be reached.';
          }
        }
      } else if (!isGoogleAuthenticated) {
        serverNotice =
          'Sign in with Google and grant consent to run server-side model checks. Local pixel, ELA, and metadata analysis completed.';
      } else if (!consentGranted) {
        serverNotice =
          'Consent checkbox was not checked, so private photographs stayed strictly inside your browser and were not sent to the server.';
      }

      const originalMeta: PhotoMetadataSnapshot = serverResult
        ? {
            fileName: originalFile.name,
            fileSizeBytes: serverResult.originalMetadata.byteLength,
            dimensions: origDimensions,
            ...serverResult.originalMetadata,
          }
        : { ...clientOrigMeta, dimensions: origDimensions };

      const suspiciousMeta: PhotoMetadataSnapshot = serverResult
        ? {
            fileName: suspectFile.name,
            fileSizeBytes: serverResult.suspiciousMetadata.byteLength,
            dimensions: suspDimensions,
            ...serverResult.suspiciousMetadata,
          }
        : { ...clientSuspMeta, dimensions: suspDimensions };

      const exactBinaryMatch = originalMeta.sha256 === suspiciousMeta.sha256;

      // Combine metadata findings across both photographs
      const metadataFindingsSummary: string[] = [
        exactBinaryMatch
          ? 'Exact SHA-256 binary match: both uploaded files are byte-for-byte identical.'
          : 'SHA-256 digests differ: the two files are not byte-for-byte identical.',
        ...originalMeta.anomalies.map((a) => `Original: ${a}`),
        ...suspiciousMeta.anomalies.map((a) => `Suspicious: ${a}`),
        ...originalMeta.summaryNotes.map((n) => `Original: ${n}`),
        ...suspiciousMeta.summaryNotes.map((n) => `Suspicious: ${n}`),
      ];

      const serverWasAttempted = Boolean(serverResult);
      const inactiveLabel = serverWasAttempted ? 'Not Available' : 'Not Executed';

      const dedFace = serverResult?.dedicatedFace;
      const dedAi = serverResult?.dedicatedAi;
      const gem = serverResult?.geminiVisual;

      const faceSummaryParts: string[] = [];
      if (dedFace?.status === 'completed') {
        faceSummaryParts.push(dedFace.note);
      } else {
        faceSummaryParts.push(
          dedFace?.note ||
            (serverNotice
              ? `${inactiveLabel}: ${serverNotice}`
              : `${inactiveLabel}: No dedicated biometric face-embedding model returned a score.`)
        );
      }
      if (gem?.status === 'completed' && gem.feasibilityReason) {
        faceSummaryParts.push(`Visual quality note (${gem.model}): ${gem.feasibilityReason}`);
      }

      const aiSummaryParts: string[] = [];
      if (dedAi?.status === 'completed') {
        aiSummaryParts.push(dedAi.note);
      } else {
        aiSummaryParts.push(
          dedAi?.note ||
            (serverNotice
              ? `${inactiveLabel}: ${serverNotice}`
              : `${inactiveLabel}: No dedicated AI-generated image detector returned a score.`)
        );
      }
      if (gem?.errorNote) {
        aiSummaryParts.push(gem.errorNote);
      }

      const manipulationSummary =
        dedAi?.deepfakeScorePercent !== null && dedAi?.deepfakeScorePercent !== undefined
          ? `Dedicated deepfake classifier score returned (${dedAi.deepfakeScorePercent}%). Pair this with the JPEG Error Level Analysis (ELA) residual map and metadata review.`
          : `Dedicated deepfake score: ${inactiveLabel}. Local JPEG Error Level Analysis (mean residual ${elaRes.meanResidual}, max ${elaRes.maxResidual}) was generated for manual compression-consistency review.`;

      const overallSummary = [
        exactBinaryMatch
          ? 'Both files share an identical SHA-256 digest (exact byte-for-byte copy).'
          : `Normalized RGB grid comparison measured ${pixelRes.meanRgbDifferencePercent}% mean RGB difference across ${pixelRes.changedRegionRatioPercent}% changed pixels (${pixelRes.regions.length} clustered region(s)). Pixel differences do not prove AI generation.`,
        dedFace?.status === 'completed' && dedFace.similarityScore !== null
          ? `Face++ embedding similarity returned ${dedFace.similarityScore} (likeness only; not legal identity).`
          : `Biometric face-embedding matching: ${inactiveLabel}.`,
        dedAi?.status === 'completed' && dedAi.aiGeneratedScorePercent !== null
          ? `Dedicated AI-generation detector returned ${dedAi.aiGeneratedScorePercent}%.`
          : `Dedicated AI-generation scoring: ${inactiveLabel}.`,
        gem?.status === 'completed' && gem.summaryNote ? gem.summaryNote : '',
        serverNotice && !serverResult ? serverNotice : '',
      ]
        .filter(Boolean)
        .join(' ');

      const investigation: PhotoMisuseInvestigation = {
        id: `INV-${Date.now().toString(36).toUpperCase()}`,
        title: `Photo Misuse Investigation — ${suspectFile.name}`,
        createdAt: new Date().toISOString(),
        originalFileName: originalFile.name,
        originalSha256: originalMeta.sha256,
        originalDimensions: origDimensions,
        suspiciousFileName: suspectFile.name,
        suspiciousSha256: suspiciousMeta.sha256,
        suspiciousDimensions: suspDimensions,
        exactBinaryMatch,
        aspectRatioMismatch: pixelRes.aspectRatioMismatch,
        ephemeralMediaOnly: false,
        faceSimilarity: {
          status: dedFace?.status === 'completed' ? 'completed' : 'unavailable',
          displayLabel: dedFace?.status === 'completed' ? dedFace.displayLabel : inactiveLabel,
          provider:
            dedFace?.provider ||
            (gem?.status === 'completed'
              ? `${gem.model} (quality review only)`
              : serverWasAttempted
                ? 'None configured'
                : 'Not executed (local only)'),
          similarityScore: dedFace?.similarityScore ?? null,
          thresholds: dedFace?.thresholds ?? null,
          originalFacesDetected:
            dedFace?.originalFacesDetected ?? gem?.originalFaceCount ?? null,
          suspiciousFacesDetected:
            dedFace?.suspiciousFacesDetected ?? gem?.suspiciousFaceCount ?? null,
          qualityAssessment: {
            originalQuality:
              gem?.status === 'completed'
                ? gem.originalQuality
                : `Local inspection only (${origDimensions}). Sign in and grant consent for automated visibility review.`,
            suspiciousQuality:
              gem?.status === 'completed'
                ? gem.suspiciousQuality
                : `Local inspection only (${suspDimensions}). Sign in and grant consent for automated visibility review.`,
            lightingAngleNotes: gem?.lightingAngleNotes || '',
            comparisonFeasible: gem?.status === 'completed' ? gem.comparisonFeasible : null,
            feasibilityReason: gem?.feasibilityReason || '',
          },
          visualNotes: gem?.visualComparisonNotes || [],
          summary: faceSummaryParts.join(' '),
        },
        aiGeneration: {
          status:
            dedAi?.status === 'completed' && dedAi.aiGeneratedScorePercent !== null
              ? 'completed'
              : 'unavailable',
          displayLabel:
            dedAi?.status === 'completed' && dedAi.aiGeneratedScorePercent !== null
              ? dedAi.displayLabel
              : inactiveLabel,
          provider:
            dedAi?.provider ||
            (serverWasAttempted ? 'None configured' : 'Not executed (local only)'),
          aiGeneratedScorePercent: dedAi?.aiGeneratedScorePercent ?? null,
          qualitativeIndicators: gem?.visualAiIndicators || [],
          summary: aiSummaryParts.join(' '),
        },
        manipulation: {
          status:
            dedAi?.deepfakeScorePercent !== null && dedAi?.deepfakeScorePercent !== undefined
              ? 'completed'
              : 'unavailable',
          displayLabel:
            dedAi?.deepfakeScorePercent !== null && dedAi?.deepfakeScorePercent !== undefined
              ? 'Detector Score Returned'
              : inactiveLabel,
          provider:
            dedAi?.provider ||
            (serverWasAttempted
              ? 'None configured (local ELA active)'
              : 'Not executed (local ELA active)'),
          deepfakeScorePercent: dedAi?.deepfakeScorePercent ?? null,
          elaMeanResidual: elaRes.meanResidual,
          elaMaxResidual: elaRes.maxResidual,
          elaHeatmapDataUrl: elaRes.elaHeatmapDataUrl,
          qualitativeIndicators: gem?.visualManipulationIndicators || [],
          summary: manipulationSummary,
        },
        pixelComparison: {
          meanRgbDifferencePercent: pixelRes.meanRgbDifferencePercent,
          changedRegionRatioPercent: pixelRes.changedRegionRatioPercent,
          diffHeatmapDataUrl: pixelRes.diffHeatmapDataUrl,
          annotatedDiffDataUrl: pixelRes.annotatedDiffDataUrl,
          note: 'Normalized canvas RGB comparison measures pixel intensity differences between the two photographs after resizing to a shared inspection grid. RGB difference is never interpreted as AI-generation probability.',
        },
        metadataFindings: {
          original: originalMeta,
          suspicious: suspiciousMeta,
          anomalyCount: originalMeta.anomalies.length + suspiciousMeta.anomalies.length,
          c2paDetected: originalMeta.c2paMarkerDetected || suspiciousMeta.c2paMarkerDetected,
          findingsSummary: metadataFindingsSummary,
        },
        evidenceRegions: {
          regions: pixelRes.regions,
          regionsSummary: pixelRes.regionsSummary,
          originalPreviewUrl: originalUrl,
          suspiciousPreviewUrl: suspectUrl,
        },
        overallSummary,
        limitations: DEFAULT_LIMITATIONS,
        nextSteps: [
          ...(gem?.recommendedNextSteps || []),
          ...DEFAULT_NEXT_STEPS,
        ].slice(0, 8),
      };

      setActiveInvestigation(investigation);
      setShowTechnicalDetails(false);
      addInvestigation(investigation);
      setStatusMessage('Investigation complete. Technical details are available below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete photo investigation.');
      setStatusMessage(null);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5B6D52]">
            Module 02 · Women&apos;s Digital Safety · Photo Misuse Investigation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Photo Misuse Investigation
          </h1>
          <p className="text-sm text-[#65525C] max-w-3xl leading-relaxed">
            Compare your original/reference photograph against a suspicious photograph using two
            separate workflows: <strong>Same-Person Verification</strong> and{' '}
            <strong>AI-Generated &amp; Manipulation Detection</strong>, alongside RGB pixel
            comparison, JPEG ELA, and metadata forensics.
          </p>
        </div>

        {(originalFile || suspectFile || activeInvestigation) && (
          <button
            type="button"
            onClick={clearSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#7A2E44] bg-[#FDF2F4] border border-[#E5B8C4] hover:bg-[#F9E4E9] rounded-full transition-colors cursor-pointer no-print"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Delete Photos &amp; Clear
          </button>
        )}
      </div>

      {/* Live Model Capability Status */}
      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs no-print">
        <div className="p-3 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2]">
          <p className="text-[#8E7B84]">Dedicated Face Matcher</p>
          <p className="font-semibold text-[#2C1B26] mt-0.5">
            {capabilities?.dedicatedFaceModelConfigured
              ? capabilities.faceProviderName
              : 'Not Available'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2]">
          <p className="text-[#8E7B84]">Dedicated AI-Image Detector</p>
          <p className="font-semibold text-[#2C1B26] mt-0.5">
            {capabilities?.dedicatedAiDetectorConfigured
              ? capabilities.aiDetectorProviderName
              : 'Not Available'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#FAF1EE]/65 border border-[#EEDEE2]">
          <p className="text-[#8E7B84]">Findings Explanation</p>
          <p className="font-semibold text-[#2C1B26] mt-0.5">
            {capabilities?.geminiVisionAvailable ? 'Gemini (Stateless / No Storage)' : 'Not Available'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#EFF3E8]/70 border border-[#D6E0CD]">
          <p className="text-[#5B6D52]">Local Forensic Tools</p>
          <p className="font-semibold text-[#2C1B26] mt-0.5">
            RGB Diff · Regions · ELA · Metadata
          </p>
        </div>
      </section>

      {/* Missing server credentials notice (names only, never values) */}
      {capabilities &&
        (!capabilities.dedicatedFaceModelConfigured ||
          !capabilities.dedicatedAiDetectorConfigured) && (
          <div className="bg-[#FAF1EE] border border-[#EEDEE2] rounded-2xl p-4 text-xs text-[#65525C] leading-relaxed no-print">
            <strong className="text-[#2C1B26]">Optional External Detector Setup:</strong>{' '}
            {!capabilities.dedicatedFaceModelConfigured && (
              <span>
                Face similarity requires{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#EEDEE2]">
                  FACEPP_API_KEY
                </code>{' '}
                and{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#EEDEE2]">
                  FACEPP_API_SECRET
                </code>
                .{' '}
              </span>
            )}
            {!capabilities.dedicatedAiDetectorConfigured && (
              <span>
                AI/deepfake detection requires{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#EEDEE2]">
                  SIGHTENGINE_API_USER
                </code>{' '}
                and{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#EEDEE2]">
                  SIGHTENGINE_API_SECRET
                </code>{' '}
                (or{' '}
                <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#EEDEE2]">
                  HIVE_API_KEY
                </code>
                ).
              </span>
            )}{' '}
            Missing detectors report <strong>Not Available</strong> without fabricating scores.
          </div>
        )}

      {!isGoogleAuthenticated && (
        <div className="bg-[#FCEBF0]/65 border border-[#F0D5DF] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#65525C] no-print">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#8D546B] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              You are in <strong>Local Preview</strong>. RGB comparison, ELA, and metadata checks
              run directly in your browser. Sign in with Google to enable server-side model checks
              and private cloud report storage.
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

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44] no-print"
        >
          <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && !error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#EFF3E8] border border-[#C6D4B8] text-xs sm:text-sm text-[#3B4A34] no-print">
          <CheckCircle2 className="w-4 h-4 text-[#5B6D52] shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Dual Upload Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
        <section className="bg-white border border-[#D6E0CD] rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#2C1B26]">
                1. Original / Reference Photograph
              </h2>
              <p className="text-xs text-[#65525C] mt-0.5">
                Upload the baseline photo you own or have permission to verify.
              </p>
            </div>
            {originalFile && (
              <button
                type="button"
                onClick={() => clearPhoto('original')}
                aria-label="Delete original photograph"
                className="p-1.5 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <label
            htmlFor="orig-img-input"
            className="flex flex-col items-center justify-center border border-dashed border-[#B7C7A9] bg-[#EFF3E8]/60 hover:bg-[#EFF3E8] rounded-2xl p-6 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-5 h-5 text-[#5B6D52] mb-2" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#2C1B26]">
              {originalFile
                ? `${originalFile.name} (${formatBytes(originalFile.size)})`
                : 'Choose original/reference photo'}
            </span>
            <span className="text-xs text-[#65525C] mt-0.5">JPG, PNG, WEBP · Max 10 MB</span>
            <input
              id="orig-img-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => void handleSelect(e, 'original')}
              className="sr-only"
            />
          </label>

          <div className="aspect-[4/3] rounded-xl border border-[#EEDEE2] bg-[#FAF1EE]/50 flex items-center justify-center overflow-hidden">
            {originalUrl ? (
              <img
                src={originalUrl}
                alt="Original reference preview"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-[#8E7B84]">Original preview</span>
            )}
          </div>
        </section>

        <section className="bg-white border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#2C1B26]">
                2. Suspicious Photograph
              </h2>
              <p className="text-xs text-[#65525C] mt-0.5">
                Upload the suspected or circulating image for independent &amp; comparative review.
              </p>
            </div>
            {suspectFile && (
              <button
                type="button"
                onClick={() => clearPhoto('suspect')}
                aria-label="Delete suspicious photograph"
                className="p-1.5 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <label
            htmlFor="susp-img-input"
            className="flex flex-col items-center justify-center border border-dashed border-[#D8BEC8] bg-[#FAF1EE]/65 hover:bg-[#FCEBF0]/60 rounded-2xl p-6 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-5 h-5 text-[#8D546B] mb-2" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#2C1B26]">
              {suspectFile
                ? `${suspectFile.name} (${formatBytes(suspectFile.size)})`
                : 'Choose suspicious photo'}
            </span>
            <span className="text-xs text-[#65525C] mt-0.5">JPG, PNG, WEBP · Max 10 MB</span>
            <input
              id="susp-img-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => void handleSelect(e, 'suspect')}
              className="sr-only"
            />
          </label>

          <div className="aspect-[4/3] rounded-xl border border-[#EEDEE2] bg-[#FAF1EE]/50 flex items-center justify-center overflow-hidden">
            {suspectUrl ? (
              <img
                src={suspectUrl}
                alt="Suspicious image preview"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-[#8E7B84]">Suspicious photo preview</span>
            )}
          </div>
        </section>
      </div>

      {/* Explicit Consent & Action */}
      <div className="bg-white border border-[#EEDEE2] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <label className="flex items-start gap-2.5 text-xs text-[#65525C] leading-relaxed cursor-pointer max-w-2xl">
          <input
            type="checkbox"
            checked={consentGranted}
            onChange={(e) => setConsentGranted(e.target.checked)}
            className="mt-0.5 accent-[#5B6D52]"
          />
          <span>
            I confirm I own or have explicit permission to inspect these photographs, understand
            that facial similarity is not proof of identity, and consent to temporary in-memory
            processing via our server and configured external providers (Face++ Compare API for
            face similarity; Sightengine / Hive for AI &amp; deepfake detection). No images or face
            embeddings are stored.
          </span>
        </label>

        <button
          type="button"
          disabled={!originalFile || !suspectFile || isRunning}
          onClick={() => void handleInvestigate()}
          className="px-6 py-2.5 text-sm font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isRunning ? 'Analyzing Photographs…' : 'Run Photo Misuse Investigation'}
        </button>
      </div>

      {/* Clean Investigation Result Card (default view) */}
      {activeInvestigation && (
        <section className="bg-white border border-[#D6E0CD] rounded-3xl p-6 sm:p-7 space-y-5 shadow-xs no-print">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#5B6D52]">Investigation Summary</p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#2C1B26]">
                {activeInvestigation.suspiciousFileName}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadInvestigationJson(activeInvestigation)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] hover:bg-[#F3E5E9] rounded-full cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowTechnicalDetails(true);
                  setTimeout(() => window.print(), 100);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Print / PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteInvestigation(activeInvestigation.id);
                  setActiveInvestigation(null);
                  setShowTechnicalDetails(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#7A2E44] bg-[#FDF2F4] border border-[#E5B8C4] hover:bg-[#F9E4E9] rounded-full cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Delete
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#EFF3E8]/70 border border-[#D6E0CD]">
              <p className="text-xs text-[#5B6D52]">Face Similarity</p>
              <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {activeInvestigation.faceSimilarity.similarityScore !== null
                  ? `${activeInvestigation.faceSimilarity.similarityScore}`
                  : activeInvestigation.faceSimilarity.displayLabel}
              </p>
              <p className="text-[11px] text-[#4D5D45] mt-1">
                Similarity is not proof of identity.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FCEBF0]/60 border border-[#F0D5DF]">
              <p className="text-xs text-[#8D546B]">Suspicious Image AI Likelihood</p>
              <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {activeInvestigation.aiGeneration.aiGeneratedScorePercent !== null
                  ? `${activeInvestigation.aiGeneration.aiGeneratedScorePercent}%`
                  : activeInvestigation.aiGeneration.displayLabel}
              </p>
              <p className="text-[11px] text-[#65525C] mt-1">
                {activeInvestigation.aiGeneration.provider}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF1EE]/80 border border-[#EEDEE2]">
              <p className="text-xs text-[#8E7B84]">Manipulation / Deepfake</p>
              <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
                {activeInvestigation.manipulation.deepfakeScorePercent !== null
                  ? `${activeInvestigation.manipulation.deepfakeScorePercent}%`
                  : activeInvestigation.manipulation.displayLabel}
              </p>
              <p className="text-[11px] text-[#65525C] mt-1">
                RGB diff &amp; ELA are supporting checks only.
              </p>
            </div>
          </div>

          <p className="text-sm text-[#65525C] leading-relaxed">
            {activeInvestigation.overallSummary}
          </p>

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
                  View Technical Details (Pixel Diff, ELA &amp; Metadata)
                </>
              )}
            </button>

            <span className="text-xs font-medium text-[#5B6D52] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              No images or face embeddings stored
            </span>
          </div>
        </section>
      )}

      {/* Collapsible Full 8-Section Technical Report */}
      {activeInvestigation && showTechnicalDetails && (
        <InvestigationReportView
          investigation={activeInvestigation}
          onDelete={(id) => {
            deleteInvestigation(id);
            setActiveInvestigation(null);
            setShowTechnicalDetails(false);
          }}
        />
      )}

      {/* Saved Investigations List */}
      {investigations.length > 0 && (
        <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4 no-print">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#2C1B26]">
                Saved Photo Misuse Investigations ({investigations.length})
              </h2>
              <p className="text-xs text-[#65525C] mt-0.5 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#8E7B84]" aria-hidden="true" />
                Structured summaries only; uploaded photos are not stored in cloud records.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#EEDEE2]">
            {investigations.map((inv) => (
              <div
                key={inv.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#2C1B26] truncate">{inv.title}</p>
                  <p className="font-mono text-[11px] text-[#8E7B84] tabular-nums mt-0.5">
                    {inv.id} · {new Date(inv.createdAt).toLocaleString()} · Face:{' '}
                    {inv.faceSimilarity.displayLabel} · AI: {inv.aiGeneration.displayLabel}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveInvestigation(inv)}
                    className="px-3.5 py-1.5 font-medium text-[#4D5D45] bg-[#EFF3E8] border border-[#D6E0CD] hover:bg-[#E4ECDA] rounded-full cursor-pointer"
                  >
                    Open Report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteInvestigation(inv.id);
                      if (activeInvestigation?.id === inv.id) {
                        setActiveInvestigation(null);
                      }
                    }}
                    aria-label={`Delete investigation ${inv.id}`}
                    className="p-1.5 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
