/** Mini bar sparkline in mono, the reference's "Speed" panel. Values 0–1. */
export function Sparkline({ values, height = 44, labels }: { values: number[]; height?: number; labels?: string[] }) {
  const max = Math.max(...values, 1e-6);
  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label={`Sparkline of ${values.length} values`}>
        {values.map((v, i) => (
          <span key={i} className="flex-1 rounded-full bg-ink2/50" style={{ height: `${Math.max(8, (v / max) * 100)}%` }} />
        ))}
      </div>
      {labels && (
        <div className="mono mt-2 flex justify-between text-xs text-ink3">
          {labels.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
