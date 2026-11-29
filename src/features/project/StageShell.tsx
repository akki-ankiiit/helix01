import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, MessageSquare } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { StageId, StageStatus } from '@/types';
import { StagePill, Tag } from '@/components/ui/Pill';
import type { OrbState } from '@/components/ai/HelixOrb';
import { AgentBot } from '@/components/agents/AgentBot';
import { AGENTS, STAGE_OWNER, type AgentStatus } from '@/agents/registry';
import { useAgentName } from '@/store/agents';
import { ProgressBar } from '@/components/ui/primitives';
import { useStageRun } from '@/agent/useAgentRun';
import { T } from '@/lib/useModeText';
import { elapsed } from '@/lib/format';
import { cn } from '@/lib/cn';
import { EASE } from '@/lib/motion';
import { CommentsThread } from './Comments';

export const STAGE_ORB: Record<StageId, OrbState> = {
  literature: 'searching',
  pathways: 'weaving',
  trials: 'shaping',
  results: 'listening',
  analysis: 'solving',
  final: 'breathing',
};

export function StageShell({
  n,
  id,
  projectId,
  status,
  note,
  open,
  onToggle,
  children,
  right,
  frozen,
}: {
  n: number;
  id: StageId;
  projectId: string;
  status: StageStatus;
  note?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  right?: ReactNode;
  /** read-only project: bots stay still */
  frozen?: boolean;
}) {
  const run = useStageRun(projectId, id);
  const active = run && (run.status === 'running' || run.status === 'paused');
  // 'running' means the human is up next for these two stages, not the agent
  const special = status === 'running' && !active ? (id === 'results' ? 'Awaiting lab' : id === 'final' ? 'Ready to lock' : undefined) : undefined;
  const orb = active ? run.orb : STAGE_ORB[id];
  const [showComments, setShowComments] = useState(false);
  const owner = STAGE_OWNER[id];
  const ownerName = useAgentName(owner);
  const ownerStatus: AgentStatus =
    status === 'waiting'
      ? 'queued'
      : status === 'failed'
        ? 'failed'
        : status === 'low-confidence'
          ? 'low-confidence'
          : status === 'complete'
            ? 'idle'
            : active
              ? run.status === 'paused'
                ? 'paused'
                : 'working'
              : special
                ? 'waiting'
                : 'working';
  const duration = run ? elapsed((run.endedAt ?? Date.now()) - run.startedAt) : undefined;
  return (
    <section id={id} className="scroll-mt-16">
      <div className={cn('relative flex min-h-[68px] w-full items-center gap-2 py-3 pl-5 pr-3 text-left transition-colors', open ? 'bg-surface' : 'hover:bg-surface2/50')}>
        {open && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-accent" aria-hidden />}
        {/* fixed columns (owner tile · title · status · note) so every stage header lines up */}
        <button onClick={onToggle} className="grid min-w-0 flex-1 grid-cols-[36px_minmax(0,180px)_136px_minmax(0,1fr)] items-center gap-x-4 rounded-lg text-left outline-none focus-visible:shadow-glow">
          <span className="relative inline-flex" title={`${ownerName} · ${AGENTS[owner].title}`} data-bot-anchor={`project:${projectId}:${owner}`}>
            <AgentBot id={owner} as="mascot" size={44} placement={`stage-${projectId}-${id}`} status={ownerStatus} frozen={frozen} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-md font-medium leading-6 text-ink">
              <span className="mono mr-2 text-sm text-ink3">{String(n).padStart(2, '0')}</span>
              <T k={`stage.${id}` as const} />
            </span>
            <span className="truncate text-xs text-ink3">
              {AGENTS[owner].title}
            </span>
          </span>
          <span className="flex">{special ? <Tag tone={id === 'results' ? 'info' : 'accent'}>{special}</Tag> : <StagePill status={status} orb={orb} />}</span>
          <span className="min-w-0 truncate text-sm text-ink2" title={note}>{note}</span>
        </button>
        {right}
        {duration && <span className="mono hidden text-xs text-ink3 md:inline">{duration}</span>}
        <button onClick={() => setShowComments((s) => !s)} className={cn('btn btn-icon btn-sm', showComments ? 'bg-accent-soft text-accent' : 'btn-ghost')} title="Comments" aria-label="Comments" aria-pressed={showComments}>
          <MessageSquare />
        </button>
        <button onClick={onToggle} className="btn btn-icon btn-sm btn-ghost" aria-label={open ? 'Collapse stage' : 'Expand stage'}>
          <ChevronDown className={cn('transition-transform duration-200', open && 'rotate-180')} />
        </button>
      </div>
      {status === 'running' && <ProgressBar value={run?.progress ?? 0.1} className="rounded-none" />}
      {showComments && (
        <div className="border-t border-line bg-surface2/50 px-5 py-4">
          <CommentsThread projectId={projectId} target={`stage:${id}`} />
        </div>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.26, ease: EASE }}>
            <div className="border-t border-line p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
