import { motion } from 'framer-motion';
import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartFrame, CHART_AXIS, CHART_TOOLTIP } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';
import type { Project } from '@/types';
import { PROP } from '@/data/properties';
import { MAT } from '@/data/rawMaterials';
import { SCENARIO } from '@/data/scenarios';
import { useProjects } from '@/store/project';
import { useUI } from '@/store/ui';
import { AgentConsole } from '@/components/ai/AgentConsole';
import { TypeText } from '@/components/ai/TypeText';
import { DiffPreview } from '@/components/ai/DiffPreview';
import { CitationChip } from '@/components/ai/CitationChip';
import { RecipeTable } from '@/components/tables/RecipeTable';
import { Tag } from '@/components/ui/Pill';
import { Button } from '@/components/ui/Button';
import { StateFrame } from '@/components/ui/StateFrame';
import { useStageRun } from '@/agent/useAgentRun';
import { acceptIteration, startAnalysis } from '@/agent/controller';
import { costPerKg } from '@/lib/cost';
import { trialScore } from '@/lib/simulate';
import { targetText } from '@/lib/format';
import { useMode } from '@/lib/useModeText';
import { checkCost } from '@/lib/validate';
import { AgentBadge } from '@/components/agents/AgentBadge';
import { ProjectGraphs } from '@/features/graphs/ProjectGraphs';
import { AgentTag } from '@/components/agents/AgentTag';

export function AnalysisMatrix({ p }: { p: Project }) {
  const s = SCENARIO[p.scenarioId];
  const mode = useMode();
  const bm = s.benchmarks[0];
  const trials = p.trials.filter((t) => p.results.some((r) => r.trialId === t.id && r.status !== 'pending'));
  const sci = mode === 'scientist';
  const dot = (st: string) => <span className={cn('h-2 w-2 shrink-0 rounded-full', st === 'pass' ? 'bg-pass' : st === 'borderline' ? 'bg-borderline' : 'bg-fail')} />;
  return (
    <div className="scroll-thin overflow-auto rounded-xl border border-line">
      <table className="w-full">
        <thead>
          <tr>
            <th className="th min-w-[200px]">Property</th>
            {sci && <th className="th">Target</th>}
            <th className="th text-right">{bm?.name ?? 'Benchmark'}</th>
            {trials.map((t) => (
              <th key={t.id} className="th min-w-[96px] text-right">
                {t.id}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.measured.map((pid) => {
            const t = p.targets.find((x) => x.propertyId === pid);
            const bv = bm?.values.find((v) => v.propertyId === pid)?.value;
            return (
              <tr key={pid}>
                <td className="td">
                  {mode === 'scientist' ? PROP[pid]?.name : PROP[pid]?.plainName}
                  {t?.priority === 'must' && <Tag tone="accent" className="ml-2">Must</Tag>}
                </td>
                {sci && <td className="td mono text-ink2">{t ? targetText(t) : '—'}</td>}
                <td className="td mono text-right text-ink3">{bv ?? '—'}</td>
                {trials.map((tr) => {
                  const r = p.results.find((x) => x.trialId === tr.id && x.propertyId === pid);
                  return (
                    <td key={tr.id} className="td text-right" style={{ background: r && r.status !== 'pending' ? `color-mix(in srgb, var(--${r.status}-soft) 70%, transparent)` : undefined }}>
                      {r && r.status !== 'pending' ? (
                        <span className="flex items-center justify-end gap-2">
                          <span className="mono text-ink">{r.mean.toFixed(2)}</span>
                          {dot(r.status)}
                        </span>
                      ) : (
                        <span className="mono text-ink3">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
          <tr>
            <td className="td font-medium">{mode === 'scientist' ? 'Cost (₹/kg)' : 'Price per kg'}</td>
            {sci && <td className="td mono text-ink2">≤ {p.constraints.costCeiling}</td>}
            <td className="td mono text-right text-ink3">{bm?.pricePerKg ?? '—'}</td>
            {trials.map((tr) => {
              const c = costPerKg(tr.recipe);
              const over = checkCost(c, p.constraints.costCeiling);
              return (
                <td key={tr.id} className="td text-right" style={{ background: `color-mix(in srgb, var(--${over ? 'fail' : 'pass'}-soft) 70%, transparent)` }}>
                  <span className="flex items-center justify-end gap-2">
                    <span className="mono text-ink">{c.toFixed(2)}</span>
                    {dot(over ? 'fail' : 'pass')}
                  </span>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function PassChart({ p }: { p: Project }) {
  const ids = [...new Set(p.results.filter((r) => r.status !== 'pending').map((r) => r.trialId))];
  const data = ids.map((id) => ({ id, ...trialScore(id, p.results) }));
  return (
    <ChartFrame title="Targets met per trial" height={168}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="id" {...CHART_AXIS} />
          <YAxis allowDecimals={false} width={24} {...CHART_AXIS} />
          <Tooltip {...CHART_TOOLTIP} />
          <Bar dataKey="pass" radius={[4, 4, 0, 0]} maxBarSize={32}>
            {data.map((d) => (
              <Cell key={d.id} fill={d.pass === d.total ? 'var(--pass)' : 'var(--accent)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function StageAnalysis({ p }: { p: Project }) {
  const run = useStageRun(p.id, 'analysis');
  const role = useUI((s) => s.role);
  const update = useProjects((s) => s.update);
  const [editing, setEditing] = useState(false);
  const status = p.stages.analysis;
  const readOnly = role === 'technician';
  const hasResults = p.results.some((r) => r.status !== 'pending');

  if (!hasResults) return <StateFrame state="empty" message="Analysis runs automatically when lab results are in." agent="analyst" />;
  if (status === 'failed') return <StateFrame state="failed" message={p.stageNotes?.analysis ?? "I couldn't finish the analysis."} onRetry={() => startAnalysis(p.id)} agent="analyst" />;

  const met = !!p.finalTrial && !p.proposal && (p.stages.final === 'running' || p.stages.final === 'complete');
  const summary = run?.typed['analysis.summary'] ?? (met ? `**Target check complete** — ${p.finalTrial} meets must-have targets on the entered results. Not experimental validation.` : p.proposal?.summary);
  const prop = p.proposal;
  const highlight = prop ? Object.fromEntries(prop.trials.map((t) => [t.id, new Set(prop.changes.filter((c) => c.trialId === t.id).map((c) => c.materialId))])) : undefined;

  return (
    <div className="space-y-4">
      {readOnly && <StateFrame state="read-only" message="Technicians can view analysis but not accept iterations" />}
      {run && (run.status === 'running' || run.status === 'paused') && <AgentConsole runId={run.id} />}
      <AnalysisMatrix p={p} />
      <ProjectGraphs p={p} placement="analysis" defaultCollapsed />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      {summary ? (
        <div className="flex flex-col gap-4 rounded-xl border border-line p-5 sm:flex-row">
          <AgentBadge id="analyst" preset="console" size={48} placement={`analysis-${p.id}`} status={run?.status === 'running' ? 'working' : 'idle'} orb="composing" />
          <div className="min-w-0 flex-1">
            <div className="eyebrow mb-2">Summary</div>
            <TypeText text={summary} id={`analysis:${p.id}:${summary}`} className="text-base leading-7 text-ink" />
            <div className="mt-3 flex gap-1">
              {['s1', 's6', 's7'].map((id) => {
                const idx = p.sources.findIndex((x) => x.id === id);
                return idx >= 0 ? <CitationChip key={id} n={Number(id.slice(1))} source={p.sources[idx]} /> : null;
              })}
            </div>
          </div>
        </div>
      ) : <div />}
        <PassChart p={p} />
      </div>
      {prop && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex items-center gap-2">
            <AgentTag id="analyst" placement={`prop-${p.id}`} iconOnly prefix="Proposed by" />
            <span className="text-sm font-medium text-ink">Proposed next trials</span>
            <Tag tone="accent">Iteration {p.iteration + 1}</Tag>
          </div>
          <RecipeTable
            trials={prop.trials}
            ceiling={p.constraints.costCeiling}
            readOnly={!editing}
            highlight={highlight}
            onCell={(tid, m, v) =>
              update(p.id, (x) => ({ ...x, proposal: x.proposal && { ...x.proposal, trials: x.proposal.trials.map((t) => (t.id === tid ? { ...t, recipe: { ...t.recipe, [m]: v } } : t)) } }))
            }
          />
          <DiffPreview
            agent="analyst"
            title="Changes vs best trial"
            items={prop.changes.map((c) => ({ label: `${c.trialId} · ${MAT[c.materialId]?.name ?? c.materialId}`, from: `${c.from.toFixed(2)} %`, to: `${c.to.toFixed(2)} %` }))}
          />
          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => acceptIteration(p.id)}>
                <Check /> Accept next iteration
              </Button>
              <Button variant="secondary" onClick={() => setEditing((e) => !e)}>
                <Pencil /> {editing ? 'Done editing' : 'Edit'}
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  update(p.id, (x) => ({ ...x, proposal: undefined }));
                  useProjects.getState().setStage(p.id, 'analysis', 'complete', 'Next iteration rejected');
                  useProjects.getState().log(p.id, useUI.getState().userName, 'Rejected proposed iteration');
                }}
              >
                <X /> Reject
              </Button>
            </div>
          )}
        </motion.div>
      )}
      {met && (
        <div className="flex items-center gap-3 rounded-xl border border-pass/25 bg-[var(--pass-soft)] px-4 py-3 text-sm">
          <Check size={18} className="shrink-0 text-pass" />
          <span className="font-medium text-pass">Meets must-have targets</span>
          <span className="mono text-ink2">{p.finalTrial}</span>
          <a href="#final" className="btn btn-sm btn-secondary ml-auto">
            Go to final
          </a>
        </div>
      )}
    </div>
  );
}
