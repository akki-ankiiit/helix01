import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AgentBot } from '@/components/agents/AgentBot';
import { HumanAvatar } from '@/components/agents/AgentTag';
import { projectCrew } from '@/agents/projectCrew';
import { botMotionAllowed } from '@/agent/engine';
import { agentName } from '@/store/agents';
import { Check, Download, FileText, Lock, Send, ShieldCheck } from 'lucide-react';
import type { Project } from '@/types';
import { SCENARIO } from '@/data/scenarios';
import { PROP } from '@/data/properties';
import { useProjects } from '@/store/project';
import { useUI, useIsScientist } from '@/store/ui';
import { RecipeTable } from '@/components/tables/RecipeTable';
import { SourceTypeTag } from '@/components/ai/CitationChip';
import { Chip, StatusPill } from '@/components/ui/Pill';
import { Button } from '@/components/ui/Button';
import { StateFrame } from '@/components/ui/StateFrame';
import { costPerKg } from '@/lib/cost';
import { buildReport } from '@/lib/reports';
import { downloadXlsx, printPdf } from '@/lib/exporter';
import { runAgent } from '@/agent/engine';
import { exportScript } from '@/agent/scripts/stages';

const STEPS = ['draft', 'submitted', 'approved'] as const;
const celebrated = new Set<string>();

/** "Targets met": the crew that worked on the project hops once; Helix whirls in a party hat. ≤ 2 s. */
function CrewCelebration({ p, frozen }: { p: Project; frozen: boolean }) {
  const crew = projectCrew(p);
  const [party, setParty] = useState(() => !celebrated.has(p.id) && !frozen && botMotionAllowed());
  useEffect(() => {
    celebrated.add(p.id);
    if (!party) return;
    const t = setTimeout(() => setParty(false), 1600);
    return () => clearTimeout(t);
  }, [party, p.id]);
  return (
    <div className="flex items-center gap-4" aria-label={`Crew on this project: ${crew.map(agentName).join(', ')}`}>
      <AgentBot id="scribe" as="mascot" size={56} placement={`final-${p.id}`} status={party ? 'done' : 'idle'} frozen={frozen} />
      <div className="flex flex-wrap items-center gap-1">
        {crew.map((id, i) => (
          <motion.span key={id} initial={party ? { y: 0 } : false} animate={party ? { y: [0, -6, 0] } : undefined} transition={{ delay: i * 0.06, duration: 0.5 }}>
            <AgentBot id={id} as="tile" size={32} placement={`final-${p.id}`} status="idle" />
          </motion.span>
        ))}
        {p.approvers?.map((a) => (
          <HumanAvatar key={a} name={a} size={32} className="ml-2 ring-2 ring-pass" />
        ))}
      </div>
    </div>
  );
}

export function StageFinal({ p }: { p: Project }) {
  const s = SCENARIO[p.scenarioId];
  const role = useUI((st) => st.role);
  const user = useUI((st) => st.userName);
  const { update, setStage, log } = useProjects();
  const status = p.stages.final;
  const sci = useIsScientist();
  if (status === 'waiting') return <StateFrame state="empty" agent="scribe" message="Final unlocks when every must-have target passes. Then I'll write the dossier." />;
  const trial = p.trials.find((t) => t.id === p.finalTrial) ?? p.trials[p.trials.length - 1];
  const locked = status === 'complete';
  const canApprove = role === 'reviewer' || role === 'admin';
  const tests = p.results.filter((r) => r.trialId === trial?.id);
  const days = Math.max(1, Math.round((Date.now() - new Date(p.activity[p.activity.length - 1]?.at ?? Date.now()).getTime()) / 86400000)) || 11;

  const lock = () => {
    const code = p.finalCode ?? `${s.codePrefix}-014`;
    update(p.id, (x) => ({ ...x, finalCode: code, approval: 'submitted', stageNotes: { ...x.stageNotes, final: `Formulation ${code} locked · ${x.iteration} iterations · ${days} days` } }));
    setStage(p.id, 'final', 'complete');
    log(p.id, user, `Locked ${code} and submitted for approval`);
  };
  const approve = () => {
    update(p.id, (x) => ({ ...x, approval: 'approved', approvers: [...new Set([...(x.approvers ?? []), user])] }));
    log(p.id, user, 'Approved final formulation');
  };
  const exportDossier = (fmt: 'xlsx' | 'pdf') => {
    const sheets = buildReport('dossier', p);
    runAgent(exportScript('Final dossier', 'dossier', sheets.length), {
      projectId: p.id,
      stage: 'final-export',
      onDone: () => (fmt === 'xlsx' ? downloadXlsx(`${p.finalCode ?? p.code}-dossier`, sheets) : printPdf(`Final dossier — ${p.finalCode ?? p.code}`, sheets, p.summary.replace(/\*\*/g, ''))),
      notify: { title: `Final dossier ready · ${p.finalCode ?? p.code}` },
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-5 rounded-xl border border-pass/25 bg-[var(--pass-soft)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-md font-medium text-ink">{locked ? (p.stageNotes?.final ?? `Formulation ${p.finalCode} locked`) : `${trial?.id} meets must-have targets — ready to lock`}</div>
            <div className="mono mt-1 text-sm text-ink2">
              ₹ {trial ? costPerKg(trial.recipe).toFixed(2) : '—'}/kg · ceiling ₹ {p.constraints.costCeiling} · {p.iteration} iter.
            </div>
          </div>
          <ol className="flex items-center gap-1.5" aria-label="Approval">
            {STEPS.map((st, i) => {
              const reached = STEPS.indexOf(p.approval) >= i;
              return (
                <li key={st} className="flex items-center gap-1.5">
                  <Chip tone={reached ? 'pass' : 'pending'} icon={reached ? <Check strokeWidth={2.6} /> : undefined} className="capitalize">
                    {st}
                  </Chip>
                  {i < 2 && <span className="h-px w-3 bg-line2" />}
                </li>
              );
            })}
          </ol>
        </div>
        <CrewCelebration p={p} frozen={p.approval === 'approved'} />
      </div>

      <div className="flex items-center gap-2">
        <Lock size={16} className="text-ink3" />
        <span className="text-sm font-medium text-ink">{sci ? `Locked recipe · ${trial?.id}` : 'Final recipe'}</span>
      </div>
      {trial && <RecipeTable summary={!sci} trials={[trial]} ceiling={p.constraints.costCeiling} readOnly />}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="eyebrow px-4 py-3">Test summary</div>
          <table className="w-full">
            <tbody>
              {tests.map((r) => (
                <tr key={r.propertyId}>
                  <td className="td">{sci ? PROP[r.propertyId]?.name : PROP[r.propertyId]?.plainName}</td>
                  {sci && <td className="td mono text-right">{Number.isFinite(r.mean) ? r.mean.toFixed(2) : '—'}</td>}
                  <td className="td text-right">
                    <StatusPill status={r.status} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-xl border border-line p-4">
          <div className="eyebrow mb-3">Sources</div>
          <div className="space-y-2">
            {[...p.sources.filter((x) => x.pinned), ...p.sources.filter((x) => !x.pinned)].slice(0, 6).map((x) => (
              <div key={x.id} className="flex items-center gap-2 text-sm">
                <SourceTypeTag type={x.type} />
                <span className="truncate text-ink2">{x.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {!locked && (
          <Button variant="primary" onClick={lock}>
            <Send /> Lock & submit
          </Button>
        )}
        {locked && p.approval === 'submitted' && (
          <Button variant="primary" onClick={approve} disabled={!canApprove} title={canApprove ? '' : 'Only Reviewer or Admin can approve'}>
            <ShieldCheck /> Approve
          </Button>
        )}
        {locked && p.approval === 'submitted' && !canApprove && <span className="text-sm text-ink3">Reviewer or Admin approves</span>}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={() => exportDossier('pdf')}>
            <FileText /> PDF
          </Button>
          <Button variant="secondary" onClick={() => exportDossier('xlsx')}>
            <Download /> Excel
          </Button>
        </div>
      </div>
    </div>
  );
}
