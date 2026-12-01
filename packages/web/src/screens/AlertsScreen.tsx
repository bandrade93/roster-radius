import { useId, useState } from 'react';
import { Link } from 'react-router';
import type { AlertRule } from '@roster-radius/core';
import { useReport } from '../app/AnalysisContext';
import { filterAlerts, filterCounts, legalBasis, RULE_LABELS, type AlertFilter } from '../app/alerts';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { SEVERITY_LABELS, SeverityBadge } from '../components/SeverityBadge';
import { channelLabel } from '../format/labels';
import { formatNumber, plural } from '../format/numbers';
import styles from './AlertsScreen.module.css';

export function AlertsScreen() {
  const report = useReport();
  const ruleId = useId();
  const appId = useId();
  const [filter, setFilter] = useState<AlertFilter>({});

  const shown = filterAlerts(report.alerts, filter);
  const counts = filterCounts(report.alerts, filter);
  const set = (change: Partial<AlertFilter>) => setFilter((f) => ({ ...f, ...change }));

  return (
    <>
      <PageHeader title="Alerts">Each alert points to one thing you can fix, most severe first. An alert is not a finding that a law was broken.</PageHeader>

      <div className={styles.filters}>
        <div role="group" aria-label="Filter by severity" className={styles.chips}>
          <button type="button" aria-pressed={!filter.severity} className={styles.chip} onClick={() => set({ severity: undefined })}>
            All {counts.all}
          </button>
          {counts.severity
            .filter((s) => s.count > 0 || s.value === filter.severity)
            .map((s) => (
              <button key={s.value} type="button" aria-pressed={filter.severity === s.value} className={styles.chip} onClick={() => set({ severity: s.value })}>
                {SEVERITY_LABELS[s.value]} {s.count}
              </button>
            ))}
        </div>

        <label htmlFor={ruleId} className={styles.label}>
          Kind
        </label>
        <select id={ruleId} className={styles.select} value={filter.rule ?? ''} onChange={(e) => set({ rule: (e.target.value || undefined) as AlertRule | undefined })}>
          <option value="">Every kind</option>
          {counts.rule.map((r) => (
            <option key={r.value} value={r.value}>
              {RULE_LABELS[r.value]} ({r.count})
            </option>
          ))}
        </select>

        <label htmlFor={appId} className={styles.label}>
          App
        </label>
        <select id={appId} className={styles.select} value={filter.app ?? ''} onChange={(e) => set({ app: e.target.value || undefined })}>
          <option value="">Every app</option>
          {counts.app.map((a) => (
            <option key={a.value} value={a.value}>
              {a.value} ({a.count})
            </option>
          ))}
        </select>
      </div>

      <p role="status" className={styles.summary}>
        Showing {plural(shown.length, 'alert')} of {formatNumber(report.alerts.length)}.
      </p>

      {shown.length === 0 ? (
        <Card>
          <p>No alert matches these filters.</p>
        </Card>
      ) : (
        <ul className={styles.list}>
          {shown.map((a, i) => {
              const basis = legalBasis(a);
              const meta = [a.channel ? channelLabel(a.channel) : undefined, a.contractId ? `contract ${a.contractId}` : undefined, a.lines.length > 0 ? `inventory ${a.lines.length === 1 ? 'line' : 'lines'} ${a.lines.join(', ')}` : undefined].filter(Boolean);

              return (
                <li key={`${a.rule}-${a.appId}-${a.channel ?? ''}-${i}`} className={styles.alert}>
                  <div className={styles.badge}>
                    <SeverityBadge severity={a.severity} />
                  </div>
                  <div className={styles.body}>
                    <h2 className={styles.title}>
                      {RULE_LABELS[a.rule]} · {a.appId}
                    </h2>
                    <p className={styles.message}>{a.message}</p>
                    <p className={styles.meta}>
                      <Link to={`/vendors/${encodeURIComponent(a.vendorId)}`}>{a.vendorId}</Link>
                      {meta.map((m) => ` · ${m}`).join('')}
                    </p>
                    <p className={styles.meta}>Legal basis: {basis.length > 0 ? basis.join('; ') : 'none: this alert is about the inventory itself'}</p>
                  </div>
                  <div className={styles.people}>
                    {a.students > 0 && <span>{plural(a.students, 'student')}</span>}
                    {a.staff > 0 && <span>{formatNumber(a.staff)} staff</span>}
                    {a.students === 0 && a.staff === 0 && <span className={styles.meta}>—</span>}
                  </div>
                </li>
              );
            })}
        </ul>
      )}
    </>
  );
}
