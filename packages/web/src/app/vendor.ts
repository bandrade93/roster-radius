import {
  APP_CATEGORIES,
  fieldNeed,
  getField,
  recordsAllowedData,
  SENSITIVITY_CLASSES,
  type Alert,
  type AppCategory,
  type Contract,
  type DisclosureFinding,
  type DistrictReport,
  type ExposureResult,
  type FieldKey,
  type FieldNeed,
  type FlowSummary,
} from '@roster-radius/core';
import { channelLabel } from '../format/labels';
import { fieldLabel } from './overview';

export type ContractStatus = 'allowed' | 'not_allowed' | 'not_recorded' | 'expired' | 'no_contract' | 'not_compared';

export interface AppSummary {
  readonly app: string;
  readonly channels: readonly string[];
  readonly category: string | undefined;
  readonly flows: readonly FlowSummary[];
}

export interface FieldRow {
  readonly field: FieldKey;
  readonly label: string;
  readonly sensitivity: string;
  readonly weight: number;
  /** For each app of the vendor: how it receives the field, or undefined when it does not. */
  readonly byApp: Readonly<Record<string, 'measured' | 'entered' | undefined>>;
  readonly contract: ContractStatus;
  /** The least needed answer among the apps that receive the field, and those apps. */
  readonly need: FieldNeed;
  readonly needApps: readonly string[];
}

export interface Subprocessor {
  readonly name: string;
  readonly ai: boolean;
  readonly apps: readonly string[];
}

export interface VendorDetail {
  readonly vendorId: string;
  readonly apps: readonly AppSummary[];
  readonly students: ExposureResult | undefined;
  readonly staff: ExposureResult | undefined;
  /** Place in the student ranking, from 1, and how many vendors there are. */
  readonly rank: { readonly place: number; readonly of: number } | undefined;
  readonly contracts: readonly Contract[];
  readonly alerts: readonly Alert[];
  readonly findings: readonly DisclosureFinding[];
  readonly subprocessors: readonly Subprocessor[];
  readonly fields: readonly FieldRow[];
}

const unique = <T>(values: Iterable<T>) => [...new Set(values)];
const isPersonField = (k: FieldKey) => k.startsWith('student.') || k.startsWith('guardian.') || k.startsWith('staff.');
const isStudentField = (k: FieldKey) => k.startsWith('student.') || k.startsWith('guardian.');
const NEED_ORDER: readonly FieldNeed[] = ['not_expected', 'conditional', 'not_checked', 'needed'];

/** What the vendor's contracts say about a field, for the apps that receive it. */
export function contractStatus(field: FieldKey, apps: readonly string[], contracts: readonly Contract[], today: string): ContractStatus {
  if (!isStudentField(field)) return 'not_compared';

  const covering = contracts.filter((c) => !c.appIds || apps.some((a) => c.appIds!.includes(a)));
  if (covering.length === 0) return 'no_contract';

  const active = covering.filter((c) => !c.expiresOn || c.expiresOn >= today);
  if (active.length === 0) return 'expired';
  if (!active.every(recordsAllowedData)) return 'not_recorded';

  const category = getField(field)?.exhibitB;
  const allowed = active.some((c) => c.fields?.includes(field) || (category != null && c.exhibitB?.includes(category)));

  return allowed ? 'allowed' : 'not_allowed';
}

export function vendorDetail(report: DistrictReport, vendorId: string): VendorDetail | undefined {
  const flows = report.flows.filter((f) => f.vendor === vendorId);
  if (flows.length === 0) return undefined;

  const appNames = unique(flows.map((f) => f.app));
  const apps = appNames.map((app): AppSummary => {
    const own = flows.filter((f) => f.app === app);
    const category = own.find((f) => f.category)?.category;

    return { app, channels: unique(own.map((f) => channelLabel(f.channel))), category: category ? APP_CATEGORIES[category].label : undefined, flows: own };
  });

  const ranking = report.students.byVendor.filter((v) => v.people.max > 0);
  const place = ranking.findIndex((v) => v.id === vendorId);
  const contracts = report.contracts.filter((c) => c.vendorId === vendorId);
  const categoryOf = (app: string): AppCategory | undefined => flows.find((f) => f.app === app && f.category)?.category;

  const fieldKeys = unique(flows.flatMap((f) => f.fields)).filter(isPersonField);
  const fields = fieldKeys
    .map((field): FieldRow => {
      const definition = getField(field)!;
      const byApp: Record<string, 'measured' | 'entered' | undefined> = {};
      for (const app of appNames) {
        const receiving = flows.filter((f) => f.app === app && f.fields.includes(field));
        byApp[app] = receiving.length === 0 ? undefined : receiving.some((f) => f.fieldSource === 'measured') ? 'measured' : 'entered';
      }

      const receivers = appNames.filter((a) => byApp[a]);
      const needs = receivers.map((a) => ({ app: a, need: categoryOf(a) ? fieldNeed(categoryOf(a)!, field) : ('not_checked' as const) }));
      const need = NEED_ORDER.find((n) => needs.some((x) => x.need === n)) ?? 'not_checked';

      return {
        field,
        label: fieldLabel(field),
        sensitivity: SENSITIVITY_CLASSES[definition.sensitivity].label,
        weight: report.weights[definition.sensitivity],
        byApp,
        contract: contractStatus(field, receivers, contracts, report.today),
        need,
        needApps: needs.filter((x) => x.need === need).map((x) => x.app),
      };
    })
    .sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label));

  const subprocessors = new Map<string, Subprocessor>();
  for (const f of flows) {
    for (const s of f.subprocessors) {
      const known = subprocessors.get(s.name);
      subprocessors.set(s.name, { name: s.name, ai: s.ai || (known?.ai ?? false), apps: unique([...(known?.apps ?? []), f.app]) });
    }
  }

  return {
    vendorId,
    apps,
    students: report.students.byVendor.find((v) => v.id === vendorId && v.people.max > 0),
    staff: report.staff.byVendor.find((v) => v.id === vendorId && v.people.max > 0),
    rank: place >= 0 ? { place: place + 1, of: ranking.length } : undefined,
    contracts,
    alerts: report.alerts.filter((a) => a.vendorId === vendorId),
    findings: report.disclosure?.findings.filter((f) => f.vendorId === vendorId) ?? [],
    subprocessors: [...subprocessors.values()],
    fields,
  };
}

/** "1st", "2nd", "3rd", "4th". */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;

  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}
