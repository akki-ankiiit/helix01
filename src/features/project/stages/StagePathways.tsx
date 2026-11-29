import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Columns3, Wand2, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Pathway, Project } from '@/types';
import { SCENARIO } from '@/data/scenarios';
import { MAT } from '@/data/rawMaterials';
import { PROP } from '@/data/properties';
import { useProjects } from '@/store/project';
import { AgentConsole } from '@/components/ai/AgentConsole';
import { CitationChip } from '@/components/ai/CitationChip';
import { CountUp } from '@/components/ai/TypeText';
import { Chip, StatusPill, Tag } from '@/components/ui/Pill';
import { Button } from '@/components/ui/Button';
import { Modal, ScoreBar } from '@/components/ui/primitives';
import { StateFrame } from '@/components/ui/StateFrame';
import { useStageRun } from '@/agent/useAgentRun';
import { startPathways, startTrials, startVariant } from '@/agent/controller';
import { checkCost, errorLabel } from '@/lib/validate';
import { useMode } from '@/lib/useModeText';
import { cn } from '@/lib/cn';
import { MATERIAL_COLORS } from '@/lib/palette';
import { targetText } from '@/lib/format';
import { AgentBadge } from '@/components/agents/AgentBadge';
import { AgentTag } from '@/components/agents/AgentTag';

/** Composition swatches: the shared categorical material palette (not the UI primary). */
export const COMP_COLORS = MATERIAL_COLORS;

export function CompositionBar({ pw }: { pw: Pathway }) {
  const mids = pw.composition.map((c) => (c.range[0] + c.range[1]) / 2);
  const total = mids.reduce((a, b) => a + b, 0);
  return (
    <div className="flex h-2 gap-px overflow-hidden rounded-full">
      {pw.composition.map((c, i) => (
        <motion.div
          key={c.materialId}
          title={`${MAT[c.materialId]?.name} ${c.range[0]}–${c.range[1]} %`}
          initial={{ width: 0 }}
          animate={{ width: `${(mids[i] / total) * 100}%` }}
          transition={{ duration: 0.5, delay: i * 0.05 }}
          style={{ background: COMP_COLORS[i % COMP_COLORS.length], minWidth: 2 }}
        />
      ))}
    </div>
  );
}

function PathwayCard({ p, pw, onVariant }: { p: Project; pw: Pathway; onVariant: () => void }) {
  const mode = useMode();
  const sci = mode === 'scientist';
  const update = useProjects((s) => s.update);
  const selected = p.selectedPathway === pw.id && p.stages.trials !== 'waiting';
  const comparing = p.compare.includes(pw.id);
  const costErr = checkCost(pw.costPerKg, p.constraints.costCeiling);
  const toggleCompare = () =>
    update(p.id, (x) => ({ ...x, compare: x.compare.includes(pw.id) ? x.compare.filter((y) => y !== pw.id) : x.compare.length < 3 ? [...x.compare, pw.id] : x.compare }));
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn('rounded-xl border bg-surface p-5', selected ? 'border-ink/50 shadow-[0_0_0_1px_color-mix(in_srgb,var(--text)_40%,transparent)]' : 'border-line')}>
      <div className="flex items-start gap-4">
        <div className={cn('mono grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-medium', selected ? 'bg-ink text-surface' : 'bg-surface2 text-ink2 shadow-[inset_0_0_0_1px_var(--line)]')}>{pw.rank}</div>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {sci && <span className="mono text-sm text-ink3">{pw.id}</span>}
            <span className="min-w-0 truncate text-md font-medium text-ink">{pw.name}</span>
            {pw.variantOf && <Tag tone="neutral">Variant</Tag>}
            {selected && <Tag tone="pass">Selected</Tag>}
          </div>
          <div className="mt-3">
            <CompositionBar pw={pw} />
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="eyebrow">{sci ? 'Overall' : 'Match'}</div>
          <div className="mono mt-0.5 text-xl font-medium text-ink">
            {sci ? <CountUp value={pw.scores.overall} decimals={2} /> : `${Math.round(pw.scores.overall * 100)}%`}
          </div>
        </div>
      </div>

      <div className={cn('mt-5 grid gap-6', sci ? 'lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)]' : 'md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]')}>
        {sci && (
          <div className="min-w-0">
            <div className="eyebrow mb-2">Composition · % w/w</div>
            <table className="w-full text-sm">
              <tbody>
                {pw.composition.map((c, i) => (
                  <tr key={c.materialId}>
                    <td className="py-1 pr-2 text-ink2">
                      <span className="mr-2 inline-block h-2 w-2 rounded-sm align-middle" style={{ background: COMP_COLORS[i % COMP_COLORS.length] }} />
                      {MAT[c.materialId]?.name}
                    </td>
                    <td className="mono whitespace-nowrap py-1 pl-2 text-right text-ink">{c.range[0] === c.range[1] ? c.range[0].toFixed(2) : `${c.range[0]}–${c.range[1]}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="min-w-0">
          <div className="eyebrow mb-2">{sci ? 'Predicted vs target' : 'Expected performance'}</div>
          <table className="w-full text-sm">
            <tbody>
              {pw.predicted.map((x) => {
                const t = p.targets.find((y) => y.propertyId === x.propertyId);
                return (
                  <tr key={x.propertyId}>
                    <td className="py-1 pr-2 text-ink2">{sci ? PROP[x.propertyId]?.name.replace('Tensile adhesion — ', 'Adh. ') : PROP[x.propertyId]?.plainName}</td>
                    {sci && <td className="mono whitespace-nowrap py-1 text-right text-ink">{x.value}</td>}
                    {sci && <td className="mono whitespace-nowrap py-1 pl-2 text-xs text-ink3">{t ? targetText(t) : ''}</td>}
                    <td className="py-1 pl-3 text-right">
                      <StatusPill status={x.status} compact />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="min-w-0 space-y-2.5">
          {sci && (
            <>
              <div className="eyebrow">Scores</div>
              <ScoreBar label="Target match" value={pw.scores.targetMatch} />
              <ScoreBar label="Cost" value={pw.scores.cost} />
              <ScoreBar label="Availability" value={pw.scores.availability} tone={pw.scores.availability < 0.6 ? 'borderline' : 'ink'} />
            </>
          )}
          <div className={cn('flex items-baseline justify-between', sci && 'border-t border-line pt-3')}>
            <span className="text-sm text-ink2">{sci ? 'Cost / kg' : 'Price per kg'}</span>
            <span className={cn('mono text-md font-medium', costErr ? 'text-fail' : 'text-ink')}>₹ {pw.costPerKg.toFixed(2)}</span>
          </div>
          {costErr && <Chip tone="fail" icon={<AlertTriangle />}>{errorLabel(costErr)}</Chip>}
        </div>
      </div>

      {(pw.hazards.length > 0 || sci) && (
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {sci && (
            <span className="mr-2 flex items-center gap-1.5 text-sm text-ink3">
              <Wrench size={16} /> {pw.equipment.join(', ')}
            </span>
          )}
          {pw.hazards.map((h) => (
            <Chip key={h} tone="borderline" icon={<AlertTriangle />} title="Flagged by Priestley">
              {h}
            </Chip>
          ))}
          {sci && (
            <span className="ml-auto flex gap-1">
              {pw.citations.map((c) => {
                const idx = p.sources.findIndex((s) => s.id === c);
                return <CitationChip key={c} n={idx >= 0 ? idx + 1 : c.replace(/\D/g, '')} source={p.sources.find((s) => s.id === c)} />;
              })}
            </span>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {sci && (
          <span className="flex items-center gap-1" aria-label="Signed by Woodward, Bosch and Priestley">
            <AgentTag id="weaver" placement={`pw-sig-${pw.id}`} iconOnly prefix="Designed by" />
            <AgentTag id="cost" placement={`pw-sig-${pw.id}`} iconOnly prefix="Costed by" />
            <AgentTag id="sentinel" placement={`pw-sig-${pw.id}`} iconOnly prefix="Safety checked by" />
          </span>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink2">
          <input type="checkbox" checked={comparing} onChange={toggleCompare} disabled={!comparing && p.compare.length >= 3} />
          Compare
        </label>
        <Button size="sm" variant="ghost" onClick={onVariant} className="ml-auto">
          <Wand2 /> Request variant
        </Button>
        <Button size="sm" variant={selected ? 'secondary' : 'primary'} onClick={() => startTrials(p.id, pw.id)}>
          {selected ? 'Re-design trials' : 'Select & design trials'}
        </Button>
      </div>
    </motion.div>
  );
}

export function StagePathways({ p }: { p: Project }) {
  const s = SCENARIO[p.scenarioId];
  const run = useStageRun(p.id, 'pathways');
  const [variantFor, setVariantFor] = useState<Pathway | null>(null);
  const [prompt, setPrompt] = useState('');
  const variantRun = useStageRun(p.id, 'pathways-variant');
  const status = p.stages.pathways;
  const ghosts = status === 'running' ? Math.max(0, s.pathways.length - p.pathways.length) : 0;

  if (status === 'waiting' && !p.pathways.length)
    return <StateFrame state="empty" agent="weaver" message="I design pathways once Boyle finishes the literature review." action={p.stages.literature === 'complete' ? <Button size="sm" variant="primary" onClick={() => startPathways(p.id)}>Generate pathways</Button> : undefined} />;
  if (status === 'failed') return <StateFrame state="failed" agent="weaver" message={p.stageNotes?.pathways ?? "I couldn't generate pathways."} onRetry={() => startPathways(p.id)} />;

  return (
    <div className="space-y-3">
      {run && (run.status === 'running' || run.status === 'paused') && <AgentConsole runId={run.id} />}
      {status === 'low-confidence' && (
        <StateFrame state="low-confidence" agent="weaver" message={p.stageNotes?.pathways} items={['P3 retarder dosage extrapolated beyond source data', 'Only 2 supporting sources for P3']} action={<Button size="sm" onClick={() => useProjects.getState().setStage(p.id, 'pathways', 'complete', `${p.pathways.length} ranked pathways · reviewed`)}>Review</Button>} />
      )}
      {variantRun && variantRun.status === 'running' && <AgentConsole runId={variantRun.id} />}
      <AnimatePresence>
        {[...p.pathways]
          .sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id))
          .map((pw) => (
            <PathwayCard key={pw.id} p={p} pw={pw} onVariant={() => (setVariantFor(pw), setPrompt(`Make ${pw.id} cheaper by 10 %`))} />
          ))}
      </AnimatePresence>
      {Array.from({ length: ghosts }, (_, i) => (
        <div key={i} className="flex h-[140px] items-center gap-4 rounded-xl border border-dashed border-line2 p-5">
          {i === 0 ? <AgentBadge id="weaver" preset="console" size={48} placement={`pw-ghost-${p.id}`} status="working" orb="weaving" /> : <span className="w-12" />}
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-2.5 w-full" />
            <div className="skeleton h-2.5 w-2/3" />
          </div>
        </div>
      ))}
      <AnimatePresence>
        {p.compare.length > 0 && (
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="sticky bottom-3 z-10 mx-auto flex w-fit items-center gap-3 rounded-xl border border-line bg-surface py-1.5 pl-4 pr-1.5 shadow-pop">
            <Columns3 size={16} className="text-accent" />
            <span className="text-sm text-ink2">
              Comparing <span className="mono font-medium text-ink">{p.compare.join(', ')}</span>
            </span>
            <button onClick={() => useProjects.getState().update(p.id, (x) => ({ ...x, compare: [] }))} className="btn btn-ghost btn-sm">
              Clear
            </button>
            <Link to={`/projects/${p.id}/compare`} className="btn btn-primary btn-sm">
              Compare
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={!!variantFor} onClose={() => setVariantFor(null)} title={`Request a variant of ${variantFor?.id}`}>
        <div className="space-y-3">
          <textarea className="input h-24" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {['Make it cheaper by 10 %', 'Improve deformability', 'Avoid single-source suppliers'].map((x) => (
              <button key={x} onClick={() => setPrompt(`${x.replace('it', variantFor?.id ?? 'it')}`)} className="btn btn-secondary btn-sm">
                {x}
              </button>
            ))}
          </div>
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={() => {
                if (variantFor) startVariant(p.id, variantFor.id, prompt);
                setVariantFor(null);
              }}
            >
              <Wand2 /> Generate variant
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
