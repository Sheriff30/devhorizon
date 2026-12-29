'use client';

import type { PointerEvent } from 'react';

import { useLanguage } from '@/lib/words-context';
import type { TicketFacts } from '@/server/conference';

import { Barcode } from './barcode';

const TILT = 9;

/** The ticket itself. It leans towards the pointer, like something held in a hand. */
export function Ticket({ ticket: { number, code, name, role } }: { ticket: TicketFacts }) {
  const { t } = useLanguage();
  const handleMove = ({ currentTarget, clientX, clientY, pointerType }: PointerEvent<HTMLDivElement>) => {
    if (pointerType === 'touch') return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const [across, down] = [(clientX - left) / width - 0.5, (clientY - top) / height - 0.5];
    currentTarget.style.setProperty('--lean-x', `${(-down * TILT).toFixed(2)}deg`);
    currentTarget.style.setProperty('--lean-y', `${(across * TILT).toFixed(2)}deg`);
    currentTarget.style.setProperty('--shine', `${((across + 0.5) * 100).toFixed(0)}%`);
  };
  const handleLeave = ({ currentTarget }: PointerEvent<HTMLDivElement>) => {
    for (const each of ['--lean-x', '--lean-y', '--shine']) currentTarget.style.removeProperty(each);
  };
  return (
    <div onPointerMove={handleMove} onPointerLeave={handleLeave} className="ticket">
      <div className="ticket-paper flex text-ink max-md:flex-col">
        <div className="relative flex min-w-0 grow flex-col justify-between gap-10 overflow-hidden bg-cream p-6 md:min-h-80 md:p-8">
          {/* oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise */}
          <img src="/shapes/bg-horizon-text.svg" alt="" className="absolute end-6 top-24 w-3/4 max-w-none opacity-60" />
          <p dir="ltr" className="flex flex-wrap justify-between gap-2 text-[14px] uppercase rtl:text-right">
            <span className="font-display text-[20px] font-bold">DEVHORIZON_27</span>
            <span>{t('ticket.no', { number: String(number).padStart(4, '0') })}</span>
          </p>
          <div className="relative">
            <p
              dir="auto"
              className="font-display text-[36px] leading-10 font-bold break-words md:text-[56px] md:leading-15"
            >
              {name}
              <span aria-hidden="true" className="cursor">
                _
              </span>
            </p>
            <p dir="auto" className="mt-2 text-[16px] break-words uppercase">
              {role}
            </p>
          </div>
          <p className="flex flex-wrap justify-between gap-2 border-t-4 border-ink pt-4 text-[14px] uppercase">
            <span>{t('home.date')}</span>
            <span>{t('home.venue')}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-center justify-between gap-6 border-ink bg-keynote p-6 max-md:border-t-4 max-md:border-dashed md:w-64 md:border-s-4 md:border-dashed">
          <p className="font-display text-[24px] font-bold uppercase">{t('ticket.admit')}</p>
          <div className="w-full text-center">
            <Barcode code={code} className="h-24 w-full" />
            <p dir="ltr" className="mt-2 text-[14px] font-bold tracking-[3px]">
              {code}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
