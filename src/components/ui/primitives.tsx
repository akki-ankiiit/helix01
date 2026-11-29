import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { EASE } from '@/lib/motion';

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('card', className)} {...rest}>
      {children}
    </div>
  );
}

/** Page header: serif title, muted description, actions on the right (stack on small screens). */
export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="page-header">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="h1">{title}</h1>
        {sub && <p className="lead mt-1.5 max-w-2xl">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}
export const SectionTitle = PageHeader;

/** Section heading inside a page or panel. */
export function SectionHeading({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="h3">{title}</h2>
        {sub && <p className="mt-1 text-sm text-ink2">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items, className }: { value: T; onChange: (v: T) => void; items: { id: T; label: ReactNode }[]; className?: string }) {
  return (
    <div role="tablist" className={cn('no-scrollbar inline-flex h-9 max-w-full shrink-0 items-center overflow-x-auto rounded-lg border border-line bg-surface2 p-[3px]', className)}>
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => onChange(it.id)}
          className={cn('relative h-full whitespace-nowrap rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:shadow-glow', value === it.id ? 'text-ink' : 'text-ink3 hover:text-ink')}
        >
          {value === it.id && <motion.span layoutId={`tab-${items.map((i) => i.id).join('')}`} className="absolute inset-0 rounded-md bg-surface shadow-[0_0_0_1px_var(--line),0_1px_2px_rgba(0,0,0,0.05)]" transition={{ duration: 0.2, ease: EASE }} />}
          <span className="relative">{it.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children, className, disabled }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-sm font-medium outline-none transition-colors focus-visible:shadow-glow disabled:opacity-40',
        active ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface text-ink2 hover:border-line2 hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn('relative h-6 w-10 shrink-0 rounded-full outline-none transition-colors focus-visible:shadow-glow', checked ? 'bg-accent' : 'bg-line2')}
      >
        <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={cn('absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]', checked ? 'right-[3px]' : 'left-[3px]')} />
      </button>
      {label}
    </label>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-3', className)} />;
}

export function Drawer({ open, onClose, title, children, width = 520 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-[#0b0b1066] backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            className="fixed right-0 top-0 z-50 flex h-full max-w-full flex-col border-l border-line bg-surface shadow-pop"
            style={{ width }}
            initial={{ x: width }}
            animate={{ x: 0 }}
            exit={{ x: width }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-6">
              <div className="h3 min-w-0 truncate">{title}</div>
              <button ref={closeRef} onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon btn-sm">
                <X size={16} />
              </button>
            </div>
            <div className="scroll-thin flex-1 overflow-auto p-6">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}


export function Modal({ open, onClose, title, children, width = 560 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-[#0b0b1066] p-4 pt-[10vh] backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[84vh] max-w-full overflow-auto rounded-xl border border-line bg-surface shadow-pop"
            style={{ width }}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <div className="flex h-14 items-center justify-between border-b border-line px-6">
              <div className="h3">{title}</div>
              <button onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon btn-sm">
                <X size={16} />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Click-to-open popover anchored under its trigger. */
export function Popover({ trigger, children, align = 'left', width = 300 }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return (
    <div ref={ref} className="relative inline-flex">
      <span onClick={() => setOpen((o) => !o)} className="inline-flex">
        {trigger(open)}
      </span>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className={cn('absolute top-full z-50 mt-2 rounded-xl border border-line bg-surface p-4 text-sm shadow-pop', align === 'right' ? 'right-0' : 'left-0')}
            style={{ width }}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink3">{hint}</span>}
    </div>
  );
}

export function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[]; className?: string }) {
  return (
    <select className={cn('input', className)} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        return (
          <option key={v} value={v}>
            {l}
          </option>
        );
      })}
    </select>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-surface2', className)}>
      <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: `${Math.round(value * 100)}%` }} transition={{ duration: 0.3 }} />
    </div>
  );
}

export function ScoreBar({ value, label, tone = 'ink' }: { value: number; label: string; tone?: 'ink' | 'accent' | 'pass' | 'borderline' | 'fail' }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-24 shrink-0 truncate text-ink2">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface2">
        <motion.div className="h-full rounded-full" style={{ background: tone === 'ink' ? 'var(--text-2)' : `var(--${tone})` }} initial={{ width: 0 }} animate={{ width: `${value * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
      </div>
      <span className="mono w-10 shrink-0 text-right text-ink">{value.toFixed(2)}</span>
    </div>
  );
}

/** Every chart in Helix sits in this frame: same padding, title style and plot height, so axes line up across cards. */
export function ChartFrame({ title, right, height = 200, children, className }: { title: ReactNode; right?: ReactNode; height?: number; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col rounded-xl border border-line bg-surface p-4', className)}>
      <div className="mb-3 flex min-h-6 items-center justify-between gap-3">
        <div className="eyebrow truncate">{title}</div>
        {right}
      </div>
      <div className="min-w-0" style={{ height }}>
        {children}
      </div>
    </div>
  );
}

/** Shared Recharts styling: mono 12 px ticks, no axis lines, hairline grid. */
export const CHART_AXIS = {
  tick: { fontSize: 12, fill: 'var(--text-3)', fontFamily: 'IBM Plex Mono, monospace' },
  axisLine: false,
  tickLine: false,
} as const;
export const CHART_TOOLTIP = {
  contentStyle: { fontSize: 12, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, boxShadow: 'var(--shadow-lg)', color: 'var(--text)' },
  cursor: { fill: 'var(--secondary)' },
} as const;
