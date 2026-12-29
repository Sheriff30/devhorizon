'use client';

import { useSyncExternalStore } from 'react';

import { useLanguage } from '@/lib/words-context';

const never = () => () => {};

type Props = { day: number; start: string; end: string; startsAt: string };

/** When a talk is, there and where the reader is. Only the browser knows the second, so it comes a moment later. */
export function LocalTime({ day, start, end, startsAt }: Props) {
  const { t, lang } = useLanguage();
  const zone = useSyncExternalStore(
    never,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => 'America/Los_Angeles',
  );
  const local = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  }).format(new Date(startsAt));
  return <p>{t('talk.when', { day, start, end, local })}</p>;
}
