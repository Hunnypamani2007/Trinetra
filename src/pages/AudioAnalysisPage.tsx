import React, { useEffect, useState } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';
import { ForensicReport } from '../types/trinetra';
import {
  buildPreliminaryReport,
  formatBytes,
  inspectAudioFile,
  validateMediaFile,
} from '../utils/mediaInspector';

export function AudioAnalysisPage() {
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

    const validation = validateMediaFile(file, 'audio');
    if (!validation.valid) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setError(validation.error || 'Invalid audio file.');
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
    setProgress(30);

    try {
      const metadata = await inspectAudioFile(selectedFile, previewUrl);
      setProgress(80);
      const generated = buildPreliminaryReport('audio', metadata, [
        'Server-side synthetic speech & acoustic artifact detection connects in Stage 5.',
      ]);
      setProgress(100);
      setReport(generated);
      addReport(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect the selected audio file.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8D546B]">Module 01 · Audio Investigation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Audio Analysis
        </h1>
        <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
          Upload MP3, WAV, OGG or M4A recordings (up to 30 MB) to play back audio safely, decode
          sample rate and channel properties, and record a structured report.
        </p>
      </div>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            <label
              htmlFor="audio-upload-input"
              className="flex flex-col items-center justify-center border border-dashed border-[#D8BEC8] bg-[#FAF1EE]/65 hover:bg-[#FCEBF0]/60 rounded-2xl p-8 text-center cursor-pointer transition-colors"
            >
              <Upload className="w-6 h-6 text-[#8D546B] mb-2.5" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#2C1B26]">
                Select an audio file to inspect
              </span>
              <span className="text-xs text-[#65525C] mt-1">
                MP3, WAV, OGG, M4A · Maximum 30 MB
              </span>
              <input
                id="audio-upload-input"
                type="file"
                accept=".mp3,.wav,.ogg,.m4a,audio/mpeg,audio/wav,audio/ogg,audio/mp4"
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
                  <span>Decoding audio stream…</span>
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
              {isAnalyzing ? 'Inspecting Audio…' : 'Run Preliminary Audio Inspection'}
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#EEDEE2] bg-[#FAF1EE]/50 p-8 flex flex-col items-center justify-center min-h-[180px]">
              {previewUrl ? (
                <audio src={previewUrl} controls preload="metadata" className="w-full" />
              ) : (
                <p className="text-xs text-[#8E7B84] text-center">
                  Audio playback controls appear here once a supported file is selected.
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
