'use client';

import { useOptimistic, useTransition } from 'react';

import { star } from '@/actions/conference';
import { cn } from '@/lib/cn';
import { useLanguage } from '@/lib/words-context';
import { useToast } from '@/ui';

import { Mark } from './mark';

type Props = { talk: string; title: string; isStarred: boolean; className?: string };

export function StarButton({ talk, title, isStarred, className }: Props) {
  const { t } = useLanguage();
  const toast = useToast();
  const [isOn, setIsOn] = useOptimistic(isStarred);
  const [, start] = useTransition();
  const handlePress = () =>
    start(async () => {
      setIsOn(!isOn);
      if (!(await star(talk))) toast(t('errors.connection'));
    });
  return (
    <button
      type="button"
      aria-pressed={isOn}
      aria-label={t(isOn ? 'talk.starred' : 'talk.star', { title })}
      onClick={handlePress}
      className={cn(
        'grid size-8 cursor-pointer place-items-center rounded-full bg-ink text-cream ring-ink transition-transform hover:scale-110 active:scale-90 aria-pressed:text-[#d1ff66]',
        className,
      )}
    >
      <Mark name={isOn ? 'icon-star-filled' : 'icon-star-empty'} className="size-4.25" />
    </button>
  );
}
