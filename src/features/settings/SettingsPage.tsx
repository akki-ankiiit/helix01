import type { ReactNode } from 'react';
import { BadgeCheck, Check, FlaskConical, ShieldCheck, TestTube } from 'lucide-react';
import { useUI, type DemoSpeed } from '@/store/ui';
import { useProjects } from '@/store/project';
import { STANDARD_FAMILIES } from '@/data/standards';
import { Tabs, Toggle } from '@/components/ui/primitives';
import { FilterChip } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { switchMode, VIEW_OPTIONS } from '@/components/shell/ModeSwitch';
import { AgentBot } from '@/components/agents/AgentBot';
import { cn } from '@/lib/cn';
import type { Role, StandardFamily } from '@/types';

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="eyebrow mb-3 px-1">{title}</h2>
      <div className="card divide-y divide-line">{children}</div>
    </section>
  );
}

function Row({ title, sub, children, stack }: { title: string; sub?: string; children: ReactNode; stack?: boolean }) {
  return (
    <div className={cn('flex gap-4 px-5 py-4', stack ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between')}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink">{title}</div>
        {sub && <div className="mt-0.5 text-sm text-ink3">{sub}</div>}
      </div>
      <div className={cn('min-w-0', !stack && 'sm:shrink-0')}>{children}</div>
    </div>
  );
}

/** Selectable card: selection = accent border + filled check, nothing else changes. */
function Choice({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'relative rounded-xl border bg-surface text-left outline-none transition-[border-color,box-shadow] focus-visible:shadow-glow',
        selected ? 'border-accent shadow-[0_0_0_1px_var(--accent)]' : 'border-line hover:border-line2',
        className,
      )}
    >
      {children}
      <span className={cn('absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full transition-colors', selected ? 'bg-accent text-on-accent' : 'border border-line2')}>
        {selected && <Check size={14} strokeWidth={3} />}
      </span>
    </button>
  );
}

const ROLES: { id: Role; label: string; icon: typeof FlaskConical }[] = [
  { id: 'chemist', label: 'Chemist', icon: FlaskConical },
  { id: 'technician', label: 'Technician', icon: TestTube },
  { id: 'reviewer', label: 'Reviewer', icon: BadgeCheck },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

function ThemePreview({ dark }: { dark?: boolean }) {
  const bg = dark ? '#07060d' : '#f6f6fa';
  const sf = dark ? '#0e0c18' : '#ffffff';
  const ln = dark ? '#201c33' : '#e6e4ef';
  const tx = dark ? '#2d2846' : '#e6e4ef';
  return (
    <svg viewBox="0 0 160 90" className="block h-auto w-full rounded-t-[11px]" aria-hidden>
      <rect width="160" height="90" fill={bg} />
      <rect width="40" height="90" fill={sf} />
      <rect x="40" width="0.8" height="90" fill={ln} />
      <rect x="8" y="10" width="10" height="10" rx="3" fill={dark ? '#aa97ff' : '#6d4aff'} />
      {[30, 40, 50, 60].map((y, i) => (
        <rect key={y} x="8" y={y} width={i === 0 ? 24 : 20} height="4" rx="2" fill={i === 0 ? (dark ? '#aa97ff' : '#6d4aff') : tx} opacity={i === 0 ? 0.6 : 1} />
      ))}
      <rect x="50" y="12" width="60" height="6" rx="3" fill={tx} />
      <rect x="50" y="28" width="100" height="52" rx="6" fill={sf} stroke={ln} />
      <rect x="58" y="38" width="40" height="4" rx="2" fill={tx} />
      <rect x="58" y="48" width="70" height="4" rx="2" fill={tx} />
      <rect x="58" y="62" width="26" height="9" rx="3" fill={dark ? '#aa97ff' : '#6d4aff'} />
    </svg>
  );
}

export function SettingsPage() {
  const ui = useUI();
  const resetAll = useProjects((s) => s.resetAll);
  const toggleStd = (s: StandardFamily) => ui.set({ standards: ui.standards.includes(s) ? ui.standards.filter((x) => x !== s) : [...ui.standards, s] });
  return (
    <div className="mx-auto max-w-[880px]">
      <h1 className="h1 mb-6">Settings</h1>
      <div className="space-y-8">
        <Group id="profile" title="Profile">
          <Row title="Role" stack>
            <div role="radiogroup" aria-label="Role" className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {ROLES.map((r) => (
                <Choice key={r.id} selected={ui.role === r.id} onClick={() => ui.set({ role: r.id })} className="flex h-20 flex-col justify-between p-3.5">
                  <r.icon size={20} className={ui.role === r.id ? 'text-accent' : 'text-ink3'} />
                  <span className="text-sm font-medium text-ink">{r.label}</span>
                </Choice>
              ))}
            </div>
          </Row>
          <Row title="View" stack>
            <div role="radiogroup" aria-label="View" className="grid gap-3 sm:grid-cols-2">
              {VIEW_OPTIONS.map((o) => (
                <Choice key={o.id} selected={ui.mode === o.id} onClick={() => switchMode(o.id)} className="flex items-start gap-3 p-4 pr-10">
                  <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', ui.mode === o.id ? 'bg-accent-soft text-accent' : 'bg-surface2 text-ink3')}>
                    <o.icon size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">{o.label}</span>
                    <span className="mt-0.5 block text-sm text-ink3">{o.hint}</span>
                  </span>
                </Choice>
              ))}
            </div>
          </Row>
        </Group>

        <Group id="appearance" title="Appearance">
          <Row title="Theme" stack>
            <div role="radiogroup" aria-label="Theme" className="grid max-w-md grid-cols-2 gap-3">
              {(['light', 'dark'] as const).map((t) => (
                <Choice key={t} selected={ui.theme === t} onClick={() => ui.setTheme(t)} className="overflow-hidden">
                  <ThemePreview dark={t === 'dark'} />
                  <span className="block border-t border-line px-3 py-2.5 text-sm font-medium capitalize text-ink">{t}</span>
                </Choice>
              ))}
            </div>
          </Row>
          <Row title="Agent motion">
            <div className="flex items-center gap-3">
              <AgentBot id="conductor" as="mascot" size={36} placement={`settings-${ui.botMotion}`} status={ui.botMotion === 'lively' ? 'working' : 'idle'} />
              <Tabs
                value={ui.botMotion}
                onChange={(v) => ui.set({ botMotion: v })}
                items={[
                  { id: 'lively', label: 'Lively' },
                  { id: 'calm', label: 'Calm' },
                  { id: 'still', label: 'Still' },
                ]}
              />
            </div>
          </Row>
        </Group>

        <Group id="research" title="Research">
          <Row title="Standards">
            <div className="flex gap-2">
              {STANDARD_FAMILIES.map((s) => (
                <FilterChip key={s.id} pressed={ui.standards.includes(s.id)} onClick={() => toggleStd(s.id)} className="mono">
                  {s.id}
                </FilterChip>
              ))}
            </div>
          </Row>
          <Row title="Non-scientist view receives">
            <Tabs
              value={ui.nonScientistOutput}
              onChange={(v) => ui.set({ nonScientistOutput: v })}
              items={[
                { id: 'spec', label: 'Spec + brief' },
                { id: 'full', label: 'Full workflow' },
              ]}
            />
          </Row>
          <Row title="Use past formulations" sub="Adds internal formulations to Evidence">
            <Toggle checked={ui.usePastFormulations} onChange={(v) => ui.set({ usePastFormulations: v })} />
          </Row>
          <Row title="Autopilot" sub="Helix fills and advances each intake step">
            <Toggle checked={ui.autopilot} onChange={(v) => ui.set({ autopilot: v })} />
          </Row>
        </Group>

        <Group id="workspace" title="Demo workspace">
          <Row title="Agent speed">
            <Tabs
              value={String(ui.speed) as '0.5' | '1' | '2' | 'instant'}
              onChange={(v) => ui.set({ speed: (v === 'instant' ? 'instant' : Number(v)) as DemoSpeed })}
              items={[
                { id: '0.5', label: '0.5×' },
                { id: '1', label: '1×' },
                { id: '2', label: '2×' },
                { id: 'instant', label: 'Instant' },
              ]}
            />
          </Row>
          <Row title="Reset">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => ui.set({ modeRemembered: false })}>
                Forget view
              </Button>
              <Button variant="danger" size="sm" onClick={resetAll}>
                Reset projects
              </Button>
            </div>
          </Row>
        </Group>
      </div>
    </div>
  );
}
