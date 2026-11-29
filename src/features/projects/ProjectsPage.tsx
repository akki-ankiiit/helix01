import { LabHero } from '@/components/fx/LabHero';
import { Sparkline } from '@/components/fx/Sparkline';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { BorderBeam } from 'border-beam';
import { Link, useNavigate } from 'react-router-dom';
import { useProjects } from '@/store/project';
import { useTasks } from '@/store/tasks';
import { useUI } from '@/store/ui';
import { findSubcategory } from '@/data/categories';
import { STAGES } from '@/data/projectFactory';
import { usePresence } from '@/agent/usePresence';
import { StagePill, Tag } from '@/components/ui/Pill';
import { Button } from '@/components/ui/Button';

import { StateFrame } from '@/components/ui/StateFrame';
import { STAGE_ORB } from '@/features/project/StageShell';
import { COPY } from '@/data/copy';
import type { Project, StageId } from '@/types';
import type { OrbState } from '@/components/ai/HelixOrb';
import { CrewStack } from '@/components/agents/CrewStrip';
import { AgentBot } from '@/components/agents/AgentBot';
import { projectCrew } from '@/agents/projectCrew';

function currentStage(p: Project): StageId {
  return STAGES.find((s) => ['running', 'failed', 'low-confidence'].includes(p.stages[s])) ?? [...STAGES].reverse().find((s) => p.stages[s] === 'complete') ?? 'literature';
}

/** 'running' on Lab results / Final means the people are up next, not the agent. */
function Status({ p, st, orb, active }: { p: Project; st: StageId; orb?: OrbState; active: boolean }) {
  if (p.approval === 'approved') return <Tag tone="pass">Approved</Tag>;
  if (p.stages[st] === 'running' && !active && st === 'results') return <Tag tone="pending">Awaiting lab results</Tag>;
  if (p.stages[st] === 'running' && !active && st === 'final') return <Tag tone="neutral">Ready to lock</Tag>;
  return <StagePill status={p.stages[st]} orb={orb ?? STAGE_ORB[st]} />;
}

function relTime(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 60000;
  if (d < 1) return 'just now';
  if (d < 60) return `${Math.round(d)} min ago`;
  if (d < 1440) return `${Math.round(d / 60)} h ago`;
  return `${Math.round(d / 1440)} d ago`;
}

export function ProjectsPage() {
  const projects = useProjects((s) => s.projects);
  const presence = usePresence();
  const mode = useUI((s) => s.mode);
  const sci = mode === 'scientist';
  const nav = useNavigate();
  const runs = useTasks((s) => s.runs);
  const theme = useUI((s) => s.theme);
  const reducedMotion = useReducedMotion();
  const jobRunning = Object.values(runs).some((r) => r.status === 'running');
  const ready = projects.find((p) => p.stages.pathways === 'complete' && p.stages.trials === 'waiting');
  const awaiting = projects.filter((p) => p.stages.results === 'running');
  const strip = presence.running
    ? presence.sentence
    : `All quiet. ${awaiting.length ? `Franklin is waiting for lab results on ${awaiting.length} project${awaiting.length > 1 ? 's' : ''}.` : ''} ${ready ? `Woodward's pathways for ${ready.name} are ready to review.` : 'Tell me what to formulate next.'}`;

  // real activity: events per day over the last 7 days, across all projects
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86400000).toDateString());
  const perDay = days.map((d) => projects.reduce((n, p) => n + p.activity.filter((a) => new Date(a.at).toDateString() === d).length, 0));
  const stats = [
    { label: 'Active projects', value: projects.filter((p) => p.approval !== 'approved').length },
    { label: 'Agent jobs running', value: presence.running },
    { label: 'Awaiting lab results', value: awaiting.length },
    { label: 'Approved formulations', value: projects.filter((p) => p.approval === 'approved').length },
  ];

  return (
    <div>
      <LabHero text="Projects" height={96} fontSize={64} className="mb-2" />

      <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card px-5 py-4">
            <dt className="eyebrow">{s.label}</dt>
            <dd className="mono mt-2 text-xl font-medium text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mb-4 rounded-xl border border-line bg-surface px-5 py-4" aria-label="Activity, last 7 days">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="eyebrow">Activity · last 7 days</span>
          <span className="mono text-xs text-ink3">{perDay.reduce((a, b) => a + b, 0)} events</span>
        </div>
        <Sparkline values={perDay} height={40} labels={['7d', '', '', '', '', '', 'today']} />
      </section>

      <BorderBeam className="mb-6" size="md" theme={theme} colorVariant="ocean" strength={0.35} duration={6} active={jobRunning && !reducedMotion}>
        <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-5 py-3.5 md:flex-row md:items-center md:justify-between" aria-label="Status">
          <p className="flex min-w-0 items-center gap-3 text-sm text-ink2">
            <AgentBot id={presence.running ? 'conductor' : 'lab'} as="mascot" size={32} placement="projects-strip" status={presence.running ? 'working' : 'idle'} />
            <span className="min-w-0">{strip.replace(/\s+/g, ' ').trim()}</span>
          </p>
          <div className="flex shrink-0 gap-2">
            {presence.href && (
              <Link to={presence.href} className="btn btn-sm btn-secondary">
                Watch the run
              </Link>
            )}
            {ready && (
              <Link to={`/projects/${ready.id}#pathways`} className="btn btn-sm btn-secondary">
                Review candidates <ArrowRight />
              </Link>
            )}
          </div>
        </section>
      </BorderBeam>

      {projects.length === 0 ? (
        <StateFrame state="empty" message="No projects yet. Tell Helix what you want to formulate." action={<Button variant="primary" onClick={() => nav('/projects/new')}>New formulation</Button>} />
      ) : (
        <>
          {/* table ≥ 1280 px */}
          <div className="table-wrap hidden bg-surface shadow-card xl:block">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Project</th>
                  <th className="th">Product</th>
                  {sci && <th className="th">Standard</th>}
                  <th className="th">Stage</th>
                  {sci && <th className="th">Crew</th>}
                  {sci && <th className="th text-right">Iter.</th>}
                  <th className="th">Owner</th>
                  <th className="th text-right">Updated</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p, i) => {
                  const st = currentStage(p);
                  const run = Object.values(runs).find((r) => r.projectId === p.id && r.status === 'running');
                  return (
                    <motion.tr key={p.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => nav(`/projects/${p.id}`)} className="cursor-pointer transition-colors hover:bg-surface2/60 [&:last-child>td]:border-b-0">
                      <td className="td">
                        <div className="font-medium text-ink">{p.name}</div>
                        {sci && <div className="mono mt-0.5 text-xs text-ink3">{p.finalCode ?? p.code}</div>}
                      </td>
                      <td className="td text-ink2">{findSubcategory(p.subcategoryId)?.sub.name}</td>
                      {sci && <td className="td mono whitespace-nowrap text-sm text-ink2">{p.standard.split(' / ')[0]}</td>}
                      <td className="td">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className="text-sm text-ink">{COPY[`stage.${st}` as const][mode]}</span>
                          <Status p={p} st={st} orb={run?.orb} active={!!run} />
                        </div>
                      </td>
                      {sci && (
                        <td className="td">
                          <CrewStack ids={projectCrew(p)} animate={run ? [run.agent] : []} scope={`row-${p.id}`} size={24} max={3} />
                        </td>
                      )}
                      {sci && <td className="td mono text-right">{p.iteration}</td>}
                      <td className="td whitespace-nowrap text-ink2">{p.owner}</td>
                      <td className="td mono whitespace-nowrap text-right text-xs text-ink3">{relTime(p.updated)}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* cards < 1280 px */}
          <div className="grid gap-4 sm:grid-cols-2 xl:hidden">
            {projects.map((p) => {
              const st = currentStage(p);
              const run = Object.values(runs).find((r) => r.projectId === p.id && r.status === 'running');
              return (
                <Link key={p.id} to={`/projects/${p.id}`} className="card block p-5 transition-colors hover:border-line2">
                  <div className="flex items-start justify-between gap-3">
                    <span className="mono text-xs text-ink3">{p.finalCode ?? p.code}</span>
                    <Status p={p} st={st} orb={run?.orb} active={!!run} />
                  </div>
                  <h2 className="mt-2 text-md font-medium text-ink">{p.name}</h2>
                  <p className="mt-1 text-sm text-ink2">
                    {findSubcategory(p.subcategoryId)?.sub.name}
                    {sci && <span className="mono text-ink3"> · {p.standard.split(' / ')[0]}</span>}
                  </p>
                  {sci && (
                    <div className="mt-3">
                      <CrewStack ids={projectCrew(p)} animate={run ? [run.agent] : []} scope={`card-${p.id}`} size={24} />
                    </div>
                  )}
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink3">
                    <span>
                      {COPY[`stage.${st}` as const][mode]}
                      {sci && ` · iteration ${p.iteration}`}
                    </span>
                    <span className="mono">{relTime(p.updated)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
