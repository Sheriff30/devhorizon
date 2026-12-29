'use client';

import { type CSSProperties, useId, useState } from 'react';
import Link from 'next/link';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';
import type { Talk } from '@/server/conference';

import { Mark } from './mark';
import { StarButton } from './star-button';

type Props = {
  talk: Talk;
  as?: 'h1' | 'h2' | 'h3';
  isOpenAtFirst?: boolean;
  /** On a day's own list the day goes without saying, and there is a star instead. */
  hasDay?: boolean;
  /** In a dialog, where there is less room. */
  isSmall?: boolean;
  hasLink?: boolean;
};

/** A talk, as the ticket to it: the track on its edge, and a stub with the time that tears off. */
export function TalkCard({ talk, as: Title = 'h2', isOpenAtFirst = false, hasDay, isSmall, hasLink = true }: Props) {
  const { t, lang } = useLanguage();
  const id = useId();
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  const { slug, title, text, track, day, room, start, end, speaker, isStarred } = talk;
  return (
    <article style={{ '--track': `var(--color-${track})` } as CSSProperties} className="flex text-ink max-md:flex-col">
      <p className="edge shrink-0 border border-canvas bg-surface text-center text-[14px] font-medium text-(--edge) uppercase max-md:py-1.5 md:w-10">
        {t(`tracks.${track}.name`)}
      </p>
      <div className="min-w-0 grow bg-(--track) p-4 md:p-6">
        <Title
          className={cn('font-display text-[24px] leading-6.5 font-bold', !isSmall && 'md:text-[32px] md:leading-9.5')}
        >
          {title}
        </Title>
        <p className="mt-2 text-[16px] leading-5.5 uppercase">
          <b>{speaker.name}</b> <span className="text-ink-700">{'// '}</span>
          <span className="text-ink-700">{speaker.company}</span>
        </p>
        {!isSmall && (
          <>
            <div id={id} hidden={!isOpen} className="mt-3 border-t border-ink-700/15 pt-3">
              <p className="text-[14px] leading-5 rtl:text-[15px] rtl:leading-6.5">{text}</p>
              <p className="mt-3 text-[14px] leading-5 font-medium uppercase">{t('talk.room', { room })}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setIsOpen(!isOpen)}
                className="flex h-4.5 cursor-pointer items-center gap-1 text-[14px] text-ink-700 uppercase ring-ink hover:text-ink"
              >
                <Mark name={isOpen ? 'icon-minus' : 'icon-plus'} className="size-4" />
                {t(isOpen ? 'talk.hide' : 'talk.show')}
              </button>
              {isOpen && hasLink && (
                <Link
                  href={to(lang, `/talks/${slug}`)}
                  className="flex h-4.5 items-center text-[14px] text-ink-700 uppercase underline underline-offset-4 ring-ink hover:text-ink"
                >
                  {t('talk.ask')}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 border-ink bg-(--track) p-4 max-md:border-t-2 max-md:border-dashed max-md:py-2 md:w-38.5 md:flex-col md:border-s-4 md:border-dashed md:px-4 md:pt-4 md:pb-1">
        <p dir="ltr" className="text-center">
          <span className="block text-[20px] leading-7 font-bold">{start}</span>
          <span className="block text-[12px] leading-4.25 tracking-[0.5px]">{end}</span>
        </p>
        {/* oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise */}
        <img src="/shapes/pattern-barcode.svg" alt="" width={122} height={40} className="shrink-0" />
        {hasDay ? (
          <p className="text-[12px] leading-4.25 tracking-[0.5px] uppercase">{t('talk.day', { day })}</p>
        ) : (
          <StarButton talk={slug} title={title} isStarred={isStarred} />
        )}
      </div>
    </article>
  );
}
