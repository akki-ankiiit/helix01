import { NavLink, useLocation } from 'react-router-dom';
import { Atom, Crosshair, FlaskConical, LayoutTemplate, ListTodo, PanelLeftClose, PanelLeftOpen, Plus, ScrollText, Settings2, TestTubes, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useUI } from '@/store/ui';
import { useProjects } from '@/store/project';
import { useRunningCount } from '@/store/tasks';
import { cn } from '@/lib/cn';
import { Wordmark, LogoMark } from './Wordmark';
import { ModeSwitch } from './ModeSwitch';
import { CrewMonitor } from '@/features/crew-monitor/CrewMonitor';
import { RailStack } from '@/features/crew-monitor/RailStack';
import { HumanAvatar } from '@/components/agents/AgentTag';

type Item = { to: string; label: string; icon: typeof FlaskConical; count?: 'projects' | 'running' };
const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Research',
    items: [
      { to: '/projects', label: 'Projects', icon: FlaskConical, count: 'projects' },
      { to: '/benchmarks', label: 'Benchmarks', icon: Crosshair },
      { to: '/raw-materials', label: 'Raw materials', icon: TestTubes },
      { to: '/templates', label: 'Templates', icon: LayoutTemplate },
    ],
  },
  {
    title: 'Output',
    items: [
      { to: '/reports', label: 'Reports', icon: ScrollText },
      { to: '/tasks', label: 'Task queue', icon: ListTodo, count: 'running' },
    ],
  },
  { title: 'Crew', items: [{ to: '/agents', label: 'Agents', icon: Atom }] },
];

const ROLE_LABEL = { chemist: 'Chemist', technician: 'Technician', reviewer: 'Reviewer', admin: 'Admin' };

function NavItem({ item, rail, onNavigate, layoutKey }: { item: Item; rail?: boolean; onNavigate: () => void; layoutKey: string }) {
  const { pathname } = useLocation();
  const projects = useProjects((s) => s.projects.length);
  const running = useRunningCount();
  const active = pathname === item.to || (pathname.startsWith(item.to + '/') && !(item.to === '/projects' && pathname === '/projects/new'));
  const n = item.count === 'projects' ? projects : item.count === 'running' ? running : 0;
  const Icon = item.icon;
  return (
    <NavLink to={item.to} onClick={onNavigate} title={rail ? item.label : undefined} aria-current={active ? 'page' : undefined} className={cn('nav-item outline-none focus-visible:shadow-glow', rail ? 'w-10 justify-center' : 'gap-3 px-2.5')}>
      {active && <motion.span layoutId={`nav-active-${layoutKey}`} transition={{ type: 'spring', stiffness: 480, damping: 38 }} className="absolute inset-0 rounded-lg bg-surface2 shadow-[inset_0_0_0_1px_var(--line)]" />}
      {active && !rail && <motion.span layoutId={`nav-bar-${layoutKey}`} transition={{ type: 'spring', stiffness: 480, damping: 38 }} className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-accent" />}
      <Icon size={18} className={cn('nav-ico relative', active ? 'text-accent' : 'text-ink3')} />
      {!rail && <span className={cn('relative flex-1 truncate', active && 'text-ink')}>{item.label}</span>}
      {!rail && n > 0 && (
        <span className={cn('mono relative grid h-5 min-w-5 place-items-center rounded-md px-1.5 text-xs', item.count === 'running' ? 'bg-accent-soft text-accent' : 'text-ink3')}>{n}</span>
      )}
      {rail && item.count === 'running' && n > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-surface" />}
    </NavLink>
  );
}

function SidebarBody({ onNavigate, rail, layoutKey }: { onNavigate: () => void; rail?: boolean; layoutKey: string }) {
  const role = useUI((s) => s.role);
  const userName = useUI((s) => s.userName);
  const set = useUI((s) => s.set);
  const { pathname } = useLocation();
  return (
    <div className={cn('flex h-full flex-col', rail ? 'items-center px-3' : 'px-3')}>
      {/* brand row: same height as the top bar so the two read as one band */}
      <div className={cn('flex h-[var(--header-h)] shrink-0 items-center', rail ? 'justify-center' : 'justify-between pl-1.5')}>
        {rail ? (
          <button onClick={() => set({ sidebarCollapsed: false })} className="group relative grid place-items-center outline-none" title="Expand sidebar" aria-label="Expand sidebar">
            <span className="transition-opacity group-hover:opacity-0"><LogoMark /></span>
            <PanelLeftOpen size={18} className="absolute text-ink2 opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        ) : (
          <>
            <NavLink to="/projects" onClick={onNavigate} className="rounded-lg outline-none focus-visible:shadow-glow">
              <Wordmark />
            </NavLink>
            <button onClick={() => set({ sidebarCollapsed: true })} className="btn btn-ghost btn-icon btn-sm hidden lg:inline-flex" title="Collapse sidebar" aria-label="Collapse sidebar">
              <PanelLeftClose />
            </button>
          </>
        )}
      </div>

      <NavLink
        to="/projects/new"
        onClick={onNavigate}
        title={rail ? 'New formulation' : undefined}
        className={cn('btn btn-primary mt-2 shrink-0', rail ? 'btn-icon h-10 w-10' : 'btn-md w-full justify-start', pathname === '/projects/new' && 'pointer-events-none opacity-60')}
      >
        <Plus />
        {!rail && 'New formulation'}
      </NavLink>

      <nav className={cn('mt-5 shrink-0 space-y-5', rail && 'flex flex-col items-center')} aria-label="Main">
        {GROUPS.map((g) => (
          <div key={g.title} className={cn(rail && 'flex flex-col items-center gap-1')}>
            {rail ? <span className="mb-1 h-px w-6 bg-line first:hidden" /> : <div className="eyebrow mb-1.5 px-2.5">{g.title}</div>}
            <div className={cn('space-y-0.5', rail && 'flex flex-col items-center')}>
              {g.items.map((it) => (
                <NavItem key={it.to} item={it} rail={rail} onNavigate={onNavigate} layoutKey={layoutKey} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* live crew monitor: takes the remaining height and scrolls inside itself */}
      <div className={cn('mt-5 flex min-h-0 flex-1 flex-col', rail && 'w-full items-center')}>{rail ? <RailStack /> : <CrewMonitor />}</div>

      {!rail && (
        <div className="mt-3 lg:hidden">
          <ModeSwitch full />
        </div>
      )}

      <div className={cn('mt-3 flex h-16 shrink-0 items-center border-t border-line', rail ? 'w-full flex-col justify-center gap-2 py-3 h-auto' : 'gap-3 px-1')}>
        <HumanAvatar name={userName} size={32} className="bg-accent-soft text-accent ring-0" />
        {!rail && (
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-ink">{userName}</div>
            <div className="text-xs text-ink3">{ROLE_LABEL[role]}</div>
          </div>
        )}
        <NavLink
          to="/settings"
          onClick={onNavigate}
          title="Settings"
          aria-label="Settings"
          className={({ isActive }) => cn('btn btn-icon btn-sm', isActive ? 'bg-accent-soft text-accent' : 'btn-ghost')}
        >
          <Settings2 />
        </NavLink>
      </div>
    </div>
  );
}

export function Sidebar() {
  const open = useUI((s) => s.navOpen);
  const rail = useUI((s) => s.sidebarCollapsed);
  const set = useUI((s) => s.set);
  const close = () => set({ navOpen: false });
  return (
    <>
      <aside className="app-sidebar hidden border-r border-line bg-surface lg:block">
        <SidebarBody onNavigate={() => {}} rail={rail} layoutKey="desk" />
      </aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[min(288px,86vw)] border-r border-line bg-surface shadow-pop lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <button onClick={close} className="btn btn-ghost btn-icon btn-sm absolute right-3 top-3 z-10" aria-label="Close menu">
                <X />
              </button>
              <SidebarBody onNavigate={close} layoutKey="mobile" />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
