import { describe, expect, it } from 'vitest';
import { analyzeFiles, generateSyntheticDistrict } from '@roster-radius/core';
import { findingsOf, publicationDuties, SECTIONS } from '../src/app/disclosure';

const district = generateSyntheticDistrict();

describe('the published list screen', async () => {
  const { report } = await analyzeFiles(district.files, { today: district.today });

  it('groups the differences by kind, in the order a district would fix them', () => {
    expect(SECTIONS.map((s) => [s.kind, findingsOf(report, s.kind).length])).toEqual([
      ['undisclosed_vendor', 2],
      ['undisclosed_app', 0],
      ['undisclosed_data', 3],
      ['no_longer_receives', 1],
    ]);
    expect(findingsOf(report, 'undisclosed_vendor').map((f) => f.vendorId)).toEqual(['Family Messaging LLC', 'QuizHub Inc']);
  });

  it('shows the state rules that require publishing the data elements', () => {
    expect(publicationDuties(undefined).map((l) => l.state)).toEqual(['Illinois', 'Colorado']);
    expect(publicationDuties('IL')[0]?.duties.map((d) => d.citation)).toContain('105 ILCS 85/27(a)(1)');
    expect(publicationDuties('CO')).toHaveLength(1);
    expect(publicationDuties('CO')[0]?.duties.length).toBeGreaterThan(0);
  });
});
