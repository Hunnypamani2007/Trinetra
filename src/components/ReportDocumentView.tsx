import { Download, Printer } from 'lucide-react';
import { ForensicReport } from '../types/trinetra';
import { downloadReportJson, formatBytes } from '../utils/mediaInspector';
import { TrinetraLogo } from './TrinetraLogo';

interface ReportDocumentViewProps {
  report: ForensicReport;
  showActions?: boolean;
}

export function ReportDocumentView({ report, showActions = true }: ReportDocumentViewProps) {
  const formattedDate = new Date(report.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <article className="bg-white border border-[#EEDEE2] rounded-2xl p-6 sm:p-8 shadow-xs print-only-surface">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#EEDEE2]">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <TrinetraLogo size="sm" to="" />
            <span className="text-xs font-mono text-[#65525C] tabular-nums">{report.id}</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-[#2C1B26]">{report.title}</h2>
          <p className="text-xs text-[#65525C] tabular-nums">
            {report.analysisType.toUpperCase()} Investigation · Generated {formattedDate}
          </p>
        </div>

        {showActions && (
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => downloadReportJson(report)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#2C1B26] bg-[#FAF1EE] border border-[#EEDEE2] rounded-full hover:bg-[#F3E5E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#8D546B] rounded-full hover:bg-[#7A465B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
          </div>
        )}
      </div>

      {/* Overall Assessment */}
      <div className="py-6 border-b border-[#EEDEE2]">
        <p className="text-xs font-medium text-[#8D546B] mb-1.5">Overall Assessment</p>
        <p className="font-display text-lg font-semibold text-[#2C1B26]">
          {report.assessmentLabel}
        </p>
        <p className="text-sm text-[#65525C] mt-1.5 leading-relaxed">{report.confidenceNote}</p>
      </div>

      {/* File Information */}
      <div className="py-6 border-b border-[#EEDEE2]">
        <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-4">File Information</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-[#8E7B84]">File Name</dt>
            <dd className="font-medium text-[#2C1B26] break-all mt-0.5">
              {report.fileInfo.fileName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#8E7B84]">MIME Type</dt>
            <dd className="font-mono text-xs text-[#2C1B26] mt-1">{report.fileInfo.mimeType}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#8E7B84]">File Size</dt>
            <dd className="font-mono text-xs text-[#2C1B26] tabular-nums mt-1">
              {formatBytes(report.fileInfo.fileSizeBytes)}
            </dd>
          </div>
          {report.fileInfo.dimensions && (
            <div>
              <dt className="text-xs text-[#8E7B84]">Dimensions</dt>
              <dd className="font-mono text-xs text-[#2C1B26] tabular-nums mt-1">
                {report.fileInfo.dimensions}
              </dd>
            </div>
          )}
          {report.fileInfo.durationSeconds !== undefined && (
            <div>
              <dt className="text-xs text-[#8E7B84]">Duration</dt>
              <dd className="font-mono text-xs text-[#2C1B26] tabular-nums mt-1">
                {report.fileInfo.durationSeconds} s
              </dd>
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs text-[#8E7B84]">SHA-256 Digest</dt>
            <dd className="font-mono text-xs text-[#2C1B26] break-all mt-1">
              {report.fileInfo.sha256}
            </dd>
          </div>
        </dl>
      </div>

      {/* Findings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 py-6 border-b border-[#EEDEE2]">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-3">
            Preliminary Technical Observations
          </h3>
          <ul className="space-y-2 text-sm text-[#65525C] leading-relaxed list-disc pl-5">
            {report.technicalObservations.map((obs, idx) => (
              <li key={idx}>{obs}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-5">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-2">
              Actual Detector Output
            </h3>
            <p className="text-sm text-[#65525C] bg-[#FAF1EE] border border-[#EEDEE2] rounded-xl p-3.5 leading-relaxed">
              {report.detectorOutput}
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-2">
              Potential Manipulation Indicators
            </h3>
            <ul className="space-y-1.5 text-sm text-[#65525C] leading-relaxed list-disc pl-5">
              {report.manipulationIndicators.map((ind, idx) => (
                <li key={idx}>{ind}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Limitations & Next Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-2.5">
            AI Uncertainty &amp; Limitations
          </h3>
          <ul className="space-y-1.5 text-sm text-[#65525C] leading-relaxed list-disc pl-5">
            {report.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold text-[#2C1B26] mb-2.5">
            Recommended Next Steps
          </h3>
          <ul className="space-y-1.5 text-sm text-[#65525C] leading-relaxed list-disc pl-5">
            {report.nextSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}
