'use client';

import * as Radix from '@radix-ui/react-dialog';

import { useLanguage } from '@/lib/words-context';
import type { Talk } from '@/server/conference';

import { boxButton } from './box-button';
import { Label } from './label';
import { Mark } from './mark';
import { Portrait } from './portrait';
import { TalkCard } from './talk-card';

/** A speaker and their talk. The whole card opens the rest about them. */
export function SpeakerCard({ talk, as: Name = 'h3' }: { talk: Talk; as?: 'h2' | 'h3' }) {
  const { t } = useLanguage();
  const { speaker, track, title } = talk;
  const role = `${speaker.role} @${speaker.company}`;
  return (
    <Radix.Root>
      <article className="relative h-full border border-border bg-surface transition-[border-color,box-shadow] focus-within:border-pop focus-within:shadow-[4px_4px_0_var(--pop)] hover:border-pop hover:shadow-[4px_4px_0_var(--pop)]">
        <Portrait slug={speaker.slug} track={track} className="h-62.5" />
        <div className="p-4">
          <Name className="font-display text-[24px] leading-7.75 font-semibold">
            <Radix.Trigger
              aria-label={t('speakers.more', { name: speaker.name })}
              className="cursor-pointer text-start lowercase outline-none before:absolute before:inset-0"
            >
              {speaker.name}
            </Radix.Trigger>
          </Name>
          <p className="mt-1 line-clamp-2 min-h-10 text-[14px] leading-5 text-fg-muted uppercase">{role}</p>
          <p className="mt-3 line-clamp-2 min-h-13.25 border-t border-border pt-3 text-[14px] leading-5 font-medium text-pop uppercase">
            {title}
          </p>
        </div>
      </article>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 animate-in bg-canvas/80 fade-in-0" />
        <Radix.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,50rem)] -translate-1/2 animate-in overflow-y-auto border border-border-strong bg-canvas p-5 fade-in-0 outline-none zoom-in-95 md:p-10"
        >
          <div className="flex items-center gap-4 pe-10">
            <Portrait slug={speaker.slug} track={track} className="h-24 w-28 shrink-0 md:h-30 md:w-38.25" />
            <div className="min-w-0">
              <Radix.Title className="font-display text-[24px] leading-7.75 font-semibold lowercase">
                {speaker.name}
              </Radix.Title>
              <p className="mt-1 text-[14px] leading-5 text-fg-muted uppercase">{role}</p>
            </div>
          </div>
          <p className="my-5 border-y border-border py-5 text-[14px] leading-5 font-medium text-fg-muted rtl:text-[15px] rtl:leading-6.5">
            {speaker.bio}
          </p>
          <Label>{t('talk.one')}</Label>
          <TalkCard talk={talk} isSmall as="h3" />
          <Radix.Close
            aria-label={t('common.close')}
            className={boxButton({ size: 'square', className: 'absolute end-5 top-5' })}
          >
            <Mark name="icon-cross" className="size-5" />
          </Radix.Close>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
