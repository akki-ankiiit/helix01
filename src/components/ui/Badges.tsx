import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Chip } from './Pill';

/**
 * Four separate badge-like components, each with one job:
 * - StatusBadge: noninteractive state ("Awaiting lab", "Needs review"). Never a button.
 * - FilterChip: interactive toggle with aria-pressed; selected and keyboard-focus states.
 * - RemovableToken: a selected ingredient or filter with a named remove action.
 * - Metadata: plain text for standards, owners and iterations. No chip styling.
 */

type StatusTone = 'neutral' | 'accent' | 'pass' | 'borderline' | 'fail' | 'prediction';

/** Noninteractive state. Same chip as every other status in Helix. */
export function StatusBadge({ tone = 'neutral', children, className }: { tone?: StatusTone; children: ReactNode; className?: string }) {
  return (
    <Chip tone={tone === 'prediction' ? 'info' : tone} className={className}>
      {children}
    </Chip>
  );
}

/**
 * Interactive filter. 32 px high on desktop, 44 px touch target on small screens.
 * Selected = aria-pressed="true" with a tint and border; focus-visible shows a ring that does not depend on colour.
 */
export function FilterChip({ pressed, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors',
        'border-line bg-surface text-ink2 hover:border-line2 hover:text-ink',
        'outline-none focus-visible:shadow-glow',
        pressed && 'border-accent/40 bg-accent-soft text-accent hover:border-accent/60 hover:text-accent',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A selected ingredient or filter. The remove button is named after the token it removes. */
export function RemovableToken({ label, onRemove, className }: { label: string; onRemove: () => void; className?: string }) {
  return (
    <span className={cn('inline-flex min-h-7 items-center gap-1 rounded-md border border-line bg-surface2 pl-2.5 pr-1 text-sm text-ink', className)}>
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="grid h-7 w-7 place-items-center rounded-md text-ink3 hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </span>
  );
}

/** Plain metadata: a label above or beside a value. No chip styling. */
export function Metadata({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 text-sm text-ink">{children}</dd>
    </div>
  );
}
