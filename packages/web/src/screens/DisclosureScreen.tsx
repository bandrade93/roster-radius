import { Link } from 'react-router';
import { LEGAL_DISCLAIMER, type DisclosureFinding } from '@roster-radius/core';
import { useAnalysis, useReport } from '../app/AnalysisContext';
import { findingsOf, publicationDuties, SECTIONS } from '../app/disclosure';
import { fieldLabel } from '../app/overview';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { RangeValue } from '../components/RangeValue';
import { SeverityBadge } from '../components/SeverityBadge';
import { StatCard, StatGrid } from '../components/StatCard';
import { Table, type Column } from '../components/Table';
import { Tag } from '../components/Tag';
import { formatNumber, plural } from '../format/numbers';
import styles from './DisclosureScreen.module.css';

const bySeverity = (findings: readonly DisclosureFinding[]) =>
  (['high', 'medium', 'info'] as const)
    .map((s) => [s, findings.filter((f) => f.severity === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `${n} ${s}`)
    .join(' · ');

const lines = (label: string, values: readonly number[]) => (values.length === 0 ? undefined : `${label} ${values.length === 1 ? 'line' : 'lines'} ${values.join(', ')}`);

const COLUMNS: readonly Column<DisclosureFinding>[] = [
  { key: 'severity', header: 'Severity', render: (f) => <SeverityBadge severity={f.severity} /> },
  {
    key: 'vendor',
    header: 'Vendor and apps',
    render: (f) => (
      <>
        {f.kind === 'no_longer_receives' ? (
          <span className={styles.strong}>{f.vendorId}</span>
        ) : (
          <Link to={`/vendors/${encodeURIComponent(f.vendorId)}`} className={styles.strong}>
            {f.vendorId}
          </Link>
        )}
        {f.apps.length > 0 && (
          <>
            <br />
            <span className={styles.muted}>{f.apps.join(', ')}</span>
          </>
        )}
      </>
    ),
  },
  { key: 'students', header: 'Students', align: 'right', render: (f) => (f.kind === 'no_longer_receives' ? '—' : <RangeValue range={f.students} />) },
  {
    key: 'data',
    header: 'Data not in the list',
    render: (f) =>
      f.fields.length === 0 ? (
        <span className={styles.muted}>—</span>
      ) : (
        <>
          {f.fields.map(fieldLabel).join(', ')}
          {f.categories.length > 0 && (
            <span className={styles.tags}>
              {f.categories.map((c) => (
                <Tag key={c}>{c}</Tag>
              ))}
            </span>
          )}
        </>
      ),
  },
  {
    key: 'where',
    header: 'Where',
    render: (f) => <span className={styles.muted}>{[lines('Inventory', f.inventoryLines), lines('Published list', f.lines)].filter(Boolean).join(' · ') || '—'}</span>,
  },
];

export function DisclosureScreen() {
  const report = useReport();
  const { stateCode, origin } = useAnalysis();
  const disclosure = report.disclosure;
  const laws = publicationDuties(stateCode);

  if (!disclosure) {
    return (
      <>
        <PageHeader title="Published list" />
        <Card>
          <p>No published list was loaded. Load the list your district published of the vendors that receive student data, to check whether it names every vendor and every kind of data that flows.</p>
          {origin.kind !== 'file' && (
            <p>
              <Link to="/">Load files</Link>
            </p>
          )}
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Published list">
        What your district published about the vendors that receive student data, compared with what actually flows. Only student and guardian data is compared.
      </PageHeader>

      <StatGrid>
        <StatCard label="Vendors that receive student data" value={formatNumber(disclosure.vendorsReceiving)} />
        <StatCard label="Named in your list" value={formatNumber(disclosure.vendorsDisclosed)} note={`of ${plural(disclosure.vendorsReceiving, 'vendor')}`} />
        <StatCard label="Differences to fix" value={formatNumber(disclosure.findings.length)} note={bySeverity(disclosure.findings)} />
      </StatGrid>

      {disclosure.findings.length === 0 && (
        <Card>
          <p>Your published list names every vendor that receives student data, and every kind of data each one receives.</p>
        </Card>
      )}

      {SECTIONS.map((section) => {
        const findings = findingsOf(report, section.kind);
        if (findings.length === 0) return null;

        return (
          <Card key={section.kind} title={`${section.title} (${findings.length})`} description={section.description}>
            <Table caption={section.title} columns={COLUMNS} rows={findings} rowKey={(f) => `${f.vendorId}:${f.apps.join(',')}:${f.lines.join(',')}`} minWidth={860} />
          </Card>
        );
      })}

      {disclosure.notCompared.length > 0 && (
        <Card title="Named without their data">
          <p>
            Your list names {disclosure.notCompared.join(', ')} without saying which data {disclosure.notCompared.length === 1 ? 'it receives' : 'they receive'}. {disclosure.notCompared.length === 1 ? 'It counts' : 'They count'} as disclosed, but {disclosure.notCompared.length === 1 ? 'its' : 'their'} data could not be compared.
          </p>
        </Card>
      )}

      <Card title="Why this matters" description={LEGAL_DISCLAIMER}>
        {!stateCode && <p>Several states require districts to publish which vendors receive student data and which data each one receives. No state was chosen, so the rules of every state the tool covers are shown.</p>}
        <ul className={styles.duties}>
          {laws.map((law) =>
            law.duties.length > 0 ? (
              law.duties.map((d) => (
                <li key={d.citation}>
                  <span className={styles.strong}>{law.state}:</span> {d.what} <span className={styles.muted}>{d.citation}</span>
                </li>
              ))
            ) : (
              <li key={law.state}>{law.state} law sets no publication of data elements that this comparison checks.</li>
            ),
          )}
        </ul>
      </Card>
    </>
  );
}
