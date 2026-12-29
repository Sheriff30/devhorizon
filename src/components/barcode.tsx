import { code39 } from '@/lib/code39';

/** A barcode that scans. */
export const Barcode = ({ code, className }: { code: string; className?: string }) => {
  const { bars, width } = code39(code);
  return (
    <svg viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" role="img" aria-label={code} className={className}>
      {bars.map(({ x, width: wide }) => (
        <rect key={x} x={x} width={wide} height="40" fill="currentColor" />
      ))}
    </svg>
  );
};
