import type { RunState } from '@/agent/types';
import { Chip, type ChipTone } from '@/components/ui/Pill';
import { AgentBot } from '@/components/agents/AgentBot';
import { useAgentName } from '@/store/agents';

const STATUS: Record<RunState['status'], { label: string; tone: ChipTone }> = {
  running: { label: 'Running', tone: 'accent' },
  paused: { label: 'Paused', tone: 'borderline' },
  done: { label: 'Finished', tone: 'pass' },
  failed: { label: 'Failed', tone: 'fail' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

/**
 * Slim harness bar for the project's current agent job. Shows only what the run record states: agent, label, status.
 * Counts and ETAs are omitted: the job engine does not report real totals, so nothing is estimated here.
 */
export function ResearchStatusStrip({ run }: { run?: RunState }) {
  const name = useAgentName(run?.agent ?? 'conductor');
  if (!run) return null;
  const active = run.status === 'running' || run.status === 'paused';
  const s = STATUS[run.status];
  return (
    <div role="status" aria-live="polite" className="term rounded-xl">
      <div className="flex items-center gap-3 px-3 py-2">
        {run.status === 'running' ? <span className="signal-dot shrink-0" aria-hidden="true" /> : <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--line-2)]" aria-hidden="true" />}
        <AgentBot id={run.agent} as="tile" size={24} placement="status-strip" status={active ? 'working' : 'idle'} />
        <span className="term-acc shrink-0">{name}</span>
        <span className="term-dim shrink-0">›</span>
        <span className="min-w-0 flex-1 truncate text-[color:var(--term-ink)]">{run.label}</span>
        <Chip tone={s.tone} dot={run.status === 'running' ? 'pulse' : true}>
          {s.label}
        </Chip>
      </div>
      {active && <div className={run.status === 'running' ? 'scan-bar' : 'h-[2px] bg-[color:var(--term-line)]'} />}
    </div>
  );
}
