import { AnimatePresence, motion } from 'framer-motion';
import { CHEMISTRIES, FORMS, findCategory } from '@/data/categories';
import { PROP } from '@/data/properties';
import { AIField, useFillPhase } from '@/components/ai/AIField';
import { Chip } from '@/components/ui/primitives';
import { Tag } from '@/components/ui/Pill';
import { cn } from '@/lib/cn';
import { useIsScientist } from '@/store/ui';
import { useDraft, userSet } from '../useDraft';
import type { PropertyGroup } from '@/types';
import { AgentBot } from '@/components/agents/AgentBot';

export function StepSubcategory() {
  const d = useDraft();
  const sci = useIsScientist();
  const cat = findCategory(d.categoryId);
  const [phase] = useFillPhase('subcategoryId');
  if (!cat) return <p className="text-sm text-ink2">Pick a category first.</p>;
  const filtered = cat.subcategories.filter(
    (s) => (d.chemistry.length === 0 || s.chemistry.some((c) => d.chemistry.includes(c))) && (d.forms.length === 0 || s.forms.some((f) => d.forms.includes(f))),
  );
  const sub = cat.subcategories.find((s) => s.id === d.subcategoryId);
  const counts = sub
    ? sub.propertyTemplate.reduce<Record<PropertyGroup, number>>((a, id) => {
        const g = PROP[id]?.group;
        if (g) a[g] = (a[g] ?? 0) + 1;
        return a;
      }, { chemical: 0, rheological: 0, mechanical: 0, durability: 0 })
    : null;

  const toggle = (path: 'chemistry' | 'forms', v: string) => {
    const cur = d[path];
    userSet(path, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v], path === 'chemistry' ? 'Chemistry' : 'Physical form');
  };

  return (
    <div className="grid gap-4 2xl:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <AIField path="chemistry" label="Chemistry" meta={d.meta.chemistry} display={d.chemistry.join(', ')}>
          <div className="flex flex-wrap gap-1.5">
            {CHEMISTRIES.map((c) => (
              <Chip key={c} active={d.chemistry.includes(c)} onClick={() => toggle('chemistry', c)}>
                {c}
              </Chip>
            ))}
          </div>
        </AIField>
        <AIField path="forms" label="Physical form" meta={d.meta.forms} display={d.forms.join(', ')}>
          <div className="flex flex-wrap gap-1.5">
            {FORMS.map((f) => (
              <Chip key={f} active={d.forms.includes(f)} onClick={() => toggle('forms', f)}>
                {f}
              </Chip>
            ))}
          </div>
        </AIField>
        <div data-ai-path="subcategoryId" className="overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th w-8" />
                <th className="th">Subcategory</th>
                <th className="th">Chemistry · form</th>
                {sci && <th className="th">Default standard</th>}
                <th className="th text-right"># properties</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const sel = s.id === d.subcategoryId;
                return (
                  <tr
                    key={s.id}
                    data-ai-target={`subcategoryId:${s.id}`}
                    onClick={() => {
                      userSet('subcategoryId', s.id, 'Subcategory');
                      userSet('standard', s.defaultStandard, 'Standard');
                    }}
                    className={cn('cursor-pointer transition-colors hover:bg-surface2', sel && 'bg-accent-soft', sel && phase === 'filling' && 'ai-shimmer')}
                  >
                    <td className="td">
                      <span className={cn('block h-3.5 w-3.5 rounded-full border', sel ? 'border-[4px] border-accent' : 'border-line')} />
                    </td>
                    <td className="td font-medium">
                      {s.name}
                      {sel && d.meta.subcategoryId?.by === 'helix' && <Tag tone="accent" className="ml-2">Helix</Tag>}
                    </td>
                    <td className="td text-xs text-ink2">
                      {s.chemistry.join(', ')} · {s.forms.join(', ')}
                    </td>
                    {sci && <td className="td mono text-xs">{s.defaultStandard}</td>}
                    <td className="td mono text-right">{s.propertyTemplate.length}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={sci ? 5 : 4} className="td py-6 text-center text-ink3">
                    No matches.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <AnimatePresence>
        {sub && counts && (
          <motion.div key={sub.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="card h-fit space-y-4 p-5">
            <div className="flex items-center gap-2">
              {d.meta.subcategoryId?.by === 'helix' ? <AgentBot id="classifier" as="tile" size={24} placement="subcat-card" /> : null}
              <span className="text-sm font-medium">{sub.name}</span>
              {sci && d.meta.subcategoryId?.by === 'helix' && <span className="mono ml-auto text-xs text-ink3" title="Picked by Pauling">{d.meta.subcategoryId.confidence?.toFixed(2)}</span>}
            </div>
            {sci && (
              <AIField path="standard" label="Default standard" meta={d.meta.standard} display={d.standard}>
                <div className="mono rounded-md border border-line bg-surface2 px-2 py-1.5 text-xs">{d.standard ?? sub.defaultStandard}</div>
              </AIField>
            )}
            <div>
              <div className="eyebrow mb-2">{sub.propertyTemplate.length} properties</div>
              <div className="flex flex-wrap gap-1">
                {(Object.entries(counts) as [PropertyGroup, number][]).map(([g, n]) =>
                  n ? (
                    <Tag key={g} tone="neutral">
                      {g[0].toUpperCase() + g.slice(1)} {n}
                    </Tag>
                  ) : null,
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
