'use client';

import { useState } from 'react';
import Link from 'next/link';

import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';

import { boxButton } from './box-button';
import { Mark } from './mark';
import { NavLinks } from './nav-links';

/** On a phone: the pages, on a sheet under the header. */
export function MobileMenu({ user }: { user: { isGuest: boolean } | null }) {
  const { t, lang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const handleLeave = () => setIsOpen(false);
  const wide = boxButton({ className: 'w-full' });
  return (
    <div className="ms-auto md:hidden">
      <button
        type="button"
        aria-label={t('site.menu')}
        aria-expanded={isOpen}
        aria-controls="sheet"
        onClick={() => setIsOpen(!isOpen)}
        className={boxButton({ size: 'square' })}
      >
        <Mark name={isOpen ? 'icon-cross' : 'icon-menu'} className="size-5" />
      </button>
      <div
        id="sheet"
        hidden={!isOpen}
        className="absolute inset-x-[calc(50%-50vw)] top-full animate-in space-y-4 border-b border-border bg-surface px-4 pt-6 pb-10 duration-200 fade-in-0 slide-in-from-top-2"
      >
        <NavLinks isTall className="flex-col" onLeave={handleLeave} />
        <Link href={to(lang, '/ticket')} onClick={handleLeave} className={wide}>
          {t('nav.ticket')}
        </Link>
        {(!user || user.isGuest) && (
          <>
            <Link href={to(lang, '/login')} onClick={handleLeave} className={wide}>
              {t('auth.login.title')}
            </Link>
            <Link href={to(lang, '/sign-up')} onClick={handleLeave} className={wide}>
              {t('auth.signUp.title')}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
