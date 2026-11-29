import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AGENTS, type AgentId, type AgentStatus } from '@/agents/registry';
import type { RunState } from '@/agent/types';
import { useAgentName, useAgents } from '@/store/agents';
import { openAskAgent } from '@/store/ask';
import { useUI } from '@/store/ui';
import { TypeText } from '@/components/ai/TypeText';
import { cn } from '@/lib/cn';
import { AgentBot } from './AgentBot';

/** Hover card: name, role, tools, what it did on this run, Ask {name}. */
export function AgentHoverCard({ id, did, children, align = 'center' }: { id: AgentId; did?: string; children: React.ReactNode; align?: 'center' | 'left' }) {
  const [open, setOpen] = useState(false);
  const name = useAgentName(id);
  const mode = useUI((s) => s.mode);
  const stats = useAgents((s) => s.stats[id]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const a = AGENTS[id];
  const show = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(true), 180);
  };
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 120);
  };
  return (
    <span className="relative inline-flex" onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.14 }}
            className={cn('absolute top-full z-50 mt-2 w-72 rounded-xl border border-line bg-surface p-4 text-left shadow-pop', align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0')}
          >
            <div className="flex items-center gap-3">
              <AgentBot id={id} preset="console" as="mascot" size={40} placement="hovercard" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink">{name}</div>
                <div className="mono truncate text-xs text-ink3">{a.title}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink2">{mode === 'scientist' ? a.role : a.plainRole}</p>
            <div className="mt-2 text-xs text-ink3">{did ?? (stats?.fills ? `${stats.fills} fields filled · ${(stats.confSum / stats.fills).toFixed(2)} avg confidence` : 'No work on this run yet')}</div>
            <button onClick={() => openAskAgent(id)} className="btn btn-sm btn-secondary mt-3 w-full">
              Ask {name}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

function CrewMember({ id, status, scope, index, celebrate, run }: { id: AgentId; status: AgentStatus; scope: string; index: number; celebrate: boolean; run: RunState }) {
  const name = useAgentName(id);
  const done = status === 'done';
  const upcoming = status === 'queued' || status === 'idle';
  const f = run.fills[id];
  const did = f ? `Filled ${f.n} field${f.n === 1 ? '' : 's'} · ${(f.conf / f.n).toFixed(2)} avg confidence` : done ? 'Finished its part of this run' : upcoming ? 'Up next on this run' : undefined;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: upcoming && !celebrate ? 0.6 : 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.03 }}
      className="flex w-16 flex-col items-center"
    >
      <AgentHoverCard id={id} did={did}>
        <span className="relative flex flex-col items-center">
          <AgentBot id={id} as="tile" size={32} placement={`crew-${scope}`} status={celebrate ? 'working' : status} anchor={`${scope}:${id}`} />
          {done && !celebrate && (
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-pass text-white ring-2 ring-surface">
              <Check size={10} strokeWidth={3} />
            </span>
          )}
        </span>
      </AgentHoverCard>
      <span className="sr-only">{name}</span>
    </motion.div>
  );
}

/** Who's on this run: compact bots in plan order. Active hops, finished ✓, upcoming sleeps. */
export function CrewStrip({ run, className }: { run: RunState; className?: string }) {
  const [celebrate, setCelebrate] = useState(false);
  const prev = useRef(run.status);
  useEffect(() => {
    // end of run: one simultaneous hop; seeds make it ripple, not sync
    if (prev.current !== 'done' && run.status === 'done' && !run.skipped && run.crew.length > 1) {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 900);
      prev.current = run.status;
      return () => clearTimeout(t);
    }
    prev.current = run.status;
  }, [run.status, run.skipped, run.crew.length]);

  const latestJoin = [...run.lines].reverse().find((l) => l.kind === 'JOIN');
  const joining = latestJoin && run.status === 'running' && run.lines.length - run.lines.indexOf(latestJoin) <= 2;
  const latestName = latestJoin?.agent ? AGENTS[latestJoin.agent].name : '';

  return (
    <div className={cn('flex flex-wrap items-end gap-x-0 gap-y-3', className)} aria-label="Agents on this run">
      <AnimatePresence initial={false}>
        {run.crew.map((id, i) => (
          <CrewMember key={id} id={id} index={i} scope={run.id} status={run.crewStatus[id] ?? 'queued'} celebrate={celebrate} run={run} />
        ))}
      </AnimatePresence>
      {joining && latestJoin && (
        <span className="mb-4 ml-2 min-w-0 truncate text-xs text-ink2">
          <b className="font-semibold text-ink">{latestName}:</b> <TypeText inline text={latestJoin.text} id={`join:${latestJoin.id}`} />
        </span>
      )}
    </div>
  );
}

/** A row of element tiles (projects list, monitors): who is on it, without repeating faces. Agents in `animate` ping. */
export function CrewStack({ ids, animate = [], max = 4, size = 24, scope }: { ids: AgentId[]; animate?: AgentId[]; max?: number; size?: number; scope: string }) {
  const shown = ids.slice(0, max);
  const extra = ids.length - shown.length;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${ids.length} agents`}>
      {shown.map((id) => (
        <AgentBot key={id} id={id} as="tile" placement={`stack-${scope}`} size={size} status={animate.includes(id) ? 'working' : 'idle'} />
      ))}
      {extra > 0 && (
        <span className="mono grid h-6 min-w-6 place-items-center rounded-md px-1 text-xs text-ink3 shadow-[inset_0_0_0_1px_var(--line)]" style={{ height: Math.max(20, size), minWidth: Math.max(20, size) }}>
          +{extra}
        </span>
      )}
    </span>
  );
}
