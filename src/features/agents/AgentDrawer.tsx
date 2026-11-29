import type { ReactNode } from 'react';
import { AGENTS, type AgentId } from '@/agents/registry';
import { useAgents, type Personality } from '@/store/agents';
import { useUI, useIsScientist } from '@/store/ui';
import { AgentBot } from '@/components/agents/AgentBot';
import { AgentStatusChip, relTime } from '@/components/agents/AgentCard';
import { ElementTile } from '@/components/agents/Mascot';
import { Drawer, Tabs } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { useAgentStatus } from '@/agents/useAgentStatus';
import { openAskAgent } from '@/store/ask';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-5 first:border-0 first:pt-0">
      <h3 className="eyebrow mb-3">{title}</h3>
      {children}
    </section>
  );
}

const STATES = ['idle', 'working', 'waiting', 'done', 'low-confidence', 'failed', 'queued'] as const;

/** Agent detail: who it is, what it does, what it did, and two UI-only preferences. */
export function AgentDrawer({ id, onClose }: { id: AgentId | null; onClose: () => void }) {
  const custom = useAgents((s) => (id ? s.custom[id] : undefined));
  const stats = useAgents((s) => (id ? s.stats[id] : undefined));
  const setCustom = useAgents((s) => s.setCustom);
  const globalMotion = useUI((s) => s.botMotion);
  const sci = useIsScientist();
  const status = useAgentStatus(id ?? 'conductor');
  if (!id)
    return (
      <Drawer open={false} onClose={onClose} title="">
        {null}
      </Drawer>
    );
  const a = AGENTS[id];
  const set = (p: Parameters<typeof setCustom>[1]) => setCustom(id, p);
  const name = custom?.name || a.name;
  const color = custom?.color ?? a.color;
  const avg = stats?.fills ? (stats.confSum / stats.fills).toFixed(2) : '—';

  return (
    <Drawer open={!!id} onClose={onClose} title={name} width={520}>
      <div className="mb-6 flex items-center gap-5">
        <span className="grid h-28 w-28 shrink-0 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 10%, var(--surface))` }}>
          <AgentBot id={id} preset="hero" size={88} placement="agent-drawer" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <ElementTile symbol={a.symbol} number={a.number} color={color} size={36} />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-ink">{a.fullName}</div>
              <div className="truncate text-xs text-ink3">{a.known}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="mono text-xs text-ink2">{a.title}</span>
            <AgentStatusChip status={status} />
          </div>
        </div>
      </div>

      <p className="mb-5 text-base text-ink2">{sci ? a.role : a.plainRole}</p>
      <Button size="md" variant="primary" className="mb-6 w-full" onClick={() => (openAskAgent(id), onClose())}>
        Ask {name}
      </Button>

      <Section title="Moods">
        <div className="grid grid-cols-7 gap-1">
          {STATES.map((s) => (
            <div key={s} className="flex flex-col items-center gap-1">
              <AgentBot id={id} preset="console" as="mascot" size={40} status={s} placement={`mood-${s}`} frozen />
              <span className="w-full truncate text-center text-xs text-ink3">{s === 'low-confidence' ? 'unsure' : s}</span>
            </div>
          ))}
        </div>
      </Section>

      {sci && (
        <Section title="Tools">
          <div className="flex flex-wrap gap-1.5">
            {a.tools.map((t) => (
              <span key={t} className="chip mono bg-surface2 text-ink2 shadow-[inset_0_0_0_1px_var(--line)]">
                {t}
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section title="Works on">
        <ul className="space-y-1.5 text-sm text-ink2">
          {a.worksOn.map((w) => (
            <li key={w} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full" style={{ background: color }} />
              {w}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={sci ? `Recent actions · avg confidence ${avg}` : 'Recent actions'}>
        <ul className="space-y-1.5 text-sm text-ink2">
          {(stats?.recent ?? []).slice(0, 8).map((r, i) => (
            <li key={i} className="flex gap-3">
              <span className="mono w-20 shrink-0 text-xs leading-5 text-ink3">{relTime(r.at)}</span>
              <span className="min-w-0 truncate">{r.text}</span>
            </li>
          ))}
          {!stats?.recent.length && <li className="text-ink3">Nothing yet this session.</li>}
        </ul>
      </Section>

      <Section title="Preferences">
        <div className="grid gap-4">
          <label className="grid grid-cols-[96px_1fr] items-center gap-3">
            <span className="label">Name</span>
            <input className="input" value={custom?.name ?? ''} placeholder={a.name} onChange={(e) => set({ name: e.target.value || undefined })} />
          </label>
          <div className="grid grid-cols-[96px_1fr] items-center gap-3">
            <span className="label">Colour</span>
            <div className="flex items-center gap-2">
              <input type="color" aria-label="Colour" value={color} onChange={(e) => set({ color: e.target.value })} className="h-9 w-12 cursor-pointer rounded-md border border-line bg-surface p-1" />
              {custom?.color && (
                <Button size="sm" variant="ghost" onClick={() => set({ color: undefined })}>
                  Reset
                </Button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-[96px_1fr] items-center gap-3">
            <span className="label">Motion</span>
            <Tabs<Personality | 'default'>
              value={custom?.personality ?? 'default'}
              onChange={(v) => set({ personality: v === 'default' ? undefined : v })}
              items={[
                { id: 'default', label: `Default (${globalMotion})` },
                { id: 'lively', label: 'Lively' },
                { id: 'calm', label: 'Calm' },
                { id: 'still', label: 'Still' },
              ]}
            />
          </div>
        </div>
        {custom && (
          <div className="mt-5 flex justify-end">
            <Button size="sm" variant="secondary" onClick={() => setCustom(id, null)}>
              Reset {a.name}
            </Button>
          </div>
        )}
      </Section>
    </Drawer>
  );
}
