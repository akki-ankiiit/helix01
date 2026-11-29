import { AlertTriangle, Check, CircleDashed, Lock, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { StageStatus, Status } from '@/types';
import { cn } from '@/lib/cn';
import type { OrbState } from '@/components/ai/HelixOrb';
import { STATUS_LABEL } from '@/lib/status';

/**
 * One chip for every state in Helix. Same height (24), radius, type and icon size everywhere;
 * only the tone changes. Colour is never the only signal: every tone has an icon or a dot and a word.
 */
export type ChipTone = 'neutral' | 'accent' | 'pass' | 'borderline' | 'fail' | 'info' | 'pending';

export const CHIP_TONE: Record<ChipTone, string> = {
  neutral: 'bg-surface2 text-ink2 shadow-[inset_0_0_0_1px_var(--line)]',
  accent: 'bg-accent-soft text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_22%,transparent)]',
  pass: 'bg-[var(--pass-soft)] text-pass shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--pass)_20%,transparent)]',
  borderline: 'bg-[var(--borderline-soft)] text-borderline shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--borderline)_22%,transparent)]',
  fail: 'bg-[var(--fail-soft)] text-fail shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fail)_20%,transparent)]',
  info: 'bg-[var(--info-soft)] text-[color:var(--info)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--info)_20%,transparent)]',
  pending: 'bg-transparent text-ink2 shadow-[inset_0_0_0_1px_var(--line-2)]',
};

export function Chip({ tone = 'neutral', icon, dot, children, className, title }: { tone?: ChipTone; icon?: ReactNode; dot?: boolean | 'pulse'; children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn('chip', CHIP_TONE[tone], className)}>
      {dot && (
        <span className="relative grid h-1.5 w-1.5 place-items-center">
          {dot === 'pulse' && <span className="absolute h-full w-full animate-ping rounded-full bg-current opacity-50" />}
          <span className="chip-dot relative" />
        </span>
      )}
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

const STATUS_ICON: Record<Status, ReactNode> = {
  pass: <Check strokeWidth={2.4} />,
  borderline: <AlertTriangle strokeWidth={2} />,
  fail: <X strokeWidth={2.4} />,
  pending: <CircleDashed strokeWidth={2} />,
};

/** Target result: Meets / Near / Does not meet / Not evaluated. */
const SHORT: Record<Status, string> = { pass: 'Meets', borderline: 'Near', fail: 'Misses', pending: 'Pending' };

export function StatusPill({ status, className, label, compact }: { status: Status; className?: string; label?: string; compact?: boolean }) {
  return (
    <span data-status={status} className="inline-flex" title={compact ? STATUS_LABEL[status] : undefined}>
      <Chip tone={status} icon={STATUS_ICON[status]} className={className}>
        {label ?? (compact ? SHORT[status] : STATUS_LABEL[status])}
      </Chip>
    </span>
  );
}

const TAG_TONE: Record<string, ChipTone> = { pass: 'pass', borderline: 'borderline', fail: 'fail', pending: 'pending', accent: 'accent', neutral: 'neutral', info: 'info' };

export function Tag({ tone = 'neutral', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <Chip tone={TAG_TONE[tone] ?? 'neutral'} className={className}>
      {children}
    </Chip>
  );
}

export const STAGE_LABEL: Record<StageStatus, string> = {
  waiting: 'Waiting',
  running: 'Running',
  complete: 'Complete',
  failed: 'Failed',
  'low-confidence': 'Low confidence',
};

const STAGE_TONE: Record<StageStatus, ChipTone> = {
  waiting: 'pending',
  running: 'accent',
  complete: 'pass',
  failed: 'fail',
  'low-confidence': 'borderline',
};

/** Stage state: Waiting / Running / Complete / Failed / Low confidence. Running pulses; never an orb inside a chip. */
export function StagePill({ status, className, label }: { status: StageStatus; orb?: OrbState; className?: string; hideOrb?: boolean; label?: string }) {
  const icon = status === 'complete' ? <Check strokeWidth={2.4} /> : status === 'failed' ? <X strokeWidth={2.4} /> : status === 'low-confidence' ? <AlertTriangle strokeWidth={2} /> : status === 'waiting' ? <CircleDashed strokeWidth={2} /> : undefined;
  return (
    <Chip tone={STAGE_TONE[status]} icon={icon} dot={status === 'running' ? 'pulse' : undefined} className={className}>
      {label ?? STAGE_LABEL[status]}
    </Chip>
  );
}

export function ReadOnlyBanner({ text = 'Read-only' }: { text?: string }) {
  return (
    <Chip tone="neutral" icon={<Lock />}>
      {text}
    </Chip>
  );
}
