'use client';

import { Printer, Share2 } from 'lucide-react';

import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';
import { useToast } from '@/ui';

import { boxButton } from './box-button';

export function TicketTools({ code, name }: { code: string; name: string }) {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const handleShare = async () => {
    const url = location.origin + to(lang, `/ticket/${code}`);
    // Closing the phone's own sheet is not a mistake.
    if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: t('ticket.of', { name }), url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    toast(t('ticket.copied'));
  };
  return (
    <div className="flex flex-wrap gap-4 print:hidden">
      <button type="button" onClick={() => void handleShare()} className={boxButton({ size: 'big', tone: 'pop' })}>
        <Share2 aria-hidden="true" className="size-5" />
        {t('ticket.share')}
      </button>
      <button type="button" onClick={() => print()} className={boxButton({ size: 'big' })}>
        <Printer aria-hidden="true" className="size-5" />
        {t('ticket.print')}
      </button>
    </div>
  );
}
