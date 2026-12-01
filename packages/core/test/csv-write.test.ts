import { describe, expect, it } from 'vitest';
import { csvCell, parseCsv, toCsv } from '../src/index.js';

describe('csv writer', () => {
  it('keeps a spreadsheet from running a value as a formula', () => {
    expect(csvCell('=HYPERLINK("http://x","click")')).toBe(`"'=HYPERLINK(""http://x"",""click"")"`);
    expect(['+1', '-2', '@SUM(A1)', '\tx', '\rx'].map(csvCell)).toEqual(["'+1", "'-2", "'@SUM(A1)", "'\tx", `"'\rx"`]);
    expect(csvCell('a=b')).toBe('a=b');
  });

  it('writes numbers as numbers, negative ones included', () => {
    expect(csvCell(-3)).toBe('-3');
  });

  it('quotes separators, quotes and line breaks, and reads back the same values', () => {
    const rows = [['name', 'note'], ['Acme, Inc.', 'said "yes"\nthen no']];

    expect(toCsv(rows)).toBe('name,note\n"Acme, Inc.","said ""yes""\nthen no"\n');
    expect(parseCsv(toCsv(rows)).map((r) => r.cells)).toEqual(rows);
  });
});
