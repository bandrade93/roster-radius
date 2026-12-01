import { describe, expect, it } from 'vitest';
import { analyzeFiles, generateSyntheticDistrict } from '@roster-radius/core';
import { contractStatus, ordinal, vendorDetail } from '../src/app/vendor';

const district = generateSyntheticDistrict();

describe('the vendor screen', async () => {
  const { report } = await analyzeFiles(district.files, { today: district.today });
  const acme = vendorDetail(report, 'Acme Learning')!;

  it('gathers the apps, people, rank, contracts and subprocessors of one vendor', () => {
    expect(acme.apps.map((a) => `${a.app} ${a.channels.join('+')} ${a.category}`)).toEqual(['ReadWell Clever Instructional content and practice', 'MathPath SFTP Instructional content and practice']);
    expect(acme.students?.people.max).toBe(1140);
    expect(acme.staff?.people.max).toBe(77);
    expect(acme.rank).toEqual({ place: 5, of: 7 });
    expect(acme.contracts.map((c) => c.id)).toEqual(['ACME-2025']);
    expect(acme.subprocessors).toEqual([
      { name: 'CloudHost Inc', ai: false, apps: ['ReadWell', 'MathPath'] },
      { name: 'TutorAI Labs', ai: true, apps: ['ReadWell', 'MathPath'] },
    ]);
    expect(vendorDetail(report, 'Nobody')).toBeUndefined();
  });

  it('shows each field with the apps that receive it, the contract and whether the app needs it', () => {
    const row = (field: string) => acme.fields.find((f) => f.field === field)!;

    expect(row('student.address')).toMatchObject({ byApp: { ReadWell: undefined, MathPath: 'measured' }, contract: 'not_allowed', need: 'not_expected', needApps: ['MathPath'] });
    expect(row('student.iep_status')).toMatchObject({ byApp: { ReadWell: 'entered', MathPath: undefined }, contract: 'not_allowed', need: 'conditional' });
    expect(row('student.first_name')).toMatchObject({ contract: 'allowed', need: 'needed' });
    expect(row('staff.email').contract).toBe('not_compared');
    expect(acme.fields[0]?.weight).toBe(5);
  });

  it('reads contract status for expired, missing and unrecorded agreements', () => {
    const family = vendorDetail(report, 'Family Messaging LLC')!;
    const lunch = vendorDetail(report, 'Food Services Co')!;

    expect(family.fields.every((f) => f.contract === 'no_contract')).toBe(true);
    expect(lunch.fields.find((f) => f.field === 'student.frl_status')?.contract).toBe('expired');
    expect(contractStatus('student.email', ['QuizHub'], report.contracts.filter((c) => c.vendorId === 'QuizHub Inc'), report.today)).toBe('not_recorded');
  });

  it('writes places in a ranking', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
  });
});
