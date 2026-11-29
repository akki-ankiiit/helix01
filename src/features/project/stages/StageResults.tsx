import { Camera, Clipboard, Clock, FlaskRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Project, Result } from '@/types';
import { PROP } from '@/data/properties';
import { SCENARIO } from '@/data/scenarios';
import { useProjects } from '@/store/project';
import { AgentConsole } from '@/components/ai/AgentConsole';
import { Button } from '@/components/ui/Button';
import { Drawer, Modal } from '@/components/ui/primitives';
import { StatusPill } from '@/components/ui/Pill';
import { StateFrame } from '@/components/ui/StateFrame';
import { useStageRun } from '@/agent/useAgentRun';
import { startAnalysis, startResults } from '@/agent/controller';
import { statusFor } from '@/lib/status';
import { daysUntil, shortDate, targetText } from '@/lib/format';
import { useMode } from '@/lib/useModeText';
import { cn } from '@/lib/cn';
import { AgentBadge } from '@/components/agents/AgentBadge';
import { ProjectGraphs } from '@/features/graphs/ProjectGraphs';
import { useGraphs, useGraphsRuntime } from '@/features/graphs/store';
import { useUI } from '@/store/ui';

/** Results grid ↔ Graphs: hovering/selecting trial columns drives the plot, and plot selections highlight columns. */
function useResultsSync(projectId: string) {
  const key = `${projectId}:project`;
  const active = useUI((s) => s.graphsDataset) === 'project';
  const selection = useGraphs((s) => s.views[key]?.selection);
  const hovered = useGraphsRuntime((s) => s.hovered);
  const patch = useGraphs((s) => s.patch);
  const selected = new Set(active ? (selection ?? []) : []);
  const first = active ? selection?.[0] : undefined;
  useEffect(() => {
    if (first) document.querySelector(`[data-trial-col="${first}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [first]);
  return {
    selected,
    hovered: active ? hovered : undefined,
    hover: (id?: string) => active && useGraphsRuntime.getState().set({ hovered: id }),
    toggle: (id: string) => active && patch(key, (v) => ({ selection: v.selection.includes(id) ? v.selection.filter((x) => x !== id) : [...v.selection, id] })),
  };
}

const STATUS_TITLE: Record<string, string> = { pass: 'Meets target', borderline: 'Near target', fail: 'Does not meet target', pending: 'Pending' };

const FAILURE_MODES = ['Adhesive (tile interface)', 'Cohesive in adhesive', 'Cohesive in substrate', 'Tile failure'];

export function ResultCell({ r, onOpen }: { r?: Result; onOpen?: () => void }) {
  if (!r) return <span className="text-ink3">—</span>;
  if (r.status === 'pending')
    return (
      <button onClick={onOpen} title={r.dueDate ? `Due ${shortDate(r.dueDate)}` : 'Results pending'} className="ml-auto flex h-7 items-center justify-end gap-1.5 rounded-md px-2 text-ink3 hover:bg-surface2 hover:text-ink">
        <span className="h-1.5 w-1.5 rounded-full border border-current" aria-hidden />
        <span className="mono text-sm">—</span>
      </button>
    );
  return (
    <button onClick={onOpen} className="ml-auto flex h-7 items-center justify-end gap-2 rounded-md px-2 hover:bg-surface2" title={STATUS_TITLE[r.status]}>
      <span className="mono text-sm text-ink">{r.mean.toFixed(2)}</span>
      <span className={cn('h-2 w-2 rounded-full', r.status === 'pass' ? 'bg-pass' : r.status === 'borderline' ? 'bg-borderline' : 'bg-fail')} aria-label={STATUS_TITLE[r.status]} />
    </button>
  );
}

export function StageResults({ p }: { p: Project }) {
  const graphsSync = useResultsSync(p.id);
  const s = SCENARIO[p.scenarioId];
  const mode = useMode();
  const run = useStageRun(p.id, 'results');
  const update = useProjects((st) => st.update);
  const [open, setOpen] = useState<{ t: string; prop: string } | null>(null);
  const [paste, setPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const status = p.stages.results;
  const trials = p.trials;
  const pending = p.results.filter((r) => r.status === 'pending');
  const dueChips = [...new Map(pending.filter((r) => r.dueDate).map((r) => [r.propertyId, r])).values()];

  if (!trials.length) return <StateFrame state="empty" message="Results appear here once trials are designed and the lab starts testing." agent="lab" />;

  const cur = open ? p.results.find((r) => r.trialId === open.t && r.propertyId === open.prop) : undefined;
  const sync = graphsSync;
  const target = open ? p.targets.find((t) => t.propertyId === open.prop) : undefined;
  const setResult = (patch: Partial<Result>) =>
    update(p.id, (x) => ({
      ...x,
      results: x.results.map((r) => {
        if (r.trialId !== open!.t || r.propertyId !== open!.prop) return r;
        const n = { ...r, ...patch };
        if (patch.readings) {
          const vals = patch.readings.filter((v) => Number.isFinite(v));
          n.mean = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100 : NaN;
          n.status = target && vals.length ? statusFor(n.mean, target.operator, target.value) : 'pending';
        }
        return n;
      }),
    }));

  return (
    <div className="space-y-4">
      {run && (run.status === 'running' || run.status === 'paused') && <AgentConsole runId={run.id} />}
      <div className="flex flex-wrap items-center gap-2">
        {status === 'running' && run?.status !== 'running' && pending.length > 0 && (
          <span className="flex items-center gap-3 text-sm text-ink2">
            <AgentBadge id="lab" preset="console" size={40} placement={`results-${p.id}`} status="waiting" /> Waiting for the lab
          </span>
        )}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setPaste(true)} disabled={!pending.length}>
            <Clipboard /> Paste from Excel
          </Button>
          <Button size="sm" variant="primary" onClick={() => startResults(p.id, 'sample')} disabled={!pending.length}>
            <FlaskRound /> Load demo results
          </Button>
          {!pending.length && p.stages.analysis !== 'running' && (
            <Button size="sm" variant="secondary" onClick={() => startAnalysis(p.id)}>
              Re-run analysis
            </Button>
          )}
        </div>
      </div>

      {dueChips.length > 0 && (
        <div className="rounded-xl border border-line p-4">
          <div className="eyebrow mb-3">Test schedule</div>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {dueChips.map((r) => {
              const days = daysUntil(r.dueDate!);
              return (
                <li key={r.propertyId} className="flex items-center justify-between gap-3 rounded-lg bg-surface2 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-ink">{mode === 'scientist' ? PROP[r.propertyId]?.name.replace('Tensile adhesion — ', 'Adhesion, ') : PROP[r.propertyId]?.plainName}</span>
                  <span className={cn('mono shrink-0 text-xs', days < 0 ? 'text-fail' : days <= 2 ? 'text-borderline' : 'text-ink3')}>{shortDate(r.dueDate!)} · {days < 0 ? `${-days}d late` : `${days}d`}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="scroll-thin overflow-auto rounded-xl border border-line">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th min-w-[200px]">Property</th>
              {mode === 'scientist' && <th className="th">Target</th>}
              {trials.map((t) => (
                <th
                  key={t.id}
                  data-trial-col={t.id}
                  className={cn('th min-w-[84px] cursor-pointer text-right transition-colors', sync.selected.has(t.id) && 'bg-accent-soft text-accent', sync.hovered === t.id && 'outline outline-1 -outline-offset-1 outline-accent')}
                  onMouseEnter={() => sync.hover(t.id)}
                  onMouseLeave={() => sync.hover(undefined)}
                  onClick={() => sync.toggle(t.id)}
                  title="Click to select this trial in Graphs (when Graphs shows this project's data)"
                >
                  {t.id}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.measured.map((pid) => {
              const t = p.targets.find((x) => x.propertyId === pid);
              return (
                <tr key={pid}>
                  <td className="td">
                    {mode === 'scientist' ? PROP[pid]?.name : PROP[pid]?.plainName} {mode === 'scientist' && <span className="mono text-xs text-ink3">{PROP[pid]?.unit}</span>}
                  </td>
                  {mode === 'scientist' && <td className="td mono whitespace-nowrap text-sm text-ink2">{t ? targetText(t) : '—'}</td>}
                  {trials.map((tr) => {
                    const r = p.results.find((x) => x.trialId === tr.id && x.propertyId === pid);
                    return (
                      <td key={tr.id} className="td px-2 py-1.5 text-right">
                        <ResultCell r={r} onOpen={() => setOpen({ t: tr.id, prop: pid })} />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ProjectGraphs p={p} placement="results" />

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? `${open.t} · ${PROP[open.prop]?.name}` : ''} width={460}>
        {cur && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-ink2">Target</span>
              <b className="mono">{target ? targetText(target) : '—'}</b>
              <span className="text-ink3">{PROP[open!.prop]?.unit}</span>
              <span className="ml-auto">{cur.status !== 'pending' && <StatusPill status={cur.status} />}</span>
            </div>
            <div>
              <div className="label mb-2">Specimen readings</div>
              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <input
                    key={i}
                    type="number"
                    step="0.01"
                    className="input mono text-right"
                    value={Number.isFinite(cur.readings[i]) ? cur.readings[i] : ''}
                    onChange={(e) => {
                      const rd = [...cur.readings];
                      while (rd.length < 5) rd.push(NaN);
                      rd[i] = e.target.value === '' ? NaN : Number(e.target.value);
                      setResult({ readings: rd, testDate: cur.testDate ?? new Date().toISOString().slice(0, 10) });
                    }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-ink2">Mean</span>
                <span className="mono text-lg font-medium">{Number.isFinite(cur.mean) ? cur.mean.toFixed(2) : '—'}</span>
              </div>
            </div>
            <label className="block">
              <span className="label">Failure mode</span>
              <select className="input mt-1" value={cur.failureMode ?? ''} onChange={(e) => setResult({ failureMode: e.target.value })}>
                <option value="">—</option>
                {FAILURE_MODES.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Test date</span>
              <input type="date" className="input mono mt-1" value={cur.testDate ?? ''} onChange={(e) => setResult({ testDate: e.target.value })} />
            </label>
            {cur.dueDate && cur.status === 'pending' && (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-line2 px-3 py-2 text-sm text-ink2">
                <Clock size={14} /> Aged test due {shortDate(cur.dueDate)} ({daysUntil(cur.dueDate)} days)
              </div>
            )}
            <div>
              <div className="label mb-1">Photos</div>
              <div className="flex gap-2">
                {(cur.photos ?? []).map((ph) => (
                  <img key={ph} src={ph} className="h-16 w-16 rounded-md border border-line object-cover" />
                ))}
                <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-md border border-dashed border-line text-ink3 hover:text-ink">
                  <Camera size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setResult({ photos: [...(cur.photos ?? []), URL.createObjectURL(f)] });
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={paste} onClose={() => setPaste(false)} title="Paste from Excel">
        <div className="space-y-3">
          <p className="text-sm text-ink2">Rows = properties, columns = trials.</p>
          <textarea className="input mono h-40 text-sm" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={'1.12\t1.28\t1.34\t1.41\n0.92\t1.04\t1.08\t1.12\n…'} />
          <div className="flex justify-between">
            <button className="btn btn-ghost btn-sm" onClick={() => setPasteText(s.measured.map((pid) => p.trials.map((t) => (s.resultMeans?.[pid]?.[t.id] ?? 1).toFixed(2)).join('\t')).join('\n'))}>
              Fill with sample block
            </button>
            <Button
              variant="primary"
              onClick={() => {
                const n = (pasteText.match(/-?\d+(\.\d+)?/g) ?? []).length;
                setPaste(false);
                startResults(p.id, 'paste', n || undefined);
              }}
            >
              Parse with Helix
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
