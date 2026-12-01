import template from 'virtual:rosterradius/report-template';
import { htmlReport, type DistrictReport } from '@roster-radius/core';

/**
 * An offline HTML report (task 1.5.2): the result screens, read only, with
 * the report inside. Loaded only when the district saves one, because the
 * template is the size of the page itself.
 */
export function makeHtmlReport(report: DistrictReport, now = new Date()): string {
  return htmlReport(template, report, { generatedAt: now });
}
