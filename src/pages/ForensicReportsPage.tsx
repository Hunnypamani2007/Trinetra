import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { InvestigationReportView } from '../components/InvestigationReportView';
import { ReportDocumentView } from '../components/ReportDocumentView';
import { useWorkspace } from '../context/WorkspaceContext';

export function ForensicReportsPage() {
  const { reports, investigations, deleteInvestigation } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('id');

  const selection = useMemo(() => {
    if (selectedId) {
      const inv = investigations.find((item) => item.id === selectedId);
      if (inv) return { kind: 'investigation' as const, item: inv };
      const rpt = reports.find((item) => item.id === selectedId);
      if (rpt) return { kind: 'report' as const, item: rpt };
    }
    if (investigations.length > 0) {
      return { kind: 'investigation' as const, item: investigations[0] };
    }
    if (reports.length > 0) {
      return { kind: 'report' as const, item: reports[0] };
    }
    return null;
  }, [investigations, reports, selectedId]);

  const totalCount = investigations.length + reports.length;

  return (
    <div className="space-y-8">
      <div className="space-y-2 no-print">
        <p className="text-xs font-medium text-[#8D546B]">Structured Documentation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
          Forensic Reports
        </h1>
        <p className="text-sm text-[#65525C] max-w-2xl leading-relaxed">
          Review Photo Misuse Investigation reports alongside Stage 1 preliminary media inspections,
          cryptographic digests, detector availability, limitations, and exportable documentation.
        </p>
      </div>

      {totalCount === 0 ? (
        <div className="bg-white border border-[#EEDEE2] rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-[#65525C]">
            No forensic reports have been generated yet. Run a Photo Misuse Investigation or an
            Image, Video, or Audio inspection first.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/womens-safety/image-investigation"
              className="px-5 py-2 text-xs font-medium text-white bg-[#5B6D52] hover:bg-[#4D5D45] rounded-full transition-colors"
            >
              Photo Misuse Investigation
            </Link>
            <Link
              to="/media-intelligence/image"
              className="px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
            >
              Inspect Image
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-4 bg-white border border-[#EEDEE2] rounded-2xl p-4 space-y-5 no-print">
            {investigations.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="px-2 py-1 font-display text-sm font-semibold text-[#2C1B26]">
                  Photo Misuse Investigations ({investigations.length})
                </h2>
                <ul className="space-y-1">
                  {investigations.map((inv) => {
                    const isActive =
                      selection?.kind === 'investigation' && selection.item.id === inv.id;
                    return (
                      <li key={inv.id}>
                        <button
                          type="button"
                          onClick={() => setSearchParams({ id: inv.id })}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#EFF3E8] border border-[#C6D4B8] text-[#3B4A34] font-semibold'
                              : 'text-[#65525C] hover:bg-[#FAF1EE] hover:text-[#2C1B26]'
                          }`}
                        >
                          <p className="truncate">{inv.suspiciousFileName}</p>
                          <p
                            className={`font-mono text-[11px] tabular-nums mt-0.5 ${
                              isActive ? 'text-[#5B6D52]' : 'text-[#8E7B84]'
                            }`}
                          >
                            {inv.id} · photo misuse
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {reports.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="px-2 py-1 font-display text-sm font-semibold text-[#2C1B26]">
                  Preliminary Media Reports ({reports.length})
                </h2>
                <ul className="space-y-1">
                  {reports.map((rpt) => {
                    const isActive = selection?.kind === 'report' && selection.item.id === rpt.id;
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
              </div>
            )}
          </aside>

          <div className="lg:col-span-8">
            {selection?.kind === 'investigation' ? (
              <InvestigationReportView
                investigation={selection.item}
                onDelete={(id) => {
                  deleteInvestigation(id);
                  if (selectedId === id) {
                    setSearchParams({});
                  }
                }}
              />
            ) : selection?.kind === 'report' ? (
              <ReportDocumentView report={selection.item} />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
