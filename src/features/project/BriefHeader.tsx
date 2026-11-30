import { Download, FileText, Sparkles } from 'lucide-react';
import type { Project } from '@/types';
import { findCategory, findSubcategory } from '@/data/categories';
import { PROP } from '@/data/properties';
import { StatusBadge, Metadata } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { useStageRunAny } from '@/agent/useAgentRun';
import { useProjects } from '@/store/project';
import { openAsk } from '@/store/ask';
import { useMode } from '@/lib/useModeText';
import { AgentBadge } from '@/components/agents/AgentBadge';
import { CrewStack } from '@/components/agents/CrewStrip';
import { projectCrew } from '@/agents/projectCrew';
import { agentName } from '@/store/agents';

const APPROVAL_TONE = { draft: 'neutral', submitted: 'borderline', approved: 'pass' } as const;
const APPROVAL_LABEL = { draft: 'Draft', submitted: 'Submitted for approval', approved: 'Approved' };

/**
 * Project summary. Three bands separated by hairlines:
 * 1. identity: code, category, status, title, actions
 * 2. facts: standard, detail level, cost ceiling, iteration, crew
 * 3. priorities: what the project optimises, in order
 * It scrolls with the page: no sticky position and no scroll-triggered compaction.
 */
export function BriefHeader({ p, onViewBrief, onExport }: { p: Project; onViewBrief: () => void; onExport: () => void }) {
  const update = useProjects((s) => s.update);
  const mode = useMode();
  const sci = mode === 'scientist';
  const run = useStageRunAny(p.id);
  const cat = findCategory(p.categoryId);
  const sub = findSubcategory(p.subcategoryId)?.sub;
  const working = run && (run.status === 'running' || run.status === 'paused');
  const crew = projectCrew(p);
  const priorityName = (id: string) => (id === 'cost' ? (mode === 'scientist' ? 'Cost per kg' : 'Price per kg') : mode === 'scientist' ? (PROP[id]?.name ?? id).replace('Tensile adhesion — ', 'Adhesion, ') : (PROP[id]?.plainName ?? id));

  return (
    <header id="brief" className="card scroll-mt-16 divide-y divide-line px-4 py-3 sm:px-5">
      {/* 1 · identity */}
      <div className="pb-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="min-w-0 text-sm text-ink3">
            {sci && (
              <>
                <span className="mono text-ink2">{p.code}</span>
                <span className="mx-2" aria-hidden="true">
                  /
                </span>
              </>
            )}
            {cat?.name}
          </p>
          <StatusBadge tone={APPROVAL_TONE[p.approval]}>{APPROVAL_LABEL[p.approval]}</StatusBadge>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-[min(100%,36rem)] flex-1 items-start gap-4">
            {working && (
              <span className="hidden sm:inline-flex">
                <AgentBadge id={run!.agent} preset="console" size={52} placement={`brief-header-${p.id}`} status={run!.status === 'paused' ? 'paused' : 'working'} orb={run!.orb} />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <label className="sr-only" htmlFor={`name-${p.id}`}>
                Project name
              </label>
              <input
                id={`name-${p.id}`}
                className="-mx-2 w-[calc(100%+16px)] rounded-md bg-transparent px-2 font-display text-xl font-medium text-ink outline-none hover:bg-surface2 focus:bg-surface2 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
                value={p.name}
                onChange={(e) => update(p.id, (x) => ({ ...x, name: e.target.value }))}
              />
              {working && (
                <p className="mt-1 text-sm text-ink2">
                  {agentName(run!.agent)} · {run!.label}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={onViewBrief}>
              <FileText size={16} /> Full brief
            </Button>
            <Button size="sm" variant="secondary" onClick={() => openAsk('', [p.code])}>
              <Sparkles size={16} /> Ask Helix
            </Button>
            <Button size="sm" variant="secondary" onClick={onExport}>
              <Download size={16} /> Export
            </Button>
          </div>
        </div>
      </div>

      {/* 2 · facts */}
      <dl className={sci ? 'grid grid-cols-2 gap-x-6 gap-y-2 py-2.5 md:grid-cols-4' : 'grid grid-cols-2 gap-x-6 gap-y-2 py-2.5 md:grid-cols-3'}>
        {sci ? (
          <Metadata label="Standard">
            <span className="mono">{p.standard.split(' / ')[0]}</span>
          </Metadata>
        ) : (
          <Metadata label="Product">{sub?.name}</Metadata>
        )}
        <Metadata label={sci ? 'Cost ceiling' : 'Budget'}>{p.constraints.costCeiling !== undefined ? <span className="mono">≤ ₹ {p.constraints.costCeiling}/kg</span> : <span className="text-ink3">Not set</span>}</Metadata>
        {sci && (
          <Metadata label="Iteration">
            <span className="mono">{p.iteration}</span>
          </Metadata>
        )}
        <Metadata label={sci ? 'Crew' : 'Helpers'}>
          <CrewStack ids={crew} max={5} animate={working ? run!.crew.filter((a) => run!.crewStatus[a] === 'working') : []} scope={`hdr-${p.id}`} size={24} />
        </Metadata>
      </dl>

      {/* 3 · priorities */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2.5">
        <h2 className="eyebrow">{sci ? 'Optimising for' : 'What matters most'}</h2>
        <ol className="flex flex-wrap gap-x-5 gap-y-1">
          {p.top3.map((id, i) => (
            <li key={id} className="flex min-h-6 items-center gap-2 text-sm text-ink">
              <span className="mono grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface2 text-xs text-ink2">{i + 1}</span>
              {priorityName(id)}
            </li>
          ))}
        </ol>
      </div>
    </header>
  );
}
