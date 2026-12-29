import type { ReactNode } from 'react';
import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { TRACKS } from '@/lib/tracks';
import { languageOf } from '@/server/words';

import { LanguageLink } from './language-link';
import { Logo } from './logo';
import { NAV } from './nav';
import { ThemeToggle } from './theme-toggle';

const LINK = 'focus-ring block text-[14px] leading-5 text-fg-muted uppercase transition-colors hover:text-pop';
const Column = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h2 className="text-[14px] leading-3.5 font-medium text-pop uppercase">{`// ${title}`}</h2>
    <div className="mt-4 space-y-3">{children}</div>
  </div>
);

export async function SiteFooter({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  return (
    <footer className="frame mt-16 border-t border-border pt-10">
      <div className="flex flex-wrap justify-between gap-x-12 gap-y-10">
        <div className="max-w-100">
          <Logo lang={lang} />
          <p className="mt-4 font-display text-[15px] leading-5.25 text-fg-muted">{t('footer.text')}</p>
        </div>
        <nav aria-label={t('site.footer')} className="flex flex-wrap gap-x-20 gap-y-10 max-lg:gap-x-12 max-md:flex-col">
          <Column title={t('footer.navigate')}>
            {NAV.map(({ path, label }) => (
              <Link key={path} href={to(lang, path)} className={LINK}>
                {t(label)}
              </Link>
            ))}
          </Column>
          <Column title={t('home.tracks')}>
            {TRACKS.map((track) => (
              <Link key={track} href={to(lang, `/schedule?track=${track}`)} className={LINK}>
                {t(`tracks.${track}.name`)}
              </Link>
            ))}
          </Column>
          <Column title={t('footer.venue')}>
            <address className="text-[14px] leading-5 text-fg-muted uppercase not-italic">
              Pier 70
              <br />
              San Francisco, CA
              <br />
              {t('home.date')}
            </address>
          </Column>
        </nav>
      </div>
      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border py-4 text-[12px] text-fg-muted">
        <p className="uppercase">{t('footer.rights')}</p>
        <p lang="en" dir="ltr">
          Made with love by Sherif Fouad
        </p>
        <div className="flex items-center gap-2">
          <LanguageLink />
          <ThemeToggle />
          <a href="#top" className="p-1 uppercase focus-ring transition-colors hover:text-pop">
            {t('footer.top')}
          </a>
        </div>
      </div>
    </footer>
  );
}
