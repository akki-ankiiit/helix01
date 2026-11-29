import { cn } from '@/lib/cn';

/** Helix mark: two strands crossing inside a rounded square. */
export function HelixMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-lg bg-accent text-on-accent', className)} style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M7 3c0 5 10 5 10 9s-10 4-10 9" />
        <path d="M17 3c0 5-10 5-10 9s10 4 10 9" opacity=".55" />
        <path d="M9 6.5h6M9 17.5h6" strokeWidth="1.6" opacity=".8" />
      </svg>
    </span>
  );
}

/** The original Helix.labs logo. */
export function Wordmark({ compact }: { compact?: boolean }) {
  if (compact) return <LogoMark />;
  return <img src="/helix-logo.svg" alt="Helix.labs" className="h-7 w-auto" />;
}

/** The mark from the original logo (left part of the same SVG). */
export function LogoMark() {
  return (
    <span className="block h-7 w-[25px] overflow-hidden" aria-hidden>
      <img src="/helix-logo.svg" alt="" className="h-7 w-auto max-w-none" />
    </span>
  );
}
