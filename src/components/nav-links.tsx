'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';

import { boxButton } from './box-button';
import { NAV } from './nav';

type Props = { className?: string; isTall?: boolean; onLeave?: () => void };

export function NavLinks({ className, isTall, onLeave }: Props) {
  const { t, lang } = useLanguage();
  const path = usePathname().replace(/^\/\w+/, '') || '/';
  return (
    <nav aria-label={t('site.main')} className={cn('flex gap-4', className)}>
      {NAV.map(({ path: page, label }) => (
        <Link
          key={page}
          href={to(lang, page)}
          aria-current={path === page ? 'page' : undefined}
          onClick={onLeave}
          className={boxButton({ tone: path === page ? 'on' : 'plain', className: isTall && 'w-full' })}
        >
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}
