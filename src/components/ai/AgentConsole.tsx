import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, FastForward, Pause, Play, Square, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTasks } from '@/store/tasks';
import { useProjects } from '@/store/project';
import { useUI } from '@/store/ui';
import { agent } from '@/agent/engine';
import type { RunState, TraceLine } from '@/agent/types';
import { BRAND } from '@/data/copy';
import { elapsed, stamp } from '@/lib/format';
import { cn } from '@/lib/cn';
import { EASE } from '@/lib/motion';
import { renderInline, TypeText } from './TypeText';
import { AgentBot } from '@/components/agents/AgentBot';
import { HumanAvatar } from '@/components/agents/AgentTag';
import { CrewStrip } from '@/components/agents/CrewStrip';
import { AGENTS, type AgentId, type AgentStatus } from '@/agents/registry';
import { useAgentName } from '@/store/agents';

/** Ghost buttons in the terminal: they follow its ink (light terminal in light theme, dark in dark). */
const TERM_BTN = 'btn btn-sm btn-ghost';
const TERM_BTN_DANGER = 'btn btn-sm btn-ghost !text-[color:var(--term-err)]';

/** The terminal follows the app theme, so nested components keep the normal tokens. */
const TERM_VARS = {} as CSSProperties;

/** The active agent's status inside this run, from the run's own state. */
function headStatus(run: RunState): AgentStatus {
  if (run.status === 'done') return 'done';
  if (run.status === 'paused') return 'paused';
  if (run.status === 'failed') return 'failed';
  if (run.status === 'cancelled') return 'idle';
  return run.crewStatus[run.agent] ?? 'working';
}

const STATUS_WORD: Record<RunState['status'], { word: string; cls: string }> = {
  running: { word: 'running', cls: 'term-acc' },
  paused: { word: 'paused', cls: 'term-warn' },
  done: { word: 'done', cls: 'term-ok' },
  failed: { word: 'failed', cls: 'term-err' },
  cancelled: { word: 'cancelled', cls: 'term-dim' },
};

function shortId(id: string) {
  const s = id.replace(/^run[-_]?/, '');
  return s.length > 8 ? s.slice(-8) : s;
}

function confCls(c: number) {
  return c >= 0.8 ? 'term-ok' : c >= 0.6 ? 'term-warn' : 'term-err';
}

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

function TermDots() {
  return (
    <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
      <span className="term-dot" />
      <span className="term-dot" />
      <span className="term-dot" />
    </span>
  );
}

function StatusMark({ status }: { status: RunState['status'] }) {
  const s = STATUS_WORD[status];
  return (
    <span className="flex items-center gap-2">
      {status === 'running' ? <span className="signal-dot" aria-hidden="true" /> : <span aria-hidden="true" className={cn(s.cls)}>●</span>}
      <span className={s.cls}>{s.word}</span>
    </span>
  );
}

export function AgentConsole({ runId, idleLabel = 'Waiting for your input', className, autoCollapse = true }: { runId?: string; idleLabel?: string; className?: string; autoCollapse?: boolean }) {
  const run = useTasks((s) => (runId ? s.runs[runId] : undefined));
  const nav = useNavigate();
  const deleteProject = useProjects((s) => s.deleteProject);
  const resetDraft = useProjects((s) => s.resetDraft);
  const showReasoning = useUI((s) => s.showReasoning);
  const activeName = useAgentName(run?.agent ?? 'conductor');
  const setUI = useUI((s) => s.set);
  const [collapsed, setCollapsed] = useState(false);
  const active = run?.status === 'running' || run?.status === 'paused';
  const now = useNow(active);

  useEffect(() => {
    if (autoCollapse && run?.status === 'done') {
      const t = setTimeout(() => setCollapsed(true), 1400);
      return () => clearTimeout(t);
    }
    if (active) setCollapsed(false);
  }, [run?.status, active, autoCollapse]);

  if (!run)
    return (
      <div className={cn('term', className)}>
        <div className="term-head">
          <TermDots />
          <span className="ml-1 truncate">helix@lab:~/runs</span>
          <span className="term-dim ml-auto">idle</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <span data-agent-origin>
            <AgentBot id="conductor" as="tile" size={24} placement="console-idle" status="waiting" />
          </span>
          <span className="term-acc">{BRAND.agentName}</span>
          <span className="term-dim min-w-0 truncate">› {idleLabel}</span>
          <span className="term-cursor" aria-hidden="true" />
        </div>
      </div>
    );

  const time = elapsed((run.endedAt ?? now) - run.startedAt);
  const stepIdx = run.plan.findIndex((p) => p.status === 'running');
  const doneCount = run.plan.filter((p) => p.status === 'done' || p.status === 'warn').length;
  const stepNo = stepIdx >= 0 ? stepIdx + 1 : doneCount;
  const pct = Math.round(run.progress * 100);

  if (collapsed)
    return (
      <motion.button layout onClick={() => setCollapsed(false)} aria-label={`Expand ${run.title}`} className={cn('term flex w-full items-center gap-3 px-3 py-2 text-left', className)}>
        <TermDots />
        <span data-agent-origin>
          <AgentBot id={run.agent} as="tile" size={20} placement={`console-${run.id}`} status={headStatus(run)} />
        </span>
        <span className="truncate text-[color:var(--term-ink)]">{run.title}</span>
        <span className="term-dim hidden min-w-0 truncate sm:inline">— {run.summary ?? run.label}</span>
        <span className="ml-auto flex shrink-0 items-center gap-3">
          <StatusMark status={run.status} />
          <span className="term-dim tabular-nums">{time}</span>
          <ChevronDown size={14} className="term-dim" />
        </span>
      </motion.button>
    );

  return (
    <motion.div layout className={cn('term', className)} style={TERM_VARS} transition={{ duration: 0.26, ease: EASE }}>
      {/* header bar */}
      <div className="term-head">
        <TermDots />
        <span className="ml-1 min-w-0 truncate">
          helix@lab:<span className="term-acc">~/runs/{shortId(run.id)}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-4">
          <StatusMark status={run.status} />
          {run.plan.length > 0 && (
            <span className="term-dim hidden tabular-nums sm:inline">
              step <span className="text-[color:var(--term-ink)]">{Math.max(1, stepNo)}</span>/{run.plan.length}
            </span>
          )}
          <span className="tabular-nums text-[color:var(--term-dim)]">{time}</span>
          <button onClick={() => setCollapsed(true)} className={cn(TERM_BTN, 'btn-icon -mr-2')} title="Collapse" aria-label="Collapse console">
            <ChevronDown className="rotate-180" />
          </button>
        </span>
      </div>
      {run.status === 'running' ? <div className="scan-bar" /> : <div className="h-[2px]" />}

      {/* active agent + current label */}
      <div className="relative border-b border-[color:var(--term-line)] px-4 py-3">
        <div className="flex items-center gap-3">
          <span data-agent-origin>
            <AgentSwap id={run.agent}>
              <AgentBot id={run.agent} as="tile" size={32} placement={`console-${run.id}`} status={headStatus(run)} anchor={`${run.id}:head:${run.agent}`} />
            </AgentSwap>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="term-acc">{activeName}</span>
              <span className="term-dim">· {AGENTS[run.agent].title}</span>
              <span className="term-dim">· {BRAND.model}</span>
            </div>
            <div className="truncate text-[color:var(--term-ink)]">
              {run.status === 'done' ? (
                <span className="term-ok term-glow">✓ {run.summary ?? 'Done'}</span>
              ) : run.status === 'failed' ? (
                <span className="term-err">✗ failed · {run.label}</span>
              ) : (
                <span>
                  <span className="term-dim">› </span>
                  <TypeText key={run.label} inline text={run.label} id={`${run.id}-${run.label}`} />
                </span>
              )}
            </div>
          </div>
          <span className="tabular-nums text-[color:var(--term-dim)]">{String(pct).padStart(3, ' ')}%</span>
        </div>
        <div className="mt-3 h-[2px] overflow-hidden rounded-full bg-[color:var(--term-line)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Run progress">
          <div className={cn('h-full transition-[width] duration-300', run.status === 'failed' ? 'bg-fail' : run.status === 'done' ? 'bg-pass' : 'bg-accent')} style={{ width: `${pct}%` }} />
        </div>
        {run.crew.length > 1 && <CrewStrip run={run} className="mt-3" />}
      </div>

      <div className="grid md:grid-cols-[minmax(220px,0.8fr)_2fr]">
        <Plan run={run} />
        <Trace run={run} showReasoning={showReasoning} />
      </div>

      {/* footer: counters + controls */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[color:var(--term-line)] bg-[color:var(--term-head)] px-3 py-1.5 text-xs">
        <span className="term-dim">
          src <span className="text-[color:var(--term-ink)]">{run.counters.sources}</span>
        </span>
        <span className="term-dim">
          fields <span className="text-[color:var(--term-ink)]">{run.counters.fields}</span>
        </span>
        <span className="term-dim">
          conf <span className={run.counters.fields ? confCls(run.counters.confidence) : 'text-[color:var(--term-ink)]'}>{run.counters.fields ? run.counters.confidence.toFixed(2) : '—'}</span>
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <label className="mr-2 flex cursor-pointer items-center gap-1.5 text-[color:var(--term-dim)] hover:text-[color:var(--term-ink)]">
            <input type="checkbox" className="accent-[var(--accent)]" checked={showReasoning} onChange={(e) => setUI({ showReasoning: e.target.checked })} />
            --reasoning
          </label>
          {active && (
            <>
              {run.status === 'paused' ? (
                <button className={TERM_BTN} onClick={() => agent.resume(run.id)}>
                  <Play /> Resume
                </button>
              ) : (
                <button className={TERM_BTN} onClick={() => agent.pause(run.id)}>
                  <Pause /> Pause
                </button>
              )}
              <button className={TERM_BTN} onClick={() => agent.skip(run.id)}>
                <FastForward /> Skip animation
              </button>
              <span className="mx-1 h-4 w-px bg-[color:var(--term-line)]" aria-hidden="true" />
              <button className={TERM_BTN_DANGER} onClick={() => agent.cancel(run.id)}>
                <Square /> Stop Process
              </button>
              <button
                className={TERM_BTN_DANGER}
                onClick={() => {
                  agent.cancel(run.id);
                  if (run.projectId) {
                    deleteProject(run.projectId);
                    nav('/projects');
                  } else {
                    resetDraft();
                    nav('/');
                  }
                }}
              >
                <X /> Cancel Project
              </button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const PLAN_MARK = {
  done: { box: '[x]', cls: 'term-ok' },
  running: { box: '[>]', cls: 'term-acc term-glow' },
  warn: { box: '[!]', cls: 'term-warn' },
  pending: { box: '[ ]', cls: 'term-dim' },
} as const;

function Plan({ run }: { run: RunState }) {
  return (
    <div className="border-b border-[color:var(--term-line)] px-4 py-3 md:border-b-0 md:border-r">
      <div className="term-dim mb-1.5"># plan</div>
      <ol className="space-y-0.5" aria-label="Plan">
        {run.plan.length === 0 && (
          <li className="term-dim">
            [ ] planning…<span className="term-cursor" aria-hidden="true" />
          </li>
        )}
        {run.plan.map((p, i) => {
          const m = PLAN_MARK[p.status];
          return (
            <motion.li key={i} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-start gap-2">
              <span className={cn('shrink-0 whitespace-pre', m.cls)} aria-label={p.status}>
                {m.box}
              </span>
              <span className={cn('min-w-0', p.status === 'pending' ? 'term-dim' : p.status === 'running' ? 'text-[color:var(--term-ink)]' : 'text-[color:var(--term-dim)]')}>{p.text}</span>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

/** When the active agent changes, the head tile scales out and the next one scales in (150 ms). */
function AgentSwap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={id} className="inline-flex" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.15 }}>
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/** Element tile + name, the signature on every trace line. */
function Who({ id, scope, working }: { id: AgentId; scope: string; working?: boolean }) {
  const name = useAgentName(id);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 align-top">
      <AgentBot id={id} as="tile" size={20} placement={`trace-${scope}`} status={working ? 'working' : 'idle'} />
      <span className="term-acc truncate">{name}</span>
    </span>
  );
}

function AgentRef({ id }: { id: AgentId }) {
  const name = useAgentName(id);
  return <span className="term-acc">{name}</span>;
}

const BOLD = 'text-[color:var(--term-ink)] font-medium';
const TOOL_RE = /^tool\.([\w.-]+)\(([\s\S]*?)\)(?: → ([\s\S]*))?$/;
const FILL_RE = /^Set \*\*([\s\S]+?)\*\* = ([\s\S]*) \(confidence ([\d.]+)\)$/;

function lineGlyph(l: TraceLine): { g: string; cls: string } {
  switch (l.kind) {
    case 'TOOL':
      return { g: '$', cls: 'term-acc' };
    case 'FILL':
      return { g: '+', cls: 'term-ok' };
    case 'CHECK':
      return l.ok === false ? { g: '✗', cls: 'term-err' } : { g: '✓', cls: 'term-ok' };
    case 'DONE':
      return { g: '✓', cls: 'term-ok term-glow' };
    case 'ASK':
      return { g: '!', cls: 'term-warn' };
    case 'HANDOFF':
      return { g: '⇢', cls: 'term-acc' };
    case 'JOIN':
      return { g: '@', cls: 'term-acc' };
    case 'USER':
      return { g: '>', cls: 'text-[color:var(--term-ink)]' };
    case 'THINK':
    default:
      return { g: '›', cls: 'term-dim' };
  }
}

function LineBody({ l }: { l: TraceLine }): ReactNode {
  if (l.kind === 'TOOL') {
    const m = TOOL_RE.exec(l.text);
    if (m)
      return (
        <>
          <span className="text-[color:var(--term-ink)]">{m[1]}</span>
          <span className="term-dim">(</span>
          <span className="text-[color:var(--term-dim)]">{m[2]}</span>
          <span className="term-dim">)</span>
          {m[3] !== undefined && <span className="term-dim"> → {m[3]}</span>}
          {l.pending && <span className="term-dim motion-safe:animate-pulse"> …</span>}
        </>
      );
  }
  if (l.kind === 'FILL') {
    const m = FILL_RE.exec(l.text);
    if (m) {
      const c = parseFloat(m[3]);
      return (
        <>
          <span className="term-dim">fill </span>
          <span className="text-[color:var(--term-ink)]">{m[1]}</span>
          <span className="term-dim"> = </span>
          <span className="term-ok">{m[2]}</span>
          <span className={cn('ml-2', confCls(c))} title="confidence">
            {m[3]}
          </span>
        </>
      );
    }
  }
  if (l.kind === 'HANDOFF' && l.agent && l.to)
    return (
      <>
        <span className="term-dim">handoff </span>
        <AgentRef id={l.agent} />
        <span className="term-dim"> → </span>
        <AgentRef id={l.to} />
        <span className="term-dim"> “{l.text}”</span>
      </>
    );
  if (l.kind === 'JOIN')
    return (
      <>
        <span className="term-dim">joined · </span>
        <span className="text-[color:var(--term-dim)]">“{l.text}”</span>
      </>
    );
  const tone =
    l.kind === 'THINK'
      ? 'term-dim'
      : l.kind === 'CHECK' && l.ok === false
        ? 'term-err'
        : l.kind === 'CHECK'
          ? 'term-ok'
          : l.kind === 'ASK'
            ? 'term-warn'
            : l.kind === 'DONE'
              ? 'term-ok'
              : 'text-[color:var(--term-ink)]';
  return <span className={tone}>{renderInline(l.text, undefined, BOLD)}</span>;
}

function Trace({ run, showReasoning }: { run: RunState; showReasoning: boolean }) {
  const user = useUI((s) => s.userName);
  const ref = useRef<HTMLDivElement>(null);
  const lines = showReasoning ? run.lines : run.lines.filter((l) => l.kind !== 'THINK');
  const running = run.status === 'running';
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length, run.lines]);
  return (
    <div ref={ref} role="log" aria-label="Agent trace" aria-live="polite" className="scroll-thin max-h-[260px] min-h-[160px] overflow-auto px-3 py-3">
      <AnimatePresence initial={false}>
        {lines.map((l, i) => {
          const g = lineGlyph(l);
          const last = i === lines.length - 1;
          return (
            <motion.div key={l.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }} className="flex items-start gap-2 rounded-sm px-1 hover:bg-[color:var(--term-head)]">
              <span className="term-dim w-7 shrink-0 select-none text-right tabular-nums opacity-60">{String(i + 1).padStart(3, '0')}</span>
              <span className="term-dim hidden w-[62px] shrink-0 tabular-nums lg:inline">{stamp(l.at)}</span>
              <span className={cn('w-3 shrink-0 text-center', g.cls)} aria-hidden="true">
                {g.g}
              </span>
              <span className="flex w-[118px] shrink-0 overflow-hidden">
                {l.agent ? (
                  <Who id={l.agent} scope={run.id} working={l.pending} />
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <HumanAvatar name={user} size={20} /> <span className="text-[color:var(--term-ink)]">you</span>
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1 break-words">
                <LineBody l={l} />
                {last && running && <span className="term-cursor" aria-hidden="true" />}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {lines.length === 0 && (
        <div className="flex items-center gap-2 px-1">
          <span className="term-dim w-7 text-right opacity-60">001</span>
          <span className="term-acc">$</span>
          {running && <span className="term-cursor" aria-hidden="true" />}
        </div>
      )}
    </div>
  );
}
