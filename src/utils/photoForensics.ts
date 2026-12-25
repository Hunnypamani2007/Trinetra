import exifr from 'exifr';
import {
  HighlightedRegionBox,
  PhotoMetadataSnapshot,
  PhotoMisuseInvestigation,
} from '../types/trinetra';
import { computeSha256 } from './mediaInspector';

export interface PixelAndRegionAnalysis {
  meanRgbDifferencePercent: number;
  changedRegionRatioPercent: number;
  diffHeatmapDataUrl: string;
  annotatedDiffDataUrl: string;
  regions: HighlightedRegionBox[];
  regionsSummary: string[];
  originalNaturalWidth: number;
  originalNaturalHeight: number;
  suspiciousNaturalWidth: number;
  suspiciousNaturalHeight: number;
  aspectRatioMismatch: boolean;
}

export interface ElaAnalysisResult {
  elaHeatmapDataUrl: string;
  meanResidual: number;
  maxResidual: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image for forensic canvas inspection.'));
    img.src = src;
  });
}

function clusterChangedCells(
  cellCounts: Uint16Array,
  gridCols: number,
  gridRows: number,
  thresholdPerCell: number
): HighlightedRegionBox[] {
  const visited = new Uint8Array(gridCols * gridRows);
  const boxes: HighlightedRegionBox[] = [];

  for (let r = 0; r < gridRows; r += 1) {
    for (let c = 0; c < gridCols; c += 1) {
      const startIdx = r * gridCols + c;
      if (visited[startIdx] || cellCounts[startIdx] < thresholdPerCell) continue;

      let minC = c;
      let maxC = c;
      let minR = r;
      let maxR = r;
      let activeCells = 0;
      const queue: Array<[number, number]> = [[r, c]];
      visited[startIdx] = 1;

      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        activeCells += 1;
        if (cc < minC) minC = cc;
        if (cc > maxC) maxC = cc;
        if (cr < minR) minR = cr;
        if (cr > maxR) maxR = cr;

        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr < 0 || nr >= gridRows || nc < 0 || nc >= gridCols) continue;
            const nIdx = nr * gridCols + nc;
            if (!visited[nIdx] && cellCounts[nIdx] >= thresholdPerCell) {
              visited[nIdx] = 1;
              queue.push([nr, nc]);
            }
          }
        }
      }

      if (activeCells >= 2) {
        const xPercent = Number(((minC / gridCols) * 100).toFixed(1));
        const yPercent = Number(((minR / gridRows) * 100).toFixed(1));
        const widthPercent = Number((((maxC - minC + 1) / gridCols) * 100).toFixed(1));
        const heightPercent = Number((((maxR - minR + 1) / gridRows) * 100).toFixed(1));
        const areaPercent = Number(((activeCells / (gridCols * gridRows)) * 100).toFixed(1));

        boxes.push({
          id: `RGN-${boxes.length + 1}`,
          label: `Region ${boxes.length + 1}`,
          xPercent,
          yPercent,
          widthPercent,
          heightPercent,
          areaPercent,
        });
      }
    }
  }

  return boxes
    .sort((a, b) => b.areaPercent - a.areaPercent)
    .slice(0, 6)
    .map((b, idx) => ({
      ...b,
      id: `RGN-${idx + 1}`,
      label: `Changed Cluster ${idx + 1}`,
    }));
}

export async function analyzePixelComparisonAndRegions(
  originalUrl: string,
  suspiciousUrl: string
): Promise<PixelAndRegionAnalysis> {
  const [imgA, imgB] = await Promise.all([loadImage(originalUrl), loadImage(suspiciousUrl)]);

  const ratioA = imgA.naturalWidth / Math.max(1, imgA.naturalHeight);
  const ratioB = imgB.naturalWidth / Math.max(1, imgB.naturalHeight);
  const aspectRatioMismatch = Math.abs(ratioA - ratioB) / Math.max(ratioA, ratioB) > 0.12;

  const width = 360;
  const height = 270;

  const canvasA = document.createElement('canvas');
  const canvasB = document.createElement('canvas');
  const canvasDiff = document.createElement('canvas');
  const canvasAnnotated = document.createElement('canvas');
  canvasA.width = canvasB.width = canvasDiff.width = canvasAnnotated.width = width;
  canvasA.height = canvasB.height = canvasDiff.height = canvasAnnotated.height = height;

  const ctxA = canvasA.getContext('2d');
  const ctxB = canvasB.getContext('2d');
  const ctxDiff = canvasDiff.getContext('2d');
  const ctxAnn = canvasAnnotated.getContext('2d');
  if (!ctxA || !ctxB || !ctxDiff || !ctxAnn) {
    throw new Error('Unable to initialize canvas comparison context.');
  }

  ctxA.drawImage(imgA, 0, 0, width, height);
  ctxB.drawImage(imgB, 0, 0, width, height);

  const dataA = ctxA.getImageData(0, 0, width, height).data;
  const dataB = ctxB.getImageData(0, 0, width, height).data;
  const out = ctxDiff.createImageData(width, height);

  const gridCols = 18;
  const gridRows = 14;
  const cellW = width / gridCols;
  const cellH = height / gridRows;
  const cellCounts = new Uint16Array(gridCols * gridRows);

  let totalDiff = 0;
  let significantPixels = 0;
  const pixelCount = width * height;

  for (let y = 0; y < height; y += 1) {
    const gr = Math.min(gridRows - 1, Math.floor(y / cellH));
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const dr = Math.abs(dataA[i] - dataB[i]);
      const dg = Math.abs(dataA[i + 1] - dataB[i + 1]);
      const db = Math.abs(dataA[i + 2] - dataB[i + 2]);
      const delta = (dr + dg + db) / 3;
      totalDiff += delta;

      if (delta > 18) {
        significantPixels += 1;
        const gc = Math.min(gridCols - 1, Math.floor(x / cellW));
        cellCounts[gr * gridCols + gc] += 1;
        out.data[i] = 166;
        out.data[i + 1] = 63;
        out.data[i + 2] = 104;
        out.data[i + 3] = 240;
      } else {
        const lum = Math.round((dataA[i] + dataA[i + 1] + dataA[i + 2]) / 3);
        out.data[i] = Math.min(255, Math.round(lum * 0.35 + 160));
        out.data[i + 1] = Math.min(255, Math.round(lum * 0.35 + 157));
        out.data[i + 2] = Math.min(255, Math.round(lum * 0.35 + 158));
        out.data[i + 3] = 255;
      }
    }
  }

  ctxDiff.putImageData(out, 0, 0);
  const diffHeatmapDataUrl = canvasDiff.toDataURL('image/png');

  // Cluster significantly differing cells into bounding boxes
  const pixelsPerCell = cellW * cellH;
  const regions = clusterChangedCells(cellCounts, gridCols, gridRows, Math.round(pixelsPerCell * 0.25));

  // Render annotated image overlaying bounding boxes on suspicious image
  ctxAnn.drawImage(imgB, 0, 0, width, height);
  ctxAnn.fillStyle = 'rgba(44, 27, 38, 0.14)';
  ctxAnn.fillRect(0, 0, width, height);

  regions.forEach((box, idx) => {
    const bx = (box.xPercent / 100) * width;
    const by = (box.yPercent / 100) * height;
    const bw = (box.widthPercent / 100) * width;
    const bh = (box.heightPercent / 100) * height;

    ctxAnn.strokeStyle = '#D93B72';
    ctxAnn.lineWidth = 2;
    ctxAnn.strokeRect(bx, by, bw, bh);

    ctxAnn.fillStyle = '#8D546B';
    const tagText = `R${idx + 1}`;
    const tagW = 24;
    const tagH = 16;
    ctxAnn.fillRect(bx, Math.max(0, by - tagH), tagW, tagH);

    ctxAnn.fillStyle = '#FFFFFF';
    ctxAnn.font = 'bold 10px sans-serif';
    ctxAnn.fillText(tagText, bx + 5, Math.max(11, by - 4));
  });

  const annotatedDiffDataUrl = canvasAnnotated.toDataURL('image/png');

  const regionsSummary =
    regions.length === 0
      ? ['No concentrated high-difference pixel clusters met the clustering threshold.']
      : regions.map(
          (r) =>
            `${r.label}: x=${r.xPercent}%, y=${r.yPercent}%, size=${r.widthPercent}% × ${r.heightPercent}% (approx. ${r.areaPercent}% of normalized grid).`
        );

  return {
    meanRgbDifferencePercent: Number(((totalDiff / (pixelCount * 255)) * 100).toFixed(2)),
    changedRegionRatioPercent: Number(((significantPixels / pixelCount) * 100).toFixed(2)),
    diffHeatmapDataUrl,
    annotatedDiffDataUrl,
    regions,
    regionsSummary,
    originalNaturalWidth: imgA.naturalWidth,
    originalNaturalHeight: imgA.naturalHeight,
    suspiciousNaturalWidth: imgB.naturalWidth,
    suspiciousNaturalHeight: imgB.naturalHeight,
    aspectRatioMismatch,
  };
}

// Real deterministic JPEG Error Level Analysis (ELA) compression-residual map
export async function computeErrorLevelAnalysis(imageUrl: string): Promise<ElaAnalysisResult> {
  const img = await loadImage(imageUrl);
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const origCanvas = document.createElement('canvas');
  origCanvas.width = width;
  origCanvas.height = height;
  const origCtx = origCanvas.getContext('2d');
  if (!origCtx) {
    throw new Error('Unable to initialize canvas for Error Level Analysis.');
  }
  origCtx.drawImage(img, 0, 0, width, height);
  const origData = origCtx.getImageData(0, 0, width, height).data;

  // Re-encode at fixed JPEG quality 0.90
  const recompressedDataUrl = origCanvas.toDataURL('image/jpeg', 0.9);
  const recompressedImg = await loadImage(recompressedDataUrl);

  const recompCanvas = document.createElement('canvas');
  recompCanvas.width = width;
  recompCanvas.height = height;
  const recompCtx = recompCanvas.getContext('2d');
  if (!recompCtx) {
    throw new Error('Unable to initialize re-compression canvas.');
  }
  recompCtx.drawImage(recompressedImg, 0, 0, width, height);
  const recompData = recompCtx.getImageData(0, 0, width, height).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Unable to initialize ELA output canvas.');
  }
  const out = outCtx.createImageData(width, height);

  let totalResidual = 0;
  let maxResidual = 0;
  const amplify = 12;

  for (let i = 0; i < origData.length; i += 4) {
    const dr = Math.abs(origData[i] - recompData[i]);
    const dg = Math.abs(origData[i + 1] - recompData[i + 1]);
    const db = Math.abs(origData[i + 2] - recompData[i + 2]);
    const mean = (dr + dg + db) / 3;
    totalResidual += mean;
    if (mean > maxResidual) maxResidual = mean;

    out.data[i] = Math.min(255, Math.round(dr * amplify));
    out.data[i + 1] = Math.min(255, Math.round(dg * amplify * 0.7));
    out.data[i + 2] = Math.min(255, Math.round(db * amplify * 1.1));
    out.data[i + 3] = 255;
  }

  outCtx.putImageData(out, 0, 0);
  const pixelCount = width * height;

  return {
    elaHeatmapDataUrl: outCanvas.toDataURL('image/png'),
    meanResidual: Number((totalResidual / Math.max(1, pixelCount)).toFixed(2)),
    maxResidual: Number(maxResidual.toFixed(2)),
  };
}

export async function inspectClientMetadata(
  file: File,
  dimensions?: string
): Promise<PhotoMetadataSnapshot> {
  const sha256 = await computeSha256(file);
  const headSlice = new Uint8Array(await file.slice(0, Math.min(file.size, 128 * 1024)).arrayBuffer());
  const headText = Array.from(headSlice)
    .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ' '))
    .join('')
    .toLowerCase();

  const c2paMarkerDetected =
    headText.includes('c2pa') || headText.includes('jumb') || headText.includes('contentauth');

  let parsed: Record<string, unknown> = {};
  try {
    const result = await exifr.parse(file, {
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
    // Metadata may be stripped or absent
  }

  const cameraMake = typeof parsed.Make === 'string' ? parsed.Make.trim().slice(0, 80) : undefined;
  const cameraModel = typeof parsed.Model === 'string' ? parsed.Model.trim().slice(0, 80) : undefined;
  const software =
    typeof parsed.Software === 'string'
      ? parsed.Software.trim().slice(0, 120)
      : typeof parsed.CreatorTool === 'string'
        ? parsed.CreatorTool.trim().slice(0, 120)
        : undefined;
  const toDateStr = (val: unknown): string | undefined => {
    if (val instanceof Date && Number.isFinite(val.getTime())) return val.toISOString();
    if (typeof val === 'string' && val.trim().length > 0) return val.trim().slice(0, 64);
    return undefined;
  };
  const dateTimeOriginal = toDateStr(parsed.DateTimeOriginal ?? parsed.CreateDate);
  const modifyDate = toDateStr(parsed.ModifyDate);
  const hasGpsData =
    typeof parsed.latitude === 'number' ||
    typeof parsed.longitude === 'number' ||
    Boolean(parsed.GPSLatitude);
  const digitalSourceType =
    typeof parsed.DigitalSourceType === 'string' ? parsed.DigitalSourceType.trim().slice(0, 120) : undefined;

  const keywords = ['midjourney', 'stable diffusion', 'dall-e', 'firefly', 'comfyui', 'synthid', 'trainedalgorithmicmedia'];
  const aiToolKeywordsFound = keywords.filter((kw) => headText.includes(kw) || (software || '').toLowerCase().includes(kw));

  const anomalies: string[] = [];
  const summaryNotes: string[] = [];
  if (aiToolKeywordsFound.length > 0) {
    anomalies.push(`Header metadata includes generator marker(s): ${aiToolKeywordsFound.join(', ')}.`);
  }
  if (software && /(photoshop|lightroom|gimp|canva|snapseed|picsart|faceapp|facetune)/i.test(software)) {
    anomalies.push(`Software tag indicates editing tool: ${software}.`);
  }
  if (dateTimeOriginal && modifyDate && dateTimeOriginal !== modifyDate) {
    anomalies.push(`Original capture date (${dateTimeOriginal}) differs from modified date (${modifyDate}).`);
  }
  if (c2paMarkerDetected) {
    summaryNotes.push('Binary C2PA/JUMBF marker detected (requires external cryptographic verifier).');
  }
  if (hasGpsData) {
    summaryNotes.push('GPS metadata present (coordinates withheld from report summary for privacy).');
  }
  if (!cameraMake && !cameraModel && !software && !dateTimeOriginal) {
    summaryNotes.push('Minimal or stripped EXIF metadata (common after messaging or social-media uploads).');
  }

  return {
    fileName: file.name,
    sha256,
    mimeType: file.type || 'image/jpeg',
    fileSizeBytes: file.size,
    dimensions,
    cameraMake,
    cameraModel,
    software,
    dateTimeOriginal,
    modifyDate,
    colorSpace: typeof parsed.ColorSpace === 'string' ? parsed.ColorSpace : undefined,
    hasGpsData,
    c2paMarkerDetected,
    digitalSourceType,
    pngTextKeys: [],
    aiToolKeywordsFound,
    anomalies,
    summaryNotes,
  };
}

export function readFileAsBase64(file: File): Promise<{ data: string; mimeType: string; fileName: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] || '' : result;
      resolve({
        data: base64,
        mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type || 'image/jpeg',
        fileName: file.name,
      });
    };
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

export function downloadInvestigationJson(investigation: PhotoMisuseInvestigation) {
  // Exclude ephemeral preview URLs from exported JSON for cleaner/private archival
  const {
    evidenceRegions: { originalPreviewUrl: _o, suspiciousPreviewUrl: _s, ...cleanRegions },
    ...rest
  } = investigation;
  const exportPayload = {
    ...rest,
    evidenceRegions: cleanRegions,
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${investigation.id}_photo_misuse_investigation.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
