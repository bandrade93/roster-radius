import type { Deadline, DistrictReport, IncidentScope } from '@roster-radius/core';
import { channelLabel } from '../format/labels';

export type ScopeKind = IncidentScope['kind'];

export interface ScopeOption {
  readonly value: string;
  readonly label: string;
}

/** What can be chosen as breached, by kind: the vendors, apps and channels of the inventory. */
export function scopeOptions(report: DistrictReport, kind: ScopeKind): ScopeOption[] {
  const unique = (values: readonly ScopeOption[]) => [...new Map(values.map((v) => [v.value, v])).values()].sort((a, b) => a.label.localeCompare(b.label));

  switch (kind) {
    case 'vendor':
      return unique(report.flows.map((f) => ({ value: f.vendor, label: f.vendor })));
    case 'app':
      return unique(report.flows.map((f) => ({ value: f.app, label: `${f.app} (${f.vendor})` })));
    case 'channel':
      return unique(report.flows.map((f) => ({ value: f.channel, label: channelInstanceName(f.channel) })));
  }
}

/** A channel instance as people know it: "clever" is "Clever", "sftp:Acme Learning" is "SFTP to Acme Learning". */
export function channelInstanceName(channel: string): string {
  const [, instance] = channel.split(':');

  return instance ? `${channelLabel(channel)} to ${instance}` : channelLabel(channel);
}

export function toScope(kind: ScopeKind, value: string): IncidentScope {
  switch (kind) {
    case 'vendor':
      return { kind, vendorId: value };
    case 'app':
      return { kind, appId: value };
    case 'channel':
      return { kind, channel: value };
  }
}

/** The scope of a breach scenario from its ID, such as "vendor:Acme Learning" or "channel:sftp:Acme Learning". */
export function scenarioScope(id: string): { readonly kind: ScopeKind; readonly value: string } {
  const at = id.indexOf(':');

  return { kind: id.slice(0, at) as ScopeKind, value: id.slice(at + 1) };
}

/** The district's deadlines first, by last day, then the vendor's duties. */
export function sortDeadlines(deadlines: readonly Deadline[]): Deadline[] {
  return [...deadlines].sort(
    (a, b) => (a.duty.party === b.duty.party ? 0 : a.duty.party === 'district' ? -1 : 1) || (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999'),
  );
}
