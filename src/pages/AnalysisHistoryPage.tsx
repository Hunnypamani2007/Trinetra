import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FileText, Printer, Search, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { AnalysisStatus, MediaKind } from '../types/trinetra';

const PAGE_SIZE = 8;

export function AnalysisHistoryPage() {
  const { reports, deleteReport } = useWorkspace();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MediaKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AnalysisStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (typeFilter !== 'all' && r.analysisType !== typeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateFilter && !r.createdAt.startsWith(dateFilter)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = r.fileInfo.fileName.toLowerCase().includes(q);
        const matchId = r.id.toLowerCase().includes(q);
        const matchLabel = r.assessmentLabel.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchLabel) return false;
      }
      return true;
    });
  }, [reports, typeFilter, statusFilter, dateFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#8D546B]">Records &amp; Audit</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#2C1B26]">
            Analysis History
          </h1>
          <p className="text-sm text-[#65525C]">
            Search, filter, inspect, print, or delete previous media and comparison reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] disabled:opacity-50 rounded-full transition-colors whitespace-nowrap shrink-0 no-print cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          Export Printable PDF
        </button>
      </div>

      {/* Filters */}
      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-5 space-y-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#8E7B84] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search file or report ID…"
              aria-label="Search analysis history"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26] placeholder:text-[#8E7B84]"
            />
          </div>

          <select
            aria-label="Filter by media type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | MediaKind);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
          >
            <option value="all">All Media Types</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="audio">Audio</option>
            <option value="comparison">Personal Comparison</option>
          </select>

          <select
            aria-label="Filter by analysis status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | AnalysisStatus);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
          >
            <option value="all">All Statuses</option>
            <option value="awaiting_server_detector">Awaiting Server Detector</option>
            <option value="preliminary_client_check">Preliminary Check</option>
          </select>

          <input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-sm bg-[#FAF1EE]/65 border border-[#EEDEE2] rounded-xl text-[#2C1B26]"
          />
        </div>
      </section>

      {/* History Table */}
      <section className="bg-white border border-[#EEDEE2] rounded-2xl p-6 space-y-4 print-only-surface">
        {paginated.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <FileText className="w-6 h-6 text-[#8E7B84] mx-auto" aria-hidden="true" />
            <p className="text-sm text-[#65525C]">
              {reports.length === 0
                ? 'No analyses recorded yet. Start by inspecting an image, video, audio file, or personal photo.'
                : 'No records match the current filters.'}
            </p>
            {reports.length === 0 && (
              <Link
                to="/media-intelligence/image"
                className="inline-flex px-5 py-2 text-xs font-medium text-white bg-[#8D546B] hover:bg-[#7A465B] rounded-full transition-colors"
              >
                Inspect First File
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EEDEE2] text-xs text-[#8E7B84]">
                    <th className="py-2.5 pr-4 font-medium">Report ID</th>
                    <th className="py-2.5 pr-4 font-medium">File Name</th>
                    <th className="py-2.5 pr-4 font-medium">Type</th>
                    <th className="py-2.5 pr-4 font-medium">Assessment</th>
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 font-medium text-right no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEDEE2]">
                  {paginated.map((rpt) => (
                    <tr key={rpt.id} className="hover:bg-[#FAF1EE]/60">
                      <td className="py-3 pr-4 font-mono text-xs text-[#8D546B] tabular-nums whitespace-nowrap">
                        {rpt.id}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#2C1B26] max-w-[200px] truncate">
                        {rpt.fileInfo.fileName}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#65525C] capitalize">
                        {rpt.analysisType}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#65525C]">{rpt.assessmentLabel}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#8E7B84] tabular-nums whitespace-nowrap">
                        {new Date(rpt.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/reports?id=${rpt.id}`}
                            className="px-3 py-1 text-xs font-medium text-[#8D546B] bg-[#FCEBF0] border border-[#F0D5DF] hover:bg-[#F7DCE4] rounded-full"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteReport(rpt.id)}
                            aria-label={`Delete report ${rpt.id}`}
                            className="p-1.5 rounded-lg text-[#8E7B84] hover:text-[#9E3F5A] hover:bg-[#FDF2F4] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-[#EEDEE2] text-xs text-[#65525C] no-print">
                <span className="tabular-nums">
                  Page {currentPage} of {totalPages} ({filtered.length} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-[#EEDEE2] hover:bg-[#FAF1EE] disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-[#EEDEE2] hover:bg-[#FAF1EE] disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
