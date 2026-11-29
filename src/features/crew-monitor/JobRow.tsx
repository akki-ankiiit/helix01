import { motion } from 'framer-motion';
import { Check, ExternalLink, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AgentBot } from '@/components/agents/AgentBot';
import { agent } from '@/agent/engine';
import { startAnalysis, startLiterature, startPathways, startTrials } from '@/agent/controller';
import { useProjects } from '@/store/project';
import { agentName } from '@/store/agents';
import { cn } from '@/lib/cn';
import { EASE } from '@/lib/motion';
import { useCrewMonitor, useLatestTrace, type Job } from './selectors';
import { TraceLine } from './TraceLine';

const ROW = { layout: true, initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.22, ease: EASE } } as const;

function eta(job: Job) {
  if (job.status === 'paused') return 'paused';
  // no ETA: the simulated engine has no real estimate to report
  return job.step ? `${job.step.index}/${job.step.total}` : '–';
}

/** Running job: owner bot (working) + activity orb, title, agent · project, ETA, progress, steps on hover. */
export function JobRow({ job, top, compact }: { job: Job; top: boolean; compact?: boolean }) {
  const nav = useNavigate();
  const trace = useLatestTrace(top ? job.id : undefined);
  const [hover, setHover] = useState(false);
  const sub = `${agentName(job.ownerAgent)} · ${job.projectName}`;
  return (
    <motion.div {...ROW} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} className="group rounded-lg px-2 py-2 hover:bg-surface2">
      <button onClick={() => nav(job.href)} className="grid w-full grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-2.5 text-left" title={`${job.title} — ${sub}`}>
        <AgentBot id={job.ownerAgent} as="tile" size={24} placement={`monitor-${job.id}`} status={job.status === 'paused' ? 'paused' : 'working'} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium leading-5 text-ink">{job.title}</span>
          <span className="block truncate text-xs text-ink3">{sub}</span>
        </span>
        <span className="mono self-start pt-px text-xs text-ink3">{eta(job)}</span>
      </button>
      <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={job.progress === null ? undefined : Math.round(job.progress * 100)} aria-label={`${job.title} progress`}>
        {job.progress === null ? (
          <span className="monitor-indeterminate absolute inset-y-0 w-[30%] rounded-full bg-accent" />
        ) : (
          <motion.span className="monitor-shimmer absolute inset-y-0 left-0 rounded-full bg-accent" animate={{ width: `${Math.max(4, job.progress * 100)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 24 }} />
        )}
      </div>
      {top && !compact && <TraceLine text={trace} />}
      <motion.div initial={false} animate={{ height: hover ? 'auto' : 0, opacity: hover ? 1 : 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
        <div className="flex items-center gap-2 pt-2">
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1" aria-label="Steps">
            {job.steps.map((s, i) => (
              <span key={i} title={s.text} className="grid h-3 w-3 place-items-center">
                <span className={cn('h-2 w-2 rounded-full', s.status === 'running' ? 'animate-pulse bg-accent ring-2 ring-accent/25' : s.status === 'pending' ? 'border border-ink3' : s.status === 'warn' ? 'bg-borderline' : 'bg-accent')} />
              </span>
            ))}
          </span>
          <button onClick={() => (job.status === 'paused' ? agent.resume(job.id) : agent.pause(job.id))} className="grid h-7 w-7 place-items-center rounded-md text-ink2 hover:bg-surface hover:text-ink" title={job.status === 'paused' ? 'Resume' : 'Pause'} aria-label={job.status === 'paused' ? 'Resume' : 'Pause'}>
            {job.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button onClick={() => nav(job.href)} className="grid h-7 w-7 place-items-center rounded-md text-ink2 hover:bg-surface hover:text-ink" title="Open" aria-label="Open">
            <ExternalLink size={14} />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function retry(job: Job) {
  if (!job.projectId) return;
  const base = (job.stage ?? '').split('-')[0];
  const p = useProjects.getState().projects.find((x) => x.id === job.projectId);
  if (base === 'literature') startLiterature(job.projectId);
  else if (base === 'pathways') startPathways(job.projectId);
  else if (base === 'trials' && p?.selectedPathway) startTrials(job.projectId, p.selectedPathway);
  else if (base === 'analysis') startAnalysis(job.projectId);
}

/** Just finished (10 min, until opened): ✓ + output + Review — or Failed + Retry. */
export function FinishedRow({ job }: { job: Job }) {
  const nav = useNavigate();
  const markOpened = useCrewMonitor((s) => s.open);
  const failed = job.status === 'failed';
  const [hop, setHop] = useState(!failed);
  useEffect(() => {
    if (!hop) return;
    const t = setTimeout(() => setHop(false), 700);
    return () => clearTimeout(t);
  }, [hop]);
  const label = failed ? 'Failed' : job.outputLabel ? job.outputLabel : `${job.title} ready`;
  const open = () => {
    markOpened(job.id);
    nav(job.href);
  };
  return (
    <motion.div {...ROW} className={cn('grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-lg px-2 py-2', failed ? 'bg-[var(--fail-soft)]' : 'hover:bg-surface2')}>
      <span className="relative">
        <AgentBot id={job.ownerAgent} as="tile" size={24} placement={`monitor-done-${job.id}`} status={failed ? 'failed' : 'idle'} />
        {!failed && (
          <span className="absolute -bottom-1 -right-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-pass text-white ring-2 ring-surface">
            <Check size={14} strokeWidth={3.5} />
          </span>
        )}
      </span>
      <button onClick={open} className="min-w-0 text-left" title={`${label} — ${job.projectName}`}>
        <span className={cn('block truncate text-sm font-medium leading-5', failed ? 'text-fail' : 'text-ink')}>{failed ? `${job.title} · Failed` : label}</span>
        <span className="block truncate text-xs text-ink3">
          {agentName(job.ownerAgent)} · {job.projectName}
        </span>
      </button>
      {failed ? (
        <button onClick={() => (markOpened(job.id), retry(job))} className="btn btn-sm btn-danger h-7 px-2">
          <RotateCcw /> Retry
        </button>
      ) : (
        <button onClick={open} className="btn btn-sm h-7 bg-accent-soft px-2.5 text-accent hover:brightness-95">
          Review
        </button>
      )}
    </motion.div>
  );
}
