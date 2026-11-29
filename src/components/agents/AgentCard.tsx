import { MessageSquare } from 'lucide-react';
import { AGENTS, type AgentId, type AgentStatus } from '@/agents/registry';
import { useAgentStatus } from '@/agents/useAgentStatus';
import { useAgentName, useAgents } from '@/store/agents';
import { openAskAgent } from '@/store/ask';
import { useIsScientist } from '@/store/ui';
import { Chip, type ChipTone } from '@/components/ui/Pill';
import { AgentBot } from './AgentBot';

export function relTime(at?: number) {
  if (!at) return 'never';
  const m = (Date.now() - at) / 60000;
  if (m < 1) return 'just now';
  if (m < 60) return `${Math.round(m)} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
}

export const AGENT_STATUS_CHIP: Record<AgentStatus, { tone: ChipTone; label: string; dot?: 'pulse' | true }> = {
  idle: { tone: 'neutral', label: 'Idle' },
  working: { tone: 'accent', label: 'Working', dot: 'pulse' },
  waiting: { tone: 'info', label: 'Waiting for you', dot: true },
  queued: { tone: 'pending', label: 'Queued' },
  done: { tone: 'pass', label: 'Done', dot: true },
  failed: { tone: 'fail', label: 'Failed', dot: true },
  paused: { tone: 'pending', label: 'Paused' },
  'low-confidence': { tone: 'borderline', label: 'Low confidence', dot: true },
};

export function AgentStatusChip({ status }: { status: AgentStatus }) {
  const c = AGENT_STATUS_CHIP[status];
  return (
    <Chip tone={c.tone} dot={c.dot}>
      {c.label}
    </Chip>
  );
}

/** Agents page card. Scientist view adds tools and run stats; Non-scientist view keeps the plain job description. */
export function AgentCard({ id, onOpen }: { id: AgentId; onOpen?: () => void }) {
  const a = AGENTS[id];
  const name = useAgentName(id);
  const sci = useIsScientist();
  const stats = useAgents((s) => s.stats[id]);
  const status = useAgentStatus(id);
  const avg = stats?.fills ? (stats.confSum / stats.fills).toFixed(2) : '—';
  return (
    <article className="card group flex flex-col p-5 transition-[border-color,box-shadow] hover:border-line2">
      <button onClick={onOpen} className="flex items-start gap-4 rounded-lg text-left outline-none focus-visible:shadow-glow" aria-label={`Open ${name}`}>
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${a.color} 9%, var(--surface))` }}>
          <AgentBot id={id} preset="console" size={52} placement="agents-page" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-md font-medium text-ink">{name}</h3>
            <AgentStatusChip status={status} />
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-sm text-ink3">
            <span className="mono text-xs">{a.title}</span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-ink2">{sci ? a.role : a.plainRole}</p>
        </div>
      </button>
      {sci && (
        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-surface2 px-3 py-2.5">
          {[
            ['Runs', stats?.runs ?? 0],
            ['Fields', stats?.fills ?? 0],
            ['Avg conf.', avg],
          ].map(([k, v]) => (
            <div key={k as string} className="min-w-0">
              <dt className="eyebrow">{k}</dt>
              <dd className="mono mt-0.5 truncate text-sm text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
        <span className="min-w-0 truncate text-xs text-ink3" title={`${a.fullName} — ${a.known}`}>
          After {a.fullName}
        </span>
        <button onClick={() => openAskAgent(id)} className="btn btn-sm btn-secondary">
          <MessageSquare /> Ask
        </button>
      </div>
    </article>
  );
}
