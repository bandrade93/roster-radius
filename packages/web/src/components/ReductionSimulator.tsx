import { useId, useState } from 'react';
import type { CutScope, FieldKey, ReductionResult } from '@roster-radius/core';
import { useAnalysis } from '../app/AnalysisContext';
import { fieldLabel } from '../app/overview';
import type { FieldRow } from '../app/vendor';
import { formatNumber, formatPercent, plural } from '../format/numbers';
import { Button } from './Button';
import styles from './ReductionSimulator.module.css';

interface ReductionSimulatorProps {
  readonly vendorId: string;
  readonly apps: readonly string[];
  readonly fields: readonly FieldRow[];
}

interface Outcome {
  readonly description: string;
  readonly result: ReductionResult;
}

export function ReductionSimulator({ vendorId, apps, fields }: ReductionSimulatorProps) {
  const { client } = useAnalysis();
  const scopeId = useId();
  const [selected, setSelected] = useState<ReadonlySet<FieldKey>>(new Set());
  const [scope, setScope] = useState('');
  const [outcome, setOutcome] = useState<Outcome>();
  const [error, setError] = useState<string>();
  const [working, setWorking] = useState(false);

  const toggle = (field: FieldKey) => {
    const next = new Set(selected);
    if (next.has(field)) next.delete(field);
    else next.add(field);

    setSelected(next);
  };

  const simulate = async () => {
    const cutScope: CutScope = scope ? { kind: 'app', appId: scope } : { kind: 'vendor', vendorId };
    const chosen = [...selected];
    setWorking(true);
    setError(undefined);

    const answer = await client.request({ type: 'reduce', cuts: [{ fields: chosen, scope: cutScope }] });
    setWorking(false);

    if (!answer.ok) {
      setError(answer.error);
      return;
    }

    const where = scope ? `to ${scope}` : `to every app of ${vendorId}`;
    setOutcome({ description: `Stop sending ${chosen.map((f) => fieldLabel(f).toLowerCase()).join(', ')} ${where}`, result: answer.reduction });
  };

  return (
    <div className={styles.simulator}>
      <fieldset className={styles.fields}>
        <legend className={styles.legend}>Fields to stop sending</legend>
        {fields.map((f) => (
          <label key={f.field} className={styles.option}>
            <input type="checkbox" checked={selected.has(f.field)} onChange={() => toggle(f.field)} />
            {f.label}
          </label>
        ))}
      </fieldset>

      <div className={styles.controls}>
        <label htmlFor={scopeId} className={styles.legend}>
          Stop sending them
        </label>
        <select id={scopeId} value={scope} onChange={(e) => setScope(e.target.value)} className={styles.select}>
          <option value="">to every app of {vendorId}</option>
          {apps.map((a) => (
            <option key={a} value={a}>
              to {a} only
            </option>
          ))}
        </select>
        <Button onClick={simulate} disabled={selected.size === 0 || working}>
          Simulate
        </Button>
      </div>

      <div role="status" aria-live="polite">
        {error && <p className={styles.error}>{error}</p>}
        {outcome && <Result vendorId={vendorId} outcome={outcome} />}
      </div>
    </div>
  );
}

function Result({ vendorId, outcome }: { readonly vendorId: string; readonly outcome: Outcome }) {
  const { result } = outcome;
  const issues = result.issues.map((i) => i.message);
  const changes = (['students', 'staff'] as const)
    .map((population) => ({ population, change: result[population].vendors.find((v) => v.vendorId === vendorId), still: result[population].stillReceived.filter((s) => s.vendorId === vendorId) }))
    .filter((c) => c.change || c.still.length > 0);

  return (
    <div className={styles.result}>
      <p className={styles.description}>{outcome.description}</p>
      {changes.length === 0 && <p className={styles.muted}>The exposure would not change.</p>}
      {changes.map(({ population, change, still }) => (
        <div key={population} className={styles.population}>
          {change && (
            <>
              <p className={styles.drop}>
                −{formatNumber(change.points.drop.max)}{' '}
                <span className={styles.dropNote}>
                  points (−{formatPercent(change.points.share)}) in the {population === 'students' ? 'student' : 'staff'} exposure score, from {formatNumber(change.points.before.max)} to {formatNumber(change.points.after.max)}
                </span>
              </p>
              {change.people.drop.max > 0 && <p>{plural(change.people.drop.max, population === 'students' ? 'student' : 'staff member', population === 'students' ? 'students' : 'staff')} would no longer reach this vendor.</p>}
            </>
          )}
          {still.map((s) => (
            <p key={s.field} className={styles.still}>
              {fieldLabel(s.field)} still reaches {vendorId} for {formatNumber(s.people.max)} {population} through {s.apps.join(', ')}. To remove it from the vendor, stop sending it to every app.
            </p>
          ))}
        </div>
      ))}
      {issues.map((m) => (
        <p key={m} className={styles.muted}>
          {m}
        </p>
      ))}
      <p className={styles.muted}>A cut changes what is sent from then on. The lower score is reached once the vendor deletes what it already received, so ask it to delete these fields and confirm.</p>
    </div>
  );
}
