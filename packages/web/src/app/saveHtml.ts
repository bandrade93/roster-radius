import type { DistrictReport } from '@roster-radius/core';
import { downloadText } from './download';
import { htmlReportFileName } from './savedReport';

/** Saves an offline HTML report. Its template is loaded only now, because it is as large as the page itself. */
export async function saveHtmlReport(report: DistrictReport): Promise<void> {
  const { makeHtmlReport } = await import('./htmlReport');

  downloadText(htmlReportFileName(report), makeHtmlReport(report), 'text/html');
}
