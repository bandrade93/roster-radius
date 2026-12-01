import { useId, useState } from 'react';
import { SENSITIVITY_CLASSES, serializeDocument, STATE_LAWS, type IncidentReport, type Range, type ScenarioSummary, type SensitivityClass, type StateCode } from '@roster-radius/core';
import { isReadOnly, useAnalysis, useReport } from '../app/AnalysisContext';
import { localToday } from '../app/districtFiles';
import { downloadText, slug } from '../app/download';
import { channelInstanceName, scenarioScope, scopeOptions, sortDeadlines, toScope, type ScopeKind } from '../app/incident';
import { fieldLabel } from '../app/overview';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PageHeader } from '../components/PageHeader';
import { RangeValue } from '../components/RangeValue';
import { StatCard, StatGrid } from '../components/StatCard';
import { Table, type Column } from '../components/Table';
import { Tag } from '../components/Tag';
import { formatDate, formatNumber, formatPercent, plural } from '../format/numbers';
import styles from './IncidentScreen.module.css';

const KINDS: readonly { readonly value: ScopeKind; readonly label: string }[] = [
  { value: 'vendor', label: 'A vendor' },
  { value: 'app', label: 'One app' },
  { value: 'channel', label: 'A channel (such as Clever, or an SFTP account)' },
];
const STATES = Object.entries(STATE_LAWS) as [StateCode, { readonly name: string }][];

export function IncidentScreen() {
  const report = useReport();
  const { client, stateCode, setStateCode, origin } = useAnalysis();
  const ids = { kind: useId(), value: useId(), date: useId(), state: useId() };
  const [kind, setKind] = useState<ScopeKind>('vendor');
  const options = scopeOptions(report, kind);
  const [value, setValue] = useState(options[0]?.value ?? '');
  const [notifiedOn, setNotifiedOn] = useState(localToday);
  const [incident, setIncident] = useState<IncidentReport>();
  const [error, setError] = useState<string>();
  const [working, setWorking] = useState(false);

  const choose = (nextKind: ScopeKind, nextValue?: string) => {
    setKind(nextKind);
    setValue(nextValue ?? scopeOptions(report, nextKind)[0]?.value ?? '');
    setIncident(undefined);
  };

  // A result must never stay next to a form that no longer matches it.
  const changed = <T,>(apply: (value: T) => void) => (value: T) => {
    apply(value);
    setIncident(undefined);
  };

  const run = async (scopeKind = kind, scopeValue = value) => {
    setWorking(true);
    setError(undefined);

    const answer = await client.request({ type: 'incident', scope: toScope(scopeKind, scopeValue), notifiedOn, ...(stateCode ? { state: stateCode } : {}) });
    setWorking(false);

    if (!answer.ok) {
      setError(answer.error);
      setIncident(undefined);
      return;
    }

    setIncident(answer.incident);
  };

  const pickScenario = (s: ScenarioSummary) => {
    const { kind: k, value: v } = scenarioScope(s.id);
    choose(k, v);
    void run(k, v);
  };

  return (
    <>
      <PageHeader title="Incident">
        When a vendor, an app or a channel reports a breach, see who was affected and with which data, the deadlines that apply, and the list you need to notify families. Everything stays on this computer.
      </PageHeader>

      {isReadOnly(origin) ? (
        <Card title="Load the files to work on an incident">
          <p>A saved report holds no student identifiers, so it cannot list the people affected. Load the district's files to see who was affected, the deadlines and the notification list. The scenarios below come from the saved report.</p>
        </Card>
      ) : (
      <Card title="What was breached">
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void run();
          }}
        >
          <div className={styles.field}>
            <label htmlFor={ids.kind}>Breached</label>
            <select id={ids.kind} value={kind} onChange={(e) => choose(e.target.value as ScopeKind)}>
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.value}>Which one</label>
            <select id={ids.value} value={value} onChange={(e) => changed(setValue)(e.target.value)}>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.date}>Date you were notified</label>
            <input id={ids.date} type="date" required value={notifiedOn} onChange={(e) => changed(setNotifiedOn)(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.state}>Your state</label>
            <select id={ids.state} value={stateCode ?? ''} onChange={(e) => changed(setStateCode)((e.target.value || undefined) as StateCode | undefined)}>
              {STATES.map(([code, law]) => (
                <option key={code} value={code}>
                  {law.name}
                </option>
              ))}
              <option value="">Another state (federal rules only)</option>
            </select>
          </div>
          <Button type="submit" disabled={working || !value}>
            See who was affected
          </Button>
        </form>
        <div role="status" aria-live="polite">
          {working && <p>Calculating…</p>}
          {error && <p className={styles.error}>{error}</p>}
        </div>
      </Card>
      )}

      {incident ? <Result incident={incident} /> : <Scenarios scenarios={report.scenarios} onUse={isReadOnly(origin) ? undefined : pickScenario} />}
    </>
  );
}

function Scenarios({ scenarios, onUse }: { readonly scenarios: readonly ScenarioSummary[]; readonly onUse?: (s: ScenarioSummary) => void }) {
  const columns: readonly Column<ScenarioSummary>[] = [
    { key: 'scope', header: 'If this were breached', render: (s) => <span className={styles.strong}>{s.kind === 'vendor' ? s.vendors[0] : channelInstanceName(scenarioScope(s.id).value)}</span> },
    { key: 'apps', header: 'Apps', render: (s) => s.apps.join(', ') },
    { key: 'students', header: 'Students', align: 'right', render: (s) => <RangeValue range={s.students.people} /> },
    { key: 'score', header: 'Exposure score', align: 'right', render: (s) => <RangeValue range={s.students.points} /> },
    { key: 'staff', header: 'Staff', align: 'right', render: (s) => <RangeValue range={s.staff.people} /> },
  ];
  const withAction: readonly Column<ScenarioSummary>[] = onUse
    ? [
        ...columns,
        {
          key: 'use',
          header: '',
          render: (s) => (
            <Button variant="secondary" onClick={() => onUse(s)}>
              See this case
            </Button>
          ),
        },
      ]
    : columns;

  return (
    <Card title="Before an incident: which breach would hurt the most" description="Every vendor and channel as a breach, worst first. Each assumes every field received was taken.">
      <Table caption="Breach scenarios" columns={withAction} rows={scenarios} rowKey={(s) => s.id} minWidth={820} />
    </Card>
  );
}

function Result({ incident }: { readonly incident: IncidentReport }) {
  const { client } = useAnalysis();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string>();
  const name = `incident-${slug(incident.id)}-${incident.notifiedOn}`;
  const classes = (Object.entries(incident.students.byClass) as [SensitivityClass, Range][]).filter(([, r]) => r.max > 0).sort(([a], [b]) => incident.weights[b] - incident.weights[a]);
  const fieldColumns = (population: string): readonly Column<IncidentReport['students']['byField'][number]>[] => [
    { key: 'field', header: 'Field', render: (f) => fieldLabel(f.field) },
    { key: 'people', header: population, align: 'right', render: (f) => <RangeValue range={f.people} /> },
    { key: 'apps', header: 'Through', render: (f) => f.apps.join(', ') },
  ];

  const downloadList = async () => {
    setDownloading(true);
    setError(undefined);

    const answer = await client.request({ type: 'notification', scope: incident.scope });
    setDownloading(false);

    if (!answer.ok) {
      setError(answer.error);
      return;
    }

    downloadText(`${name}-notification-list.csv`, answer.csv, 'text/csv;charset=utf-8');
  };

  return (
    <>
      {incident.completeness && (
        <p className={styles.incomplete}>
          These files had errors, so {plural(incident.completeness.rowsLeftOut, 'row was', 'rows were')} left out: more people may have been affected.
        </p>
      )}

      <StatGrid>
        <StatCard
          label="Students affected"
          value={<RangeValue range={incident.students.people} />}
          note={incident.students.share !== null ? `${formatPercent(incident.students.share)} of enrollment` : undefined}
        />
        <StatCard label="Staff affected" value={<RangeValue range={incident.staff.people} />} />
        <StatCard label="Vendors involved" value={formatNumber(incident.vendors.length)} note={incident.vendors.join(', ')} />
        <StatCard label="Apps involved" value={formatNumber(incident.apps.length)} note={incident.apps.join(', ')} />
      </StatGrid>

      <div className={styles.pair}>
        <Card title="Deadlines" description={incident.state ? `Under ${STATE_LAWS[incident.state].name} law, counted from ${formatDate(incident.notifiedOn)}.` : 'Choose your state to see its deadlines. Federal law (FERPA) sets no breach notice for districts.'}>
          {incident.deadlines.length === 0 ? (
            <p className={styles.muted}>No state deadlines to show.</p>
          ) : (
            <ul className={styles.list}>
              {sortDeadlines(incident.deadlines).map((d) => (
                <li key={d.duty.id} className={styles.deadline}>
                  <Tag tone={d.duty.party === 'district' ? 'info' : 'neutral'}>{d.duty.party === 'district' ? 'Your district' : 'The vendor'}</Tag>
                  <div>
                    {d.dueOn && <p className={styles.due}>By {formatDate(d.dueOn)}</p>}
                    <p>{d.duty.duty}</p>
                    <p className={styles.muted}>
                      {d.duty.days !== null && `${d.duty.days} days after ${d.duty.startsAt} · `}
                      {d.duty.citation}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="State rules for this incident">
          {incident.findings.length === 0 ? (
            <p className={styles.muted}>{incident.state ? 'No state rule applies to this incident.' : 'Choose your state to apply its rules.'}</p>
          ) : (
            <ul className={styles.list}>
              {incident.findings.map((f) => (
                <li key={f.id}>
                  <p>{f.text}</p>
                  <p className={styles.muted}>{f.citation}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Data exposed" description="Students whose data of each kind the breached systems held, counted once. Assumes every field received was taken.">
        <ul className={styles.classes}>
          {classes.map(([c, r]) => (
            <li key={c}>
              <span>{SENSITIVITY_CLASSES[c].label}</span>{' '}
              <span className={styles.strong}>
                <RangeValue range={r} />
              </span>
            </li>
          ))}
        </ul>
        <Table caption="Student data exposed, by field" columns={fieldColumns('Students')} rows={incident.students.byField} rowKey={(f) => f.field} minWidth={560} />
        {incident.students.notListed > 0 && <p className={styles.muted}>{plural(incident.students.notListed, 'student')} came from a count, not a list: they are in the totals, but cannot be in the notification list.</p>}
      </Card>

      {incident.staff.byField.length > 0 && (
        <Card title="Staff data exposed" description="Staff are counted apart from students, and never added to them.">
          <Table caption="Staff data exposed, by field" columns={fieldColumns('Staff')} rows={incident.staff.byField} rowKey={(f) => f.field} minWidth={560} />
        </Card>
      )}

      <Card title="Notify families" description="Download the list of people affected, and a record of this incident.">
        <div className={styles.downloads}>
          <div>
            <Button onClick={downloadList} disabled={downloading}>
              Download the notification list (CSV)
            </Button>
            <p className={styles.muted}>One row per person affected, with their OneRoster and district IDs and the kinds of data exposed. It has no names or contacts: match it with your student information system. It identifies students, so keep it on district computers.</p>
          </div>
          <div>
            <Button variant="secondary" onClick={() => downloadText(`${name}.json`, serializeDocument('incident-report', incident, { generatedAt: new Date() }), 'application/json')}>
              Download the incident report (JSON)
            </Button>
            <p className={styles.muted}>Counts, deadlines and rules, with no student identifiers. It can be shared with counsel.</p>
          </div>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </Card>

      <p className={styles.muted}>{incident.disclaimer}</p>
    </>
  );
}
