/** The tracks one can filter by. The keynote belongs to everybody. */
export const TRACKS = ['frontend', 'performance', 'accessibility', 'tooling'] as const;
export const DAYS = [1, 2, 3] as const;

export type Filters = { day: number; tracks: string[]; isMine: boolean };
type Asked = { day?: string | string[]; track?: string | string[]; mine?: string | string[] };

export const readFilters = ({ day, track, mine }: Asked): Filters => ({
  day: DAYS.find((each) => String(each) === day) ?? 1,
  tracks: TRACKS.filter((each) => typeof track === 'string' && track.split(',').includes(each)),
  isMine: mine === '1',
});

/** The schedule's address with some filters changed. */
export const addressOf = ({ day, tracks, isMine }: Filters) => {
  const asked = new URLSearchParams();
  if (day !== 1) asked.set('day', String(day));
  if (tracks.length > 0) asked.set('track', tracks.join(','));
  if (isMine) asked.set('mine', '1');
  return `/schedule${asked.size > 0 ? `?${asked.toString().replaceAll('%2C', ',')}` : ''}`;
};
export const toggled = (tracks: string[], track: string) =>
  tracks.includes(track) ? tracks.filter((each) => each !== track) : [...tracks, track];
