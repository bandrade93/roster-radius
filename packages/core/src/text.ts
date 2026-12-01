/**
 * Plain-English wording for the messages the engine writes: numbers, dates,
 * channels, lists and labels inside a sentence.
 */

const CHANNELS: Readonly<Record<string, string>> = {
  clever: 'Clever',
  classlink: 'ClassLink',
  sftp: 'SFTP',
  oneroster: 'OneRoster',
  manual_upload: 'manual upload',
  sso: 'single sign-on',
  other: 'another channel',
};

/** "clever" is "Clever"; "sftp:Acme Learning", a channel instance, is "SFTP". */
export function channelName(channel: string): string {
  const kind = channel.split(':')[0] ?? channel;

  return CHANNELS[kind] ?? kind.replace(/_/g, ' ');
}

export function count(n: number): string {
  return n.toLocaleString('en-US');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-06-30" is "June 30, 2026". */
export function day(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return date;

  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** A label inside a sentence: "Student home address" is "student home address", "Staff ID" stays. */
export function inSentence(label: string): string {
  return /[A-Z]/.test(label.slice(1)) ? label : label.charAt(0).toLowerCase() + label.slice(1);
}

/** "a", "a and b", "a, b and c"; after a negation, "a or b". */
export function listOf(items: readonly string[], word: 'and' | 'or' = 'and'): string {
  if (items.length <= 1) return items[0] ?? '';

  return `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}`;
}
