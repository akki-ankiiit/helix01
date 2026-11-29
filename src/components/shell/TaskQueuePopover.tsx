import { ListChecks, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { useTasks, useRunningCount } from '@/store/tasks';
import { useProjects } from '@/store/project';
import { agent } from '@/agent/engine';
import { HelixOrb } from '@/components/ai/HelixOrb';
import { AgentBot } from '@/components/agents/AgentBot';
import { cn } from '@/lib/cn';
import type { AgentId, AgentStatus } from '@/agents/registry';
import { agentName } from '@/store/agents';
import { Popover } from '@/components/ui/primitives';
import type { RunState } from '@/agent/types';

/** A run's owner as seen from the queue: the agent working now, or the lead once it's over. */
export function runOwner(r: RunState): { id: AgentId; status: AgentStatus } {
  const id = (r.status === 'running' || r.status === 'paused' ? r.agent : r.lead) ?? 'conductor';
  const status: AgentStatus = r.status === 'running' ? 'working' : r.status === 'paused' ? 'paused' : r.status === 'failed' ? 'failed' : r.status === 'done' ? 'idle' : 'idle';
  return { id, status };
}

function shortRunId(id: string) {
  const s = id.replace(/^run[-_]?/, '');
  return s.length > 6 ? s.slice(-6) : s;
}

/** Thin instrument gauge: accent fill on a hairline track. */
export function RunGauge({ r, className }: { r: RunState; className?: string }) {
  const pct = Math.round(r.progress * 100);
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${r.title} progress`}>
        <div className={cn('h-full rounded-full transition-[width] duration-300', r.status === 'done' ? 'bg-pass' : r.status === 'failed' ? 'bg-fail' : r.status === 'cancelled' ? 'bg-ink3' : 'bg-accent')} style={{ width: `${pct}%` }} />
      </div>
      <span className="mono w-10 shrink-0 text-right text-xs tabular-nums text-ink2">{pct}%</span>
    </div>
  );
}

export function TaskRow({ r, projectName }: { r: RunState; projectName?: string }) {
  const active = r.status === 'running' || r.status === 'paused';
  const o = runOwner(r);
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="relative inline-flex shrink-0">
        <AgentBot id={o.id} as="tile" size={24} placement={`queue-${r.id}`} status={o.status} />
        {r.status === 'running' && <span className="signal-dot absolute -right-1 -top-1" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="mono shrink-0 text-xs text-ink3">#{shortRunId(r.id)}</span>
          <span className="truncate text-sm font-medium text-ink">{r.title}</span>
        </div>
        <div className="mono truncate text-xs text-ink3">
          {agentName(o.id).toLowerCase()} · {(projectName ?? 'intake').toLowerCase()}
          {r.stage ? `/${r.stage}` : ''}
          {!active && <span className={cn('ml-1', r.status === 'failed' ? 'text-fail' : r.status === 'done' ? 'text-pass' : '')}>· {r.status}</span>}
          {r.status === 'paused' && <span className="ml-1 text-borderline">· paused</span>}
        </div>
        <RunGauge r={r} className="mt-1.5" />
      </div>
      {active && (
        <button title="Cancel" aria-label="Cancel job" onClick={() => agent.cancel(r.id)} className="btn btn-sm btn-ghost btn-icon hover:text-fail">
          <X />
        </button>
      )}
    </div>
  );
}

export function TaskQueuePopover() {
  const running = useRunningCount();
  const runs = useTasks(useShallow((s) => s.order.slice(0, 8).map((id) => s.runs[id])));
  const projects = useProjects((s) => s.projects);
  return (
    <Popover
      align="right"
      width={360}
      trigger={() => (
        <button className="btn btn-md btn-secondary" title="Task queue" aria-label="Task queue">
          {running > 0 ? <HelixOrb state="working" size={20} /> : <ListChecks size={16} />}
          <span className="hidden 2xl:inline">Task queue</span>
          {running > 0 && <span className="mono rounded-full bg-accent px-1.5 text-xs font-medium text-on-accent">{running}</span>}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="eyebrow">Task queue</span>
            <Link to="/tasks" onClick={close} className="text-sm text-accent">
              Open all
            </Link>
          </div>
          {runs.length === 0 && <div className="py-6 text-center text-sm text-ink3">No jobs yet.</div>}
          <div className="divide-y divide-line">
            {runs.map((r) => (
              <TaskRow key={r.id} r={r} projectName={projects.find((p) => p.id === r.projectId)?.name} />
            ))}
          </div>
        </div>
      )}
    </Popover>
  );
}
