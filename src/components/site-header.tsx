import Link from 'next/link';
import { Ticket } from 'lucide-react';

import { type Lang, to } from '@/lib/lang';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

import { AccountMenu } from './account-menu';
import { boxButton } from './box-button';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';
import { NavLinks } from './nav-links';

export async function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const user = await getUser();
  return (
    <header className="relative z-30 frame flex h-16 items-center border-b border-border md:h-20">
      <a href="#main" className="sr-only z-50 bg-surface p-3 focus-ring focus:not-sr-only focus:absolute">
        {t('site.skip')}
      </a>
      <Logo lang={lang} />
      <div className="account ms-auto flex items-center gap-2 max-md:hidden lg:gap-4">
        <Link
          href={to(lang, '/ticket')}
          title={t('nav.ticket')}
          className={boxButton({ className: 'max-lg:w-10 max-lg:px-0' })}
        >
          <Ticket aria-hidden="true" className="size-4" />
          <span className="max-lg:sr-only">{t('nav.ticket')}</span>
        </Link>
        <AccountMenu user={user} />
      </div>
      <NavLinks className="ms-3 max-lg:gap-2 max-md:hidden lg:ms-4" />
      <MobileMenu user={user} />
    </header>
  );
}
