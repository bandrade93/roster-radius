import { STATE_LAWS, type DisclosureFinding, type DisclosureKind, type DistrictReport, type PublicationDuty, type StateCode } from '@roster-radius/core';

export const SECTIONS: readonly { readonly kind: DisclosureKind; readonly title: string; readonly description: string }[] = [
  {
    kind: 'undisclosed_vendor',
    title: 'Vendors your list does not name',
    description: 'These vendors receive student data, and your published list does not mention them.',
  },
  {
    kind: 'undisclosed_app',
    title: 'Apps your list leaves out',
    description: 'Your list names the vendor, but only for other apps.',
  },
  {
    kind: 'undisclosed_data',
    title: 'Data your list does not mention',
    description: 'The app receives data that the entries covering it do not list, by Exhibit B category or by field.',
  },
  {
    kind: 'no_longer_receives',
    title: 'Listed, but no data flows',
    description: 'Your list names these vendors or apps, and the inventory shows no student data reaching them. Update the list, and confirm the data was deleted.',
  },
];

export function findingsOf(report: DistrictReport, kind: DisclosureKind): DisclosureFinding[] {
  return report.disclosure?.findings.filter((f) => f.kind === kind) ?? [];
}

/**
 * The duties to publish data elements that this comparison checks: the
 * chosen state's, or every supported state's when none was chosen (a saved
 * report does not keep the state).
 */
export function publicationDuties(state: StateCode | undefined): { readonly state: string; readonly duties: readonly PublicationDuty[] }[] {
  const states = state ? [state] : (Object.keys(STATE_LAWS) as StateCode[]);

  return states.map((code) => ({ state: STATE_LAWS[code].name, duties: STATE_LAWS[code].publication.filter((d) => d.describesDataElements) }));
}
