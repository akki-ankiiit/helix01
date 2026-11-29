import { Check, Pencil, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import type { AgentId } from '@/agents/registry';
import { AgentBot } from '@/components/agents/AgentBot';
import { Button } from '@/components/ui/Button';
import { Chip, StatusPill } from '@/components/ui/Pill';

export interface DiffItem {
  label: string;
  from: string;
  to: string;
}

/** Agent-proposed change: old → new with Accept / Reject / Edit. */
export function DiffPreview({
  title,
  items,
  state = 'open',
  onAccept,
  onReject,
  onEdit,
  className,
  agent = 'conductor',
}: {
  /** the agent proposing the change signs the card */
  agent?: AgentId;
  title?: string;
  items: DiffItem[];
  state?: 'open' | 'accepted' | 'rejected';
  onAccept?: () => void;
  onReject?: () => void;
  onEdit?: () => void;
  className?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('rounded-xl border border-line bg-surface', className)}>
      {title && (
        <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-sm font-medium">
          <AgentBot id={agent} as="tile" size={24} placement={`diff-${title}`} status={state === 'open' ? 'working' : 'idle'} />
          <span>{title}</span>
          {state !== 'open' && <span className="ml-auto">{state === 'accepted' ? <StatusPill status="pass" label="Accepted" /> : <Chip tone="pending">Rejected</Chip>}</span>}
        </div>
      )}
      <div className="divide-y divide-line">
        {items.map((it, i) => (
          <div key={i} className="mono flex items-center gap-2 px-4 py-2 text-xs">
            <span className="w-40 shrink-0 truncate font-sans text-ink2">{it.label}</span>
            <span className="rounded bg-[var(--fail-soft)] px-1 text-fail line-through">{it.from}</span>
            <span className="text-ink3">→</span>
            <span className="rounded bg-[var(--pass-soft)] px-1 font-medium text-pass">{it.to}</span>
          </div>
        ))}
      </div>
      {state === 'open' && (onAccept || onReject || onEdit) && (
        <div className="flex gap-2 border-t border-line px-4 py-2">
          {onAccept && (
            <Button variant="primary" size="sm" onClick={onAccept}>
              <Check size={16} /> Accept
            </Button>
          )}
          {onReject && (
            <Button variant="secondary" size="sm" onClick={onReject}>
              <X size={16} /> Reject
            </Button>
          )}
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Pencil size={16} /> Edit
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}
