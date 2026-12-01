import { describe, expect, it } from 'vitest';
import { analyzeFiles, generateSyntheticDistrict, htmlReport, serializeDocument } from '@roster-radius/core';
import { htmlReportFileName, openEmbeddedReport, openReport, reportFileName, saveReport } from '../src/app/savedReport';
import { reportContentSecurityPolicy } from '../build/csp.ts';
import { AnalysisSession } from '../src/worker/session';

const district = generateSyntheticDistrict();

describe('saving and opening reports', async () => {
  const { report } = await analyzeFiles(district.files, { today: district.today });

  it('saves a report that opens again as the same report, read only', () => {
    const text = saveReport(report, new Date('2026-11-26T12:00:00Z'));
    const opened = openReport(text, 'my-report.json');

    expect(opened.report).toEqual(report);
    expect(opened.origin).toEqual({ kind: 'saved', name: 'my-report.json', version: '0.0.1', generatedAt: '2026-11-26T12:00:00.000Z' });
    expect(text).not.toContain('or-u-');
  });

  it('says in the file name, and in the file, when the report is incomplete', () => {
    const partial = { ...report, completeness: { complete: false, rowsLeftOut: 2 } };

    expect(reportFileName(report)).toBe('rosterradius-report-2026-11-17.json');
    expect(reportFileName(partial)).toBe('rosterradius-report-2026-11-17-incomplete.json');
    expect(htmlReportFileName(partial)).toBe('rosterradius-report-2026-11-17-incomplete.html');
    expect(JSON.parse(saveReport(partial)).data.completeness).toEqual({ complete: false, rowsLeftOut: 2 });
  });

  it('refuses other files with a plain message', () => {
    expect(() => openReport('{"a":1}', 'x.json')).toThrow('not a RosterRadius document');
    expect(() => openReport(serializeDocument('incident-report', {} as never), 'x.json')).toThrow('This file is an incident report, not a district report.');
  });

  it('opens an HTML report on the page, as a saved report', () => {
    const template = '<html><head><title>x</title></head><body><script type="application/json" id="rosterradius-document"></script></body></html>';
    const opened = openReport(htmlReport(template, report), 'report.html');

    expect(opened.report).toEqual(report);
    expect(opened.origin.kind).toBe('saved');
    expect(() => openReport('<html><body>hello</body></html>', 'page.html')).toThrow('This page is not a RosterRadius report.');
  });

  it('reads the report inside the offline HTML report, read only', () => {
    const opened = openEmbeddedReport(saveReport(report, new Date('2026-11-26T12:00:00Z')));

    expect(opened.report).toEqual(report);
    expect(opened.origin).toEqual({ kind: 'file', version: '0.0.1', generatedAt: '2026-11-26T12:00:00.000Z' });
    expect(() => openEmbeddedReport('')).toThrow('This page holds no report.');
  });

  it('lets the offline report run only its own script and styles, and connect nowhere', () => {
    const policy = reportContentSecurityPolicy({ scripts: ['abc='], styles: ['def='] });

    expect(policy).toContain("script-src 'sha256-abc='");
    expect(policy).toContain("style-src 'sha256-def='");
    expect(policy).toContain("connect-src 'none'");
    expect(policy).not.toMatch(/unsafe|https?:|'self'/);
  });

  it('lets the worker forget an analysis when a saved report is opened', async () => {
    const session = new AnalysisSession();
    await session.handle({ type: 'sample' });

    expect(await session.handle({ type: 'clear' })).toEqual({ ok: true });
    expect(session.hasAnalysis).toBe(false);
    expect(await session.handle({ type: 'reduce', cuts: [] })).toEqual({ ok: false, error: 'Run an analysis first.' });
  });
});
