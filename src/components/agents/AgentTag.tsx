import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { AGENTS, type AgentId, type AgentStatus } from '@/agents/registry';
import { useAgentName } from '@/store/agents';
import { useUI } from '@/store/ui';
import { cn } from '@/lib/cn';
import { AgentBot } from './AgentBot';

/** Inline signature: `[micro bot] Curie · Reader`. Used in log lines, field chips, comments and citations. */
export function AgentTag({
  id,
  placement,
  status,
  title = true,
  prefix,
  done,
  iconOnly,
  size = 18,
  className,
}: {
  id: AgentId;
  placement: string;
  status?: AgentStatus;
  /** show "· Reader" after the name */
  title?: boolean;
  /** e.g. "Filled by" */
  prefix?: ReactNode;
  done?: boolean;
  /** show only the agent's mascot; the name stays in the tooltip and aria-label */
  iconOnly?: boolean;
  size?: number;
  className?: string;
}) {
  const name = useAgentName(id);
  const mode = useUI((s) => s.mode);
  const a = AGENTS[id];
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 align-middle text-xs leading-5', className)} title={iconOnly ? `${prefix ? `${prefix} ` : ''}${name} · ${a.title}` : mode === 'scientist' ? a.role : a.plainRole}>
      <AgentBot id={id} as="mascot" placement={placement} status={status ?? 'idle'} size={Math.max(28, size)} />
      {iconOnly ? (
        <span className="sr-only">
          {prefix} {name}
        </span>
      ) : (
        <span className="truncate">
          {prefix && <span className="text-ink3">{prefix}</span>}
          <span className="sr-only">{name}</span>
          {title && <span className="text-ink3">{a.title}</span>}
        </span>
      )}
      {done && <Check size={14} strokeWidth={2.4} className="shrink-0 text-pass" />}
    </span>
  );
}

/** Humans get round initials avatars; agents always get bots. */
export function HumanAvatar({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      title={name}
      className={cn('inline-grid shrink-0 place-items-center rounded-full bg-surface2 font-medium text-ink2 ring-1 ring-line', className)}
      style={{ width: Math.max(20, size), height: Math.max(20, size), fontSize: Math.max(10, Math.round(Math.max(20, size) * 0.4)) }}
    >
      {initials}
    </span>
  );
}
