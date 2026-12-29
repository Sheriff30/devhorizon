import { describe, expect, it } from 'vitest';

import { calendarOf } from './calendar';
import { code39 } from './code39';
import { addressOf, readFilters, toggled } from './tracks';

describe('the barcode', () => {
  it('has five bars for each letter, and a star at both ends', () => {
    const { bars, width } = code39('A1');
    expect(bars).toHaveLength(4 * 5);
    // Six narrow and three wide make fifteen; a gap goes between letters.
    expect(width).toBe(4 * 15 + 3);
    // The star: narrow bar, wide gap, narrow bar...
    expect(bars.slice(0, 3)).toEqual([
      { x: 0, width: 1 },
      { x: 4, width: 1 },
      { x: 6, width: 3 },
    ]);
  });
  it('gives each letter a pattern of its own, with three wide of nine', () => {
    const seen = [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => JSON.stringify(code39(letter).bars));
    expect(new Set(seen).size).toBe(36);
    for (const letter of 'DH0Z') expect(code39(letter).width).toBe(3 * 15 + 2);
  });
  it('refuses what a scanner could not read', () => expect(() => code39('é')).toThrow(RangeError));
});

describe('the calendar', () => {
  const event = {
    id: 'x',
    title: 'One, two; three',
    text: 'ضغط الفيديو '.repeat(20),
    place: 'Room A',
    startsAt: '2027-11-15T09:00:00-08:00',
    endsAt: '2027-11-15T10:00:00-08:00',
    url: 'https://x.y',
  };
  const file = calendarOf('DevHorizon', [event], new Date(0));
  it('gives the times in UTC, so that they are right everywhere', () => {
    expect(file).toContain('DTSTART:20271115T170000Z');
    expect(file).toContain('DTEND:20271115T180000Z');
  });
  it('escapes, and folds by bytes without cutting a letter', () => {
    expect(file).toContain(String.raw`SUMMARY:One\, two\; three`);
    const lines = file.split('\r\n');
    expect(Math.max(...lines.map((line) => new TextEncoder().encode(line).length))).toBeLessThanOrEqual(75);
    expect(file.replaceAll('\r\n ', '')).toContain(event.text);
  });
});

describe('the filters', () => {
  it('read an address, and write the same one', () => {
    const filters = readFilters({ day: '2', track: 'frontend,nonsense,tooling', mine: '1' });
    expect(filters).toEqual({ day: 2, tracks: ['frontend', 'tooling'], isMine: true });
    expect(addressOf(filters)).toBe('/schedule?day=2&track=frontend,tooling&mine=1');
  });
  it('are nothing at first', () => {
    expect(addressOf(readFilters({ day: '9' }))).toBe('/schedule');
    expect(toggled(toggled([], 'tooling'), 'tooling')).toEqual([]);
  });
});
