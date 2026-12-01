import { serializeDocument } from './json.js';
import type { DistrictReport } from '../analyze/district.js';
import type { SerializeOptions } from './json.js';

/**
 * The offline HTML report (task 1.5.2): one file that opens in any browser,
 * without internet, and shows a district report read only.
 *
 * The page that draws it is built once (packages/web, `report.html`) and
 * holds an empty data block. Each report is that page with its document
 * written into the block, so the file is also a saved report: the document
 * can be taken back out of it with `extractDocument`.
 */

export const REPORT_DATA_ID = 'rosterradius-document';

const EMPTY_BLOCK = `<script type="application/json" id="${REPORT_DATA_ID}"></script>`;
const FILLED_BLOCK = new RegExp(`<script type="application/json" id="${REPORT_DATA_ID}">([\\s\\S]*?)</script>`);

export class ReportTemplateError extends Error {}

/** The report page with the district report embedded. */
export function htmlReport(template: string, report: DistrictReport, options: SerializeOptions = {}): string {
  const at = template.indexOf(EMPTY_BLOCK);
  if (at === -1 || template.indexOf(EMPTY_BLOCK, at + 1) !== -1) throw new ReportTemplateError('The report template must have exactly one empty data block.');

  // "<" is escaped so no text in the report can close the block or open a tag.
  const data = serializeDocument('district-report', report, { ...options, indent: 0 }).trim().replace(/</g, '\\u003c');
  const block = `<script type="application/json" id="${REPORT_DATA_ID}">${data}</script>`;
  const title = `<title>${escapeHtml(reportTitle(report))}</title>`;

  return (template.slice(0, at) + block + template.slice(at + EMPTY_BLOCK.length)).replace(/<title>[^<]*<\/title>/, () => title);
}

/** The title of a report: its date, and whether it is incomplete. */
export function reportTitle(report: DistrictReport): string {
  return `RosterRadius report, ${report.today}${report.completeness.complete ? '' : ' (incomplete)'}`;
}

/** The JSON document inside an HTML report, ready for parseDocument, or undefined when the page has none. */
export function extractDocument(html: string): string | undefined {
  const text = FILLED_BLOCK.exec(html)?.[1];

  return text || undefined;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
