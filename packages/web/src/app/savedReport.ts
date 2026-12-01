import { DocumentError, extractDocument, parseDocument, serializeDocument, type DistrictReport } from '@roster-radius/core';
import type { ReportOrigin } from './AnalysisContext';

const baseName = (report: DistrictReport) => `rosterradius-report-${report.today}${report.completeness.complete ? '' : '-incomplete'}`;

/** The file name of a saved report, which says when it is incomplete. */
export function reportFileName(report: DistrictReport): string {
  return `${baseName(report)}.json`;
}

/** The file name of an offline HTML report, which says when it is incomplete. */
export function htmlReportFileName(report: DistrictReport): string {
  return `${baseName(report)}.html`;
}

export function saveReport(report: DistrictReport, now = new Date()): string {
  return serializeDocument('district-report', report, { generatedAt: now });
}

/**
 * Reads a saved report: a JSON document, or an offline HTML report, which
 * carries the same document. Throws a DocumentError with a plain message when
 * the file cannot be read.
 */
export function openReport(text: string, name: string): { readonly report: DistrictReport; readonly origin: ReportOrigin } {
  const json = /^\s*</.test(text) ? extractDocument(text) : text;
  if (json === undefined) throw new DocumentError('This page is not a RosterRadius report.');

  const document = parseDocument(json, 'district-report');

  return {
    report: document.data,
    origin: { kind: 'saved', name, version: document.generator.version, ...(document.generatedAt ? { generatedAt: document.generatedAt } : {}) },
  };
}

/** Reads the report inside the offline HTML report this page is. */
export function openEmbeddedReport(json: string): { readonly report: DistrictReport; readonly origin: ReportOrigin } {
  if (json.trim() === '') throw new DocumentError('This page holds no report. Save one from the RosterRadius page.');

  const document = parseDocument(json, 'district-report');

  return { report: document.data, origin: { kind: 'file', version: document.generator.version, ...(document.generatedAt ? { generatedAt: document.generatedAt } : {}) } };
}
