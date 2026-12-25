import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import exifr from 'exifr';
import express, { NextFunction, Request, Response } from 'express';

const PORT = Number(process.env.PORT || 3000);
const MAX_DECODED_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB per image
const UPSTREAM_TIMEOUT_MS = 15_000;
const GEMINI_TIMEOUT_MS = 25_000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`)),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return parsed.projectId || '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

// Shared server-side Gemini client (API key stays strictly server-side)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ---------- Firebase ID Token Verification (no IAM needed) ----------
let cachedCerts: Record<string, string> = {};
let certsExpiresAtMs = 0;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < certsExpiresAtMs) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Unable to retrieve Firebase public signing certificates (${res.status}).`);
  }
  const json = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 86400) : 3600;
  cachedCerts = json;
  certsExpiresAtMs = now + ttlSeconds * 1000;
  return cachedCerts;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

interface VerifiedCaller {
  uid: string;
  email?: string;
}

interface AuthenticatedRequest extends Request {
  caller?: VerifiedCaller;
}

async function verifyFirebaseBearerToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!FIREBASE_PROJECT_ID) {
      res.status(503).json({
        error: 'Server authentication configuration is incomplete.',
      });
      return;
    }

    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'Authentication required. Please sign in with Google to run server-side analysis.',
      });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
      res.status(401).json({ error: 'Invalid authentication token format.' });
      return;
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
    const payload = decodeBase64UrlJson<{
      iss?: string;
      aud?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    }>(payloadB64);

    if (header.alg !== 'RS256' || !header.kid) {
      res.status(401).json({ error: 'Unsupported token signing algorithm.' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
    if (
      payload.iss !== expectedIssuer ||
      payload.aud !== FIREBASE_PROJECT_ID ||
      !payload.sub ||
      typeof payload.sub !== 'string' ||
      payload.sub.length > 128 ||
      !payload.exp ||
      payload.exp <= nowSec ||
      !payload.iat ||
      payload.iat > nowSec + 300
    ) {
      res.status(401).json({ error: 'Authentication token is expired or invalid.' });
      return;
    }

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) {
      res.status(401).json({ error: 'Unable to match token signing certificate.' });
      return;
    }

    const sigNormalized = signatureB64.replace(/-/g, '+').replace(/_/g, '/');
    const sigPadded = sigNormalized.padEnd(Math.ceil(sigNormalized.length / 4) * 4, '=');
    const signatureBuf = Buffer.from(sigPadded, 'base64');

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const valid = verifier.verify(cert, signatureBuf);
    if (!valid) {
      res.status(401).json({ error: 'Authentication token signature verification failed.' });
      return;
    }

    if (payload.email_verified !== true) {
      res.status(403).json({
        error: 'Verified Google email address is required to run server-side analysis.',
      });
      return;
    }

    req.caller = {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
    next();
  } catch (err) {
    console.error('Auth verification error:', err instanceof Error ? err.message : String(err));
    res.status(401).json({ error: 'Authentication verification failed. Please sign in again.' });
  }
}

// ---------- Per-UID Rate Limiting ----------
const rateBuckets = new Map<string, { count: number; windowStartMs: number }>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(uid);
  if (!existing || now - existing.windowStartMs > RATE_WINDOW_MS) {
    rateBuckets.set(uid, { count: 1, windowStartMs: now });
    return true;
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

// ---------- Image Payload Validation & Magic-Byte Check ----------
interface DecodedImage {
  buffer: Buffer;
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileName: string;
}

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function validateImageInput(raw: unknown, label: string): DecodedImage {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Missing ${label} image payload.`);
  }
  const obj = raw as { data?: unknown; mimeType?: unknown; fileName?: unknown };
  const rawMime = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(`Unsupported ${label} image format. Allowed: JPEG, PNG, WebP.`);
  }
  if (typeof obj.data !== 'string' || obj.data.length === 0) {
    throw new Error(`Empty ${label} image data.`);
  }
  // Strip optional data URL prefix safely
  const base64 = obj.data.includes(',') ? obj.data.split(',').pop() || '' : obj.data;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
    throw new Error(`Malformed base64 data for ${label} image.`);
  }
  const cleanBase64 = base64.replace(/\s+/g, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_DECODED_IMAGE_BYTES) {
    throw new Error(`${label} image exceeds the 10 MB server analysis limit.`);
  }
  if (!matchesMagicBytes(buffer, mimeType)) {
    throw new Error(`${label} file contents do not match the declared ${mimeType} format.`);
  }
  const fileName =
    typeof obj.fileName === 'string' && obj.fileName.trim().length > 0
      ? obj.fileName.trim().slice(0, 200)
      : `${label}.jpg`;

  return {
    buffer,
    base64: cleanBase64,
    mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
    fileName,
  };
}

// ---------- Real Metadata & Provenance Parser (Pure JS) ----------
interface ExtractedMetadata {
  sha256: string;
  mimeType: string;
  byteLength: number;
  width?: number;
  height?: number;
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

const AI_TOOL_KEYWORDS = [
  'midjourney',
  'stable diffusion',
  'dall-e',
  'dalle',
  'firefly',
  'comfyui',
  'automatic1111',
  'novelai',
  'flux',
  'imagen',
  'synthid',
  'trainedalgorithmicmedia',
  'compositewithtrainedalgorithmicmedia',
];

const EDITING_SOFTWARE_KEYWORDS = [
  'photoshop',
  'lightroom',
  'gimp',
  'canva',
  'snapseed',
  'picsart',
  'faceapp',
  'facetune',
  'remini',
  'pixlr',
  'affinity',
];

function extractPngTextKeys(buffer: Buffer): { keys: string[]; sampleText: string } {
  const keys: string[] = [];
  const sampleParts: string[] = [];
  if (buffer.length < 33 || buffer[0] !== 0x89 || buffer[1] !== 0x50) {
    return { keys, sampleText: '' };
  }
  let offset = 8;
  while (offset + 8 <= buffer.length && keys.length < 25) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    if (offset + 12 + length > buffer.length) break;
    if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
      const chunkData = buffer.subarray(offset + 8, offset + 8 + length);
      const nullIdx = chunkData.indexOf(0);
      if (nullIdx > 0) {
        const key = chunkData.subarray(0, nullIdx).toString('latin1').slice(0, 64);
        if (!keys.includes(key)) keys.push(key);
        if (type === 'tEXt' && sampleParts.length < 8) {
          sampleParts.push(chunkData.subarray(nullIdx + 1, Math.min(chunkData.length, nullIdx + 240)).toString('latin1'));
        }
      }
    }
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  return { keys, sampleText: sampleParts.join(' ') };
}

function formatDateValue(value: unknown): string | undefined {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim().slice(0, 64);
  }
  return undefined;
}

async function inspectMetadataBuffer(img: DecodedImage): Promise<ExtractedMetadata> {
  const sha256 = crypto.createHash('sha256').update(img.buffer).digest('hex');
  const rawLatin = img.buffer.subarray(0, Math.min(img.buffer.length, 256 * 1024)).toString('latin1');
  const rawLower = rawLatin.toLowerCase();

  const c2paMarkerDetected =
    rawLower.includes('c2pa') ||
    rawLower.includes('jumb') ||
    rawLower.includes('urn:uuid:c2pa') ||
    rawLower.includes('contentauth');

  const pngInfo = img.mimeType === 'image/png' ? extractPngTextKeys(img.buffer) : { keys: [], sampleText: '' };

  let parsed: Record<string, unknown> = {};
  try {
    const result = await exifr.parse(img.buffer, {
      tiff: true,
      exif: true,
      gps: true,
      xmp: true,
      iptc: true,
      icc: false,
      jfif: true,
      ihdr: true,
    });
    if (result && typeof result === 'object') {
      parsed = result as Record<string, unknown>;
    }
  } catch {
    // Graceful fallback when metadata is stripped or malformed
  }

  const cameraMake = typeof parsed.Make === 'string' ? parsed.Make.trim().slice(0, 80) : undefined;
  const cameraModel = typeof parsed.Model === 'string' ? parsed.Model.trim().slice(0, 80) : undefined;
  const software =
    typeof parsed.Software === 'string'
      ? parsed.Software.trim().slice(0, 120)
      : typeof parsed.CreatorTool === 'string'
        ? parsed.CreatorTool.trim().slice(0, 120)
        : undefined;
  const dateTimeOriginal = formatDateValue(parsed.DateTimeOriginal ?? parsed.CreateDate);
  const modifyDate = formatDateValue(parsed.ModifyDate);
  const colorSpace =
    typeof parsed.ColorSpace === 'string'
      ? parsed.ColorSpace.slice(0, 40)
      : typeof parsed.ColorSpace === 'number'
        ? String(parsed.ColorSpace)
        : undefined;
  const hasGpsData =
    typeof parsed.latitude === 'number' ||
    typeof parsed.longitude === 'number' ||
    Boolean(parsed.GPSLatitude);
  const digitalSourceType =
    typeof parsed.DigitalSourceType === 'string'
      ? parsed.DigitalSourceType.trim().slice(0, 120)
      : undefined;

  const width =
    typeof parsed.ImageWidth === 'number'
      ? parsed.ImageWidth
      : typeof parsed.ExifImageWidth === 'number'
        ? parsed.ExifImageWidth
        : undefined;
  const height =
    typeof parsed.ImageHeight === 'number'
      ? parsed.ImageHeight
      : typeof parsed.ExifImageHeight === 'number'
        ? parsed.ExifImageHeight
        : undefined;

  const searchCorpus = [
    software || '',
    digitalSourceType || '',
    pngInfo.keys.join(' '),
    pngInfo.sampleText,
    rawLower.slice(0, 65536),
  ]
    .join(' ')
    .toLowerCase();

  const aiToolKeywordsFound = AI_TOOL_KEYWORDS.filter((kw) => searchCorpus.includes(kw));
  const editingSoftwareFound = EDITING_SOFTWARE_KEYWORDS.filter((kw) =>
    (software || '').toLowerCase().includes(kw)
  );

  const anomalies: string[] = [];
  const summaryNotes: string[] = [];

  if (aiToolKeywordsFound.length > 0) {
    anomalies.push(
      `Metadata or binary headers contain generator-related string marker(s): ${aiToolKeywordsFound.join(', ')}.`
    );
  }
  if (editingSoftwareFound.length > 0) {
    anomalies.push(`Software tag indicates image-editing tool: ${software}.`);
  }
  if (dateTimeOriginal && modifyDate && dateTimeOriginal !== modifyDate) {
    anomalies.push(
      `Timestamp mismatch: original capture (${dateTimeOriginal}) differs from modified date (${modifyDate}).`
    );
  }
  if (digitalSourceType) {
    summaryNotes.push(`IPTC/XMP DigitalSourceType reported: ${digitalSourceType}.`);
  }
  if (c2paMarkerDetected) {
    summaryNotes.push(
      'Binary C2PA/JUMBF marker detected (manifest signature cryptographic verification requires a dedicated C2PA verifier).'
    );
  }
  if (hasGpsData) {
    summaryNotes.push(
      'Embedded GPS location metadata is present (raw coordinates are intentionally withheld from reports for privacy).'
    );
  }
  if (!cameraMake && !cameraModel && !software && !dateTimeOriginal) {
    summaryNotes.push(
      'Minimal or stripped EXIF metadata. Social platforms and messaging apps routinely strip metadata during upload, so absence does not indicate manipulation.'
    );
  } else if (cameraMake || cameraModel) {
    summaryNotes.push(`Camera tag present: ${[cameraMake, cameraModel].filter(Boolean).join(' ')}.`);
  }
  if (pngInfo.keys.length > 0) {
    summaryNotes.push(`PNG text chunk key(s) present: ${pngInfo.keys.join(', ')}.`);
  }

  return {
    sha256,
    mimeType: img.mimeType,
    byteLength: img.buffer.length,
    width,
    height,
    cameraMake,
    cameraModel,
    software,
    dateTimeOriginal,
    modifyDate,
    colorSpace,
    hasGpsData,
    c2paMarkerDetected,
    digitalSourceType,
    pngTextKeys: pngInfo.keys,
    aiToolKeywordsFound,
    anomalies,
    summaryNotes,
  };
}

// ---------- Dedicated Face-Matching Provider (Face++ Compare v3) ----------
interface DedicatedFaceResult {
  status: 'completed' | 'unavailable';
  provider: string | null;
  displayLabel: string;
  similarityScore: number | null;
  thresholds: { e3?: number; e4?: number; e5?: number } | null;
  originalFacesDetected: number | null;
  suspiciousFacesDetected: number | null;
  note: string;
}

async function runDedicatedFaceMatching(
  original: DecodedImage,
  suspicious: DecodedImage
): Promise<DedicatedFaceResult> {
  const apiKey = process.env.FACEPP_API_KEY?.trim();
  const apiSecret = process.env.FACEPP_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    return {
      status: 'unavailable',
      provider: null,
      displayLabel: 'Not Available',
      similarityScore: null,
      thresholds: null,
      originalFacesDetected: null,
      suspiciousFacesDetected: null,
      note: 'Not Available: No dedicated biometric face-embedding provider (FACEPP_API_KEY / FACEPP_API_SECRET) is configured on the server. No similarity score is fabricated.',
    };
  }

  try {
    const form = new URLSearchParams();
    form.set('api_key', apiKey);
    form.set('api_secret', apiSecret);
    form.set('image_base64_1', original.base64);
    form.set('image_base64_2', suspicious.base64);

    const response = await fetch('https://api-us.faceplusplus.com/facepp/v3/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const data = (await response.json().catch(() => ({}))) as {
      confidence?: number;
      thresholds?: { '1e-3'?: number; '1e-4'?: number; '1e-5'?: number };
      faces1?: unknown[];
      faces2?: unknown[];
      error_message?: string;
    };

    if (!response.ok || data.error_message) {
      return {
        status: 'unavailable',
        provider: 'Face++ Compare API (v3)',
        displayLabel: 'Not Available',
        similarityScore: null,
        thresholds: null,
        originalFacesDetected: Array.isArray(data.faces1) ? data.faces1.length : null,
        suspiciousFacesDetected: Array.isArray(data.faces2) ? data.faces2.length : null,
        note: data.error_message
          ? `Face++ returned an error: ${data.error_message}`
          : `Face++ returned HTTP ${response.status}.`,
      };
    }

    const faces1Count = Array.isArray(data.faces1) ? data.faces1.length : 0;
    const faces2Count = Array.isArray(data.faces2) ? data.faces2.length : 0;
    const hasScore =
      typeof data.confidence === 'number' &&
      Number.isFinite(data.confidence) &&
      data.confidence >= 0 &&
      data.confidence <= 100 &&
      faces1Count > 0 &&
      faces2Count > 0;

    let note =
      'Facial embedding similarity score produced by Face++ Compare API (v3). Similarity scores indicate visual/biometric likeness only and never confirm legal identity.';
    if (faces1Count === 0 || faces2Count === 0) {
      note =
        'Insufficient facial visibility in one or both photographs; no reliable face comparison could be completed.';
    } else if (faces1Count > 1 || faces2Count > 1) {
      note = `Multiple faces detected (original: ${faces1Count}, suspicious: ${faces2Count}). Face++ compares the largest detected face in each photo; crop carefully with consent before relying on this score.`;
    }

    return {
      status: hasScore ? 'completed' : 'unavailable',
      provider: 'Face++ Compare API (v3)',
      displayLabel: hasScore ? 'Embedding Score Returned' : 'Not Available',
      similarityScore: hasScore ? Number(data.confidence!.toFixed(2)) : null,
      thresholds: data.thresholds
        ? {
            e3: data.thresholds['1e-3'],
            e4: data.thresholds['1e-4'],
            e5: data.thresholds['1e-5'],
          }
        : null,
      originalFacesDetected: faces1Count,
      suspiciousFacesDetected: faces2Count,
      note,
    };
  } catch (err) {
    console.error('Face++ compare error:', err instanceof Error ? err.message : String(err));
    return {
      status: 'unavailable',
      provider: 'Face++ Compare API (v3)',
      displayLabel: 'Not Available',
      similarityScore: null,
      thresholds: null,
      originalFacesDetected: null,
      suspiciousFacesDetected: null,
      note: 'Unable to reach or timed out calling the configured Face++ Compare API endpoint.',
    };
  }
}

// ---------- Dedicated AI-Generated & Deepfake Detector (Sightengine / Hive) ----------
interface DedicatedAiDetectorResult {
  status: 'completed' | 'unavailable';
  provider: string | null;
  displayLabel: string;
  aiGeneratedScorePercent: number | null;
  deepfakeScorePercent: number | null;
  note: string;
}

type ImageVerdict = 'ai_generated' | 'likely_real' | 'inconclusive';

function getMissingDetectorEnvVars() {
  const sightengine: string[] = [];
  if (!process.env.SIGHTENGINE_API_USER?.trim()) sightengine.push('SIGHTENGINE_API_USER');
  if (!process.env.SIGHTENGINE_API_SECRET?.trim()) sightengine.push('SIGHTENGINE_API_SECRET');

  const facepp: string[] = [];
  if (!process.env.FACEPP_API_KEY?.trim()) facepp.push('FACEPP_API_KEY');
  if (!process.env.FACEPP_API_SECRET?.trim()) facepp.push('FACEPP_API_SECRET');

  return { sightengine, facepp };
}

function normalizeUnitScoreToPercent(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > 1) {
    return null;
  }
  return Number((raw * 100).toFixed(1));
}

function computeImageVerdict(dedicatedAi: DedicatedAiDetectorResult): {
  verdict: ImageVerdict;
  verdictLabel: 'AI-Generated' | 'Likely Real' | 'Inconclusive';
} {
  const aiScore = dedicatedAi.aiGeneratedScorePercent;
  const dfScore = dedicatedAi.deepfakeScorePercent;

  if (dedicatedAi.status !== 'completed' || (aiScore === null && dfScore === null)) {
    return { verdict: 'inconclusive', verdictLabel: 'Inconclusive' };
  }
  if ((aiScore !== null && aiScore >= 70) || (dfScore !== null && dfScore >= 70)) {
    return { verdict: 'ai_generated', verdictLabel: 'AI-Generated' };
  }
  if (
    aiScore !== null &&
    aiScore < 30 &&
    (dfScore === null || dfScore < 30)
  ) {
    return { verdict: 'likely_real', verdictLabel: 'Likely Real' };
  }
  return { verdict: 'inconclusive', verdictLabel: 'Inconclusive' };
}

async function runDedicatedAiDetection(suspicious: DecodedImage): Promise<DedicatedAiDetectorResult> {
  const seUser = process.env.SIGHTENGINE_API_USER?.trim();
  const seSecret = process.env.SIGHTENGINE_API_SECRET?.trim();

  if (seUser && seSecret) {
    try {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(suspicious.buffer)], { type: suspicious.mimeType });
      formData.append('media', blob, suspicious.fileName);
      formData.append('models', 'genai,deepfake');
      formData.append('api_user', seUser);
      formData.append('api_secret', seSecret);

      const response = await fetch('https://api.sightengine.com/1.0/check.json', {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      const data = (await response.json().catch(() => ({}))) as {
        status?: string;
        type?: { ai_generated?: number; deepfake?: number };
        error?: { message?: string };
      };

      if (!response.ok || data.status !== 'success') {
        return {
          status: 'unavailable',
          provider: 'Sightengine GenAI/Deepfake API',
          displayLabel: 'Not Available',
          aiGeneratedScorePercent: null,
          deepfakeScorePercent: null,
          note: data.error?.message
            ? `Sightengine returned an error: ${data.error.message}`
            : `Sightengine returned HTTP ${response.status}.`,
        };
      }

      const aiScore = normalizeUnitScoreToPercent(data.type?.ai_generated);
      const dfScore = normalizeUnitScoreToPercent(data.type?.deepfake);

      return {
        status: aiScore !== null || dfScore !== null ? 'completed' : 'unavailable',
        provider: 'Sightengine GenAI/Deepfake API',
        displayLabel: aiScore !== null || dfScore !== null ? 'Detector Score Returned' : 'Not Available',
        aiGeneratedScorePercent: aiScore,
        deepfakeScorePercent: dfScore,
        note: 'Scores returned directly by Sightengine genai/deepfake classifiers. Detector outputs can yield false positives on heavily filtered, compressed, or resized images.',
      };
    } catch (err) {
      console.error('Sightengine error:', err instanceof Error ? err.message : String(err));
      return {
        status: 'unavailable',
        provider: 'Sightengine GenAI/Deepfake API',
        displayLabel: 'Not Available',
        aiGeneratedScorePercent: null,
        deepfakeScorePercent: null,
        note: 'Unable to reach or timed out calling the configured Sightengine API endpoint.',
      };
    }
  }

  const hiveKey = process.env.HIVE_API_KEY?.trim();
  if (hiveKey) {
    try {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(suspicious.buffer)], { type: suspicious.mimeType });
      formData.append('media', blob, suspicious.fileName);

      const response = await fetch('https://api.thehive.ai/api/v2/task/sync', {
        method: 'POST',
        headers: {
          Authorization: `Token ${hiveKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      const data = (await response.json().catch(() => ({}))) as {
        status?: Array<{
          response?: {
            output?: Array<{
              classes?: Array<{ class?: string; score?: number }>;
            }>;
          };
        }>;
        message?: string;
      };

      if (!response.ok) {
        return {
          status: 'unavailable',
          provider: 'Hive AI-Generated Image Detector',
          displayLabel: 'Not Available',
          aiGeneratedScorePercent: null,
          deepfakeScorePercent: null,
          note: data.message ? `Hive returned an error: ${data.message}` : `Hive returned HTTP ${response.status}.`,
        };
      }

      const classes = data.status?.[0]?.response?.output?.[0]?.classes || [];
      const aiClass = classes.find((c) => c.class === 'ai_generated');
      const aiScore = normalizeUnitScoreToPercent(aiClass?.score);

      return {
        status: aiScore !== null ? 'completed' : 'unavailable',
        provider: 'Hive AI-Generated Image Detector',
        displayLabel: aiScore !== null ? 'Detector Score Returned' : 'Not Available',
        aiGeneratedScorePercent: aiScore,
        deepfakeScorePercent: null,
        note: 'AI-generated class score returned by Hive Moderation API. Deepfake face-swap model is separate and unavailable via this endpoint.',
      };
    } catch (err) {
      console.error('Hive API error:', err instanceof Error ? err.message : String(err));
      return {
        status: 'unavailable',
        provider: 'Hive AI-Generated Image Detector',
        displayLabel: 'Not Available',
        aiGeneratedScorePercent: null,
        deepfakeScorePercent: null,
        note: 'Unable to reach or timed out calling the configured Hive Moderation API endpoint.',
      };
    }
  }

  return {
    status: 'unavailable',
    provider: null,
    displayLabel: 'Not Available',
    aiGeneratedScorePercent: null,
    deepfakeScorePercent: null,
    note: 'Not Available: Configure SIGHTENGINE_API_USER and SIGHTENGINE_API_SECRET (or HIVE_API_KEY) on the server to enable real AI-generated and deepfake detection. No score is fabricated.',
  };
}

// ---------- Gemini Qualitative Visual Forensic Assessment (store: false) ----------
interface GeminiVisualAssessment {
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
}

const GEMINI_SCHEMA = {
  type: 'object',
  properties: {
    originalFaceCount: { type: 'integer' },
    suspiciousFaceCount: { type: 'integer' },
    originalQuality: { type: 'string' },
    suspiciousQuality: { type: 'string' },
    comparisonFeasible: { type: 'boolean' },
    feasibilityReason: { type: 'string' },
    lightingAngleNotes: { type: 'string' },
    visualComparisonNotes: { type: 'array', items: { type: 'string' } },
    visualAiIndicators: { type: 'array', items: { type: 'string' } },
    visualManipulationIndicators: { type: 'array', items: { type: 'string' } },
    summaryNote: { type: 'string' },
    recommendedNextSteps: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'originalFaceCount',
    'suspiciousFaceCount',
    'originalQuality',
    'suspiciousQuality',
    'comparisonFeasible',
    'feasibilityReason',
    'lightingAngleNotes',
    'visualComparisonNotes',
    'visualAiIndicators',
    'visualManipulationIndicators',
    'summaryNote',
    'recommendedNextSteps',
  ],
};

interface ClientForensicSummary {
  meanRgbDifferencePercent?: number;
  changedRegionRatioPercent?: number;
  clusteredRegionsCount?: number;
  elaMeanResidual?: number;
  elaMaxResidual?: number;
}

function sanitizeClientForensics(raw: unknown): ClientForensicSummary {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const clamp = (val: unknown, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.min(max, Math.max(min, Number(val.toFixed(2))))
      : undefined;
  return {
    meanRgbDifferencePercent: clamp(obj.meanRgbDifferencePercent, 0, 100),
    changedRegionRatioPercent: clamp(obj.changedRegionRatioPercent, 0, 100),
    clusteredRegionsCount:
      typeof obj.clusteredRegionsCount === 'number' && Number.isFinite(obj.clusteredRegionsCount)
        ? Math.max(0, Math.min(20, Math.round(obj.clusteredRegionsCount)))
        : undefined,
    elaMeanResidual: clamp(obj.elaMeanResidual, 0, 255),
    elaMaxResidual: clamp(obj.elaMaxResidual, 0, 255),
  };
}

async function runGeminiFindingsExplanation(
  original: DecodedImage,
  suspicious: DecodedImage,
  context: {
    exactBinaryMatch: boolean;
    originalMetadata: ExtractedMetadata;
    suspiciousMetadata: ExtractedMetadata;
    dedicatedFace: DedicatedFaceResult;
    dedicatedAi: DedicatedAiDetectorResult;
    clientForensics: ClientForensicSummary;
  }
): Promise<GeminiVisualAssessment> {
  const ai = getGeminiClient();
  const modelName = 'gemini-helium';
  if (!ai) {
    return {
      status: 'unavailable',
      model: modelName,
      originalFaceCount: null,
      suspiciousFaceCount: null,
      originalQuality: 'Not Available',
      suspiciousQuality: 'Not Available',
      comparisonFeasible: false,
      feasibilityReason: 'Server-side Gemini API key is not configured.',
      lightingAngleNotes: '',
      visualComparisonNotes: [],
      visualAiIndicators: [],
      visualManipulationIndicators: [],
      summaryNote: 'Gemini explanation of findings is Not Available because GEMINI_API_KEY is not configured.',
      recommendedNextSteps: [],
      errorNote: 'Not Available: GEMINI_API_KEY is not configured on the server.',
    };
  }

  const systemInstruction = `You are a cautious, neutral digital safety report-explanation assistant supporting a Photo Misuse Investigation workflow.
CRITICAL RULES:
1. NEVER identify, name, guess, or reveal the identity of any person shown in either photograph.
2. NEVER output numeric similarity percentages, AI-generation probabilities, confidence percentages, or definitive "authentic"/"real"/"fake"/"same person"/"different person" verdicts.
3. Explain ONLY the actual executed detector outputs and forensic measurements provided below, plus directly observable image quality/visibility issues (blur, low light, cropping, multiple faces, occlusion) and concrete observable visual anomalies.
4. If a dedicated detector returned "Not Available", explicitly respect that gap—do NOT substitute your own probability score or claim the image is authentic.
5. Never interpret RGB pixel-difference percentages as AI-generation probability.
6. Keep every bullet calm, factual, non-accusatory, and concise (1 sentence per bullet).`;

  const findingsContextText = JSON.stringify({
    exactBinaryMatch: context.exactBinaryMatch,
    faceEmbeddingDetector: {
      status: context.dedicatedFace.displayLabel,
      provider: context.dedicatedFace.provider || 'Not Configured',
      similarityScore: context.dedicatedFace.similarityScore,
      originalFacesDetected: context.dedicatedFace.originalFacesDetected,
      suspiciousFacesDetected: context.dedicatedFace.suspiciousFacesDetected,
    },
    aiGenerationAndDeepfakeDetector: {
      status: context.dedicatedAi.displayLabel,
      provider: context.dedicatedAi.provider || 'Not Configured',
      aiGeneratedScorePercent: context.dedicatedAi.aiGeneratedScorePercent,
      deepfakeScorePercent: context.dedicatedAi.deepfakeScorePercent,
    },
    measuredForensics: {
      rgbMeanDifferencePercent: context.clientForensics.meanRgbDifferencePercent ?? null,
      rgbChangedRegionPercent: context.clientForensics.changedRegionRatioPercent ?? null,
      clusteredChangedRegions: context.clientForensics.clusteredRegionsCount ?? null,
      elaMeanResidual: context.clientForensics.elaMeanResidual ?? null,
      elaMaxResidual: context.clientForensics.elaMaxResidual ?? null,
      originalMetadataAnomalies: context.originalMetadata.anomalies,
      suspiciousMetadataAnomalies: context.suspiciousMetadata.anomalies,
      c2paMarkerPresent:
        context.originalMetadata.c2paMarkerDetected || context.suspiciousMetadata.c2paMarkerDetected,
    },
  });

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: modelName,
        store: false,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        input: [
          { type: 'text', text: `ACTUAL EXECUTED DETECTOR & FORENSIC RESULTS:\n${findingsContextText}` },
          { type: 'text', text: 'IMAGE 1 (ORIGINAL / REFERENCE PHOTOGRAPH):' },
          { type: 'image', mime_type: original.mimeType, data: original.base64 },
          { type: 'text', text: 'IMAGE 2 (SUSPICIOUS PHOTOGRAPH):' },
          { type: 'image', mime_type: suspicious.mimeType, data: suspicious.base64 },
          {
            type: 'text',
            text: 'Return the structured JSON explaining the actual detector/forensic findings above, face visibility/quality across both images, and any observable visual artifacts in Image 2. Do not fabricate scores, probabilities, or identities.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GEMINI_SCHEMA,
        },
      }),
      GEMINI_TIMEOUT_MS,
      'Gemini explanation request'
    );

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Model returned an empty structured response.');
    }
    const parsed = JSON.parse(text) as Record<string, unknown>;

    const toStringArray = (val: unknown, max = 8) =>
      Array.isArray(val)
        ? val
            .map((v) => String(v || '').trim())
            .filter(Boolean)
            .slice(0, max)
            .map((s) => s.slice(0, 400))
        : [];

    return {
      status: 'completed',
      model: modelName,
      originalFaceCount:
        typeof parsed.originalFaceCount === 'number' && Number.isFinite(parsed.originalFaceCount)
          ? Math.max(0, Math.round(parsed.originalFaceCount))
          : null,
      suspiciousFaceCount:
        typeof parsed.suspiciousFaceCount === 'number' && Number.isFinite(parsed.suspiciousFaceCount)
          ? Math.max(0, Math.round(parsed.suspiciousFaceCount))
          : null,
      originalQuality: String(parsed.originalQuality || 'Reviewed').slice(0, 300),
      suspiciousQuality: String(parsed.suspiciousQuality || 'Reviewed').slice(0, 300),
      comparisonFeasible: Boolean(parsed.comparisonFeasible),
      feasibilityReason: String(parsed.feasibilityReason || '').slice(0, 500),
      lightingAngleNotes: String(parsed.lightingAngleNotes || '').slice(0, 500),
      visualComparisonNotes: toStringArray(parsed.visualComparisonNotes),
      visualAiIndicators: toStringArray(parsed.visualAiIndicators),
      visualManipulationIndicators: toStringArray(parsed.visualManipulationIndicators),
      summaryNote: String(parsed.summaryNote || '').slice(0, 800),
      recommendedNextSteps: toStringArray(parsed.recommendedNextSteps),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Gemini investigation error:', message);
    return {
      status: 'unavailable',
      model: modelName,
      originalFaceCount: null,
      suspiciousFaceCount: null,
      originalQuality: 'Not Available',
      suspiciousQuality: 'Not Available',
      comparisonFeasible: false,
      feasibilityReason: 'Findings explanation could not be completed.',
      lightingAngleNotes: '',
      visualComparisonNotes: [],
      visualAiIndicators: [],
      visualManipulationIndicators: [],
      summaryNote: 'Gemini explanation returned an error; no findings were fabricated.',
      recommendedNextSteps: [],
      errorNote: `Not Available: ${message.slice(0, 200)}`,
    };
  }
}

// ---------- Gemini Plain-English Explanation for Module 1 Single Image ----------
async function runGeminiSimpleImageExplanation(
  metadata: ExtractedMetadata,
  dedicatedAi: DedicatedAiDetectorResult,
  verdictLabel: string
): Promise<string> {
  const fallback =
    dedicatedAi.status === 'completed'
      ? `The configured detector (${dedicatedAi.provider}) reported ${verdictLabel}. Treat automated scores as estimates alongside file metadata and source verification.`
      : 'Dedicated AI-generated and deepfake detection is currently unavailable because server detector credentials are not configured. File metadata and SHA-256 checks completed cleanly.';

  const ai = getGeminiClient();
  if (!ai) return fallback;

  try {
    const context = JSON.stringify({
      verdictLabel,
      detector: {
        status: dedicatedAi.displayLabel,
        provider: dedicatedAi.provider || 'Not configured',
        aiGeneratedScorePercent: dedicatedAi.aiGeneratedScorePercent,
        deepfakeScorePercent: dedicatedAi.deepfakeScorePercent,
      },
      metadata: {
        mimeType: metadata.mimeType,
        c2paMarkerDetected: metadata.c2paMarkerDetected,
        anomalies: metadata.anomalies,
        aiToolKeywordsFound: metadata.aiToolKeywordsFound,
      },
    });

    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Write 2 short, calm, plain-English sentences explaining ONLY the executed detector and metadata results provided. Never invent scores, percentages, or claim an image is definitely authentic or definitely fake.',
        generation_config: { thinking_level: 'low' },
        input: `ACTUAL RESULTS:\n${context}\nSummarize what this means in simple English for a non-technical user.`,
      }),
      GEMINI_TIMEOUT_MS,
      'Gemini plain-English explanation'
    );

    const text = interaction.output_text?.trim();
    return text ? text.slice(0, 600) : fallback;
  } catch (err) {
    console.error('Gemini simple explanation error:', err instanceof Error ? err.message : String(err));
    return fallback;
  }
}

function enforceRateLimit(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const uid = req.caller?.uid;
  if (!uid || !checkRateLimit(uid)) {
    res.status(429).json({
      error: 'Too many analysis requests. Please wait a few minutes and try again.',
    });
    return;
  }
  next();
}

// ---------- Express App Setup ----------
async function createServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Small global limit; large image JSON bodies are ONLY parsed after auth & rate limiting pass
  app.use('/api/investigation/capabilities', express.json({ limit: '16kb' }));

  app.get('/api/investigation/capabilities', (_req, res) => {
    const missingEnvVars = getMissingDetectorEnvVars();
    const hasFacepp = missingEnvVars.facepp.length === 0;
    const hasSightengine = missingEnvVars.sightengine.length === 0;
    const hasHive = Boolean(process.env.HIVE_API_KEY?.trim());
    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());

    res.json({
      dedicatedFaceModelConfigured: hasFacepp,
      faceProviderName: hasFacepp ? 'Face++ Compare API (v3)' : null,
      dedicatedAiDetectorConfigured: hasSightengine || hasHive,
      aiDetectorProviderName: hasSightengine
        ? 'Sightengine GenAI/Deepfake API'
        : hasHive
          ? 'Hive AI-Generated Image Detector'
          : null,
      deepfakeModelConfigured: hasSightengine,
      geminiVisionAvailable: hasGemini,
      metadataParserAvailable: true,
      serverStoragePolicy: 'in_memory_only_no_retention',
      modelTrainingPolicy: 'never_used_for_training',
      missingEnvVars,
    });
  });

  // Module 1: Authenticated Single-Image Real AI/Deepfake Detection
  app.post(
    '/api/media/analyze-image',
    verifyFirebaseBearerToken,
    enforceRateLimit,
    express.json({ limit: '16mb' }),
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        consentGranted?: unknown;
        image?: unknown;
      };

      if (body?.consentGranted !== true) {
        res.status(400).json({
          error:
            'Explicit user consent is required before sending an image to server-side detection services.',
        });
        return;
      }

      let decoded: DecodedImage;
      try {
        decoded = validateImageInput(body.image, 'image');
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid image upload payload.',
        });
        return;
      }

      const [metadata, dedicatedAi] = await Promise.all([
        inspectMetadataBuffer(decoded),
        runDedicatedAiDetection(decoded),
      ]);

      const { verdict, verdictLabel } = computeImageVerdict(dedicatedAi);
      const simpleExplanation = await runGeminiSimpleImageExplanation(
        metadata,
        dedicatedAi,
        verdictLabel
      );

      res.json({
        analyzedAt: new Date().toISOString(),
        verdict,
        verdictLabel,
        dedicatedAi,
        metadata,
        simpleExplanation,
        missingEnvVars: getMissingDetectorEnvVars().sightengine,
        privacyGuarantee: {
          serverDiskStored: false,
          geminiStoreEnabled: false,
          usedForTraining: false,
        },
      });
    }
  );

  // Module 2: Authenticated Photo Misuse Investigation (auth BEFORE 30 MB body parsing)
  app.post(
    '/api/investigation/analyze',
    verifyFirebaseBearerToken,
    enforceRateLimit,
    express.json({ limit: '30mb' }),
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        consentGranted?: unknown;
        originalImage?: unknown;
        suspiciousImage?: unknown;
        clientForensics?: unknown;
      };

      if (body?.consentGranted !== true) {
        res.status(400).json({
          error:
            'Explicit user consent is required before private photographs can be processed on the server or external providers.',
        });
        return;
      }

      let originalImage: DecodedImage;
      let suspiciousImage: DecodedImage;
      try {
        originalImage = validateImageInput(body.originalImage, 'original');
        suspiciousImage = validateImageInput(body.suspiciousImage, 'suspicious');
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid image upload payload.',
        });
        return;
      }

      const clientForensics = sanitizeClientForensics(body.clientForensics);

      // Phase 1–3: Run metadata inspection and dedicated detectors in parallel in memory
      const [originalMetadata, suspiciousMetadata, dedicatedFace, dedicatedAi] =
        await Promise.all([
          inspectMetadataBuffer(originalImage),
          inspectMetadataBuffer(suspiciousImage),
          runDedicatedFaceMatching(originalImage, suspiciousImage),
          runDedicatedAiDetection(suspiciousImage),
        ]);

      const exactBinaryMatch = originalMetadata.sha256 === suspiciousMetadata.sha256;
      const { verdict, verdictLabel } = computeImageVerdict(dedicatedAi);

      // Phase 4: Run Gemini strictly to explain the actual executed detector & forensic findings
      const geminiVisual = await runGeminiFindingsExplanation(originalImage, suspiciousImage, {
        exactBinaryMatch,
        originalMetadata,
        suspiciousMetadata,
        dedicatedFace,
        dedicatedAi,
        clientForensics,
      });

      res.json({
        analyzedAt: new Date().toISOString(),
        exactBinaryMatch,
        verdict,
        verdictLabel,
        originalMetadata,
        suspiciousMetadata,
        dedicatedFace,
        dedicatedAi,
        geminiVisual,
        missingEnvVars: getMissingDetectorEnvVars(),
        privacyGuarantee: {
          serverDiskStored: false,
          geminiStoreEnabled: false,
          usedForTraining: false,
        },
      });
    }
  );

  // Mount Vite middleware in dev, or serve static dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 still emits transport.connect(...) inside /@vite/client even when hmr/ws are false.
    // Skip the auto-connect call so preview environments without an attached WS don't throw unhandled rejections,
    // while keeping createHotContext/updateStyle/removeStyle exports intact for CSS modules & Tailwind.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in Express middleware mode */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRINETRA server listening on http://localhost:${PORT}`);
  });
}

void createServer();
