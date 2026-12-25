import { FileMetadataSummary, ForensicReport, MediaKind } from '../types/trinetra';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB (matches server upload limit)
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_AUDIO_BYTES = 30 * 1024 * 1024; // 30 MB

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

export async function validateImageSignature(file: File): Promise<{ valid: boolean; error?: string }> {
  if (file.size < 12) {
    return { valid: false, error: 'Selected image file is empty or corrupted.' };
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isWebp =
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50; // P

  if (!isJpeg && !isPng && !isWebp) {
    return {
      valid: false,
      error: 'File content signature does not match a valid JPEG, PNG, or WebP image.',
    };
  }
  return { valid: true };
}

export function validateMediaFile(
  file: File,
  kind: 'image' | 'video' | 'audio'
): { valid: boolean; error?: string } {
  const allowed =
    kind === 'image'
      ? ALLOWED_IMAGE_TYPES
      : kind === 'video'
        ? ALLOWED_VIDEO_TYPES
        : ALLOWED_AUDIO_TYPES;
  const maxBytes =
    kind === 'image'
      ? MAX_IMAGE_BYTES
      : kind === 'video'
        ? MAX_VIDEO_BYTES
        : MAX_AUDIO_BYTES;

  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported ${kind} format (${file.type || 'unknown'}). Please select a valid ${kind} file.`,
    };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File size (${formatBytes(file.size)}) exceeds the ${formatBytes(maxBytes)} limit.`,
    };
  }
  return { valid: true };
}

export async function computeSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function detectHeaderMarkers(file: File): Promise<{ signature: string; markers: string[] }> {
  const slice = await file.slice(0, 4096).arrayBuffer();
  const bytes = new Uint8Array(slice);
  const ascii = Array.from(bytes)
    .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
    .join('');

  const markers: string[] = [];
  let signature = 'Unclassified binary header';

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    signature = 'JPEG SOI (FF D8 FF)';
    if (ascii.includes('Exif')) markers.push('EXIF metadata header detected in file preamble');
    if (ascii.includes('JFIF')) markers.push('JFIF application marker present');
    if (ascii.includes('Adobe') || ascii.includes('Photoshop')) {
      markers.push('Adobe software marker found in header');
    }
    if (ascii.includes('http://ns.adobe.com/xap')) {
      markers.push('XMP metadata block detected');
    }
  } else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    signature = 'PNG Signature (89 50 4E 47)';
    if (ascii.includes('tEXt') || ascii.includes('iTXt') || ascii.includes('zTXt')) {
      markers.push('PNG textual chunk(s) present in preamble');
    }
    if (ascii.includes('eXIf')) markers.push('PNG EXIF chunk detected');
  } else if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') {
    signature = 'RIFF/WEBP container';
    if (ascii.includes('EXIF') || ascii.includes('XMP')) {
      markers.push('Embedded WEBP metadata chunk detected');
    }
  } else if (ascii.slice(4, 8) === 'ftyp') {
    signature = `ISO Base Media (${ascii.slice(8, 12)})`;
    markers.push('MP4/QuickTime container box structure verified');
  } else if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    signature = 'EBML / WebM container';
    markers.push('WebM Matroska header verified');
  } else if (ascii.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
    signature = 'MPEG Audio / ID3 stream';
    if (ascii.startsWith('ID3')) markers.push('ID3 tag header detected');
  } else if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WAVE') {
    signature = 'RIFF/WAVE PCM container';
    markers.push('Uncompressed or RIFF-wrapped WAV header verified');
  } else if (ascii.startsWith('OggS')) {
    signature = 'Ogg container stream';
    markers.push('Ogg page framing signature verified');
  }

  if (markers.length === 0) {
    markers.push('No common EXIF/XMP text markers detected in the first 4 KB (metadata may be stripped or stored later in file)');
  }

  return { signature, markers };
}

export async function inspectImageFile(file: File, previewUrl: string): Promise<FileMetadataSummary> {
  const [sha256, header] = await Promise.all([computeSha256(file), detectHeaderMarkers(file)]);

  const dimensions = await new Promise<string | undefined>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(`${img.naturalWidth} × ${img.naturalHeight} px`);
    img.onerror = () => resolve(undefined);
    img.src = previewUrl;
  });

  return {
    fileName: file.name,
    mimeType: file.type || 'unknown',
    fileSizeBytes: file.size,
    lastModifiedIso: new Date(file.lastModified).toISOString(),
    sha256,
    dimensions,
    containerSignature: header.signature,
    metadataMarkers: header.markers,
  };
}

export async function inspectVideoFile(file: File, previewUrl: string): Promise<FileMetadataSummary> {
  const [sha256, header] = await Promise.all([computeSha256(file), detectHeaderMarkers(file)]);

  const videoInfo = await new Promise<{ dimensions?: string; durationSeconds?: number }>((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve({
        dimensions: video.videoWidth && video.videoHeight ? `${video.videoWidth} × ${video.videoHeight} px` : undefined,
        durationSeconds: Number.isFinite(video.duration) ? Number(video.duration.toFixed(2)) : undefined,
      });
    };
    video.onerror = () => resolve({});
    video.src = previewUrl;
  });

  return {
    fileName: file.name,
    mimeType: file.type || 'unknown',
    fileSizeBytes: file.size,
    lastModifiedIso: new Date(file.lastModified).toISOString(),
    sha256,
    dimensions: videoInfo.dimensions,
    durationSeconds: videoInfo.durationSeconds,
    containerSignature: header.signature,
    metadataMarkers: header.markers,
  };
}

export async function inspectAudioFile(file: File, previewUrl: string): Promise<FileMetadataSummary> {
  const [sha256, header] = await Promise.all([computeSha256(file), detectHeaderMarkers(file)]);

  let durationSeconds: number | undefined;
  let audioChannels: number | undefined;
  let audioSampleRate: number | undefined;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const buffer = await file.slice(0, Math.min(file.size, 15 * 1024 * 1024)).arrayBuffer();
      const decoded = await ctx.decodeAudioData(buffer);
      durationSeconds = Number(decoded.duration.toFixed(2));
      audioChannels = decoded.numberOfChannels;
      audioSampleRate = decoded.sampleRate;
      await ctx.close();
    }
  } catch {
    durationSeconds = await new Promise<number | undefined>((resolve) => {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      audio.onloadedmetadata = () =>
        resolve(Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : undefined);
      audio.onerror = () => resolve(undefined);
      audio.src = previewUrl;
    });
  }

  return {
    fileName: file.name,
    mimeType: file.type || 'unknown',
    fileSizeBytes: file.size,
    lastModifiedIso: new Date(file.lastModified).toISOString(),
    sha256,
    durationSeconds,
    audioChannels,
    audioSampleRate,
    containerSignature: header.signature,
    metadataMarkers: header.markers,
  };
}

export async function computeImagePixelDiff(
  originalUrl: string,
  suspectUrl: string
): Promise<{
  meanPixelDifferencePercent: number;
  changedRegionRatioPercent: number;
  diffDataUrl: string;
}> {
  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const [imgA, imgB] = await Promise.all([loadImage(originalUrl), loadImage(suspectUrl)]);
  const width = 320;
  const height = 240;

  const canvasA = document.createElement('canvas');
  const canvasB = document.createElement('canvas');
  const canvasDiff = document.createElement('canvas');
  canvasA.width = canvasB.width = canvasDiff.width = width;
  canvasA.height = canvasB.height = canvasDiff.height = height;

  const ctxA = canvasA.getContext('2d');
  const ctxB = canvasB.getContext('2d');
  const ctxDiff = canvasDiff.getContext('2d');
  if (!ctxA || !ctxB || !ctxDiff) {
    throw new Error('Unable to initialize canvas comparison context.');
  }

  ctxA.drawImage(imgA, 0, 0, width, height);
  ctxB.drawImage(imgB, 0, 0, width, height);

  const dataA = ctxA.getImageData(0, 0, width, height).data;
  const dataB = ctxB.getImageData(0, 0, width, height).data;
  const out = ctxDiff.createImageData(width, height);

  let totalDiff = 0;
  let significantPixels = 0;
  const pixelCount = width * height;

  for (let i = 0; i < dataA.length; i += 4) {
    const dr = Math.abs(dataA[i] - dataB[i]);
    const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
    const db = Math.abs(dataA[i + 2] - dataB[i + 2]);
    const delta = (dr + dg + db) / 3;
    totalDiff += delta;

    if (delta > 18) {
      significantPixels += 1;
      out.data[i] = 180;
      out.data[i + 1] = 75;
      out.data[i + 2] = 110;
      out.data[i + 3] = 235;
    } else {
      const lum = Math.round((dataA[i] + dataA[i + 1] + dataA[i + 2]) / 3);
      out.data[i] = Math.min(255, Math.round(lum * 0.4 + 150));
      out.data[i + 1] = Math.min(255, Math.round(lum * 0.4 + 148));
      out.data[i + 2] = Math.min(255, Math.round(lum * 0.4 + 150));
      out.data[i + 3] = 255;
    }
  }

  ctxDiff.putImageData(out, 0, 0);

  return {
    meanPixelDifferencePercent: Number(((totalDiff / (pixelCount * 255)) * 100).toFixed(2)),
    changedRegionRatioPercent: Number(((significantPixels / pixelCount) * 100).toFixed(2)),
    diffDataUrl: canvasDiff.toDataURL('image/png'),
  };
}

export function buildPreliminaryReport(
  kind: MediaKind,
  metadata: FileMetadataSummary,
  extraObservations: string[] = []
): ForensicReport {
  const technicalObservations = [
    `Cryptographic SHA-256 digest computed in-browser: ${metadata.sha256.slice(0, 16)}…`,
    `Container signature verified as ${metadata.containerSignature || 'standard binary format'}.`,
    ...(metadata.dimensions ? [`Visual resolution measured at ${metadata.dimensions}.`] : []),
    ...(metadata.durationSeconds !== undefined
      ? [`Media playback duration measured at ${metadata.durationSeconds} seconds.`]
      : []),
    ...(metadata.audioSampleRate
      ? [`Decoded audio stream at ${metadata.audioSampleRate} Hz (${metadata.audioChannels || 1} channel(s)).`]
      : []),
    ...metadata.metadataMarkers,
    ...extraObservations,
  ];

  const isComparison = kind === 'comparison';
  const pipelineStageNote =
    kind === 'image'
      ? 'Server-side OpenCV & deepfake image detector integration (Stage 3)'
      : kind === 'video'
        ? 'Server-side FFmpeg frame extraction & temporal deepfake detector (Stage 4)'
        : kind === 'audio'
          ? 'Server-side synthetic speech & acoustic artifact detector (Stage 5)'
          : 'Full server-side Photo Misuse Investigation pipeline (Stage 6) is available at /womens-safety/image-investigation';

  return {
    id: `RPT-${Date.now().toString(36).toUpperCase()}`,
    title: `${kind.charAt(0).toUpperCase() + kind.slice(1)} Preliminary Inspection — ${metadata.fileName}`,
    analysisType: kind,
    createdAt: new Date().toISOString(),
    status: 'awaiting_server_detector',
    assessmentLabel: 'Inconclusive — further verification required',
    fileInfo: metadata,
    technicalObservations,
    manipulationIndicators: [
      'Client-side metadata and cryptographic integrity checks completed.',
      'No deepfake or AI-generation classifier was executed in Stage 1; manipulation probability is intentionally withheld rather than fabricated.',
    ],
    detectorOutput: isComparison
      ? `Not executed in this Stage 1 preliminary report (${pipelineStageNote}).`
      : `Not executed in Stage 1 (${pipelineStageNote} pending).`,
    confidenceNote:
      'Calibrated confidence scores are only displayed when produced by a validated server-side detection model.',
    limitations: [
      'Browser-side file inspection cannot detect neural synthesis, subtle facial compositing, or frequency-domain artifacts.',
      'Social media platforms routinely strip EXIF/XMP metadata upon upload; absence of metadata does not indicate manipulation or authenticity.',
      'Even when future detectors find no anomalies, absence of detected manipulation never proves media is authentic.',
    ],
    nextSteps: [
      'Preserve the original uncropped file alongside its SHA-256 digest for chain-of-custody verification.',
      'If this media involves personal safety or harassment, store the record in the Digital Evidence Vault and document platform URLs.',
      isComparison
        ? 'Open Photo Misuse Investigation (/womens-safety/image-investigation) to run the Stage 6 server-side pipeline with explicit consent.'
        : 'Run the server-side detection pipeline once Stages 3–5 are connected, or review findings with a qualified digital forensics specialist.',
    ],
    geminiExplanationStatus: isComparison
      ? 'Available in Stage 6 via Photo Misuse Investigation (/api/investigation/analyze) strictly for explaining executed detector and forensic findings.'
      : 'Gemini server-side structured summary route (/api/gemini/explain) activates in Stages 3–5.',
  };
}

export function downloadReportJson(report: ForensicReport) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${report.id}_${report.fileInfo.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
