import { describe, expect, it } from 'vitest';
import { analyzeFiles, generateSyntheticDistrict, incidentReport, readOneRosterFiles } from '@roster-radius/core';
import { slug } from '../src/app/download';
import { channelInstanceName, scenarioScope, scopeOptions, sortDeadlines, toScope } from '../src/app/incident';

const district = generateSyntheticDistrict();

describe('the incident screen', async () => {
  const { report, flows } = await analyzeFiles(district.files, { today: district.today });
  const roster = await readOneRosterFiles(Object.entries(district.files).filter(([p]) => p.startsWith('oneroster/')));

  it('offers the vendors, apps and channels of the inventory', () => {
    expect(scopeOptions(report, 'vendor')).toHaveLength(7);
    expect(scopeOptions(report, 'app').find((o) => o.value === 'MathPath')?.label).toBe('MathPath (Acme Learning)');
    expect(scopeOptions(report, 'channel').map((o) => o.label)).toContain('SFTP to Acme Learning');
    expect(channelInstanceName('clever')).toBe('Clever');
  });

  it('turns a breach scenario into the scope it stands for', () => {
    expect(scenarioScope('vendor:Acme Learning')).toEqual({ kind: 'vendor', value: 'Acme Learning' });
    expect(scenarioScope('channel:sftp:Acme Learning')).toEqual({ kind: 'channel', value: 'sftp:Acme Learning' });
    expect(toScope('channel', 'clever')).toEqual({ kind: 'channel', channel: 'clever' });
  });

  it("lists the district's deadlines first, by last day", () => {
    const incident = incidentReport({ flows, roster, scope: { kind: 'vendor', vendorId: 'Acme Learning' }, notifiedOn: '2026-12-15', state: 'IL' });
    const sorted = sortDeadlines(incident.deadlines);

    expect(sorted[0]?.duty.party).toBe('district');
    expect(sorted[0]?.dueOn).toBe('2027-01-14');
    expect(sorted.at(-1)?.duty.party).toBe('vendor');
  });

  it('names files safely', () => {
    expect(slug('vendor:Acme Learning')).toBe('vendor-acme-learning');
    expect(slug('José Ñandú')).toBe('jose-nandu');
  });
});
