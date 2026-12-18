import React, { useEffect, useState } from 'react';
import { AlertCircle, Info, Upload } from 'lucide-react';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';
import { ForensicReport } from '../types/trinetra';
import {
  buildPreliminaryReport,
  computeImagePixelDiff,
  formatBytes,
  inspectImageFile,
  validateMediaFile,
} from '../utils/mediaInspector';

export function PersonalImageInvestigationPage() {
  const { addReport } = useWorkspace();

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);

  const [suspectFile, setSuspectFile] = useState<File | null>(null);
  const [suspectUrl, setSuspectUrl] = useState<string | null>(null);

  const [diffResult, setDiffResult] = useState<{
    meanPixelDifferencePercent: number;
    changedRegionRatioPercent: number;
    diffDataUrl: string;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [report, setReport] = useState<ForensicReport | null>(null);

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

  const handleSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'original' | 'suspect'
  ) => {
    setError(null);
    setReport(null);
    setDiffResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file, 'image');
    if (!validation.valid) {
      setError(validation.error || 'Unsupported image file.');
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
  };

  const handleInvestigate = async () => {
    if (!originalFile || !originalUrl) {
      setError('Please upload an original image that you own or have permission to inspect.');
      return;
    }

    setIsRunning(true);
    setError(null);
    setDiffResult(null);

    try {
      const origMeta = await inspectImageFile(originalFile, originalUrl);
      const extraObs: string[] = [];

      if (suspectFile && suspectUrl) {
        const suspMeta = await inspectImageFile(suspectFile, suspectUrl);
        const diff = await computeImagePixelDiff(originalUrl, suspectUrl);
        setDiffResult(diff);

        extraObs.push(
          `Suspected image inspected: ${suspMeta.fileName} (${formatBytes(suspMeta.fileSizeBytes)}).`
        );
        extraObs.push(`Suspected image SHA-256: ${suspMeta.sha256.slice(0, 16)}…`);
        if (origMeta.sha256 === suspMeta.sha256) {
          extraObs.push(
            'Exact cryptographic SHA-256 match between original and suspected file (identical binary file).'
          );
        } else {
          extraObs.push(
            `Normalized canvas pixel comparison measured ${diff.meanPixelDifferencePercent}% mean RGB difference and ${diff.changedRegionRatioPercent}% changed pixel regions.`
          );
        }
      } else {
        extraObs.push(
          'Single-image baseline inspection recorded. Add an optional suspected image to run visual pixel comparison.'
        );
      }

      extraObs.push(
        'Important context: Unauthorized sharing or impersonation can occur without any digital alteration to an image.'
      );
      extraObs.push(
        'Limitation: Visual similarity or pixel comparison never identifies who created, edited, or distributed an image.'
      );

      const generated = buildPreliminaryReport('comparison', origMeta, extraObs);
      setReport(generated);
      addReport(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete image comparison.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#5B6D52]">Module 02 · Personal Image Misuse Check</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Personal Image Investigation
        </h1>
        <p className="text-sm text-[#65525C] max-w-3xl leading-relaxed">
          Upload an original image you own or have permission to inspect, along with an optional
          suspected image, to compare pixel-level differences and file hashes privately.
        </p>
      </div>

      <div className="bg-[#EFF3E8] border border-[#D6E0CD] rounded-2xl p-5 flex items-start gap-3 text-sm text-[#2C1B26]">
        <Info className="w-4 h-4 text-[#5B6D52] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs sm:text-sm text-[#4D5D45] leading-relaxed">
          <p>
            <strong className="text-[#2C1B26]">Respectful Boundaries:</strong> Unauthorized sharing
            can occur even when a photo is not digitally altered. Pixel comparison measures visual
            differences only and cannot identify who created or distributed an image.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
        >
          <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Original Owned Image */}
        <section className="bg-white border border-[#D6E0CD] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              1. Original Image (Required)
            </h2>
            <p className="text-xs text-[#65525C] mt-0.5">
              Select the baseline image you own or have consent to verify.
            </p>
          </div>

          <label
            htmlFor="orig-img-input"
            className="flex flex-col items-center justify-center border border-dashed border-[#B7C7A9] bg-[#EFF3E8]/60 hover:bg-[#EFF3E8] rounded-2xl p-6 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-5 h-5 text-[#5B6D52] mb-2" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#2C1B26]">
              {originalFile ? originalFile.name : 'Choose original image'}
            </span>
            <span className="text-xs text-[#65525C] mt-0.5">JPG, PNG, WEBP · Max 20 MB</span>
            <input
              id="orig-img-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => handleSelect(e, 'original')}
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

        {/* Optional Suspicious Image */}
        <section className="bg-white border border-[#F0D5DF] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#2C1B26]">
              2. Suspected Image (Optional)
            </h2>
            <p className="text-xs text-[#65525C] mt-0.5">
              Upload a circulating or suspected copy to compare against your baseline.
            </p>
          </div>

          <label
            htmlFor="susp-img-input"
            className="flex flex-col items-center justify-center border border-dashed border-[#D8BEC8] bg-[#FAF1EE]/65 hover:bg-[#FCEBF0]/60 rounded-2xl p-6 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-5 h-5 text-[#8D546B] mb-2" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#2C1B26]">
              {suspectFile ? suspectFile.name : 'Choose suspected image (optional)'}
            </span>
            <span className="text-xs text-[#65525C] mt-0.5">JPG, PNG, WEBP · Max 20 MB</span>
            <input
              id="susp-img-input"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => handleSelect(e, 'suspect')}
              className="sr-only"
            />
          </label>

          <div className="aspect-[4/3] rounded-xl border border-[#EEDEE2] bg-[#FAF1EE]/50 flex items-center justify-center overflow-hidden">
            {suspectUrl ? (
              <img
                src={suspectUrl}
                alt="Suspected image preview"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-xs text-[#8E7B84]">Optional comparison preview</span>
            )}
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!originalFile || isRunning}
          onClick={handleInvestigate}
          className="px-6 py-2.5 text-sm font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors cursor-pointer"
        >
          {isRunning
            ? 'Comparing Images…'
            : suspectFile
              ? 'Compare Images & Generate Report'
              : 'Inspect Baseline & Generate Report'}
        </button>
      </div>

      {diffResult && (
        <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
            Visual Pixel-Difference Map
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5">
              <img
                src={diffResult.diffDataUrl}
                alt="Normalized pixel difference highlight map"
                className="w-full rounded-xl border border-[#EEDEE2]"
              />
            </div>
            <div className="md:col-span-7 space-y-3 text-sm text-[#65525C]">
              <p>
                Highlighted regions indicate pixels whose RGB intensity differs significantly after
                resizing both images to a common inspection grid.
              </p>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-3.5 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
                  <p className="text-xs text-[#8E7B84]">Mean RGB Difference</p>
                  <p className="font-display text-xl font-semibold text-[#2C1B26] tabular-nums mt-0.5">
                    {diffResult.meanPixelDifferencePercent}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF1EE] border border-[#EEDEE2]">
                  <p className="text-xs text-[#8E7B84]">Changed Region Ratio</p>
                  <p className="font-display text-xl font-semibold text-[#8D546B] tabular-nums mt-0.5">
                    {diffResult.changedRegionRatioPercent}%
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#8E7B84]">
                Note: Resaving, cropping, or platform compression alters pixel values even when no
                malicious edit occurred.
              </p>
            </div>
          </div>
        </section>
      )}

      {report && <ReportDocumentView report={report} />}
    </div>
  );
}
