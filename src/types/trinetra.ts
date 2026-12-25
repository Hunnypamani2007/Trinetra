export type MediaKind = 'image' | 'video' | 'audio' | 'comparison';

export type AssessmentLabel =
  | 'Possible AI-generated content'
  | 'Possible manipulated content'
  | 'No strong manipulation indicators detected'
  | 'Inconclusive — further verification required';

export type AnalysisStatus = 'preliminary_client_check' | 'awaiting_server_detector';

export interface FileMetadataSummary {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  lastModifiedIso: string;
  sha256: string;
  dimensions?: string;
  durationSeconds?: number;
  audioChannels?: number;
  audioSampleRate?: number;
  containerSignature?: string;
  metadataMarkers: string[];
}

export interface ForensicReport {
  id: string;
  title: string;
  analysisType: MediaKind;
  createdAt: string;
  status: AnalysisStatus;
  assessmentLabel: AssessmentLabel;
  fileInfo: FileMetadataSummary;
  technicalObservations: string[];
  manipulationIndicators: string[];
  detectorOutput: string;
  confidenceNote: string;
  limitations: string[];
  nextSteps: string[];
  geminiExplanationStatus: string;
}

export interface EvidenceItem {
  id: string;
  caseReference: string;
  title: string;
  description: string;
  incidentDate: string;
  createdAt: string;
  fileName?: string;
  fileType?: string;
  fileSizeBytes?: number;
  sha256?: string;
  previewDataUrl?: string;
}

export interface IncidentRecord {
  id: string;
  caseReference: string;
  incidentDate: string;
  platform: string;
  description: string;
  urls: string[];
  evidenceReference: string;
  additionalNotes: string;
  createdAt: string;
}

export interface UserProfile {
  uid?: string;
  displayName: string;
  email: string;
  photoURL?: string;
  region: string;
  preferredLanguage: string;
  sessionMode: 'firebase_google' | 'stage1_local_preview';
  joinedAt: string;
}

export interface UserSettings {
  autoClearPreviewsOnExit: boolean;
  consentBeforeServerUpload: boolean;
  includeUncertaintyDisclaimerInExports: boolean;
  reducedMotionPreferred: boolean;
}

export interface HighlightedRegionBox {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  areaPercent: number;
}

export interface PhotoMetadataSnapshot {
  fileName: string;
  sha256: string;
  mimeType: string;
  fileSizeBytes: number;
  dimensions?: string;
  cameraMake?: string;
  cameraModel?: string;
  software?: string;
  dateTimeOriginal?: string;
  modifyDate?: string;
  colorSpace?: string;
  hasGpsData: boolean;
  c2paMarkerDetected: boolean;
  digitalSourceType?: string;
  pngTextKeys: string[];
  aiToolKeywordsFound: string[];
  anomalies: string[];
  summaryNotes: string[];
}

export interface InvestigationCapabilities {
  dedicatedFaceModelConfigured: boolean;
  faceProviderName: string | null;
  dedicatedAiDetectorConfigured: boolean;
  aiDetectorProviderName: string | null;
  deepfakeModelConfigured: boolean;
  geminiVisionAvailable: boolean;
  metadataParserAvailable: boolean;
  serverStoragePolicy: string;
  modelTrainingPolicy: string;
  missingEnvVars?: {
    sightengine: string[];
    facepp: string[];
  };
}

export interface PhotoMisuseInvestigation {
  id: string;
  title: string;
  createdAt: string;
  originalFileName: string;
  originalSha256: string;
  originalDimensions?: string;
  suspiciousFileName: string;
  suspiciousSha256: string;
  suspiciousDimensions?: string;
  exactBinaryMatch: boolean;
  aspectRatioMismatch: boolean;
  ephemeralMediaOnly?: boolean;

  // Section 1: Face Similarity Assessment
  faceSimilarity: {
    status: 'completed' | 'unavailable';
    displayLabel: string;
    provider: string;
    similarityScore: number | null;
    thresholds: { e3?: number; e4?: number; e5?: number } | null;
    originalFacesDetected: number | null;
    suspiciousFacesDetected: number | null;
    qualityAssessment: {
      originalQuality: string;
      suspiciousQuality: string;
      lightingAngleNotes: string;
      comparisonFeasible: boolean | null;
      feasibilityReason: string;
    };
    visualNotes: string[];
    summary: string;
  };

  // Section 2: AI-Generation Assessment
  aiGeneration: {
    status: 'completed' | 'unavailable';
    displayLabel: string;
    provider: string;
    aiGeneratedScorePercent: number | null;
    qualitativeIndicators: string[];
    summary: string;
  };

  // Section 3: Image Manipulation Assessment
  manipulation: {
    status: 'completed' | 'unavailable';
    displayLabel: string;
    provider: string;
    deepfakeScorePercent: number | null;
    elaMeanResidual: number;
    elaMaxResidual: number;
    elaHeatmapDataUrl?: string;
    qualitativeIndicators: string[];
    summary: string;
  };

  // Section 4: Pixel-Level Comparison
  pixelComparison: {
    meanRgbDifferencePercent: number;
    changedRegionRatioPercent: number;
    diffHeatmapDataUrl?: string;
    annotatedDiffDataUrl?: string;
    note: string;
  };

  // Section 5: Metadata Findings
  metadataFindings: {
    original?: PhotoMetadataSnapshot;
    suspicious?: PhotoMetadataSnapshot;
    anomalyCount: number;
    c2paDetected: boolean;
    findingsSummary: string[];
  };

  // Section 6: Evidence & Highlighted Regions
  evidenceRegions: {
    regions: HighlightedRegionBox[];
    regionsSummary: string[];
    originalPreviewUrl?: string;
    suspiciousPreviewUrl?: string;
  };

  // Section 7: Overall Investigation Summary
  overallSummary: string;

  // Section 8: Limitations & Recommended Next Steps
  limitations: string[];
  nextSteps: string[];
}

