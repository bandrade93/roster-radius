import { describe, expect, it } from 'vitest';
import { analyzeFiles, generateSyntheticDistrict } from '@roster-radius/core';
import { filterAlerts, filterCounts, legalBasis } from '../src/app/alerts';

const district = generateSyntheticDistrict();

describe('the alerts screen', async () => {
  const { report } = await analyzeFiles(district.files, { today: district.today });
  const alerts = report.alerts;

  it('filters by severity, kind and app together', () => {
    expect(filterAlerts(alerts, {})).toHaveLength(11);
    expect(filterAlerts(alerts, { severity: 'high' })).toHaveLength(6);
    expect(filterAlerts(alerts, { app: 'MathPath' }).map((a) => a.rule)).toEqual(['unexpected_field', 'contract_mismatch']);
    expect(filterAlerts(alerts, { severity: 'info', rule: 'review_field' }).map((a) => a.appId).sort()).toEqual(['FamilyTalk', 'ReadWell']);
  });

  it('counts what each choice would show, given the other filters', () => {
    const counts = filterCounts(alerts, { app: 'ReadWell' });

    expect(counts.all).toBe(3);
    expect(counts.severity.find((s) => s.value === 'high')?.count).toBe(2);
    expect(counts.rule.map((r) => r.value)).toEqual(['unexpected_field', 'contract_mismatch', 'review_field']);
  });

  it('gives the federal basis of each alert, including the laws that protect its data', () => {
    const mathpath = alerts.find((a) => a.rule === 'unexpected_field' && a.appId === 'MathPath')!;

    expect(legalBasis(mathpath)[0]).toMatch(/^FERPA, 34 CFR 99\.31/);
    expect(legalBasis(mathpath).some((b) => b.startsWith('NSLA'))).toBe(true);
    expect(legalBasis(alerts.find((a) => a.rule === 'unclassified_app')!)).toEqual([]);

    const iep = alerts.find((a) => a.rule === 'review_field' && a.appId === 'ReadWell')!;
    expect(legalBasis(iep).map((b) => b.split(',')[0])).toEqual(['FERPA', 'IDEA']);
  });

  it('writes messages for people, not for machines', () => {
    const text = alerts.map((a) => a.message).join('\n');

    expect(text).not.toMatch(/sftp:|manual_upload|\d{4}-\d{2}-\d{2}|\d{4} students/);
    expect(alerts.find((a) => a.rule === 'password')?.message).toBe('ShelfScan receives student password through SFTP. Use single sign-on instead, and stop sending it.');
    expect(alerts.find((a) => a.rule === 'contract_expired')?.message).toContain('ended on June 30, 2026');
    expect(alerts.find((a) => a.rule === 'no_contract')?.message).toContain('about 1,600 students');
  });
});
