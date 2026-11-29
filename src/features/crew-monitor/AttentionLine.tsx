import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AgentBot } from '@/components/agents/AgentBot';
import { cn } from '@/lib/cn';
import { FloatingPanel } from './FloatingPanel';
import { shortDue, type AttentionItem, type PendingTest } from './selectors';


/** "2 · Need you · Approve, check fields" → popover of items with the agent's micro bot and a jump link. */
export function NeedYouLine({ items, highlight }: { items: AttentionItem[]; highlight?: boolean }) {
  const nav = useNavigate();
  if (!items.length) return null;
  const kinds = [...new Set(items.map((i) => i.text.split(' ')[0]))].join(', ');
  return (
    <FloatingPanel
      label="Needs you"
      trigger={(open) => (
        <button className={cn('flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors', (open || highlight) ? 'bg-accent-soft' : 'hover:bg-surface2')} title={`${items.length} need you: ${kinds}`}>
          <span className="mono grid h-5 min-w-5 place-items-center rounded-md bg-accent px-1 text-xs font-medium text-on-accent">{items.length}</span>
          <span className="flex-1 font-medium text-ink">Needs you</span>
          <ChevronRight size={16} className="text-ink3" />
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="eyebrow mb-2">Waiting on you</div>
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.id}>
                <button onClick={() => (close(), nav(i.href))} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface2">
                  <AgentBot id={i.agent} as="tile" size={24} placement="needyou" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{i.text}</span>
                    <span className="block truncate text-xs text-ink3">{i.project}</span>
                  </span>
                  <ChevronRight size={16} className="text-ink3" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </FloatingPanel>
  );
}

/** "3 · Awaiting lab · due 14 Oct" with Franklin asleep; overdue turns the pill red. */
export function AwaitingLabLine({ tests }: { tests: PendingTest[] }) {
  const nav = useNavigate();
  if (!tests.length) return null;
  const overdue = tests.filter((t) => t.daysLeft < 0).length;
  return (
    <FloatingPanel
      label="Awaiting lab"
      width={320}
      trigger={(open) => (
        <button className={cn('flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors', open ? 'bg-surface2' : 'hover:bg-surface2')} title={`${tests.length} aged tests awaiting the lab, earliest due ${shortDue(tests[0].dueDate)}`}>
          <span className={cn('mono grid h-5 min-w-5 place-items-center rounded-md px-1 text-xs font-medium', overdue ? 'bg-fail text-white' : 'bg-[var(--borderline-soft)] text-borderline')}>{tests.length}</span>
          <span className="shrink-0 font-medium text-ink">{overdue ? `${overdue} overdue` : 'Awaiting lab'}</span>
          <span className="mono min-w-0 flex-1 truncate whitespace-nowrap text-right text-xs text-ink3">{shortDue(tests[0].dueDate)}</span>
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="mb-3 flex items-center gap-2.5 text-sm font-medium text-ink">
            <AgentBot id="lab" as="mascot" size={32} placement="awaiting-lab-pop" status="queued" /> Franklin is waiting for the lab
          </div>
          <ul className="scroll-thin max-h-72 space-y-1 overflow-auto">
            {tests.map((t) => (
              <li key={t.id}>
                <button onClick={() => (close(), nav(t.href))} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface2">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{t.property}</span>
                    <span className="block truncate text-xs text-ink3">
                      {t.project} · {t.trials.join(', ')}
                    </span>
                  </span>
                  <span className={cn('mono text-right text-xs', t.daysLeft < 0 ? 'font-medium text-fail' : t.daysLeft <= 2 ? 'text-borderline' : 'text-ink2')}>
                    {shortDue(t.dueDate)}
                    <span className="block text-xs">{t.daysLeft < 0 ? `${-t.daysLeft} d overdue` : t.daysLeft === 0 ? 'today' : `in ${t.daysLeft} d`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </FloatingPanel>
  );
}
