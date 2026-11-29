import { motion } from 'framer-motion';
import { Check, EyeOff, ExternalLink, FileUp, Pin, PinOff, Undo2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import type { Project, Source } from '@/types';
import { SCENARIO } from '@/data/scenarios';
import { useProjects } from '@/store/project';
import { AgentConsole } from '@/components/ai/AgentConsole';
import { Chip } from '@/components/ui/Pill';
import { useIsScientist } from '@/store/ui';
import { SourceTypeTag } from '@/components/ai/CitationChip';
import { Drawer } from '@/components/ui/primitives';
import { Button } from '@/components/ui/Button';
import { StateFrame } from '@/components/ui/StateFrame';
import { useStageRun } from '@/agent/useAgentRun';
import { LIT_STEPS, uploadSourceScript } from '@/agent/scripts/stages';
import { runAgent } from '@/agent/engine';
import { startLiterature } from '@/agent/controller';
import { seeded } from '@/lib/motion';
import { cn } from '@/lib/cn';
import { materialColor } from '@/lib/palette';

function Tracker({ p }: { p: Project }) {
  const run = useStageRun(p.id, 'literature');
  const plan = run?.plan.length ? run.plan : LIT_STEPS.map((text) => ({ text, status: p.stages.literature === 'complete' ? ('done' as const) : ('pending' as const) }));
  return (
    <ol className="no-scrollbar flex items-center overflow-x-auto">
      {plan.map((s, i) => (
        <li key={s.text} className="flex flex-1 items-center last:flex-none">
          <Chip tone={s.status === 'done' ? 'pass' : s.status === 'running' ? 'accent' : 'pending'} dot={s.status === 'running' ? 'pulse' : undefined} icon={s.status === 'done' ? <Check strokeWidth={2.6} /> : undefined}>
            {s.status === 'pending' && <span className="mono mr-1 text-ink3">{i + 1}</span>}
            {s.text}
          </Chip>
          {i < plan.length - 1 && <span className={cn('mx-2 h-px min-w-3 flex-1', s.status === 'done' ? 'bg-pass/40' : 'bg-line')} />}
        </li>
      ))}
    </ol>
  );
}

/** Clusters as a grid of small dishes: real HTML labels (never scaled), dots settle in as clustering finishes. */
function ClusterChart({ sources, clusters, clustered }: { sources: Source[]; clusters: string[]; clustered: boolean }) {
  const pts = useMemo(() => {
    const r = seeded(7);
    return sources.map((s) => ({ s, a: r() * Math.PI * 2, d: 6 + r() * 20 }));
  }, [sources]);
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-4">
      {clusters.map((c, ci) => {
        const mine = pts.filter(({ s }) => Math.max(0, clusters.indexOf(s.cluster)) === ci);
        return (
          <div key={c} className="flex min-w-0 flex-col items-center gap-2">
            <svg viewBox="0 0 72 72" width={72} height={72} aria-hidden>
              <circle cx="36" cy="36" r="33" fill="var(--secondary)" stroke="var(--line-2)" strokeOpacity={clustered ? 1 : 0.4} />
              {mine.map(({ s, a, d }, i) => (
                <motion.circle
                  key={s.id}
                  r={s.pinned ? 3.6 : 2.6}
                  fill={s.excluded ? 'var(--text-3)' : materialColor(ci)}
                  fillOpacity={s.excluded ? 0.3 : 0.85}
                  initial={{ cx: 36, cy: 36, opacity: 0 }}
                  animate={{ cx: 36 + Math.cos(a) * (clustered ? d : 26), cy: 36 + Math.sin(a) * (clustered ? d : 26), opacity: 1 }}
                  transition={{ duration: 0.8, delay: i * 0.02, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ))}
            </svg>
            <span className="line-clamp-2 text-center text-xs text-ink2">{c}</span>
            <span className="mono -mt-1 text-xs text-ink3">{mine.length}</span>
          </div>
        );
      })}
    </div>
  );
}

const col = createColumnHelper<Source>();

export function StageLiterature({ p }: { p: Project }) {
  const s = SCENARIO[p.scenarioId];
  const update = useProjects((st) => st.update);
  const run = useStageRun(p.id, 'literature');
  const [open, setOpen] = useState<Source | null>(null);
  const [showExcluded, setShowExcluded] = useState(false);
  const [uploadRun, setUploadRun] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const status = p.stages.literature;
  const sci = useIsScientist();
  const setSource = (id: string, patch: Partial<Source>) => update(p.id, (x) => ({ ...x, sources: x.sources.map((y) => (y.id === id ? { ...y, ...patch } : y)) }));

  const visible = useMemo(() => [...p.sources.filter((x) => !x.excluded)].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.relevance - a.relevance), [p.sources]);
  const excluded = p.sources.filter((x) => x.excluded);
  const counts = (['Paper', 'Patent', 'TDS', 'Supplier sheet', 'Uploaded', 'Internal formulation'] as const).map((t) => [t, p.sources.filter((x) => x.type === t).length] as const).filter(([, n]) => n);

  const columns = useMemo(
    () => [
      col.accessor('type', { header: 'Type', cell: (c) => <SourceTypeTag type={c.getValue()} /> }),
      col.accessor('title', {
        header: 'Title',
        cell: (c) => (
          <div className="flex items-center gap-1.5">
            {c.row.original.pinned && <Pin size={14} className="shrink-0 text-accent" />}
            <span className="line-clamp-2 min-w-[200px]">{c.getValue()}</span>
          </div>
        ),
      }),
      col.accessor('year', { header: 'Year', cell: (c) => <span className="mono text-xs">{c.getValue()}</span> }),
      col.accessor('relevance', {
        header: 'Relevance',
        cell: (c) => (
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-ink2" style={{ width: `${c.getValue() * 100}%` }} />
            </div>
            <span className="mono text-xs text-ink2">{c.getValue().toFixed(2)}</span>
          </div>
        ),
      }),
      col.accessor('finding', { header: 'Key finding', cell: (c) => <span className="line-clamp-2 min-w-[140px] max-w-[220px] text-sm text-ink2">{c.getValue()}</span> }),
      col.accessor('cluster', { header: 'Cluster', cell: (c) => <span className="text-xs text-ink2">{c.getValue()}</span> }),
      col.display({
        id: 'actions',
        header: '',
        cell: (c) => {
          const src = c.row.original;
          return (
            <div className="flex justify-end gap-0.5 text-ink3">
              <button title="Open" onClick={() => setOpen(src)} className="btn btn-ghost btn-icon btn-sm h-7 w-7">
                <ExternalLink size={14} />
              </button>
              <button title={src.pinned ? 'Unpin' : 'Pin'} onClick={() => setSource(src.id, { pinned: !src.pinned })} className="btn btn-ghost btn-icon btn-sm h-7 w-7">
                {src.pinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
              <button title="Exclude" onClick={() => setSource(src.id, { excluded: true, pinned: false })} className="btn btn-ghost btn-icon btn-sm h-7 w-7 hover:text-fail">
                <EyeOff size={14} />
              </button>
            </div>
          );
        },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.id],
  );
  const table = useReactTable({ data: visible, columns, getCoreRowModel: getCoreRowModel() });

  if (status === 'waiting')
    return <StateFrame state="empty" agent="scholar" message="I start reading as soon as the brief is approved." action={<Button variant="primary" size="sm" onClick={() => startLiterature(p.id)}>Run literature now</Button>} />;
  if (status === 'failed')
    return <StateFrame state="failed" agent="scholar" message={p.stageNotes?.literature ?? "I couldn't finish the literature search."} onRetry={() => startLiterature(p.id)} />;

  const query = run?.typed['lit.query'] ?? (status === 'complete' ? s.query : undefined);
  const clustered = status === 'complete' || (run?.plan[4]?.status === 'done') || run?.plan[4]?.status === 'running';

  return (
    <div className="space-y-4">
      <Tracker p={p} />
      {run && (run.status === 'running' || run.status === 'paused') && <AgentConsole runId={run.id} />}
      {sci && query && (
        <div className="rounded-xl border border-line bg-surface2 px-4 py-3">
          <div className="eyebrow mb-1.5">Search strategy</div>
          <span className="mono block text-sm leading-6 text-ink">{query}</span>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        {p.sources.length ? <ClusterChart sources={p.sources} clusters={s.clusters} clustered={!!clustered} /> : <div className="skeleton h-[200px]" />}
        <div className="space-y-2 rounded-xl border border-line p-4">
          <h3 className="eyebrow">Sources</h3>
          <div className="mono text-xl font-medium">{p.sources.length}</div>
          {counts.map(([t, n]) => (
            <div key={t} className="flex min-h-6 items-center justify-between text-sm">
              <SourceTypeTag type={t} />
              <span className="mono">{n}</span>
            </div>
          ))}
          <div className="flex min-h-6 items-center justify-between border-t border-line pt-2 text-sm text-ink2">
            <span>Clusters</span>
            <span className="mono">{s.clusters.length}</span>
          </div>
        </div>
      </div>

      {!sci && (
        <div className="rounded-xl border border-line">
          <div className="eyebrow border-b border-line px-4 py-3">Key findings</div>
          <ul className="divide-y divide-line">
            {visible.slice(0, 5).map((x) => (
              <li key={x.id} className="px-4 py-3 text-sm">
                <div className="text-ink">{x.finding}</div>
                <div className="mt-0.5 text-xs text-ink3">{x.type}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {sci && <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-ink">Sources</span>
        <span className="mono text-xs text-ink3">{visible.length}</span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setShowExcluded(true)}>
            <EyeOff /> Excluded ({excluded.length})
          </Button>
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
            <FileUp /> Upload source
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setUploadRun(runAgent(uploadSourceScript(p, f.name), { projectId: p.id }));
            }}
          />
        </div>
      </div>}
      {uploadRun && <AgentConsole runId={uploadRun} />}

      {sci && <div className="scroll-thin max-h-[420px] overflow-auto rounded-xl border border-line">
        <table className="w-full">
          <thead className="sticky top-0 z-10">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th key={h.id} className="th">
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((r) => (
              <motion.tr layout key={r.id} className={cn('hover:bg-surface2/60', r.original.pinned && 'bg-accent-soft/60')}>
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} className="td max-w-[360px]">
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </motion.tr>
            ))}
            {status === 'running' &&
              Array.from({ length: 3 }, (_, i) => (
                <tr key={`sk${i}`}>
                  <td colSpan={7} className="td">
                    <div className="skeleton h-3" style={{ width: `${80 - i * 15}%` }} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>}

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? <span className="flex items-center gap-2"><SourceTypeTag type={open.type} /> Source detail</span> : ''}>
        {open && (
          <div className="space-y-3 text-sm">
            <h3 className="text-md font-medium">{open.title}</h3>
            <div className="flex gap-2 text-xs text-ink2">
              <span className="mono">{open.year}</span>·<span>{open.cluster}</span>·<span className="mono">relevance {open.relevance.toFixed(2)}</span>
            </div>
            <div className="rounded-md border border-line bg-surface2 p-3 leading-6">
              {open.snippet ?? open.finding}{' '}
              <mark className="rounded bg-accent-soft px-0.5 text-accent">{open.finding}</mark>
            </div>
            {open.extracted && (
              <div>
                <div className="label mb-1">Extracted values</div>
                <table className="w-full">
                  <tbody>
                    {open.extracted.map((e) => (
                      <tr key={e.label}>
                        <td className="td text-ink2">{e.label}</td>
                        <td className="td mono text-right font-medium text-ink">{e.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Drawer>
      <Drawer open={showExcluded} onClose={() => setShowExcluded(false)} title={`Excluded (${excluded.length})`} width={460}>
        {excluded.length === 0 && <p className="text-sm text-ink3">Nothing excluded.</p>}
        {excluded.map((x) => (
          <div key={x.id} className="flex items-center gap-2 border-b border-line py-2 text-sm">
            <span className="flex-1 text-ink3 line-through">{x.title}</span>
            <button onClick={() => setSource(x.id, { excluded: false })} className="flex items-center gap-1 text-xs text-accent">
              <Undo2 size={14} /> Restore
            </button>
          </div>
        ))}
      </Drawer>
    </div>
  );
}
