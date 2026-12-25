import { Link } from 'react-router-dom';
import {
  ArrowRight,
  AudioLines,
  FileSearch,
  FolderLock,
  Image as ImageIcon,
  Shield,
  Video,
} from 'lucide-react';
import { PastelEditorialImage } from '../components/PastelEditorialImage';
import { useWorkspace } from '../context/WorkspaceContext';
import mediaIntelligenceImg from '../assets/images/trinetra_media_intelligence_1797517933032.jpg';
import womensSafetyImg from '../assets/images/trinetra_womens_safety_1797517936430.jpg';

export function DashboardPage() {
  const { profile, reports, evidence, incidents } = useWorkspace();

  const imageCount = reports.filter((r) => r.analysisType === 'image').length;
  const videoCount = reports.filter((r) => r.analysisType === 'video').length;
  const audioCount = reports.filter((r) => r.analysisType === 'audio').length;

  const recentReports = reports.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="bg-gradient-to-br from-[#FCEBF0] via-[#FAF3F0] to-[#EFF3E8]/70 border border-[#EEDEE2] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#8D546B]">Workspace Overview</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Welcome, {profile.displayName}
          </h1>
          <p className="text-sm text-[#65525C]">
            Investigate digital media authenticity or preserve personal safety evidence in one
            private workspace.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/media-intelligence/image"
            className="px-4 py-2.5 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors whitespace-nowrap"
          >
            New Image Check
          </Link>
          <Link
            to="/womens-safety/evidence-vault"
            className="px-4 py-2.5 text-xs font-medium text-[#4D5D45] bg-white border border-[#D6E0CD] hover:bg-[#EFF3E8] rounded-full transition-colors whitespace-nowrap"
          >
            Open Evidence Vault
          </Link>
        </div>
      </section>

      {/* Metrics Strip */}
      <section aria-label="Workspace Summary Metrics">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-4">
            <p className="text-xs text-[#65525C]">Total Analyses</p>
            <p className="font-display text-2xl font-semibold text-[#2C1B26] tabular-nums mt-1">
              {reports.length}
            </p>
          </div>
          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-4">
            <p className="text-xs text-[#65525C]">Image Analyses</p>
            <p className="font-display text-2xl font-semibold text-[#8D546B] tabular-nums mt-1">
              {imageCount}
            </p>
          </div>
          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-4">
            <p className="text-xs text-[#65525C]">Video Analyses</p>
            <p className="font-display text-2xl font-semibold text-[#8D546B] tabular-nums mt-1">
              {videoCount}
            </p>
          </div>
          <div className="bg-white border border-[#EEDEE2] rounded-2xl p-4">
            <p className="text-xs text-[#65525C]">Audio Analyses</p>
            <p className="font-display text-2xl font-semibold text-[#8D546B] tabular-nums mt-1">
              {audioCount}
            </p>
          </div>
          <div className="bg-white border border-[#D6E0CD] rounded-2xl p-4 col-span-2 sm:col-span-1">
            <p className="text-xs text-[#65525C]">Saved Evidence</p>
            <p className="font-display text-2xl font-semibold text-[#5B6D52] tabular-nums mt-1">
              {evidence.length}
            </p>
          </div>
        </div>
      </section>

      {/* Two Equally Important Module Cards */}
      <section aria-label="Core Modules" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-gradient-to-br from-[#FCEBF0] to-[#FAF3F0] border border-[#F0D5DF] rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#EEDEE2] text-[#8D546B]">
                  Media Intelligence
                </span>
                <h2 className="font-display text-xl font-semibold text-[#2C1B26]">
                  Media Authenticity Intelligence
                </h2>
              </div>
              <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#EEDEE2] bg-white shrink-0">
                <PastelEditorialImage
                  src={mediaIntelligenceImg}
                  alt="Media Authenticity artwork"
                  fallbackTitle="Media Intelligence"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <p className="text-sm text-[#65525C] leading-relaxed">
              Inspect images, videos and audio recordings for metadata markers, cryptographic
              integrity, and manipulation indicators.
            </p>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <Link
                to="/media-intelligence/image"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#EEDEE2] hover:border-[#8D546B] transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Image</span>
              </Link>
              <Link
                to="/media-intelligence/video"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#EEDEE2] hover:border-[#8D546B] transition-colors"
              >
                <Video className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Video</span>
              </Link>
              <Link
                to="/media-intelligence/audio"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#EEDEE2] hover:border-[#8D546B] transition-colors"
              >
                <AudioLines className="w-4 h-4 text-[#8D546B]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Audio</span>
              </Link>
            </div>
          </div>

          <div>
            <Link
              to="/media-intelligence"
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
            >
              Open Media Intelligence
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#EFF3E8] to-[#F6F8F2] border border-[#D6E0CD] rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-white/80 border border-[#D6E0CD] text-[#5B6D52]">
                  Women&apos;s Safety
                </span>
                <h2 className="font-display text-xl font-semibold text-[#2C1B26]">
                  Women&apos;s Digital Safety &amp; Privacy
                </h2>
              </div>
              <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#D6E0CD] bg-white shrink-0">
                <PastelEditorialImage
                  src={womensSafetyImg}
                  alt="Women's Digital Safety artwork"
                  fallbackTitle="Women's Safety"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <p className="text-sm text-[#65525C] leading-relaxed">
              Compare personal photos for suspected misuse, preserve private evidence records, and
              document incidents with official reporting guidance.
            </p>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <Link
                to="/womens-safety/image-investigation"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#D6E0CD] hover:border-[#5B6D52] transition-colors"
              >
                <FileSearch className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Image Check</span>
              </Link>
              <Link
                to="/womens-safety/evidence-vault"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#D6E0CD] hover:border-[#5B6D52] transition-colors"
              >
                <FolderLock className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Vault</span>
              </Link>
              <Link
                to="/womens-safety/incident-documentation"
                className="flex flex-col items-start gap-1.5 p-3 rounded-xl bg-white/85 border border-[#D6E0CD] hover:border-[#5B6D52] transition-colors"
              >
                <Shield className="w-4 h-4 text-[#5B6D52]" aria-hidden="true" />
                <span className="text-xs font-medium text-[#2C1B26]">Incidents</span>
              </Link>
            </div>
          </div>

          <div>
            <Link
              to="/womens-safety"
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors"
            >
              Open Women&apos;s Safety
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Activity & Analysis History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Analysis History</h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-[#8D546B] hover:underline underline-offset-4 whitespace-nowrap"
            >
              View All
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="py-10 text-center space-y-3 border-t border-[#EEDEE2]">
              <p className="text-sm text-[#65525C]">
                No media inspections have been recorded yet in this session.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/media-intelligence/image"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
                >
                  Inspect an Image
                </Link>
                <Link
                  to="/womens-safety/image-investigation"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors"
                >
                  Compare Personal Photo
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EEDEE2] text-xs text-[#8E7B84]">
                    <th className="py-2.5 pr-4 font-medium">File</th>
                    <th className="py-2.5 pr-4 font-medium">Type</th>
                    <th className="py-2.5 pr-4 font-medium">Assessment</th>
                    <th className="py-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEDEE2]">
                  {recentReports.map((rpt) => (
                    <tr key={rpt.id} className="hover:bg-[#FAF1EE]/60">
                      <td className="py-3 pr-4 font-medium text-[#2C1B26] max-w-[180px] truncate">
                        <Link to={`/reports?id=${rpt.id}`} className="hover:text-[#8D546B] hover:underline">
                          {rpt.fileInfo.fileName}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#65525C] capitalize">
                        {rpt.analysisType}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#65525C]">{rpt.assessmentLabel}</td>
                      <td className="py-3 text-xs font-mono text-[#8E7B84] text-right tabular-nums whitespace-nowrap">
                        {new Date(rpt.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#2C1B26]">Recent Activity</h2>
            <span className="text-xs text-[#8E7B84] tabular-nums">
              {evidence.length + incidents.length} safety records
            </span>
          </div>

          {evidence.length === 0 && incidents.length === 0 && reports.length === 0 ? (
            <p className="text-sm text-[#65525C] pt-4 border-t border-[#EEDEE2] leading-relaxed">
              Your recent forensic inspections, vault additions, and incident logs will appear here.
            </p>
          ) : (
            <ul className="space-y-3 pt-2 border-t border-[#EEDEE2] text-sm">
              {incidents.slice(0, 3).map((inc) => (
                <li key={inc.id} className="space-y-0.5">
                  <p className="font-medium text-[#2C1B26] truncate">
                    Incident logged · {inc.platform}
                  </p>
                  <p className="text-xs text-[#8E7B84] tabular-nums">
                    {inc.caseReference} · {inc.incidentDate}
                  </p>
                </li>
              ))}
              {evidence.slice(0, 3).map((ev) => (
                <li key={ev.id} className="space-y-0.5">
                  <p className="font-medium text-[#2C1B26] truncate">Evidence · {ev.title}</p>
                  <p className="text-xs text-[#8E7B84] tabular-nums">
                    {ev.caseReference} · {ev.incidentDate}
                  </p>
                </li>
              ))}
              {reports.slice(0, 3).map((rpt) => (
                <li key={rpt.id} className="space-y-0.5">
                  <p className="font-medium text-[#2C1B26] truncate">
                    Inspection · {rpt.fileInfo.fileName}
                  </p>
                  <p className="text-xs text-[#8E7B84] tabular-nums">
                    {rpt.id} · {new Date(rpt.createdAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
