import { Check, X } from 'lucide-react';
import type { Mode, StageStatus } from '@/types';
import { cn } from '@/lib/cn';

/**
 * Research journey: Brief → Evidence → Candidates → Experiments → Results → Decision.
 * Each step keeps the anchor of the stage it contains, so old links still land. Decision holds analysis and final formulation.
 */
export type JourneyId = 'brief' | 'evidence' | 'candidates' | 'experiments' | 'results' | 'decision';

const JOURNEY: { id: JourneyId; href: string; scientist: string; plain: string }[] = [
  { id: 'brief', href: '#brief', scientist: 'Brief', plain: 'Brief' },
  { id: 'evidence', href: '#literature', scientist: 'Evidence', plain: 'Research' },
  { id: 'candidates', href: '#pathways', scientist: 'Candidates', plain: 'Recipe ideas' },
  { id: 'experiments', href: '#trials', scientist: 'Experiments', plain: 'Test batches' },
  { id: 'results', href: '#results', scientist: 'Results', plain: 'Lab results' },
  { id: 'decision', href: '#analysis', scientist: 'Decision', plain: 'Decision' },
];

const STATE_TEXT: Record<StageStatus, string> = { waiting: 'not started', running: 'in progress', complete: 'complete', failed: 'failed', 'low-confidence': 'needs review' };

function Marker({ n, status }: { n: number; status: StageStatus }) {
  const base = 'mono grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs';
  if (status === 'complete') return <span className={cn(base, 'bg-pass text-on-accent')}><Check size={14} strokeWidth={3} aria-hidden="true" /></span>;
  if (status === 'failed') return <span className={cn(base, 'bg-fail text-on-accent')}><X size={14} strokeWidth={3} aria-hidden="true" /></span>;
  if (status === 'low-confidence') return <span className={cn(base, 'bg-borderline text-on-accent')}>!</span>;
  if (status === 'running') return <span className={cn(base, 'bg-accent-soft ring-1 ring-accent/40')}><span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent motion-safe:animate-pulse" /></span>;
  return <span className={cn(base, 'border border-line2 text-ink3')}>{n}</span>;
}

/** Sticky journey row inside the project's content scroller. Opaque, 48 px high, the only sticky element in the left column. */
export function StageTabs({ current, mode, status }: { current?: JourneyId; mode: Mode; status: Record<JourneyId, StageStatus> }) {
  return (
    <nav aria-label="Research journey" className="workspace-tabs no-scrollbar flex items-stretch overflow-x-auto">
      {JOURNEY.map((step, i) => {
        const selected = current === step.id;
        const label = mode === 'scientist' ? step.scientist : step.plain;
        return (
          <a
            key={step.id}
            href={step.href}
            aria-current={selected ? 'step' : undefined}
            className={cn(
              'relative flex min-w-fit flex-1 items-center justify-center gap-2 px-4 text-sm font-medium text-ink3 outline-none transition-colors first:rounded-l-xl last:rounded-r-xl hover:text-ink focus-visible:shadow-glow',
              selected && 'text-ink after:absolute after:inset-x-4 after:-bottom-px after:h-0.5 after:rounded-full after:bg-accent',
            )}
          >
            <Marker n={i + 1} status={status[step.id]} />
            <span>{label}</span>
            <span className="sr-only">, {STATE_TEXT[status[step.id]]}</span>
          </a>
        );
      })}
    </nav>
  );
}
