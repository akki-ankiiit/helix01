import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Sidebar } from '@/components/shell/Sidebar';
import { TopBar } from '@/components/shell/TopBar';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { AskHelixPanel } from '@/components/shell/AskHelixPanel';
import { DevStateSwitcher } from '@/components/shell/DevStateSwitcher';
import { AgentCursor } from '@/components/ai/AgentCursor';
import { HandoffLayer } from '@/components/agents/HandoffArc';
import { useUI } from '@/store/ui';
import { setNavigator } from './navigation';
import { resumeOrphanedRuns, startCrewDemo } from '@/agent/controller';
import { pageTransition } from '@/lib/motion';
import { cn } from '@/lib/cn';

let resumed = false;

/**
 * Responsive shell: 232 px sidebar column from 1024 px (64 px rail when collapsed), off-canvas drawer below.
 * The header sits outside the vertical scroller. Ask Helix pushes content only on very wide screens.
 */
export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useUI((s) => s.theme);
  const askOpen = useUI((s) => s.askOpen);
  const rail = useUI((s) => s.sidebarCollapsed);
  const set = useUI((s) => s.set);

  useEffect(() => setNavigator((to) => navigate(to)), [navigate]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    // bot-avatars' theme="auto" reads this, so bots match the app theme
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!resumed) {
      resumed = true;
      setTimeout(resumeOrphanedRuns, 1200);
      setTimeout(startCrewDemo, 1600);
    }
  }, []);
  useEffect(() => set({ navOpen: false }), [location.pathname, set]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        set({ devOpen: !useUI.getState().devOpen });
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        navigate('/tasks');
      } else if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        set({ paletteOpen: !useUI.getState().paletteOpen });
      } else if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        set({ askOpen: !useUI.getState().askOpen });
      } else if (e.key === 'Escape') {
        set({ paletteOpen: false, devOpen: false });
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [set, navigate]);

  // A new route starts at the top of the content scroller; hash links keep their own anchor.
  useEffect(() => {
    if (!location.hash) document.getElementById('main-scroll')?.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  const sectionKey = location.pathname.split('/').slice(0, 3).join('/');

  return (
    <>
      {/* Viewport grid: sidebar | header over one scroller. Only #main-scroll scrolls vertically. */}
      <div className="app-shell bg-bg text-ink" data-rail={rail ? 'true' : undefined}>
        <Sidebar />
        <TopBar />
        <main id="main-scroll" className={cn('app-main scroll-thin', askOpen && '3xl:pr-[400px]')}>
          <AnimatePresence mode="wait">
            <motion.div key={sectionKey} {...pageTransition} className="page-content">
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <AskHelixPanel />
      <CommandPalette />
      <DevStateSwitcher />
      <AgentCursor />
      <HandoffLayer />
      <Toaster position="bottom-right" theme={theme} visibleToasts={3} gap={8} offset={20} />
    </>
  );
}
