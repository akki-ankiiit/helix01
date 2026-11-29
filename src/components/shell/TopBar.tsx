import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Menu, Moon, Search, Sparkles, Sun } from 'lucide-react';
import { useProjects } from '@/store/project';
import { useUI } from '@/store/ui';
import { useTheme } from '@/store/theme';
import { useRunningCount } from '@/store/tasks';
import { BENCHMARKS } from '@/data/benchmarks';
import { COPY } from '@/data/copy';
import type { Mode, StageId } from '@/types';
import { ModeSwitch } from './ModeSwitch';

const SECTION: Record<string, string> = {
  projects: 'Projects',
  benchmarks: 'Benchmarks',
  'raw-materials': 'Raw materials',
  templates: 'Templates',
  reports: 'Reports',
  tasks: 'Task queue',
  agents: 'Agents',
  settings: 'Settings',
  onboarding: 'Welcome',
  playground: 'Playground',
};
const STAGES = ['literature', 'pathways', 'trials', 'results', 'analysis', 'final'];

function useCrumbs(mode: Mode): { label: string; to?: string }[] {
  const { pathname, hash } = useLocation();
  const projects = useProjects((s) => s.projects);
  const parts = pathname.split('/').filter(Boolean);
  const crumbs: { label: string; to?: string }[] = [];
  if (!parts.length) return crumbs;
  crumbs.push({ label: SECTION[parts[0]] ?? parts[0], to: `/${parts[0]}` });
  if (parts[0] === 'projects' && parts[1]) {
    if (parts[1] === 'new') crumbs.push({ label: 'New formulation' });
    else {
      const p = projects.find((x) => x.id === parts[1]);
      crumbs.push({ label: p ? `${p.code} · ${p.name}` : parts[1], to: `/projects/${parts[1]}` });
      if (parts[2] === 'compare') crumbs.push({ label: 'Compare pathways' });
      else if (hash && STAGES.includes(hash.slice(1))) crumbs.push({ label: COPY[`stage.${hash.slice(1) as StageId}`][mode] });
    }
  }
  if (parts[0] === 'benchmarks' && parts[1]) crumbs.push({ label: BENCHMARKS.find((b) => b.id === parts[1])?.name ?? parts[1] });
  return crumbs;
}

export function TopBar() {
  const mode = useUI((s) => s.mode);
  const crumbs = useCrumbs(mode);
  const set = useUI((s) => s.set);
  const askOpen = useUI((s) => s.askOpen);
  const { theme, toggle } = useTheme();
  const running = useRunningCount();
  return (
    <header className="app-topbar flex items-center gap-2 border-b border-line bg-surface px-4 md:gap-3 md:px-6">
      <button onClick={() => set({ navOpen: true })} className="btn btn-ghost btn-icon lg:hidden" aria-label="Open menu">
        <Menu />
      </button>
      <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 items-center gap-1 text-sm sm:flex">
        {crumbs.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight size={16} className="shrink-0 text-ink3/70" />}
            {c.to && i < crumbs.length - 1 ? (
              <Link to={c.to} className="truncate rounded-md px-1.5 py-1 text-ink3 transition-colors hover:bg-surface2 hover:text-ink">
                {c.label}
              </Link>
            ) : (
              <span className="truncate px-1.5 font-medium text-ink" aria-current="page">
                {c.label}
              </span>
            )}
          </span>
        ))}
      </nav>
      <div className="flex-1 sm:hidden" />
      {running > 0 && (
        <Link to="/tasks" className="mono hidden h-9 items-center gap-2 rounded-lg border border-accent/25 bg-accent-soft px-3 text-xs uppercase tracking-[0.06em] text-accent md:flex" title="Agent runs in progress">
          <span className="signal-dot" /> {running} live
        </Link>
      )}
      <button onClick={() => set({ paletteOpen: true })} className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-line bg-surface2 px-3 text-sm text-ink3 transition-colors hover:border-line2 hover:text-ink2 xl:flex" aria-label="Search">
        <Search size={16} />
        <span className="flex-1 text-left">Search</span>
        <kbd className="mono rounded border border-line bg-surface px-1.5 text-xs">⌘K</kbd>
      </button>
      <button onClick={() => set({ paletteOpen: true })} className="btn btn-ghost btn-icon xl:hidden" aria-label="Search">
        <Search />
      </button>
      <div className="hidden lg:block">
        <ModeSwitch />
      </div>
      <button onClick={toggle} className="btn btn-ghost btn-icon" title={theme === 'dark' ? 'Light theme' : 'Dark theme'} aria-label="Toggle theme">
        {theme === 'dark' ? <Sun /> : <Moon />}
      </button>
      <button onClick={() => set({ askOpen: !askOpen })} className={askOpen ? 'btn btn-md btn-primary' : 'btn btn-md btn-secondary'} title="Ask Helix (⌘J)" aria-pressed={askOpen}>
        <Sparkles />
        <span className="hidden sm:inline">Ask Helix</span>
      </button>
    </header>
  );
}
