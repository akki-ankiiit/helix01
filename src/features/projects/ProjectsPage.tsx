import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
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
import { Sparkline } from '@/components/fx/Sparkline';

import { StateFrame } from '@/components/ui/StateFrame';
import { STAGE_ORB } from '@/features/project/StageShell';
import { COPY } from '@/data/copy';
import type { Project, StageId } from '@/types';
import type { OrbState } from '@/components/ai/HelixOrb';
import { HelixOrb } from '@/components/ai/HelixOrb';
import { CrewStack } from '@/components/agents/CrewStrip';
import { AgentBot } from '@/components/agents/AgentBot';
import { projectCrew } from '@/agents/projectCrew';

/** One restrained blue-violet wash for the research panel, built from the theme's accent. */
const PANEL_GRADIENT = 'linear-gradient(120deg, color-mix(in srgb, var(--accent) 6%, var(--surface)) 0%, var(--surface) 62%)';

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
  const runningRun = Object.values(runs).find((run) => run.status === 'running');
  const runningCount = Object.values(runs).filter((run) => run.status === 'running').length;
  const runningProject = runningRun ? projects.find((p) => p.id === runningRun.projectId) : undefined;
  const ready = projects.find((p) =>
    p.approval === 'draft' && p.stages.pathways === 'complete' &&
    p.stages.trials === 'waiting' && !p.selectedPathway && p.pathways.length > 0
  );
  const awaiting = projects.filter((p) => p.stages.results === 'running');
  const recent = projects
    .flatMap((p) => p.activity.map((item) => ({ ...item, project: p })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 3);

  // real activity: events per day over the last 7 days, across all projects
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86400000).toDateString());
  const perDay = days.map((d) => projects.reduce((n, p) => n + p.activity.filter((a) => new Date(a.at).toDateString() === d).length, 0));
  const stats = [
    { label: 'Active projects', value: projects.filter((p) => p.approval !== 'approved').length },
    { label: 'Agent jobs running', value: runningCount },
    { label: 'Awaiting lab results', value: awaiting.length },
    { label: 'Approved formulations', value: projects.filter((p) => p.approval === 'approved').length },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-medium text-ink">Projects</h1>
        <Link to="/projects/new" state={{ fresh: true }} className="btn btn-md btn-primary shrink-0">
          <Plus aria-hidden="true" />
          New formulation
        </Link>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Research panel: one priority. Ready decision > running job > idle. */}
          <BorderBeam size="md" theme={theme} colorVariant="ocean" strength={0.35} duration={6} active={runningCount > 0 && !reducedMotion}>
            <section aria-labelledby="research-panel-title" className="rounded-xl border border-line px-4 py-4 sm:px-5" style={{ background: PANEL_GRADIENT }}>
              {ready ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <HelixOrb state="breathing" size={32} paused={!!reducedMotion} className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="eyebrow text-accent">Ready for candidate decision</p>
                      <h2 id="research-panel-title" className="mt-1 text-md font-semibold text-ink">{ready.name}</h2>
                      <p className="mt-1 text-sm text-ink2">
                        {COPY['stage.pathways'][mode]} · {ready.pathways.length} {sci ? 'ranked formulations' : 'recipe ideas'}
                      </p>
                    </div>
                  </div>
                  <Link to={`/projects/${ready.id}#pathways`} className="btn btn-sm btn-primary shrink-0">
                    {sci ? 'Review candidates' : 'Review recipe ideas'} <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              ) : runningRun ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <AgentBot id={runningRun.agent} size={32} placement="projects-run" status="working" />
                    <div className="min-w-0">
                      <p className="eyebrow text-accent">Agent job running</p>
                      <h2 id="research-panel-title" className="mt-1 truncate text-md font-semibold text-ink">{runningRun.label}</h2>
                      <p className="mt-1 text-sm text-ink2">{runningProject?.name ?? runningRun.title}</p>
                    </div>
                  </div>
                  {presence.href && (
                    <Link to={presence.href} className="btn btn-sm btn-secondary shrink-0">
                      Watch the run
                    </Link>
                  )}
                </div>
              ) : (
                <div className="flex min-w-0 items-center gap-3">
                  <AgentBot id="lab" size={28} placement="projects-strip" status="idle" />
                  <p id="research-panel-title" className="min-w-0 text-sm text-ink2">{presence.sentence || 'No agent jobs are running.'}</p>
                </div>
              )}
            </section>
          </BorderBeam>

          <section aria-labelledby="projects-list-title" className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
              <h2 id="projects-list-title" className="eyebrow">Projects</h2>
              <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {stats.map((stat) => (
                  <div key={stat.label} className="flex items-baseline gap-1.5">
                    <dt className="text-ink2">{stat.label}</dt>
                    <dd className="mono font-medium text-ink">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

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
                        <th className="th">Stage</th>
                        {sci && <th className="th hidden 2xl:table-cell">Crew</th>}
                        {sci && <th className="th hidden text-right 2xl:table-cell">Iter.</th>}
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
                              <Link to={`/projects/${p.id}`} onClick={(event) => event.stopPropagation()} className="font-medium text-ink hover:underline">
                                {p.name}
                              </Link>
                              {sci && <div className="mono mt-0.5 text-xs text-ink3">{p.finalCode ?? p.code} · {p.standard.split(' / ')[0]}</div>}
                            </td>
                            <td className="td text-ink2">{findSubcategory(p.subcategoryId)?.sub.name}</td>
                            <td className="td">
                              <div className="flex flex-col items-start gap-1.5">
                                <span className="text-sm text-ink">{COPY[`stage.${st}` as const][mode]}</span>
                                <Status p={p} st={st} orb={run?.orb} active={!!run} />
                              </div>
                            </td>
                            {sci && (
                              <td className="td hidden 2xl:table-cell">
                                <CrewStack ids={projectCrew(p)} animate={run ? [run.agent] : []} scope={`row-${p.id}`} size={24} max={3} />
                              </td>
                            )}
                            {sci && <td className="td mono hidden text-right 2xl:table-cell">{p.iteration}</td>}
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
          </section>
        </div>

        {/* Inspector: after the list on narrow screens, beside it from 1280 px */}
        <aside aria-label="Inspector" className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-16">
          <section aria-labelledby="awaiting-lab-title" className="card p-4">
            <h2 id="awaiting-lab-title" className="eyebrow mb-2">Awaiting lab results</h2>
            {awaiting.length === 0 ? (
              <p className="text-sm text-ink2">No projects are waiting on lab results.</p>
            ) : (
              <ul className="divide-y divide-line">
                {awaiting.map((p) => (
                  <li key={p.id}>
                    <Link to={`/projects/${p.id}#results`} className="flex items-center justify-between gap-3 py-2 text-sm text-ink hover:text-accent">
                      <span className="min-w-0 truncate">{p.name}</span>
                      <Tag tone="pending">Awaiting</Tag>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="crew-activity-title" className="card p-4">
            <h2 id="crew-activity-title" className="eyebrow mb-2">Recent crew activity</h2>
            {recent.length === 0 ? (
              <p className="text-sm text-ink2">No activity yet.</p>
            ) : (
              <ol className="divide-y divide-line">
                {recent.map((item) => (
                  <li key={`${item.project.id}:${item.id}`} className="flex gap-2.5 py-2">
                    {item.agent ? (
                      <AgentBot id={item.agent} size={20} placement="projects-activity" />
                    ) : (
                      <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-surface2" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{item.text}</p>
                      <p className="truncate text-xs text-ink3">
                        <Link to={`/projects/${item.project.id}`} className="hover:text-accent">{item.project.name}</Link> · <span className="mono">{relTime(item.at)}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-label="Activity, last 7 days" className="card p-4">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="eyebrow">Activity · 7 days</span>
              <span className="mono text-xs text-ink3">{perDay.reduce((a, b) => a + b, 0)} events</span>
            </div>
            <Sparkline
              values={perDay}
              height={72}
              labels={days.map((d, i) => (i === days.length - 1 ? 'Today' : new Date(d).toLocaleDateString(undefined, { weekday: 'short' })))}
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
