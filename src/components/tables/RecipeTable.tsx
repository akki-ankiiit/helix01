import { motion } from 'framer-motion';
import { Copy, Repeat2 } from 'lucide-react';
import type { Trial } from '@/types';
import { MAT } from '@/data/rawMaterials';
import { costPerKg, recipeTotal } from '@/lib/cost';
import { checkCost, checkRecipe, errorLabel } from '@/lib/validate';
import { StatusPill } from '@/components/ui/Pill';
import { cn } from '@/lib/cn';

/** Ingredients as rows, trials as columns, % by weight. Cost is computed live from master prices. */
export function RecipeTable({
  trials,
  ceiling,
  readOnly,
  highlight,
  onCell,
  onDuplicate,
  onSwap,
  summary,
}: {
  /** Non-scientist view: only cost and the constraint check per batch */
  summary?: boolean;
  trials: Trial[];
  ceiling?: number;
  readOnly?: boolean;
  /** trialId → set of changed materialIds (for diff highlighting) */
  highlight?: Record<string, Set<string>>;
  onCell?: (trialId: string, materialId: string, v: number) => void;
  onDuplicate?: (trialId: string) => void;
  onSwap?: (materialId: string) => void;
}) {
  const mats = [...new Set(trials.flatMap((t) => Object.keys(t.recipe)))];
  return (
    <div className="scroll-thin overflow-auto rounded-xl border border-line">
      <table className="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th className="th sticky left-0 z-10 min-w-[170px] sm:min-w-[240px]">{summary ? 'Batch' : 'Material'}</th>
            {trials.map((t) => (
              <th key={t.id} className="th min-w-[88px] text-right">
                <div className="flex items-center justify-end gap-1">
                  <span className="text-ink">{t.id}</span>
                  {!readOnly && onDuplicate && !summary && (
                    <button title={`Duplicate ${t.id}`} aria-label={`Duplicate ${t.id}`} onClick={() => onDuplicate(t.id)} className="grid h-6 w-6 place-items-center rounded-md text-ink3 hover:bg-surface hover:text-accent">
                      <Copy size={14} />
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={summary ? 'hidden' : undefined}>
          {mats.map((m) => (
            <tr key={m} className="group">
              <td className="td sticky left-0 z-10 bg-surface">
                <div className="flex items-center gap-2">
                  <span className="flex-1">{MAT[m]?.name ?? m}</span>
                  <span className="mono text-xs text-ink3">₹{MAT[m]?.pricePerKg}</span>
                  {!readOnly && onSwap && (
                    <button title="Swap material" aria-label={`Swap ${MAT[m]?.name ?? m}`} onClick={() => onSwap(m)} className="grid h-6 w-6 place-items-center rounded-md text-ink3 opacity-0 hover:bg-surface2 hover:text-accent group-hover:opacity-100">
                      <Repeat2 size={14} />
                    </button>
                  )}
                </div>
              </td>
              {trials.map((t) => {
                const v = t.recipe[m];
                const meta = t.meta[m];
                const changed = highlight?.[t.id]?.has(m);
                return (
                  <motion.td key={t.id} layout className={cn('td relative p-0 text-right', changed && 'bg-[var(--pass-soft)]')}>
                    {/* filled by the agent: a quiet accent tick on the cell edge, not a tinted cell or a face */}
                    {meta?.by === 'helix' && <span title="Filled by Carothers" className="pointer-events-none absolute inset-y-2.5 left-0 w-[2px] rounded-full bg-accent/50" />}
                    {readOnly || v === undefined ? (
                      <span className={cn('mono block px-2.5', v === undefined && 'text-ink3', changed && 'font-semibold text-pass')}>{v === undefined ? '—' : v.toFixed(2)}</span>
                    ) : (
                      <div className="relative">
                        <input
                          key={v.toFixed(2)}
                          inputMode="decimal"
                          defaultValue={v.toFixed(2)}
                          aria-label={`${MAT[m]?.name ?? m} in ${t.id} (% w/w)`}
                          onBlur={(e) => {
                            const n = Math.round(Number(e.target.value) * 100) / 100;
                            if (Number.isFinite(n) && n !== v) onCell?.(t.id, m, n);
                            else e.target.value = v.toFixed(2);
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                          className={cn('mono h-9 w-full bg-transparent px-2.5 text-right text-sm outline-none focus:bg-surface focus:shadow-glow', changed && 'font-semibold text-pass')}
                        />
                        {meta?.by === 'user' && <span title="Edited by you" className="pointer-events-none absolute inset-y-2.5 left-0 w-[2px] rounded-full bg-ink3/60" />}
                      </div>
                    )}
                  </motion.td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className={cn('bg-surface2', summary && 'hidden')}>
            <td className="td sticky left-0 bg-surface2 font-medium">Total</td>
            {trials.map((t) => {
              const err = checkRecipe(t.recipe);
              return (
                <td key={t.id} className={cn('td mono text-right font-medium', err && 'bg-[var(--fail-soft)] text-fail')}>
                  {recipeTotal(t.recipe).toFixed(2)}
                  {err && <div className="text-xs">≠ 100 %</div>}
                </td>
              );
            })}
          </tr>
          <tr className="bg-surface2">
            <td className="td sticky left-0 bg-surface2 font-medium">{summary ? 'Price per kg (₹)' : 'Cost / kg (₹)'}</td>
            {trials.map((t) => {
              const c = costPerKg(t.recipe);
              const err = checkCost(c, ceiling);
              return (
                <td key={t.id} className={cn('td mono text-right font-medium', err && 'text-fail')} title={err ? errorLabel(err) : undefined}>
                  {c.toFixed(2)}
                </td>
              );
            })}
          </tr>
          <tr className="bg-surface2">
            <td className="td sticky left-0 bg-surface2 font-medium">{summary ? 'Within budget' : 'Constraint check'}</td>
            {trials.map((t) => {
              const rec = checkRecipe(t.recipe);
              const cost = checkCost(costPerKg(t.recipe), ceiling);
              const near = !cost && ceiling !== undefined && costPerKg(t.recipe) > ceiling * 0.97;
              return (
                <td key={t.id} className="td text-right">
                  <StatusPill status={rec || cost ? 'fail' : near ? 'borderline' : 'pass'} label={rec ? '≠ 100 %' : cost && cost.kind === 'cost-over-ceiling' ? `+${cost.overPct} %` : near ? 'Near' : 'Pass'} />
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
