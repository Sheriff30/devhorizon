import { calendarOf } from '@/lib/calendar';
import { isLang, to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { getTalks } from '@/server/conference';
import { languageOf } from '@/server/words';

/** One talk, or everything with a star, as a calendar. */
export const GET = async (request: Request, { params }: { params: Promise<{ lang: string }> }) => {
  if (!isLang((await params).lang)) return new Response(null, { status: 404 });
  const { lang, t } = await languageOf(params);
  const slug = new URL(request.url).searchParams.get('talk');
  const talks = (await getTalks(lang)).filter((talk) => (slug ? talk.slug === slug : talk.isStarred));
  if (talks.length === 0) return new Response(null, { status: 404 });
  const events = talks.map((talk) => ({
    id: talk.slug,
    title: talk.title,
    text: `${talk.speaker.name}, ${talk.speaker.company}\n\n${talk.text}`,
    place: `Room ${talk.room}, Pier 70, San Francisco, CA`,
    startsAt: talk.startsAt,
    endsAt: talk.endsAt,
    url: SITE_URL + to(lang, `/talks/${talk.slug}`),
  }));
  return new Response(calendarOf(t('site.name'), events, new Date()), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="${slug ?? 'devhorizon'}.ics"`,
      'cache-control': 'private, no-store',
    },
  });
};
