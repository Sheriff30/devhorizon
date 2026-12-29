import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';

import { boxButton } from '@/components/box-button';
import { Label } from '@/components/label';
import { LocalTime } from '@/components/local-time';
import { Portrait } from '@/components/portrait';
import { Questions } from '@/components/questions';
import { TalkCard } from '@/components/talk-card';
import { to } from '@/lib/lang';
import { getQuestions, getTalks } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; slug: string }> };

const read = async (params: Props['params']) => {
  const { slug } = await params;
  const { lang, t } = await languageOf(params);
  const talk = (await getTalks(lang)).find((each) => each.slug === slug);
  if (!talk) notFound();
  return { lang, t, talk };
};

export const generateMetadata = async ({ params }: Props) => {
  const { lang, talk } = await read(params);
  return metadataOf({ lang, path: `/talks/${talk.slug}`, title: talk.title, description: talk.text });
};

export default async function TalkPage({ params }: Props) {
  const { lang, t, talk } = await read(params);
  const [questions, user] = await Promise.all([getQuestions(talk.slug), getUser()]);
  const { speaker, slug, day, start, end, startsAt, track } = talk;
  return (
    <div className="pt-8 md:pt-10">
      <Link
        href={to(lang, day === 1 ? '/schedule' : `/schedule?day=${day}`)}
        className="mb-6 inline-block text-[14px] text-fg-muted uppercase underline underline-offset-4 focus-ring hover:text-pop"
      >
        {t('talk.back')}
      </Link>
      <TalkCard talk={talk} as="h1" isOpenAtFirst hasLink={false} />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-6 leading-7 text-fg-muted">
        <LocalTime {...{ day, start, end, startsAt }} />
        <a href={to(lang, `/schedule.ics?talk=${slug}`)} download className={boxButton()}>
          <CalendarPlus aria-hidden="true" className="size-4" />
          {t('talk.calendar')}
        </a>
      </div>
      <section className="mt-11 flex gap-6 border border-border bg-surface max-md:flex-col">
        <Portrait slug={speaker.slug} track={track} className="h-62.5 shrink-0 md:w-79.5" />
        <div className="max-md:px-4 max-md:pb-5 md:py-6 md:pe-8">
          <h2 className="font-display text-[24px] leading-7.75 font-semibold lowercase">{speaker.name}</h2>
          <p className="mt-1 text-[14px] leading-5 text-fg-muted uppercase">
            {speaker.role} @{speaker.company}
          </p>
          <p className="mt-4 max-w-prose leading-7 text-fg-muted">{speaker.bio}</p>
        </div>
      </section>
      <section aria-labelledby="questions" className="mt-11">
        <Label id="questions">{t('questions.title', { name: speaker.name })}</Label>
        <p className="-mt-3 mb-6 text-fg-muted">{t('questions.text')}</p>
        <Questions talk={slug} name={user?.name.slice(0, 40) ?? ''} questions={questions} />
      </section>
    </div>
  );
}
