import type { BotAvatarProps } from 'bot-avatars';
import type { Mode } from '@/types';
import type { Personality } from '@/store/agents';

export type Preset = 'hero' | 'console' | 'compact' | 'micro' | 'cursor';
export type PresetProps = Readonly<
  Pick<BotAvatarProps, 'size' | 'shading' | 'saturation' | 'brightness' | 'interactive' | 'turn' | 'jumpEvery' | 'jumpHeight' | 'jumpTime' | 'speed' | 'roundness' | 'highlight' | 'shadow' | 'rim' | 'depth'>
> & { size: number };

type Theme = 'light' | 'dark';

/**
 * Helix look for the crew: soft vinyl toys rather than plush. `plastic` shading keeps the silhouette crisp
 * at every size (fur turns to fuzz below ~40 px), colours stay clean, and the light is gentle in both themes.
 */
function build(preset: Preset, _mode: Mode, theme: Theme): PresetProps {
  const vinyl = { shading: 'plastic' as const, roundness: 1, highlight: 0.9, shadow: 0.45, rim: 0.35, depth: 0.7, saturation: 1.05, brightness: theme === 'dark' ? 1.08 : 1 };
  switch (preset) {
    case 'hero':
      return { ...vinyl, size: 96, interactive: true, turn: 0.8, jumpEvery: 12 };
    case 'console':
      return { ...vinyl, size: 48, interactive: true, turn: 0.5, jumpEvery: 0 };
    case 'compact':
      return { ...vinyl, size: 32, interactive: false, turn: 0.25, jumpEvery: 0 };
    case 'micro':
      return { ...vinyl, shading: 'smooth', size: 22, interactive: false, turn: 0, jumpEvery: 0 };
    case 'cursor':
      return { ...vinyl, size: 28, interactive: false, turn: 0, jumpEvery: 0, jumpHeight: 14, jumpTime: 0.45 };
  }
}

const MODES: Mode[] = ['scientist', 'non-scientist'];
const THEMES: Theme[] = ['light', 'dark'];
const ALL: Preset[] = ['hero', 'console', 'compact', 'micro', 'cursor'];

/** Frozen, pre-built objects so props stay referentially stable and canvases never re-initialise. */
const TABLE = Object.freeze(
  Object.fromEntries(ALL.map((p) => [p, Object.freeze(Object.fromEntries(MODES.map((m) => [m, Object.freeze(Object.fromEntries(THEMES.map((t) => [t, Object.freeze(build(p, m, t))])))])))])),
) as Readonly<Record<Preset, Readonly<Record<Mode, Readonly<Record<Theme, PresetProps>>>>>>;

export function presetProps(preset: Preset, mode: Mode = 'scientist', theme: Theme = 'light'): PresetProps {
  return TABLE[preset][mode][theme];
}

/** Personality → motion. Applied from `console` size up; `still` freezes every size. */
export const PERSONALITY: Readonly<Record<Personality, Readonly<{ turn: number; jumpEvery: number; speed: number; paused?: boolean }>>> = Object.freeze({
  lively: Object.freeze({ turn: 1, jumpEvery: 8, speed: 1.1 }),
  calm: Object.freeze({ turn: 0.5, jumpEvery: 0, speed: 0.9 }),
  still: Object.freeze({ turn: 0, jumpEvery: 0, speed: 1, paused: true }),
});

/** Accessories show from `console` size up; smaller bots stay clean silhouettes. */
export function wearsAccessories(preset: Preset, _mode: Mode, size?: number): boolean {
  if (size !== undefined) return size >= 40;
  return preset === 'hero' || preset === 'console';
}

/** At or below this size an agent is drawn as its element tile, not as a face. */
export const TILE_MAX = 26;
