import { Link, useParams } from 'react-router';
import { SENSITIVITY_CLASSES, type Contract, type FieldNeed, type SensitivityClass } from '@roster-radius/core';
import { isReadOnly, useAnalysis, useReport } from '../app/AnalysisContext';
import { fieldLabel } from '../app/overview';
import { ordinal, vendorDetail, type ContractStatus, type FieldRow, type VendorDetail } from '../app/vendor';
import { Bar } from '../components/Bar';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { RangeValue } from '../components/RangeValue';
import { ReductionSimulator } from '../components/ReductionSimulator';
import { SeverityBadge } from '../components/SeverityBadge';
import { StatCard, StatGrid } from '../components/StatCard';
import { Table, type Column } from '../components/Table';
import { Tag } from '../components/Tag';
import { formatDate, formatNumber, plural } from '../format/numbers';
import { NotFoundScreen } from './NotFoundScreen';
import styles from './VendorScreen.module.css';

const CONTRACT_TEXT: Record<ContractStatus, { readonly text: string; readonly tone: 'ok' | 'bad' | 'warn' | 'none' }> = {
  allowed: { text: 'Allowed', tone: 'ok' },
  not_allowed: { text: 'Not allowed', tone: 'bad' },
  not_recorded: { text: 'Not recorded', tone: 'warn' },
  expired: { text: 'Contract expired', tone: 'bad' },
  no_contract: { text: 'No contract', tone: 'bad' },
  not_compared: { text: '—', tone: 'none' },
};

const NEED_TEXT: Record<FieldNeed, { readonly text: string; readonly tone: 'ok' | 'bad' | 'warn' | 'none' }> = {
  needed: { text: 'Needed', tone: 'ok' },
  conditional: { text: 'Review', tone: 'warn' },
  not_expected: { text: 'Not needed', tone: 'bad' },
  not_checked: { text: 'Not checked', tone: 'none' },
};

function Status({ text, tone }: { readonly text: string; readonly tone: 'ok' | 'bad' | 'warn' | 'none' }) {
  return tone === 'none' ? <span className={styles.muted}>{text}</span> : <span className={`${styles.status} ${styles[tone]}`}>{text}</span>;
}

function fieldColumns(detail: VendorDetail): readonly Column<FieldRow>[] {
  return [
    { key: 'field', header: 'Field', render: (f) => f.label },
    { key: 'sensitivity', header: 'Sensitivity · weight', render: (f) => `${f.sensitivity} · ${f.weight}` },
    ...detail.apps.map((a) => ({
      key: `app:${a.app}`,
      header: `${a.app} · ${a.channels.join(', ')}`,
      render: (f: FieldRow) =>
        f.byApp[a.app] ? (
          <>
            <span className={styles.yes}>Yes</span> <span className={styles.muted}>{f.byApp[a.app]}</span>
          </>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    })),
    { key: 'contract', header: 'Contract', render: (f) => <Status {...CONTRACT_TEXT[f.contract]} /> },
    {
      key: 'need',
      header: 'Needed for the app?',
      render: (f) => (
        <>
          <Status {...NEED_TEXT[f.need]} />
          {f.need !== 'needed' && f.need !== 'not_checked' && detail.apps.length > 1 && <span className={styles.muted}> {f.needApps.join(', ')}</span>}
        </>
      ),
    },
  ];
}

function contractSummary(c: Contract, today: string): string {
  const parts: string[] = [];
  if (c.agreement) parts.push(c.agreement.toUpperCase());
  if (c.expiresOn) parts.push(`${c.expiresOn < today ? 'ended' : 'ends'} ${formatDate(c.expiresOn)}`);
  if (c.deletionDays !== undefined) parts.push(`delete within ${c.deletionDays} days`);
  if (c.appIds) parts.push(`covers ${c.appIds.join(', ')}`);

  return parts.join(' · ');
}

export function VendorScreen() {
  const report = useReport();
  const { origin } = useAnalysis();
  const { vendorId = '' } = useParams();
  const detail = vendorDetail(report, vendorId);
  if (!detail) return <NotFoundScreen />;

  const studentClasses = detail.students
    ? Object.entries(detail.students.peopleByClass)
        .filter(([, r]) => r.max > 0)
        .sort(([a], [b]) => report.weights[b as keyof typeof report.weights] - report.weights[a as keyof typeof report.weights])
    : [];

  return (
    <>
      <Link to="/vendors" className={styles.back}>
        ← All vendors
      </Link>
      <PageHeader title={detail.vendorId}>
        {plural(detail.apps.length, 'app')} · {detail.apps.map((a) => `${a.app} through ${a.channels.join(' and ')}`).join(', ')}
      </PageHeader>

      <StatGrid>
        <StatCard label="Students" value={detail.students ? <RangeValue range={detail.students.people} /> : '0'} note={`of ${formatNumber(report.totals.students)} enrolled`} />
        <StatCard label="Staff" value={detail.staff ? <RangeValue range={detail.staff.people} /> : '0'} note={detail.staff ? `${plural(detail.staff.fields.length, 'staff field')}` : 'No staff data'} />
        <StatCard
          label="Exposure score"
          value={detail.students ? <RangeValue range={detail.students.points} /> : '0'}
          note={detail.rank ? `${ordinal(detail.rank.place)} of ${plural(detail.rank.of, 'vendor')}, for students` : undefined}
        />
        <StatCard
          label="Contracts"
          value={formatNumber(detail.contracts.length)}
          note={detail.contracts.length === 0 ? 'No data privacy agreement recorded' : detail.contracts.map((c) => c.id).join(', ')}
        />
      </StatGrid>

      <div className={styles.pair}>
        <Card title="Students by kind of data" description="Students with at least one field of each kind at this vendor.">
          {studentClasses.length === 0 ? (
            <p className={styles.muted}>This vendor receives no student data.</p>
          ) : (
            <ul className={styles.classes}>
              {studentClasses.map(([c, r]) => (
                <li key={c} className={styles.classRow}>
                  <span>{SENSITIVITY_CLASSES[c as SensitivityClass].label}</span>
                  <span className={styles.count}>
                    <RangeValue range={r} />
                  </span>
                  <Bar share={r.max / Math.max(1, detail.students!.people.max)} tone="neutral" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Alerts for this vendor">
          {detail.alerts.length === 0 ? (
            <p className={styles.muted}>No alerts.</p>
          ) : (
            <ul className={styles.list}>
              {detail.alerts.map((a, i) => (
                <li key={i} className={styles.alert}>
                  <SeverityBadge severity={a.severity} />
                  <span>{a.message}</span>
                </li>
              ))}
            </ul>
          )}
          {detail.findings.length > 0 && (
            <>
              <h3 className={styles.subtitle}>Published list</h3>
              <ul className={styles.list}>
                {detail.findings.map((f, i) => (
                  <li key={i}>{f.message}</li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card title="Fields received" description="Measured fields were read from a file the vendor receives; entered ones come from the inventory. Contracts are compared for student and guardian data only.">
        <Table caption={`Fields ${detail.vendorId} receives`} columns={fieldColumns(detail)} rows={detail.fields} rowKey={(f) => f.field} minWidth={900} />
      </Card>

      <div className={styles.pair}>
        <Card title="Contracts">
          {detail.contracts.length === 0 ? (
            <p className={styles.muted}>No contract with {detail.vendorId} was recorded.</p>
          ) : (
            <ul className={styles.list}>
              {detail.contracts.map((c) => (
                <li key={c.id}>
                  <span className={styles.strong}>{c.id}</span>
                  <br />
                  <span className={styles.muted}>{contractSummary(c, report.today)}</span>
                  {(c.exhibitB || c.fields) && (
                    <p className={styles.tags}>
                      {c.exhibitB?.map((e) => <Tag key={e}>{e}</Tag>)}
                      {c.fields?.map((f) => <Tag key={f}>{fieldLabel(f)}</Tag>)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Subprocessors" description="Companies the vendor passes data to, as recorded in the inventory.">
          {detail.subprocessors.length === 0 ? (
            <p className={styles.muted}>None recorded.</p>
          ) : (
            <ul className={styles.list}>
              {detail.subprocessors.map((s) => (
                <li key={s.name} className={styles.alert}>
                  <span className={styles.strong}>{s.name}</span>
                  {s.ai && <Tag tone="info">AI provider</Tag>}
                  <span className={styles.muted}>{s.apps.join(', ')}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="If you stop sending a field" description="Choose fields and see how much this vendor's exposure would fall. Nothing changes in your files.">
        {isReadOnly(origin) ? (
          <p className={styles.muted}>A saved report holds no student identifiers, so it cannot count who a cut would remove. Load the district's files to simulate a reduction.</p>
        ) : (
          <ReductionSimulator vendorId={detail.vendorId} apps={detail.apps.map((a) => a.app)} fields={detail.fields} />
        )}
      </Card>
    </>
  );
}
