import type { ReactNode } from 'react';

/** A section's name, written as a comment in code. */
export const Label = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="mb-6 text-[14px] leading-5 font-extrabold text-pop uppercase max-md:mb-5">
    {'// '}
    {children}
  </h2>
);
export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="font-display text-[32px] leading-9.5 font-bold text-pop uppercase">
    {'// '}
    {children}
  </h1>
);
