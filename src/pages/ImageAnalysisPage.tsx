import React, { useEffect, useState } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';
import { ForensicReport } from '../types/trinetra';
import {
  buildPreliminaryReport,
  formatBytes,
  inspectImageFile,
  validateMediaFile,
} from '../utils/mediaInspector';

export function ImageAnalysisPage() {
  const { addReport } = useWorkspace();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<ForensicReport | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setReport(null);
    setProgress(0);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateMediaFile(file, 'image');
    if (!validation.valid) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(validation.error || 'Invalid image file.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);
  };

  const handleAnalyze = async () => {
    if (!selectedFile || !previewUrl) return;
    setIsAnalyzing(true);
    setError(null);
    setProgress(25);

    try {
      const metadata = await inspectImageFile(selectedFile, previewUrl);
      setProgress(70);
      const generated = buildPreliminaryReport('image', metadata, [
        'Format & byte-header validation passed for browser image inspection.',
      ]);
      setProgress(100);
      setReport(generated);
      addReport(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect the selected image.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8D546B]">Module 01 · Image Investigation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Image Analysis
        </h1>
        <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
          Upload JPG, JPEG, PNG or WEBP images (up to 20 MB) to verify cryptographic integrity,
          inspect container metadata, and generate a structured preliminary report.
        </p>
      </div>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <label
              htmlFor="image-upload-input"
              className="flex flex-col items-center justify-center border border-dashed border-[#D8BEC8] bg-[#FAF1EE]/65 hover:bg-[#FCEBF0]/60 rounded-2xl p-8 text-center cursor-pointer transition-colors"
            >
              <Upload className="w-6 h-6 text-[#8D546B] mb-2.5" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#2C1B26]">
                Select an image file to inspect
              </span>
              <span className="text-xs text-[#65525C] mt-1">
                JPG, JPEG, PNG, WEBP · Maximum 20 MB
              </span>
              <input
                id="image-upload-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {selectedFile && (
              <div className="rounded-xl bg-[#FAF1EE] border border-[#EEDEE2] p-4 space-y-1 text-xs">
                <p className="font-medium text-[#2C1B26] break-all">{selectedFile.name}</p>
                <p className="text-[#65525C] tabular-nums">
                  {selectedFile.type} · {formatBytes(selectedFile.size)}
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F4] border border-[#E5B8C4] text-sm text-[#7A2E44]"
              >
                <AlertCircle className="w-4 h-4 text-[#9E3F5A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {isAnalyzing && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#65525C] tabular-nums">
                  <span>Inspecting image file…</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#F3E5E9] overflow-hidden">
                  <div
                    className="h-full bg-[#8D546B] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedFile || isAnalyzing}
              onClick={handleAnalyze}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-colors cursor-pointer"
            >
              {isAnalyzing ? 'Running Inspection…' : 'Run Preliminary Image Inspection'}
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl border border-[#EEDEE2] bg-[#FAF1EE]/50 flex items-center justify-center overflow-hidden">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Uploaded preview for image inspection"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <p className="text-xs text-[#8E7B84] px-6 text-center">
                  Image preview appears here once a supported file is selected.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {report && <ReportDocumentView report={report} />}
    </div>
  );
}
