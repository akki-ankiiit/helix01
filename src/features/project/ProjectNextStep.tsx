import { ArrowRight } from 'lucide-react';
import type { Mode, Project, Status, StageId } from '@/types';
import { PROP } from '@/data/properties';
import { StatusPill } from '@/components/ui/Pill';
import { targetText } from '@/lib/format';
import { checkCost } from '@/lib/validate';

const STAGE_ACTION: Record<StageId, [string, string]> = {
  literature: ['Review evidence', 'Open research'],
  pathways: ['Review candidate formulations', 'Open candidates'],
  trials: ['Review the experimental plan', 'Open experiments'],
  results: ['Review laboratory results', 'Open results'],
  analysis: ['Review the analysis', 'Open analysis'],
  final: ['Review the final formulation', 'Open final formulation'],
};

interface PredictionRow {
  id: string;
  name: string;
  predicted: string;
  target: string;
  status: Status;
}

/** Up to three rows: the project's top priorities first, then must-have targets that have a prediction. Cost comes from the candidate's costPerKg against the ceiling. */
function predictionRows(project: Project, candidate: NonNullable<Project['pathways'][number]>, scientist: boolean): PredictionRow[] {
  const ceiling = project.constraints.costCeiling;
  const names = (id: string) => (scientist ? PROP[id]?.name : PROP[id]?.plainName) ?? id;
  const rows: PredictionRow[] = [];
  const seen = new Set<string>();
  const ids = [...project.top3, ...project.targets.filter((t) => t.priority === 'must').map((t) => t.propertyId)];
  for (const id of ids) {
    if (rows.length === 3 || seen.has(id)) continue;
    seen.add(id);
    if (id === 'cost') {
      const over = checkCost(candidate.costPerKg, ceiling) !== null;
      rows.push({
        id,
        name: scientist ? 'Cost per kg' : 'Price per kg',
        predicted: `₹${candidate.costPerKg.toFixed(2)}/kg`,
        target: ceiling !== undefined ? `≤ ₹${ceiling}/kg` : 'No ceiling set',
        status: ceiling === undefined ? 'pending' : over ? 'fail' : 'pass',
      });
      continue;
    }
    const prediction = candidate.predicted.find((row) => row.propertyId === id);
    const target = project.targets.find((row) => row.propertyId === id);
    if (!prediction || !target) continue;
    rows.push({
      id,
      name: names(id),
      predicted: `${prediction.value} ${target.unit}`,
      target: `${targetText(target)} ${target.unit}`,
      status: prediction.status,
    });
  }
  return rows;
}

export function ProjectNextStep({ project, stage, mode, onOpenStage }: {
  project: Project;
  stage: StageId;
  mode: Mode;
  onOpenStage: (stage: StageId) => void;
}) {
  const scientist = mode === 'scientist';
  const awaitingSelection = project.approval === 'draft' && project.stages.pathways === 'complete' &&
    project.stages.trials === 'waiting' && !project.selectedPathway;
  const candidate = awaitingSelection
    ? [...project.pathways].sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id))[0]
    : undefined;
  const destination = candidate ? 'pathways' : stage;
  const [title, action] = STAGE_ACTION[destination];
  const rows = candidate ? predictionRows(project, candidate, scientist) : [];

  if (project.approval === 'approved') return null;

  return (
    <section aria-labelledby="project-next-step-title" className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-accent">Next step</p>
          <h2 id="project-next-step-title" className="mt-1 text-md font-semibold text-ink">
            {candidate
              ? (scientist ? 'Choose a candidate for experiments' : 'Choose a recipe for test batches')
              : title}
          </h2>
          <p className="mt-1 text-sm text-ink2">
            <span className="text-ink">{project.name}</span>
            {candidate && (
              <>
                {' · '}{scientist ? 'Leading candidate' : 'Leading recipe'} <span className="text-ink">{candidate.name}</span>
              </>
            )}
          </p>
        </div>
        <a href={`#${destination}`} onClick={() => onOpenStage(destination)} className="btn btn-primary btn-sm shrink-0">
          {candidate ? (scientist ? 'Review candidates' : 'Review recipe ideas') : action}
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>

      {candidate && rows.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="eyebrow">{scientist ? 'Predicted for this candidate' : 'Estimated for this recipe'}</h3>
            <span className="text-xs text-ink3">Model predictions, not lab results</span>
          </div>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink3">
                  <th scope="col" className="py-1.5 pr-3 font-normal">Property</th>
                  <th scope="col" className="py-1.5 pr-3 font-normal">{scientist ? 'Predicted' : 'Estimate'}</th>
                  <th scope="col" className="py-1.5 pr-3 font-normal">Target</th>
                  <th scope="col" className="py-1.5 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-line">
                    <th scope="row" className="py-2 pr-3 text-left font-normal text-ink">{row.name}</th>
                    <td className="mono py-2 pr-3 text-ink">{row.predicted}</td>
                    <td className="mono py-2 pr-3 text-ink2">{row.target}</td>
                    <td className="py-2"><StatusPill status={row.status} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink3">Status compares each prediction with its target. Confirm with laboratory trials before approval.</p>
        </div>
      )}
    </section>
  );
}
