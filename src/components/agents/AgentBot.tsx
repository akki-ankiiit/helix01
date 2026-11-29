import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { BotAvatar, type BotAvatarProps, type BotAvatarState } from 'bot-avatars';
import { AGENTS, type AgentId, type AgentStatus } from '@/agents/registry';
import { PERSONALITY, presetProps, TILE_MAX, wearsAccessories, type Preset } from '@/agents/presets';
import { hash01 } from '@/agents/hash';
import { useAgentStatus } from '@/agents/useAgentStatus';
import { useAnimSlot } from '@/agents/animSlots';
import { useAgents } from '@/store/agents';
import { useUI } from '@/store/ui';
import { cn } from '@/lib/cn';
import type { Mode } from '@/types';
import { ElementTile } from './Mascot';

export type BotOverride = Partial<Omit<BotAvatarProps, 'type' | 'state' | 'seed'>>;

const STATUS_LABEL: Record<AgentStatus, string> = {
  idle: 'idle',
  working: 'working',
  waiting: 'waiting for you',
  queued: 'queued',
  done: 'done',
  failed: 'failed',
  paused: 'paused',
  'low-confidence': 'low confidence',
};

/** Mix a hex colour toward ink (canvas needs a concrete colour, not color-mix). */
function shade(hex: string, keep: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#2a2838';
  const n = parseInt(m[1], 16);
  const ink = [0x1d, 0x1b, 0x2b];
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * keep + ink[i] * (1 - keep)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function botState(status: AgentStatus, wake: boolean): BotAvatarState {
  if (status === 'working') return 'working';
  if (status === 'waiting') return wake ? 'default' : 'sleeping';
  if (status === 'queued' || status === 'paused') return 'sleeping';
  return 'default';
}

/** Body language per status, on top of the library's three states. */
function moodProps(status: AgentStatus): BotOverride {
  switch (status) {
    case 'done':
      return { jumpEvery: 3, jumpHeight: 12 };
    case 'low-confidence':
      return { turn: 1.6, pose: { roll: -0.18 } };
    case 'failed':
      return { saturation: 0.45, brightness: 0.88, pose: { pitch: 0.22 } };
    case 'waiting':
      return { pose: { pitch: -0.15 } };
    default:
      return {};
  }
}

export interface AgentBotProps {
  id: AgentId;
  preset?: Preset;
  /** where the bot sits; part of the stable key and the seed */
  placement: string;
  size?: number | string;
  /** contextual status (a stage, a run, a row); falls back to the agent's global status */
  status?: AgentStatus;
  /** paused unless the agent is working (tables, logs, calm lists) */
  quiet?: boolean;
  /** read-only screens: paused, no pointer play */
  frozen?: boolean;
  /** a sleeping bot wakes to `default` on hover (empty states, "waiting for you") */
  wakeOnHover?: boolean;
  /** DOM anchor for the agent cursor and handoff arcs */
  anchor?: string;
  className?: string;
  style?: CSSProperties;
  override?: BotOverride;
  /** force the element tile (signatures, stacks, filled-by marks) or the mascot, regardless of size */
  as?: 'tile' | 'mascot';
  /** review surfaces only (playground): render as if in this mode / theme */
  mode?: Mode;
  theme?: 'light' | 'dark';
}

/**
 * The only way to render an agent. Large → its bot mascot; small or repeated → its periodic-table element tile,
 * so a face appears once per context and every signature still says who did the work.
 */
export const AgentBot = memo(function AgentBot({ id, preset = 'compact', placement, size, status: statusProp, quiet, frozen, wakeOnHover, anchor, className, style, override, as, mode: modeProp, theme: themeProp }: AgentBotProps) {
  const a = AGENTS[id];
  const globalStatus = useAgentStatus(id);
  const status = statusProp ?? globalStatus;
  const uiMode = useUI((s) => s.mode);
  const uiTheme = useUI((s) => s.theme);
  const mode = modeProp ?? uiMode;
  const theme = themeProp ?? uiTheme;
  const motion = useUI((s) => s.botMotion);
  const custom = useAgents((s) => s.custom[id]);
  const [hover, setHover] = useState(false);
  const p = presetProps(preset, mode, theme);
  const px = typeof size === 'number' ? size : typeof size === 'string' ? parseInt(size, 10) || p.size : p.size;
  const tile = as === 'tile' || (as !== 'mascot' && (preset === 'micro' || px <= TILE_MAX));

  const personality = custom?.personality ?? (motion === 'calm' ? undefined : motion);
  const still = personality === 'still';
  const big = preset === 'hero' || preset === 'console' || px >= 44;
  const personalityProps = personality && big ? PERSONALITY[personality] : undefined;

  const wantsMotion = !tile && !frozen && !still && status !== 'paused' && !(quiet && status !== 'working') && !(override?.paused ?? false);
  const animate = useAnimSlot(wantsMotion);

  const wake = (wakeOnHover || status === 'waiting') && hover && !frozen;
  const state = botState(status, wake);

  // cross-fade when the user switches Scientist ↔ Non-scientist (same canvas, no remount)
  const ref = useRef<HTMLSpanElement>(null);
  const firstMode = useRef(mode);
  useEffect(() => {
    if (firstMode.current === mode) return;
    firstMode.current = mode;
    ref.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }, [mode]);

  const wear = wearsAccessories(preset, mode, px);
  const acc = a.accessories ?? {};
  const name = custom?.name || a.name;
  const color = custom?.color ?? a.color;
  const box = tile ? Math.max(20, px) : px;

  return (
    <span
      ref={ref}
      role="img"
      aria-label={`${name}, ${a.title}, ${STATUS_LABEL[status]}`}
      title={tile ? `${name} · ${a.title}` : undefined}
      data-bot-anchor={anchor}
      onPointerEnter={wakeOnHover || status === 'waiting' ? () => setHover(true) : undefined}
      onPointerLeave={wakeOnHover || status === 'waiting' ? () => setHover(false) : undefined}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: box, height: box, ...style }}
    >
      {tile ? (
        <ElementTile symbol={a.symbol} number={a.number} color={color} size={px} status={status} />
      ) : (
        <BotAvatar
          key={`${id}-${placement}`}
          tabIndex={-1}
          type={a.type}
          face={mode === 'non-scientist' ? 'mouth' : a.face}
          state={state}
          seed={hash01(id + placement)}
          hat={wear ? (acc.hat ?? 'none') : 'none'}
          glasses={wear ? (acc.glasses ?? 'none') : 'none'}
          headphones={wear ? (acc.headphones ?? false) : false}
          bowTie={wear ? (acc.bowTie ?? false) : false}
          accessoryColor={shade(color, 0.42)}
          {...p}
          color={color}
          {...personalityProps}
          {...moodProps(status)}
          {...(frozen || still ? { interactive: false } : {})}
          size={px}
          {...(themeProp ? { theme: themeProp } : {})}
          {...override}
          paused={!animate}
        />
      )}
    </span>
  );
});
