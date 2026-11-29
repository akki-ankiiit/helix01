import type { AgentStatus } from '@/agents/registry';
import { cn } from '@/lib/cn';

/**
 * Element tile: the agent as a periodic-table square. Used wherever a face would be too small to read
 * (crew stacks, signatures, filled-by marks), so the mascot itself is only shown once per context.
 */
export function ElementTile({ symbol, number, color, size = 22, status, className, title }: { symbol: string; number?: number; color: string; size?: number; status?: AgentStatus; className?: string; title?: string }) {
  const s = Math.max(20, size);
  const showNumber = s >= 44 && number !== undefined;
  const working = status === 'working';
  return (
    <span
      title={title}
      className={cn('element-tile relative inline-grid shrink-0 place-items-center font-mono font-semibold leading-none', working && 'is-working', className)}
      style={{
        width: s,
        height: s,
        borderRadius: Math.round(s * 0.28),
        fontSize: Math.round(s * (showNumber ? 0.36 : 0.46)),
        color: `color-mix(in srgb, ${color} 78%, var(--text))`,
        background: `color-mix(in srgb, ${color} 14%, var(--surface))`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 34%, transparent)`,
        ['--tile' as string]: color,
      }}
    >
      {showNumber && (
        <span className="absolute left-[14%] top-[10%] font-medium opacity-70" style={{ fontSize: Math.round(s * 0.2) }}>
          {number}
        </span>
      )}
      <span className={showNumber ? 'translate-y-[8%]' : undefined}>{symbol}</span>
      {status === 'failed' && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-fail ring-2 ring-surface" />}
      {status === 'low-confidence' && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-borderline ring-2 ring-surface" />}
      {status === 'waiting' && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent ring-2 ring-surface" />}
    </span>
  );
}
