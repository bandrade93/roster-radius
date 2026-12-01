import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { DistrictReport, StateCode } from '@roster-radius/core';
import type { AnalysisRequester } from '../worker/protocol';

/**
 * Where the report came from: an analysis of the district's files, a saved
 * report opened on the page, or the report inside an offline HTML report.
 * The last two are read only: they hold no identifiers.
 */
export type ReportOrigin =
  | { readonly kind: 'analysis' }
  | { readonly kind: 'saved'; readonly name: string; readonly generatedAt?: string; readonly version: string }
  | { readonly kind: 'file'; readonly generatedAt?: string; readonly version: string };

export const isReadOnly = (origin: ReportOrigin): boolean => origin.kind !== 'analysis';

interface AnalysisState {
  readonly client: AnalysisRequester;
  /** The current report, or undefined before any analysis. It never holds student identifiers. */
  readonly report: DistrictReport | undefined;
  /** Replaces the report. A new report starts without the choice to see incomplete results. */
  readonly setReport: (report: DistrictReport | undefined, origin?: ReportOrigin) => void;
  readonly origin: ReportOrigin;
  /** The district chose to see results that leave out rows with errors. */
  readonly acceptedIncomplete: boolean;
  readonly acceptIncomplete: () => void;
  /** The district's state, for deadlines and state rules. Undefined means federal rules only. */
  readonly stateCode: StateCode | undefined;
  readonly setStateCode: (state: StateCode | undefined) => void;
}

const AnalysisContext = createContext<AnalysisState | undefined>(undefined);

interface ProviderProps {
  readonly client: AnalysisRequester;
  /** A report to start with, such as the one inside an offline HTML report. */
  readonly initial?: { readonly report: DistrictReport; readonly origin: ReportOrigin };
  readonly children: ReactNode;
}

export function AnalysisProvider({ client, initial, children }: ProviderProps) {
  const [report, setReportState] = useState<DistrictReport | undefined>(initial?.report);
  const [acceptedIncomplete, setAcceptedIncomplete] = useState(false);
  const [origin, setOrigin] = useState<ReportOrigin>(initial?.origin ?? { kind: 'analysis' });
  const [stateCode, setStateCode] = useState<StateCode>();

  const value = useMemo(() => {
    const setReport = (next: DistrictReport | undefined, from: ReportOrigin = { kind: 'analysis' }) => {
      setReportState(next);
      setOrigin(from);
      setAcceptedIncomplete(false);
    };

    return { client, report, setReport, origin, acceptedIncomplete, acceptIncomplete: () => setAcceptedIncomplete(true), stateCode, setStateCode };
  }, [client, report, origin, acceptedIncomplete, stateCode]);

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysis(): AnalysisState {
  const state = useContext(AnalysisContext);
  if (!state) throw new Error('useAnalysis must be used inside AnalysisProvider.');

  return state;
}

/** The report, for screens that are only reachable once one exists. */
export function useReport(): DistrictReport {
  const { report } = useAnalysis();
  if (!report) throw new Error('No report yet.');

  return report;
}
