import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, FileText, FlaskConical } from 'lucide-react';
import { findCategory, findSubcategory } from '@/data/categories';
import { PROP } from '@/data/properties';
import { MAT } from '@/data/rawMaterials';
import { USE_CASE_LABEL, COPY } from '@/data/copy';
import { useCaseDisplay } from '@/agent/scripts/intake';
import { Markdown } from '@/components/ai/TypeText';
import { AIChip } from '@/components/ai/AIField';
import { Tag } from '@/components/ui/Pill';
import { useMode } from '@/lib/useModeText';
import { targetText } from '@/lib/format';
import { useUI } from '@/store/ui';
import type { IntakeStep } from '@/store/project';
import type { UseCase } from '@/types';
import { useDraft } from '../useDraft';
import { cn } from '@/lib/cn';
import { phraseToStep } from './PreviewSummary';
import { AgentTag } from '@/components/agents/AgentTag';

export function useLowConfidence() {
  const d = useDraft();
  const items: { path: string; label: string; step: IntakeStep; c: number }[] = [];
  for (const [path, m] of Object.entries(d.meta)) {
    if (m.by === 'helix' && (m.confidence ?? 1) < 0.7) {
      const key = path.split('.')[1] as keyof UseCase;
      items.push({ path, label: path.startsWith('useCase') ? (USE_CASE_LABEL[key]?.scientist ?? key) : path, step: path.startsWith('useCase') ? 'usecase' : path.startsWith('constraints') ? 'constraints' : 'targets', c: m.confidence ?? 0 });
    }
  }
  d.targets.forEach((t, i) => {
    if (t.meta.by === 'helix' && (t.meta.confidence ?? 1) < 0.7) items.push({ path: `targets.${i}`, label: `Target: ${PROP[t.propertyId]?.name}`, step: 'targets', c: t.meta.confidence ?? 0 });
  });
  return items;
}

function OutputCard() {
  const mode = useMode();
  const out = useUI((s) => s.nonScientistOutput);
  const items =
    mode === 'scientist'
      ? ['Ranked synthesis pathways', 'Trial recipes (DOE)', 'Test plan', 'Iteration until targets are met']
      : out === 'spec'
        ? ['Recommended product spec', 'A brief to hand to R&D']
        : ['Recommended product spec', 'A brief to hand to R&D', 'Full formulation workflow (pathways → trials → final)'];
  return (
    <div className="card p-5">
      <div className="eyebrow mb-2">{COPY['output.title'][mode]}</div>
      <ul className="space-y-1.5 text-sm">
        {items.map((i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent">{mode === 'scientist' ? <FlaskConical size={14} /> : <FileText size={14} />}</span>
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BriefReview({ onJump, onStart }: { onJump: (s: IntakeStep) => void; onStart: () => void }) {
  const d = useDraft();
  const mode = useMode();
  const cat = findCategory(d.categoryId);
  const sub = findSubcategory(d.subcategoryId)?.sub;
  const lows = useLowConfidence();
  const sci = mode === 'scientist';
  const ucKeys = (Object.keys(d.useCase) as (keyof UseCase)[]).filter((k) => d.useCase[k] !== undefined && (sci || k !== 'standardClass'));

  const H = ({ children, step }: { children: string; step: IntakeStep }) => (
    <div className="mb-2 mt-6 flex items-center justify-between border-b border-line pb-1">
      <h4 className="eyebrow">{children}</h4>
      <button onClick={() => onJump(step)} className="btn btn-ghost btn-sm">
        Edit
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {lows.length > 0 && (
        <div className="flex items-start gap-4 rounded-xl border border-borderline/30 bg-[var(--borderline-soft)] p-4">
          <AlertTriangle size={16} className="mt-0.5 text-borderline" />
          <div className="flex-1 text-sm">
            <span className="font-medium text-borderline">{lows.length} items need your check</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {lows.map((l) => (
                <button key={l.path} onClick={() => onJump(l.step)} className="btn btn-secondary btn-sm">
                  {l.label}
                  {sci && <span className="mono text-ink3">{l.c.toFixed(2)}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <motion.article layoutId="brief-doc" className="card p-5">
        <div className="flex items-center gap-2">
          <AgentTag id="scribe" placement="brief-review" prefix="Written by" iconOnly size={24} />
          <span className="eyebrow">Formulation brief · draft</span>
          <Tag className="ml-auto">{mode === 'scientist' ? 'Scientist' : 'Non-scientist'}</Tag>
        </div>
        <h2 className="h2 mt-2">{sub?.name ?? cat?.name ?? 'Untitled'} </h2>
        <p className="text-sm text-ink2">
          {cat?.groupName} › {cat?.name} › {sub?.name}
        </p>

        {sci && (
          <>
            <H step="subcategory">Standard</H>
            <p className="mono text-sm">{d.standard}</p>
          </>
        )}

        <H step="usecase">Use case</H>
        <table className="w-full">
          <tbody>
            {ucKeys.map((k) => (
              <tr key={k}>
                <td className="w-56 py-1 text-sm text-ink2">{USE_CASE_LABEL[k]?.[mode] ?? k}</td>
                <td className={cn('py-1 text-sm', sci && 'mono')}>{useCaseDisplay(k, d.useCase[k])}</td>
                <td className="w-24 py-1 text-right">{d.meta[`useCase.${k}`] && <AIChip meta={d.meta[`useCase.${k}`]} label={k} path={`useCase.${k}`} />}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <H step="benchmark">Benchmarks</H>
        {d.benchmarks.length ? (
          <ul className="text-sm">
            {d.benchmarks.map((b, i) => (
              <li key={b.id}>
                <span className="mono font-medium text-accent">{String.fromCharCode(65 + i)}</span> {sci ? `${b.name} · ${b.standardClass} · ${b.values.length} values` : b.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink3">None (optional)</p>
        )}

        <H step="targets">Targets</H>
        <table className="w-full">
          <thead>
            <tr>
              <th className="py-1 text-left text-xs font-medium text-ink3">Property</th>
              <th className="py-1 text-right text-xs font-medium text-ink3">Target</th>
              <th className="py-1 pl-3 text-left text-xs font-medium text-ink3">Unit</th>
              {sci && <th className="py-1 text-left text-xs font-medium text-ink3">Method</th>}
              <th className="py-1 text-left text-xs font-medium text-ink3">Priority</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {d.targets.map((t) => (
              <tr key={t.propertyId} className="border-t border-line">
                <td className="py-1 text-sm">
                  {d.top3.includes(t.propertyId) && <Tag tone="accent" className="mono mr-2">{d.top3.indexOf(t.propertyId) + 1}</Tag>}
                  {mode === 'scientist' ? PROP[t.propertyId]?.name : PROP[t.propertyId]?.plainName}
                </td>
                <td className="mono py-1 text-right text-sm">{targetText(t)}</td>
                <td className="py-1 pl-3 text-xs text-ink3">{t.unit}</td>
                {sci && <td className="mono py-1 text-xs text-ink2">{t.testMethod}</td>}
                <td className="py-1 text-xs capitalize">{t.priority}</td>
                <td className="py-1 text-right">
                  <AIChip meta={t.meta} label={PROP[t.propertyId]?.name} path="targets" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.top3.includes('cost') && <p className="mt-1 text-xs text-ink3">Top-3 also includes cost per kg (rank {d.top3.indexOf('cost') + 1}).</p>}

        <H step="constraints">Constraints</H>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <span className="text-ink2">Cost ceiling:</span> <span className="mono font-medium">₹ {d.constraints.costCeiling ?? '—'} / kg</span>
          </div>
          <div>
            <span className="text-ink2">Budget band:</span> <span className="font-medium capitalize">{d.constraints.budgetBand ?? '—'}</span>
          </div>
          {sci && (
            <div>
              <span className="text-ink2">Compliance:</span> {(d.constraints.compliance ?? []).join(', ') || '—'}
            </div>
          )}
          <div>
            <span className="text-ink2">Site:</span> {d.constraints.site ? `${d.constraints.site.tMin}–${d.constraints.site.tMax} °C · RH ≤ ${d.constraints.site.rhMax} %` : '—'}
          </div>
          <div className="col-span-2">
            <span className="text-ink2">Material limits:</span> {(d.constraints.materialLimits ?? []).map((l) => `${MAT[l.materialId]?.name} ${l.exclude ? 'excluded' : `≤ ${l.maxPct} %`}`).join(' · ') || '—'}
          </div>
        </div>

        <H step="preview">Summary</H>
        <div className="text-sm leading-6 text-ink2">{d.summary ? <Markdown text={d.summary} onBold={(t) => onJump(phraseToStep(t))} /> : '—'}</div>
      </motion.article>

      <div className="grid items-end gap-4 md:grid-cols-[1fr_auto]">
        <OutputCard />
        <motion.button
          layoutId="start-cta"
          onClick={onStart}
          whileTap={{ scale: 0.98 }}
          className="btn btn-primary btn-lg"
        >
          {COPY['start.cta'][mode]} <ArrowRight size={16} />
        </motion.button>
      </div>
    </div>
  );
}
