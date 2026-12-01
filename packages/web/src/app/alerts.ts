import {
  ALERT_FEDERAL_BASIS,
  ALERT_RULES,
  FEDERAL_LAWS,
  FIELD_FEDERAL_BASIS,
  getProvision,
  SEVERITIES,
  type Alert,
  type AlertRule,
  type FederalProvisionId,
  type Severity,
} from '@roster-radius/core';

export const RULE_LABELS: Readonly<Record<AlertRule, string>> = {
  password: 'Password',
  unexpected_field: 'Unnecessary data',
  no_contract: 'No contract',
  contract_expired: 'Contract expired',
  contract_mismatch: 'Outside the contract',
  review_field: 'Review a field',
  contract_expiring: 'Contract expiring',
  unclassified_app: 'Unclassified app',
};

export interface AlertFilter {
  readonly severity?: Severity;
  readonly rule?: AlertRule;
  readonly app?: string;
}

export function filterAlerts(alerts: readonly Alert[], filter: AlertFilter): Alert[] {
  return alerts.filter((a) => (!filter.severity || a.severity === filter.severity) && (!filter.rule || a.rule === filter.rule) && (!filter.app || a.appId === filter.app));
}

/** How many alerts each choice would show, given the other filters, so a choice never leads to an empty list unknowingly. */
export function filterCounts(alerts: readonly Alert[], filter: AlertFilter) {
  return {
    severity: SEVERITIES.map((s) => ({ value: s, count: filterAlerts(alerts, { ...filter, severity: s }).length })),
    rule: ALERT_RULES.map((r) => ({ value: r, count: filterAlerts(alerts, { ...filter, rule: r }).length })).filter((r) => r.count > 0 || r.value === filter.rule),
    app: [...new Set(alerts.map((a) => a.appId))]
      .sort((a, b) => a.localeCompare(b))
      .map((app) => ({ value: app, count: filterAlerts(alerts, { ...filter, app }).length })),
    all: filterAlerts(alerts, { ...filter, severity: undefined }).length,
  };
}

const shortName = (name: string) => /\(([^)]+)\)/.exec(name)?.[1] ?? name;

/** The federal provisions an alert rests on: its rule's, and those that protect the kinds of data involved. */
export function legalBasis(alert: Alert): string[] {
  const ids = new Set<FederalProvisionId>(ALERT_FEDERAL_BASIS[alert.rule]);
  for (const key of alert.fields) for (const id of FIELD_FEDERAL_BASIS[key] ?? []) ids.add(id);

  return [...ids].map((id) => {
    const provision = getProvision(id);
    return `${shortName(FEDERAL_LAWS[provision.law].name)}, ${provision.citation}`;
  });
}
