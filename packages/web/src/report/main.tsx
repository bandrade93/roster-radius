import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { REPORT_DATA_ID } from '@roster-radius/core';
import { AnalysisProvider } from '../app/AnalysisContext';
import { openEmbeddedReport } from '../app/savedReport';
import type { AnalysisRequester } from '../worker/protocol';
import { reportRouter } from './router';
import '../styles/tokens.css';
import '../styles/app.css';

/** The offline report has no worker and no identifiers: every request that needs them is refused. */
const readOnly: AnalysisRequester = { request: () => Promise.resolve({ ok: false, error: 'This report is read only.' }) };

const root = document.getElementById('root');
if (!root) throw new Error('The page has no #root element.');

let opened: ReturnType<typeof openEmbeddedReport> | undefined;
let problem: string | undefined;
try {
  opened = openEmbeddedReport(document.getElementById(REPORT_DATA_ID)?.textContent ?? '');
} catch (e) {
  problem = e instanceof Error ? e.message : String(e);
}

createRoot(root).render(
  <StrictMode>
    {opened ? (
      <AnalysisProvider client={readOnly} initial={opened}>
        <RouterProvider router={reportRouter} />
      </AnalysisProvider>
    ) : (
      <main className="report-problem">
        <h1>This report cannot be shown</h1>
        <p>{problem}</p>
      </main>
    )}
  </StrictMode>,
);
