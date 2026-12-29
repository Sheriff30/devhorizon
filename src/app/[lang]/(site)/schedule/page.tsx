import Link from 'next/link';
import { CalendarPlus } from 'lucide-react';

import { boxButton } from '@/components/box-button';
import { PageTitle } from '@/components/label';
import { TalkCard } from '@/components/talk-card';
import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { addressOf, DAYS, type Filters, readFilters, toggled, TRACKS } from '@/lib/tracks';
import { getTalks } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ day?: string | string[]; track?: string | string[]; mine?: string | string[] }>;
};

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/schedule', title: t('schedule.title'), description: t('schedule.text') });
};

const FILTER =
  'focus-ring inline-flex h-9 items-center border px-4 text-[14px] font-medium uppercase transition-shadow hover:border-dashed hover:border-pop hover:text-pop hover:shadow-[2px_2px_0_var(--pop)]';
const ROUND = `${FILTER} rounded-full border-border-strong aria-[current]:border-pop aria-[current]:text-pop aria-[current]:shadow-[2px_2px_0_var(--pop)]`;

export default async function SchedulePage({ params, searchParams }: Props) {
  const { lang, t } = await languageOf(params);
  const filters = readFilters(await searchParams);
  const { day, tracks, isMine } = filters;
  const all = await getTalks(lang);
  const talks = all.filter(
    (talk) => talk.day === day && (tracks.length === 0 || tracks.includes(talk.track)) && (!isMine || talk.isStarred),
  );
  const change = (part: Partial<Filters>) => to(lang, addressOf({ ...filters, ...part }));
  return (
    <div className="pt-8 md:pt-10">
      <PageTitle>{t('schedule.title')}</PageTitle>
      <nav
        aria-label={t('schedule.filters')}
        className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-2.5 border-b border-border pb-6"
      >
        {DAYS.map((each) => (
          <Link
            key={each}
            href={change({ day: each })}
            scroll={false}
            aria-current={each === day ? 'true' : undefined}
            className={cn(
              FILTER,
              'border-fg aria-[current]:border-pop aria-[current]:bg-pop aria-[current]:text-canvas',
            )}
          >
            {t('schedule.day', { day: each })}
          </Link>
        ))}
        <span aria-hidden="true" className="h-6 w-px bg-border-strong" />
        {TRACKS.map((track) => (
          <Link
            key={track}
            href={change({ tracks: toggled(tracks, track) })}
            scroll={false}
            aria-current={tracks.includes(track) ? 'true' : undefined}
            className={ROUND}
          >
            {t(`tracks.${track}.short`)}
          </Link>
        ))}
        <Link
          href={change({ isMine: !isMine })}
          scroll={false}
          aria-current={isMine ? 'true' : undefined}
          className={ROUND}
        >
          {t('schedule.mine')}
        </Link>
        {(isMine || tracks.length > 0) && (
          <Link
            href={to(lang, addressOf({ day, tracks: [], isMine: false }))}
            scroll={false}
            className={cn(
              FILTER,
              'rounded-full border-danger text-danger hover:border-danger hover:text-danger hover:shadow-[2px_2px_0_var(--danger)]',
            )}
          >
            {t('schedule.clear')}
          </Link>
        )}
        {all.some(({ isStarred }) => isStarred) && (
          <a
            href={to(lang, '/schedule.ics')}
            download
            className={boxButton({ className: 'ms-auto h-9 px-4 max-lg:ms-0' })}
          >
            <CalendarPlus aria-hidden="true" className="size-4" />
            {t('schedule.export')}
          </a>
        )}
      </nav>
      {talks.length === 0 ? (
        <p className="py-16 text-center text-fg-muted">{t(isMine ? 'schedule.noneMine' : 'schedule.none')}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {talks.map((talk) => (
            <li key={talk.slug}>
              <TalkCard talk={talk} isOpenAtFirst={talk.track === 'keynote'} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
