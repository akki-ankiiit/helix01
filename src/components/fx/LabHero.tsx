import { useUI } from '@/store/ui';
import { TechText } from './TechText';
import { ParticleNetwork } from './ParticleNetwork';

/** Page hero: a dissectable title in the lab's type, coloured for the active theme. */
export function LabHero({ text, height = 120, fontSize = 92, className = '' }: { text: string; height?: number; fontSize?: number; className?: string }) {
  const dark = useUI((s) => s.theme) === 'dark';
  return (
    <div className={className} style={{ height, position: 'relative' }}>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[62%] opacity-70" style={{ maskImage: 'linear-gradient(to right, transparent, #000 45%)', WebkitMaskImage: 'linear-gradient(to right, transparent, #000 45%)' }} aria-hidden>
        <ParticleNetwork color={dark ? '#aa97ff' : '#6d4aff'} glow={dark ? '#c9bfff' : '#8a6dff'} nodes={40} />
      </div>
      <TechText
        text={text}
        fontFamily="'IBM Plex Sans', system-ui, sans-serif"
        fontWeight={500}
        fontSize={fontSize}
        letterSpacing={-0.035}
        margin={0}
        color={dark ? '#ece9f7' : '#17152a'}
        accentColor={dark ? '#aa97ff' : '#6d4aff'}
        reach={170}
        specks={10}
        strokeWidth={1.1}
        dashLength={3}
        dashGap={3}
        intro="metrics"
        introDuration={1.8}
        clickKick
      />
    </div>
  );
}
