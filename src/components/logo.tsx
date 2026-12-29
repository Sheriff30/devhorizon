import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';

/** The same in both languages: it's how the name is written. */
export const Logo = ({ lang }: { lang: Lang }) => (
  <Link
    href={to(lang, '/')}
    dir="ltr"
    className="font-display text-[24px] leading-7.75 font-bold tracking-[-0.5px] text-pop focus-ring"
  >
    DEVHORIZON_27
  </Link>
);
