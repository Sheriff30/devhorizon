const stamp = (at: string | Date) => new Date(at).toISOString().replaceAll(/[-:]|\.\d{3}/g, '');
const safe = (text: string) => text.replaceAll(/[\\;,]/g, String.raw`\$&`).replaceAll('\n', String.raw`\n`);

/** A line of a calendar holds 75 bytes; what is longer goes on in the next, after a space. */
const fold = (line: string) => {
  const parts: string[] = [];
  let part = '';
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > 74) {
      parts.push(part);
      part = '';
      size = 0;
    }
    part += letter;
    size += bytes;
  }
  return [...parts, part].join('\r\n ');
};

export type CalendarEvent = {
  id: string;
  title: string;
  text: string;
  place: string;
  startsAt: string;
  endsAt: string;
  url: string;
};

/** An iCalendar file, which every calendar opens. */
export const calendarOf = (name: string, events: CalendarEvent[], now: Date) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DevHorizon//Schedule//EN',
    `X-WR-CALNAME:${safe(name)}`,
    ...events.flatMap(({ id, title, text, place, startsAt, endsAt, url }) => [
      'BEGIN:VEVENT',
      `UID:${id}@devhorizon`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(startsAt)}`,
      `DTEND:${stamp(endsAt)}`,
      `SUMMARY:${safe(title)}`,
      `DESCRIPTION:${safe(text)}`,
      `LOCATION:${safe(place)}`,
      `URL:${url}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
