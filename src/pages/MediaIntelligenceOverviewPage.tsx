import { Link } from 'react-router-dom';
import { ArrowRight, AudioLines, Image as ImageIcon, Info, Video } from 'lucide-react';
import { PastelEditorialImage } from '../components/PastelEditorialImage';
import { useWorkspace } from '../context/WorkspaceContext';
import mediaIntelligenceImg from '../assets/images/trinetra_media_intelligence_1797517933032.jpg';

export function MediaIntelligenceOverviewPage() {
  const { reports } = useWorkspace();
  const mediaReports = reports.filter((r) => r.analysisType !== 'comparison');

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-br from-[#FCEBF0] to-[#FAF3F0] border border-[#F0D5DF] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#EEDEE2] text-[#8D546B]">
            Module 01 · Media Intelligence
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Media Authenticity Intelligence
          </h1>
          <p className="text-sm sm:text-base text-[#65525C] max-w-2xl leading-relaxed">
            Investigate images, videos and audio for potential AI generation and manipulation.
            TRINETRA separates verifiable technical metadata, actual detector outputs, and clear
            explanations of uncertainty.
          </p>
        </div>
        <div className="w-full md:w-52 shrink-0 aspect-[4/3] rounded-2xl overflow-hidden border border-[#EEDEE2] bg-white">
          <PastelEditorialImage
            src={mediaIntelligenceImg}
            alt="Media Authenticity Intelligence editorial artwork"
            fallbackTitle="Media Authenticity Intelligence"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="bg-white border border-[#EEDEE2] rounded-2xl p-5 flex items-start gap-3 text-sm text-[#65525C]">
        <Info className="w-4 h-4 text-[#8D546B] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#2C1B26]">Stage 1 Transparency:</strong> Client-side file
          validation, SHA-256 cryptographic hashing, resolution/stream inspection, and preamble
          header checks run directly in your browser. Dedicated server-side ML deepfake detectors
          (OpenCV, FFmpeg frame sampling, synthetic speech classifiers, and Gemini structured
          explanations) activate in Stages 3–5 and are never simulated.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center">
              <ImageIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Image Analysis</h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Validate JPG, JPEG, PNG and WEBP files, inspect EXIF/XMP header markers, compute
              SHA-256 digests, and generate structured forensic reports.
            </p>
          </div>
          <Link
            to="/media-intelligence/image"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8D546B] hover:underline underline-offset-4"
          >
            Open Image Analysis
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center">
              <Video className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Video Analysis</h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Preview MP4, WebM and MOV recordings, inspect container signatures, duration and
              resolution, and prepare asynchronous FFmpeg frame review.
            </p>
          </div>
          <Link
            to="/media-intelligence/video"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8D546B] hover:underline underline-offset-4"
          >
            Open Video Analysis
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>

        <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] flex items-center justify-center">
              <AudioLines className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Audio Analysis</h2>
            <p className="text-sm text-[#65525C] leading-relaxed">
              Play back MP3, WAV, OGG and M4A audio clips, decode sample rate and channel
              properties, and prepare synthetic speech inspection.
            </p>
          </div>
          <Link
            to="/media-intelligence/audio"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8D546B] hover:underline underline-offset-4"
          >
            Open Audio Analysis
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </article>
      </div>

      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#2C1B26]">
            Recent Media Inspections
          </h2>
          <Link to="/history" className="text-xs font-semibold text-[#8D546B] hover:underline">
            View Full History
          </Link>
        </div>
        {mediaReports.length === 0 ? (
          <p className="text-sm text-[#65525C]">
            No media files inspected yet. Choose Image, Video, or Audio Analysis above to begin.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEDEE2]">
            {mediaReports.slice(0, 5).map((rpt) => (
              <li key={rpt.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <Link
                    to={`/reports?id=${rpt.id}`}
                    className="font-medium text-[#2C1B26] hover:text-[#8D546B] hover:underline truncate block"
                  >
                    {rpt.fileInfo.fileName}
                  </Link>
                  <p className="text-xs text-[#8E7B84] capitalize">
                    {rpt.analysisType} · {rpt.assessmentLabel}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#8E7B84] tabular-nums shrink-0">
                  {new Date(rpt.createdAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
