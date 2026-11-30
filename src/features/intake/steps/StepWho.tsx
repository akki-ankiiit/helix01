import { motion, useReducedMotion } from 'framer-motion';
import { Check, FlaskConical, HardHat } from 'lucide-react';
import { AIChip, useFillPhase } from '@/components/ai/AIField';
import { useUI } from '@/store/ui';
import type { Mode } from '@/types';
import { cn } from '@/lib/cn';
import { useDraft, userSet } from '../useDraft';
import { AgentBot } from '@/components/agents/AgentBot';
import { Chip } from '@/components/ui/Pill';

// Ids stay as stored ("scientist" / "non-scientist") so saved projects keep working; the labels are the onboarding copy.
const CARDS: { id: Mode; title: string; sub: string; icon: typeof FlaskConical; example: string }[] = [
  {
    id: 'scientist',
    title: 'Scientist view',
    sub: 'Units, standard classes and test methods are shown exactly as written.',
    icon: FlaskConical,
    example: 'e.g. “Tensile adhesion, initial ≥ 1 N/mm² · EN 12004”',
  },
  {
    id: 'non-scientist',
    title: 'Non-scientist view',
    sub: 'Plain outcomes for site conditions, with each technical term explained.',
    icon: HardHat,
    example: 'e.g. “The tile stays bonded after a wet day on site.”',
  },
];

const SOFT = 'color-mix(in srgb, var(--accent) 16%, transparent)';
const MID = 'color-mix(in srgb, var(--accent) 38%, transparent)';
const INK = 'color-mix(in srgb, var(--text-3) 55%, transparent)';

/** Minimal line illustrations in theme colours. Scientist: flask. Non-scientist: tile grid. */
function Illustration({ kind, selected, animated }: { kind: Mode; selected?: boolean; animated?: boolean }) {
  const lift = (d: number) => (animated ? { animate: { y: [0, -5, -10], opacity: [0, 0.9, 0] }, transition: { duration: 2.6, repeat: Infinity, delay: d, ease: 'easeOut' as const } } : { opacity: 0.7 });
  return kind === 'scientist' ? (
    <svg viewBox="0 0 96 96" className="h-[72px] w-[72px]" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M40 14h16M44 14v22L28 70a4 4 0 0 0 3.6 6h32.8a4 4 0 0 0 3.6-6L52 36V14" stroke="var(--accent)" strokeWidth="2" />
      <path d="M35 60h26l6 11a2 2 0 0 1-1.8 3H30.8a2 2 0 0 1-1.8-3z" fill={selected ? MID : SOFT} stroke="none" />
      <motion.circle cx="48" cy="54" r="2" fill="var(--accent)" {...lift(0)} />
    </svg>
  ) : (
    <svg viewBox="0 0 96 96" className="h-[72px] w-[72px]" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="22" y="22" width="52" height="52" rx="4" stroke={INK} strokeWidth="1.5" />
      <path d="M48 22v52M22 48h52" stroke={INK} strokeWidth="1.5" />
      <motion.rect x="48" y="48" width="26" height="26" rx="2" fill={selected ? MID : SOFT} stroke="var(--accent)" strokeWidth="2" animate={animated ? { opacity: [1, 0.55, 1] } : undefined} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />
    </svg>
  );
}

export function StepWho({ compact = false }: { compact?: boolean }) {
  const reducedMotion = useReducedMotion();
  const d = useDraft();
  const setMode = useUI((s) => s.setMode);
  const meta = d.meta.mode;
  const [phase] = useFillPhase('mode');
  return (
    <div>
      <div role="group" aria-label="How Helix explains formulations" className={cn("grid gap-4 md:grid-cols-2", compact && "gap-3 sm:grid-cols-2")}>
        {CARDS.map((c, i) => {
          const selected = d.mode === c.id;
          return (
            <motion.button
              key={c.id}
              data-ai-target={`mode:${c.id}`}
              aria-pressed={selected}
              initial={compact || reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => {
                userSet('mode', c.id, 'Who is using');
                setMode(c.id, true);
              }}
              className={cn(
                'relative flex flex-col rounded-xl border bg-surface text-left transition-shadow',
                compact ? 'min-h-[220px] p-3.5 sm:p-4' : 'h-[300px] p-5',
                compact
                  ? selected
                    ? 'border-accent bg-accent-soft'
                    : 'border-line hover:border-line2'
                  : selected ? 'border-accent' : 'border-line hover:border-ink3',
                selected && phase === 'filling' && 'ai-shimmer',
              )}
            >
              <div className="flex items-start justify-between">
                <Illustration kind={c.id} selected={selected} animated={selected && !reducedMotion} />
                {selected && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-on-accent">
                    <Check size={14} />
                  </span>
                )}
              </div>
              <div className={cn('flex items-center gap-2', compact ? 'mt-2' : 'mt-3')}>
                <c.icon size={16} className="text-accent" aria-hidden="true" />
                <span className="font-display text-md font-medium">{c.title}</span>
              </div>
              <p className="mt-1 text-sm text-ink2">{c.sub}</p>
              <p className={cn("text-sm text-ink3", compact ? "mt-1.5" : "mt-3")}>{c.example}</p>
              {selected && meta?.by === 'helix' && (
                <span className={compact ? "mt-2" : "absolute bottom-4 right-4"} onClick={(e) => e.stopPropagation()}>
                  <Chip tone="accent" icon={<AgentBot id="conductor" size={20} placement="who-suggest" />}>Helix suggests: {meta.reason}</Chip>
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
      {meta && (
        <div className="mt-3 flex justify-end">
          <AIChip meta={meta} label="Who is using" path="mode" />
        </div>
      )}
      <div data-ai-path="mode" className="h-0" />
    </div>
  );
}
