import { cva } from 'class-variance-authority';

/** The site's buttons: a thin frame that casts a hard shadow when it is on, and is dashed under a pointer. */
export const boxButton = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border border-current font-medium whitespace-nowrap uppercase shadow-[2px_2px_0_var(--shade)] focus-ring transition-[box-shadow,translate] hover:border-dashed active:translate-0.5 active:shadow-none',
  {
    variants: {
      size: { nav: 'h-10 px-6 text-[14px]', big: 'h-13.5 px-6 text-[16px] font-bold', square: 'size-10' },
      tone: {
        plain: 'border-fg text-fg [--shade:transparent] hover:text-pop hover:[--shade:var(--pop)]',
        on: 'border-fg bg-surface text-pop [--shade:var(--pop)]',
        pop: 'border-pop bg-canvas text-fg [--shade:var(--pop)]',
        ink: 'border-ink-700 text-ink [--shade:var(--color-ink-700)]',
      },
    },
    defaultVariants: { size: 'nav', tone: 'plain' },
  },
);
