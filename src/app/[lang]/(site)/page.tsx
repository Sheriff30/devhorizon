import type { CSSProperties } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { boxButton } from '@/components/box-button';
import { Label } from '@/components/label';
import { Mark } from '@/components/mark';
import { SpeakerCard } from '@/components/speaker-card';
import { TalkCard } from '@/components/talk-card';
import { to } from '@/lib/lang';
import { TRACKS } from '@/lib/tracks';
import { getSpeakers, getTalks } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };
/** In the design's own order. */
const HIGHLIGHTS = ['performance', 'frontend', 'accessibility', 'tooling'];

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return {
    ...metadataOf({ lang, path: '/', title: t('site.name'), description: t('site.description') }),
    title: { absolute: `${t('site.name')} · ${t('site.line')}` },
  };
};

export default async function HomePage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [talks, speakers] = await Promise.all([getTalks(lang), getSpeakers(lang)]);
  const featured = speakers
    .filter(({ isFeatured }) => isFeatured)
    .flatMap(({ slug }) => talks.find((talk) => talk.speaker.slug === slug) ?? []);
  const keynote = talks.find(({ track }) => track === 'keynote');
  if (!keynote) notFound();
  const { speaker } = keynote;
  const highlights = talks
    .filter(({ isHighlight }) => isHighlight)
    .toSorted((a, b) => HIGHLIGHTS.indexOf(a.track) - HIGHLIGHTS.indexOf(b.track));
  return (
    <>
      <div className="grid gap-6 pt-8 md:pt-10 lg:grid-cols-[780fr_548fr] lg:gap-8 lg:pt-16">
        <section className="relative isolate flex min-h-55 flex-col justify-between overflow-hidden bg-cream p-4 text-ink md:min-h-90 md:px-6 md:py-5 lg:min-h-100 lg:px-8">
          {/* oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise */}
          <img
            src="/shapes/bg-horizon-text.svg"
            alt=""
            className="horizon absolute top-1/2 left-1/2 -z-10 w-69 max-w-none -translate-1/2 md:w-138.5"
          />
          <h1 className="font-display text-[38px] leading-9.5 font-bold tracking-[-2px] md:text-[80px] md:leading-20 lg:text-[clamp(56px,5.55vw,80px)] lg:leading-[1] rtl:tracking-normal">
            {t('home.one')}
            <br />
            {t('home.two').replace('_', '')}
            <span aria-hidden="true" className="cursor">
              _
            </span>
          </h1>
          <p className="flex justify-between border-t-4 border-ink pt-3.5 text-[14px] leading-5 uppercase">
            <span>{t('home.date')}</span>
            <span>{t('home.venue')}</span>
          </p>
        </section>
        <section className="relative isolate flex min-h-85 flex-col justify-between overflow-hidden bg-keynote px-4 py-5 text-ink md:min-h-100 md:p-6">
          <span
            aria-hidden="true"
            className="orbit absolute -end-9 -top-3.5 -z-10 size-46 rounded-full border-2 border-ink/10"
          />
          <span
            aria-hidden="true"
            className="orbit absolute -end-1 top-19 -z-10 size-31 rounded-full border-2 border-ink/10"
          />
          {/* oxlint-disable-next-line nextjs/no-img-element -- already the size it is shown at */}
          <img
            src={`/speakers/${speaker.slug}.webp`}
            alt=""
            width={636}
            height={500}
            className="absolute end-[-46px] bottom-31.5 -z-10 w-85 max-w-none max-md:hidden md:end-0 md:w-85 lg:end-[-46px] rtl:-scale-x-100"
          />
          <div>
            <p className="text-[14px] leading-5 uppercase">{`// ${t('home.keynote')}`}</p>
            <h2 className="mt-3.5 font-display text-[32px] leading-9.5 font-bold lowercase">{speaker.name}</h2>
            <p className="mt-2 max-w-58 text-[14px] leading-5 font-medium text-ink-700 uppercase">
              {speaker.role}
              <br />@{speaker.company}
            </p>
          </div>
          <div className="max-w-58 max-md:max-w-none">
            <p className="text-[16px] leading-5.5 font-bold uppercase">{keynote.title}</p>
            <p className="mt-2 text-[14px] leading-5 font-medium text-ink-700 uppercase">
              {formats.date(keynote.startsAt, 'day')} / {keynote.start} /{' '}
              {t('talk.room', { room: keynote.room }).split(': ')[1]}
            </p>
            <Link
              href={to(lang, `/talks/${keynote.slug}`)}
              className={boxButton({ size: 'big', tone: 'ink', className: 'mt-10 max-md:mt-6 max-md:w-full' })}
            >
              {t('home.view')}
              <Mark name="icon-arrow-right" className="size-5 rtl:-scale-x-100" />
            </Link>
          </div>
        </section>
      </div>
      <section aria-labelledby="tracks" className="mt-11">
        <Label id="tracks">{t('home.tracks')}</Label>
        <ul className="grid gap-5 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
          {TRACKS.map((track) => (
            <li key={track}>
              <Link
                href={to(lang, `/schedule?track=${track}`)}
                style={{ '--track': `var(--edge-${track})` } as CSSProperties}
                className="block h-full min-h-27 border border-fg px-4.75 py-3.75 shadow-[2px_2px_0_var(--fg)] focus-ring transition-[box-shadow,border-color] hover:border-dashed hover:border-(--track) hover:shadow-[2px_2px_0_var(--track)]"
              >
                <h3 className="font-display text-[24px] leading-7.75 font-bold lowercase">
                  {t(`tracks.${track}.name`)}
                </h3>
                <p className="mt-1.5 max-w-64 text-[14px] leading-5 text-fg-muted uppercase">
                  {t(`tracks.${track}.text`)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="speakers" className="mt-11.25">
        <Label id="speakers">{t('home.speakers')}</Label>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((talk) => (
            <li key={talk.slug}>
              <SpeakerCard talk={talk} />
            </li>
          ))}
        </ul>
        <p className="mt-12 text-center">
          <Link href={to(lang, '/speakers')} className={boxButton({ size: 'big', tone: 'pop' })}>
            {t('home.all')}
          </Link>
        </p>
      </section>
      <section aria-labelledby="highlights" className="mt-11.25">
        <Label id="highlights">{t('home.highlights')}</Label>
        <ul className="space-y-4">
          {highlights.map((talk) => (
            <li key={talk.slug}>
              <TalkCard talk={talk} as="h3" hasDay />
            </li>
          ))}
        </ul>
        <p className="mt-12 text-center">
          <Link href={to(lang, '/schedule')} className={boxButton({ size: 'big', tone: 'pop' })}>
            {t('home.full')}
          </Link>
        </p>
      </section>
    </>
  );
}
