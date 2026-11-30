import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { PlotMouseEvent, PlotSelectionEvent } from 'plotly.js';
import type { Data, Layout } from './plotTypes';
import Plotly from '@/charts/plotly';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { prefersReducedMotion } from '@/lib/motion';
import { fmt } from './traces/colorscales';
import type { Geom } from './views/common';

type V3 = { x: number; y: number; z: number };
type Cam = { eye: V3; up?: V3 };

/** Orbit from one camera to another along a spherical arc (not a straight line through the cube). */
function flyCamera(gd: HTMLElement, from: Cam, to: Cam, done: () => void): () => void {
  const sph = (e: V3) => {
    const r = Math.hypot(e.x, e.y, e.z) || 1;
    return { r, th: Math.atan2(e.y, e.x), ph: Math.acos(Math.max(-1, Math.min(1, e.z / r))) };
  };
  const a = sph(from.eye);
  const b = sph(to.eye);
  let dth = b.th - a.th;
  while (dth > Math.PI) dth -= 2 * Math.PI;
  while (dth < -Math.PI) dth += 2 * Math.PI;
  const t0 = performance.now();
  const D = 780;
  let raf = 0;
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / D);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // cubic in-out
    const r = a.r + (b.r - a.r) * e;
    const th = a.th + dth * e;
    const ph = a.ph + (b.ph - a.ph) * e;
    const eye = k >= 1 ? to.eye : { x: r * Math.sin(ph) * Math.cos(th), y: r * Math.sin(ph) * Math.sin(th), z: r * Math.cos(ph) };
    void Plotly.relayout(gd, (k >= 1 ? { 'scene.camera': to } : { 'scene.camera.eye': eye }) as never);
    if (k < 1) raf = requestAnimationFrame(step);
    else done();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

const dist3 = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

interface Hov {
  cx: number;
  cy: number;
  r: number;
  x?: number;
  y?: number;
}

export interface Figure {
  data: Data[];
  layout: Partial<Layout>;
}

export interface HoverInfo {
  id: string;
  /** container-relative pixel box of the hovered point */
  box: { x0: number; x1: number; y0: number; y1: number };
  point: Record<string, unknown>;
}

type GD = HTMLDivElement & {
  on: (ev: string, fn: (e: unknown) => void) => void;
  removeAllListeners?: (ev: string) => void;
  _fullLayout?: { _size?: { l: number; t: number; w: number; h: number }; width?: number; height?: number; scene?: { camera?: Cam } };
};

/**
 * Thin react wrapper over Plotly.react: theme-neutral, no mode bar, events routed to callbacks,
 * ResizeObserver → Plots.resize (100 ms debounce), page scroll wins unless ⌘/Ctrl is held on 2D plots.
 */
export function PlotHost({
  figure,
  ariaLabel,
  is3d,
  onHover,
  onUnhover,
  onClick,
  onSelected,
  onRelayout,
  onRestyle,
  onGeom,
  dimmed,
  className,
  children,
}: {
  figure: Figure;
  ariaLabel: string;
  is3d?: boolean;
  onHover?: (h: HoverInfo) => void;
  onUnhover?: () => void;
  onClick?: (id: string | null, e: MouseEvent | undefined, point: Record<string, unknown> | null) => void;
  onSelected?: (ids: string[] | null) => void;
  onRelayout?: (e: Record<string, unknown>) => void;
  onRestyle?: (e: unknown) => void;
  onGeom?: (g: Geom) => void;
  dimmed?: boolean;
  className?: string;
  children?: (geom: Geom | null) => ReactNode;
}) {
  const ref = useRef<GD>(null);
  const handlers = useRef({ onHover, onUnhover, onClick, onSelected, onRelayout, onRestyle, onGeom });
  useLayoutEffect(() => {
    handlers.current = { onHover, onUnhover, onClick, onSelected, onRelayout, onRestyle, onGeom };
  });
  const [geom, setGeom] = useState<Geom | null>(null);
  const bound = useRef(false);
  const introDone = useRef(false);
  const flight = useRef<{ to: Cam; cancel: () => void } | null>(null);
  const [hov, setHov] = useState<Hov | null>(null);

  const readGeom = () => {
    const gd = ref.current;
    const s = gd?._fullLayout?._size;
    if (!gd || !s) return;
    const g = { l: s.l, t: s.t, w: s.w, h: s.h, width: gd.clientWidth, height: gd.clientHeight };
    setGeom((old) => (old && old.l === g.l && old.t === g.t && old.w === g.w && old.h === g.h && old.width === g.width ? old : g));
    handlers.current.onGeom?.(g);
  };

  useEffect(() => {
    const gd = ref.current;
    if (!gd) return;
    let alive = true;
    const reduced = prefersReducedMotion();
    let fig: Figure = figure;
    // 3D: when the store camera jumps (Iso / Top / Front / Side), fly there instead of snapping
    const target = (figure.layout as { scene?: { camera?: Cam } }).scene?.camera;
    const cur = gd._fullLayout?.scene?.camera;
    let fly: Cam | null = null;
    if (is3d && !reduced && target?.eye && cur?.eye) {
      if (flight.current) {
        // already flying: keep the current position, restart only if the destination changed
        if (dist3(flight.current.to.eye, target.eye) > 0.05) {
          flight.current.cancel();
          flight.current = null;
          if (dist3(cur.eye, target.eye) > 0.15) fly = target;
        }
        if (flight.current || fly) fig = { ...figure, layout: { ...figure.layout, scene: { ...(figure.layout as { scene?: object }).scene, camera: { eye: cur.eye, up: cur.up ?? target.up } } } as Partial<Layout> };
      } else if (dist3(cur.eye, target.eye) > 0.15) {
        fly = target;
        fig = { ...figure, layout: { ...figure.layout, scene: { ...(figure.layout as { scene?: object }).scene, camera: { eye: cur.eye, up: cur.up ?? target.up } } } as Partial<Layout> };
      }
    }
    // 2D: the first render grows every marker from nothing
    const first = !introDone.current;
    introDone.current = true;
    const popIdx: number[] = [];
    let drawData = fig.data;
    if (first && !is3d && !reduced) {
      drawData = fig.data.map((tr, i) => {
        const m = (tr as { marker?: { size?: number | number[] } }).marker;
        if ((tr as { type?: string }).type !== 'scatter' || m?.size === undefined || !String((tr as { mode?: string }).mode ?? '').includes('markers')) return tr;
        popIdx.push(i);
        return { ...tr, marker: { ...m, size: Array.isArray(m.size) ? m.size.map(() => 0) : 0 } };
      });
    }
    void Plotly.react(gd, drawData as never, fig.layout as never, { displayModeBar: false, displaylogo: false, responsive: false, scrollZoom: true, doubleClick: 'reset' }).then(() => {
      if (alive && popIdx.length) {
        void Plotly.animate(
          gd,
          { data: popIdx.map((i) => ({ marker: { size: (figure.data[i] as { marker: { size: unknown } }).marker.size } })), traces: popIdx } as never,
          { transition: { duration: 650, easing: 'cubic-out' }, frame: { duration: 650, redraw: false } },
        );
      }
      if (alive && fly) {
        const to = fly;
        const cancel = flyCamera(gd, { eye: cur!.eye, up: cur!.up }, to, () => (flight.current = null));
        flight.current = { to, cancel };
      }
      if (!alive) return;
      readGeom();
      if (bound.current) return;
      bound.current = true;
      gd.on('plotly_hover', (ev) => {
        const e = ev as PlotMouseEvent & { points: (PlotMouseEvent['points'][number] & { bbox?: HoverInfo['box'] })[] };
        const p = e.points?.[0];
        if (!p) return;
        const id = (p.customdata as unknown as string) ?? (p.data as { customdata?: unknown })?.customdata;
        if (typeof id !== 'string') return;
        const box = p.bbox ?? { x0: 0, x1: 0, y0: 0, y1: 0 };
        if (box.x1 - box.x0 > 0 || box.y1 - box.y0 > 0) setHov({ cx: (box.x0 + box.x1) / 2, cy: (box.y0 + box.y1) / 2, r: Math.max(16, box.x1 - box.x0 + 12), x: typeof p.x === 'number' ? p.x : undefined, y: typeof p.y === 'number' ? p.y : undefined });
        handlers.current.onHover?.({ id, box, point: p as unknown as Record<string, unknown> });
      });
      gd.on('plotly_unhover', () => {
        setHov(null);
        handlers.current.onUnhover?.();
      });
      gd.on('plotly_click', (ev) => {
        const e = ev as PlotMouseEvent;
        const p = e.points?.[0];
        const id = p ? (p.customdata as unknown as string) : null;
        handlers.current.onClick?.(typeof id === 'string' ? id : null, e.event as MouseEvent | undefined, (p as unknown as Record<string, unknown>) ?? null);
      });
      gd.on('plotly_selected', (ev) => {
        const e = ev as PlotSelectionEvent | undefined;
        if (!e) return handlers.current.onSelected?.(null);
        const ids = e.points.map((p) => p.customdata as unknown as string).filter((x) => typeof x === 'string');
        handlers.current.onSelected?.([...new Set(ids)]);
      });
      gd.on('plotly_deselect', () => handlers.current.onSelected?.(null));
      gd.on('plotly_relayout', (ev) => {
        if (!flight.current) handlers.current.onRelayout?.(ev as Record<string, unknown>);
        readGeom();
      });
      gd.on('plotly_restyle', (ev) => handlers.current.onRestyle?.(ev));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figure]);

  // resize: debounced 100 ms
  useEffect(() => {
    const gd = ref.current;
    if (!gd) return;
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => {
        void Promise.resolve(Plotly.Plots.resize(gd)).then(readGeom);
      }, 100);
    });
    ro.observe(gd);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      if (ref.current) Plotly.purge(ref.current);
    },
    [],
  );

  // page scroll wins over wheel-zoom unless ⌘/Ctrl is held (2D only; 3D zooms on wheel)
  useEffect(() => {
    const gd = ref.current;
    if (!gd || is3d) return;
    const h = (e: WheelEvent) => {
      if (!e.metaKey && !e.ctrlKey) e.stopPropagation();
    };
    gd.addEventListener('wheel', h, { capture: true });
    return () => gd.removeEventListener('wheel', h, { capture: true });
  }, [is3d]);

  const reducedUI = prefersReducedMotion();
  const lineCls = 'pointer-events-none absolute border-accent/40 transition-[left,top,width,height] duration-150 ease-out';
  const tagCls = 'mono pointer-events-none absolute z-10 rounded bg-ink px-1.5 py-0.5 text-[10px] leading-4 text-bg shadow-pop';
  return (
    <motion.div
      className={cn('relative h-full w-full', className)}
      role="img"
      aria-label={ariaLabel}
      initial={reducedUI ? false : { opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
      <div ref={ref} className={cn('absolute inset-0 transition-opacity duration-150', dimmed && 'opacity-40')} />
      {hov && (
        <>
          {!is3d && geom && (
            <>
              <span className={cn(lineCls, 'border-l border-dashed')} style={{ left: hov.cx, top: hov.cy, height: Math.max(0, geom.t + geom.h - hov.cy) }} />
              <span className={cn(lineCls, 'border-t border-dashed')} style={{ left: geom.l, top: hov.cy, width: Math.max(0, hov.cx - geom.l) }} />
              {hov.x !== undefined && (
                <span className={tagCls} style={{ left: hov.cx, top: geom.t + geom.h + 4, transform: 'translateX(-50%)' }}>
                  {fmt(hov.x)}
                </span>
              )}
              {hov.y !== undefined && (
                <span className={tagCls} style={{ left: Math.max(2, geom.l - 6), top: hov.cy, transform: 'translate(-100%, -50%)' }}>
                  {fmt(hov.y)}
                </span>
              )}
            </>
          )}
          <motion.span
            className="pointer-events-none absolute left-0 top-0 z-10"
            initial={{ x: hov.cx, y: hov.cy, opacity: 0, scale: 0.4 }}
            animate={{ x: hov.cx, y: hov.cy, opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 32, opacity: { duration: 0.12 } }}
          >
            <span className="absolute rounded-full border-2 border-accent bg-accent/10" style={{ width: hov.r, height: hov.r, left: -hov.r / 2, top: -hov.r / 2 }} />
            {!reducedUI && (
              <motion.span
                className="absolute rounded-full border border-accent"
                style={{ width: hov.r, height: hov.r, left: -hov.r / 2, top: -hov.r / 2 }}
                animate={{ scale: [1, 1.9], opacity: [0.55, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
          </motion.span>
        </>
      )}
      {children?.(geom)}
    </motion.div>
  );
}
