import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';

export function ForensicReportsPage() {
  const { reports } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('id');

  const activeReport = useMemo(() => {
    if (reports.length === 0) return null;
    if (selectedId) {
      return reports.find((r) => r.id === selectedId) || reports[0];
    }
    return reports[0];
  }, [reports, selectedId]);

  return (
    <div className="space-y-8">
      <div className="space-y-2 no-print">
        <p className="text-xs font-medium text-[#8D546B]">Structured Documentation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Forensic Reports
        </h1>
        <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
          Review technical observations, cryptographic digests, detector status, limitations, and
          exportable TRINETRA documentation.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white border border-[#EEDEE2] rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-[#65525C]">
            No forensic reports have been generated yet. Run an Image, Video, Audio, or Personal
            Image Investigation first.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/media-intelligence/image"
              className="px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
            >
              Inspect Image
            </Link>
            <Link
              to="/womens-safety/image-investigation"
              className="px-5 py-2 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors"
            >
              Compare Personal Photo
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-4 bg-white border border-[#EEDEE2] rounded-2xl p-4 space-y-2 no-print">
            <h2 className="px-2 py-1 font-display text-sm font-semibold text-[#2C1B26]">
              Generated Reports ({reports.length})
            </h2>
            <ul className="space-y-1">
              {reports.map((rpt) => {
                const isActive = activeReport?.id === rpt.id;
                return (
                  <li key={rpt.id}>
                    <button
                      type="button"
                      onClick={() => setSearchParams({ id: rpt.id })}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#FCEBF0] border border-[#F0D5DF] text-[#8D546B] font-semibold'
                          : 'text-[#65525C] hover:bg-[#FAF1EE] hover:text-[#2C1B26]'
                      }`}
                    >
                      <p className="truncate">{rpt.fileInfo.fileName}</p>
                      <p
                        className={`font-mono text-[11px] tabular-nums mt-0.5 ${
                          isActive ? 'text-[#8D546B]' : 'text-[#8E7B84]'
                        }`}
                      >
                        {rpt.id} · {rpt.analysisType}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className="lg:col-span-8">
            {activeReport && <ReportDocumentView report={activeReport} />}
          </div>
        </div>
      )}
    </div>
  );
}
