import { ThinkingOrb } from 'thinking-orbs';
import { useTheme } from '@/store/theme';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export type OrbState = 'working' | 'searching' | 'solving' | 'listening' | 'connecting' | 'weaving' | 'composing' | 'breathing' | 'shaping';
/** Native sizes only: thinking-orbs ships tuned 20 / 32 / 64 px designs. Scaling them blurs the particles. */
export type OrbSize = 20 | 32 | 64;

const ACCENT = { light: '#6D4AFF', dark: '#AA97FF' };

/**
 * The only loading indicator in Helix — never use a spinner.
 * Every orb reads the same wall clock (performance.now) at speed 1, so orbs in the same state are always in phase,
 * wherever they sit on the page. Per-instance speed is therefore ignored. Sizes are the three native designs.
 */
export function HelixOrb({
  state,
  size = 64,
  paused = false,
  className,
}: {
  state: OrbState;
  size?: OrbSize;
  /** accepted for older call sites; ignored so all orbs stay in phase */
  speed?: number;
  paused?: boolean;
  className?: string;
}) {
  const { theme } = useTheme();
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }} aria-label={`Helix ${state}`} role="img">
      <ThinkingOrb state={state} size={size} speed={1} theme={theme === 'dark' ? 'dark' : 'light'} color={ACCENT[theme]} paused={paused || prefersReducedMotion()} />
    </span>
  );
}
