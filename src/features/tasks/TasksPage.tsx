import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { Check, X } from 'lucide-react';
import { useTasks } from '@/store/tasks';
import { useProjects } from '@/store/project';
import { SectionTitle, Tabs } from '@/components/ui/primitives';
import { StateFrame } from '@/components/ui/StateFrame';
import { agent } from '@/agent/engine';
import { AgentBot } from '@/components/agents/AgentBot';
import { Chip } from '@/components/ui/Pill';
import { runOwner, RunGauge } from '@/components/shell/TaskQueuePopover';
import { agentName } from '@/store/agents';

function shortId(id: string) {
  const s = id.replace(/^run[-_]?/, '');
  return s.length > 6 ? s.slice(-6) : s;
}

export function TasksPage() {
  const [tab, setTab] = useState<'running' | 'completed' | 'failed'>('running');
  const runs = useTasks(useShallow((s) => s.order.map((id) => s.runs[id])));
  const projects = useProjects((s) => s.projects);
  const list = runs.filter((r) => (tab === 'running' ? r.status === 'running' || r.status === 'paused' : tab === 'completed' ? r.status === 'done' : r.status === 'failed' || r.status === 'cancelled'));
  
  return (
    <div className="space-y-6">
      <SectionTitle
        title="Task Queue"
        right={
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'running', label: `Running (${runs.filter((r) => r.status === 'running' || r.status === 'paused').length})` },
              { id: 'completed', label: `Completed (${runs.filter((r) => r.status === 'done').length})` },
              { id: 'failed', label: `Failed (${runs.filter((r) => r.status === 'failed' || r.status === 'cancelled').length})` },
            ]}
          />
        }
      />
      
      {list.length === 0 ? (
        <StateFrame state="empty" message={tab === 'running' ? 'Nothing running right now.' : 'No jobs here yet.'} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="mono hidden grid-cols-[88px_minmax(0,1fr)_120px_180px_96px] items-center gap-4 border-b border-line bg-surface2/40 px-4 py-2 text-xs uppercase tracking-wider text-ink3 md:grid">
            <span>id</span>
            <span>job</span>
            <span>status</span>
            <span>progress</span>
            <span className="sr-only">actions</span>
          </div>
          <div className="divide-y divide-line">
            {list.map((r) => {
              const active = r.status === 'running' || r.status === 'paused';
              const projectName = projects.find((p) => p.id === r.projectId)?.name;
              const owner = runOwner(r);
              return (
                <div key={r.id} className="grid grid-cols-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface2/30 md:grid-cols-[88px_minmax(0,1fr)_120px_180px_96px] md:gap-4">
                  <span className="mono hidden truncate text-xs text-ink3 md:inline">#{shortId(r.id)}</span>

                  <div className="flex min-w-0 items-center gap-3">
                    <span className="relative inline-flex shrink-0">
                      <AgentBot id={owner.id} as="tile" size={28} placement={`tasks-${r.id}`} status={owner.status} />
                      {r.status === 'running' && <span className="signal-dot absolute -right-1 -top-1" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink">{r.title}</div>
                      <div className="mono truncate text-xs text-ink3">
                        {agentName(owner.id).toLowerCase()} · {(projectName ?? 'intake').toLowerCase()}
                        {r.stage ? `/${r.stage}` : ''}
                      </div>
                    </div>
                  </div>

                  <div>
                    {r.status === 'running' ? (
                      <Chip tone="accent" dot="pulse">Running</Chip>
                    ) : r.status === 'paused' ? (
                      <Chip tone="borderline" dot>Paused</Chip>
                    ) : r.status === 'done' ? (
                      <Chip tone="pass" icon={<Check strokeWidth={2.4} />}>Completed</Chip>
                    ) : r.status === 'failed' ? (
                      <Chip tone="fail" icon={<X strokeWidth={2.4} />}>Failed</Chip>
                    ) : (
                      <Chip tone="neutral">Cancelled</Chip>
                    )}
                  </div>

                  <RunGauge r={r} />

                  <div className="flex justify-end">
                    {active && (
                      <button onClick={() => agent.cancel(r.id)} aria-label={`Cancel ${r.title}`} className="btn btn-sm btn-ghost hover:text-fail">
                        Cancel
                      </button>
                    )}
                    {r.projectId && !active && (
                      <Link to={`/projects/${r.projectId}${r.stage ? `#${r.stage}` : ''}`} className="btn btn-sm btn-secondary">
                        Review
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
