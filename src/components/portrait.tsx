import type { CSSProperties } from 'react';

import { cn } from '@/lib/cn';

type Props = { slug: string; track: string; className?: string };

/** A speaker, cut out, in front of the colour of their track. */
export const Portrait = ({ slug, track, className }: Props) => (
  <div style={{ background: `var(--color-${track})` } as CSSProperties} className={cn('overflow-hidden', className)}>
    <div className="grid-paper h-full">
      {/* oxlint-disable-next-line nextjs/no-img-element -- already the size it is shown at */}
      <img
        src={`/speakers/${slug}.webp`}
        alt=""
        width={318}
        height={250}
        loading="lazy"
        className="mx-auto h-full w-full object-contain object-bottom"
      />
    </div>
  </div>
);
