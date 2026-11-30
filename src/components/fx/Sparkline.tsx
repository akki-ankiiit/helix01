import { useId } from 'react';

/**
 * Compact trend chart for small count series: accent line over a soft area,
 * hairline baseline, a dot per value and a highlighted last point.
 * The scale starts at 0 so counts stay honest.
 */
export function Sparkline({ values, height = 72, labels }: { values: number[]; height?: number; labels?: string[] }) {
  const id = useId();
  const W = 260;
  const H = height;
  const PAD_X = 6;
  const PAD_TOP = 10;
  const PAD_BOTTOM = 4;
  const n = values.length;
  const max = Math.max(...values, 1);
  const x = (i: number) => (n <= 1 ? W / 2 : PAD_X + (i * (W - PAD_X * 2)) / (n - 1));
  const y = (v: number) => PAD_TOP + (1 - v / max) * (H - PAD_TOP - PAD_BOTTOM);
  const pts = values.map((v, i) => ({ x: x(i), y: y(v), v }));
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
  const area = n ? `${line} L${x(n - 1).toFixed(2)},${H} L${x(0).toFixed(2)},${H} Z` : '';
  const last = pts[n - 1];

  return (
    <div className="text-accent">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`Activity trend: ${values.join(', ')}`} className="block overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--accent)', stopOpacity: 0.22 }} />
            <stop offset="100%" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} style={{ stroke: 'var(--line)' }} strokeWidth={1} />
        {area && <path d={area} fill={`url(#${id})`} />}
        {area && <path d={line} fill="none" stroke="var(--accent)" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />}
        {pts.map((p, i) =>
          i === n - 1 ? null : <circle key={i} cx={p.x} cy={p.y} r={2} style={{ fill: 'var(--surface)', stroke: 'var(--accent)' }} strokeWidth={1.25}><title>{`${labels?.[i] ?? i + 1}: ${p.v}`}</title></circle>,
        )}
        {last && (
          <g>
            <circle cx={last.x} cy={last.y} r={5} style={{ fill: 'var(--accent)', fillOpacity: 0.18 }} />
            <circle cx={last.x} cy={last.y} r={2.75} style={{ fill: 'var(--accent)' }}><title>{`Today: ${last.v}`}</title></circle>
          </g>
        )}
      </svg>
      {labels && (
        <div className="mono mt-2 flex justify-between text-xs text-ink3">
          {labels.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
