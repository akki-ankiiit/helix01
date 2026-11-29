import { motion } from 'framer-motion';
import { Microscope, UserRound } from 'lucide-react';
import { useUI } from '@/store/ui';
import { useProjects } from '@/store/project';
import type { Mode } from '@/types';
import { notifyInfo } from '@/agent/notify';
import { COPY } from '@/data/copy';
import { cn } from '@/lib/cn';

export function switchMode(m: Mode) {
  const ui = useUI.getState();
  if (ui.mode === m) return;
  ui.setMode(m, true);
  const pr = useProjects.getState();
  if (pr.draft.mode) pr.patchDraft({ mode: m });
  notifyInfo(COPY['mode.toast'][m]);
}

export const VIEW_OPTIONS: { id: Mode; label: string; short: string; icon: typeof Microscope; hint: string }[] = [
  { id: 'scientist', label: 'Scientist view', short: 'Scientist', icon: Microscope, hint: 'Methods, standards, scores, confidence and raw values' },
  { id: 'non-scientist', label: 'Non-scientist view', short: 'Non-scientist', icon: UserRound, hint: 'Plain outcomes, status and next steps' },
];

/** Scientist ↔ Non-scientist. Same data, different depth. */
export function ModeSwitch({ full }: { full?: boolean }) {
  const mode = useUI((s) => s.mode);
  return (
    <div className={cn('inline-flex h-9 shrink-0 items-center rounded-lg border border-line bg-surface2 p-[3px]', full && 'w-full')} role="radiogroup" aria-label="View">
      {VIEW_OPTIONS.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={mode === o.id}
          title={o.hint}
          onClick={() => switchMode(o.id)}
          className={cn('relative flex h-full flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:shadow-glow', mode === o.id ? 'text-ink' : 'text-ink3 hover:text-ink')}
        >
          {mode === o.id && <motion.span layoutId={full ? 'mode-pill-full' : 'mode-pill'} transition={{ type: 'spring', stiffness: 520, damping: 40 }} className="absolute inset-0 rounded-md bg-surface shadow-[0_0_0_1px_var(--line),0_1px_2px_rgba(0,0,0,0.05)]" />}
          <o.icon size={16} className={cn('relative', mode === o.id && 'text-accent')} />
          <span className="relative">{o.short}</span>
        </button>
      ))}
    </div>
  );
}
