import { Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, findSubcategory } from '@/data/categories';
import { GROUP_LABEL, GROUP_ORDER, PROP, PROPERTIES, methodFor } from '@/data/properties';
import { SCENARIOS } from '@/data/scenarios';
import { useTemplates } from '@/store/templates';
import { useUI, useIsScientist } from '@/store/ui';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/primitives';
import { AgentConsole } from '@/components/ai/AgentConsole';
import { StateFrame } from '@/components/ui/StateFrame';
import { Tag } from '@/components/ui/Pill';
import { runAgent } from '@/agent/engine';

export function TemplatesPage() {
  const [sub, setSub] = useState('ta-c2te-s1');
  const { overrides, set, reset } = useTemplates();
  const standards = useUI((s) => s.standards);
  const role = useUI((s) => s.role);
  const sci = useIsScientist();
  const [runId, setRunId] = useState<string>();
  const found = findSubcategory(sub);
  const props = overrides[sub] ?? found?.sub.propertyTemplate ?? [];
  const canEdit = role === 'admin';
  const limits = Object.fromEntries(SCENARIOS.flatMap((s) => s.targets.filter((t) => t.std).map((t) => [`${s.subcategoryId}:${t.propertyId}`, t.std!])));

  const suggest = () => {
    const extra = PROPERTIES.filter((p) => !props.includes(p.id) && p.id !== 'cost' && (p.group === 'durability' || p.group === 'mechanical')).slice(0, 2);
    setRunId(
      runAgent({
        id: `tpl.${sub}`,
        title: 'Suggest template',
        agent: 'classifier',
        events: [
          { t: 'orb', state: 'connecting', label: `Reviewing ${found?.sub.name} template…` },
          { t: 'plan', steps: ['Read standard', 'Compare with similar products', 'Suggest properties'] },
          { t: 'step', index: 0, status: 'running' },
          { t: 'tool', name: 'lookup_standard', args: `"${found?.sub.defaultStandard}"`, result: 'clauses loaded', ms: 600 },
          { t: 'step', index: 0, status: 'done' },
          { t: 'step', index: 1, status: 'running' },
          { t: 'tool', agent: 'benchmark', name: 'compare_values', args: `"${sub}"`, result: `${extra.length} gaps`, ms: 700 },
          { t: 'step', index: 1, status: 'done' },
          { t: 'step', index: 2, status: 'running' },
          ...extra.map((e) => ({ t: 'think' as const, text: `Add ${e.name} — commonly reported by competitors.` })),
          { t: 'effect', run: () => set(sub, [...props, ...extra.map((e) => e.id)]) },
          { t: 'step', index: 2, status: 'done' },
          { t: 'done', summary: `Added ${extra.length} suggested properties` },
        ],
      }),
    );
  };

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Property templates"
        right={
          <div className="flex gap-2">
            <Button variant="primary" onClick={suggest}>
              <Sparkles size={16} /> Suggest template
            </Button>
            {overrides[sub] && (
              <Button variant="secondary" onClick={() => reset(sub)}>
                <RotateCcw size={16} /> Reset
              </Button>
            )}
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="card scroll-thin sticky top-0 max-h-[calc(100dvh-var(--header-h)-56px)] self-start overflow-auto p-2">
          {CATEGORIES.map((c) => (
            <div key={c.id} className="mb-2">
              <div className="eyebrow px-2.5 pb-1 pt-2">{c.name}</div>
              {c.subcategories.map((s) => (
                <button key={s.id} onClick={() => setSub(s.id)} className={`flex min-h-8 w-full items-center rounded-md px-2.5 py-1 text-left text-sm transition-colors ${sub === s.id ? 'bg-accent-soft font-medium text-accent' : 'text-ink2 hover:bg-surface2 hover:text-ink'}`}>
                  {s.name}
                  {overrides[s.id] && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-borderline" title="Edited" />}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {runId && <AgentConsole runId={runId} />}
          {!canEdit && <StateFrame state="read-only" message="Admins edit templates" />}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <span className="font-medium">{found?.sub.name}</span>
              {sci && (
                <Tag tone="neutral" className="mono">
                  {found?.sub.defaultStandard}
                </Tag>
              )}
              <span className="ml-auto text-xs text-ink3">{props.length} properties</span>
            </div>
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Property</th>
                  <th className="th">Unit</th>
                  {sci && <th className="th">Test method</th>}
                  {sci && <th className="th">Standard limit</th>}
                  <th className="th w-10" />
                </tr>
              </thead>
              {GROUP_ORDER.map((g) => {
                const rows = props.filter((id) => PROP[id]?.group === g);
                if (!rows.length) return null;
                return (
                  <tbody key={g}>
                    <tr>
                      <td colSpan={sci ? 5 : 3} className="eyebrow border-b border-line bg-surface2/60 px-2.5 py-1">
                        {GROUP_LABEL[g]} · {rows.length}
                      </td>
                    </tr>
                    {rows.map((id) => (
                      <tr key={id}>
                        <td className="td">{sci ? PROP[id]?.name : PROP[id]?.plainName}</td>
                        <td className="td text-xs text-ink3">{PROP[id]?.unit}</td>
                        {sci && <td className="td mono text-xs">{methodFor(id, standards)}</td>}
                        {sci && <td className="td mono text-xs text-ink2">{limits[`${sub}:${id}`] ?? '—'}</td>}
                        <td className="td">
                          {canEdit && (
                            <button onClick={() => set(sub, props.filter((x) => x !== id))} className="btn btn-ghost btn-sm btn-icon" aria-label="Remove property">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
            {canEdit && (
              <div className="flex items-center gap-2 border-t border-line px-5 py-4">
                <Plus size={16} className="text-ink3" />
                <select className="input input-sm w-72" value="" onChange={(e) => e.target.value && set(sub, [...props, e.target.value])}>
                  <option value="">Add property…</option>
                  {PROPERTIES.filter((p) => !props.includes(p.id) && p.id !== 'cost').map((p) => (
                    <option key={p.id} value={p.id}>
                      {GROUP_LABEL[p.group].split(' ')[0]} · {sci ? p.name : p.plainName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
