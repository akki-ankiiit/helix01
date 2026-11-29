import { motion } from 'framer-motion';
import { ArrowRight, FastForward, FileUp, ListOrdered } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HelixOrb } from '@/components/ai/HelixOrb';
import { AgentBot } from '@/components/agents/AgentBot';
import { TypeText } from '@/components/ai/TypeText';
import { AGENT_IDS, AGENTS, MAGIC_CREW, type AgentId, type AgentStatus } from '@/agents/registry';
import { botMotionAllowed } from '@/agent/engine';
import { useAgentName } from '@/store/agents';
import { isUrl } from '@/lib/format';
import { cn } from '@/lib/cn';

const FIRST_MS = 300;
const STAGGER_MS = 120;
const HOLD_MS = 900;

function CrewSeat({ id, phase, wokeAt, now }: { id: AgentId; phase: 'rest' | 'lineup'; wokeAt?: number; now: number }) {
  const name = useAgentName(id);
  const inPlan = MAGIC_CREW.includes(id);
  const awake = phase === 'lineup' && wokeAt !== undefined && now >= wokeAt;
  // wakes with a hop, then settles while the rest of the crew joins
  const status: AgentStatus = !awake ? 'queued' : now - wokeAt! < 600 ? 'working' : 'idle';
  return (
    <motion.div
      layout
      animate={{ opacity: phase === 'rest' ? 0.4 : inPlan ? (awake ? 1 : 0.55) : 0, y: awake ? -6 : 0, scale: phase === 'lineup' && !inPlan ? 0.8 : 1 }}
      transition={{ duration: 0.24 }}
      className={cn('flex w-[84px] flex-col items-center', phase === 'lineup' && !inPlan && 'pointer-events-none')}
    >
      <AgentBot id={id} preset="hero" placement="magic-crew" size={48} status={status} />
      <span className={cn('mt-1 text-xs font-medium leading-3', awake ? 'text-ink' : 'text-ink3')}>{name}</span>
      <span className="mt-0.5 h-8 w-[80px] text-center text-xs leading-[13px] text-ink2">{awake && <TypeText inline text={AGENTS[id].greeting} id={`greet:${id}:${wokeAt}`} />}</span>
    </motion.div>
  );
}

export function MagicStart({ onSubmit, onStepByStep }: { onSubmit: (input: string, kind: 'link' | 'pdf' | 'text') => void; onStepByStep: () => void }) {
  const [value, setValue] = useState('');
  const [projectName, setProjectName] = useState('');
  const [lineup, setLineup] = useState<{ input: string; kind: 'link' | 'pdf' | 'text'; at: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const fileRef = useRef<HTMLInputElement>(null);
  const finished = useRef(false);

  const go = (input: string, kind: 'link' | 'pdf' | 'text') => {
    if (finished.current) return;
    finished.current = true;
    onSubmit(input, kind);
  };

  // crew line-up: Helix wakes first, then only this run's agents wake one by one; the rest fade out
  useEffect(() => {
    if (!lineup) return;
    const total = FIRST_MS + (MAGIC_CREW.length - 1) * STAGGER_MS + HOLD_MS;
    const tick = setInterval(() => setNow(Date.now()), 50);
    const done = setTimeout(() => go(lineup.input, lineup.kind), total);
    const skip = (e: KeyboardEvent) => e.key === 'Escape' && go(lineup.input, lineup.kind);
    window.addEventListener('keydown', skip);
    return () => {
      clearInterval(tick);
      clearTimeout(done);
      window.removeEventListener('keydown', skip);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineup]);

  const start = (input: string, kind: 'link' | 'pdf' | 'text') => {
    if (lineup) return;
    if (!botMotionAllowed()) return go(input, kind);
    setNow(Date.now());
    setLineup({ input, kind, at: Date.now() });
  };

  const submit = (v = value) => {
    const t = v.trim();
    if (!t) return;
    start(t, isUrl(t) ? 'link' : 'text');
  };

  const wokeAt = (id: AgentId) => {
    if (!lineup) return undefined;
    const i = MAGIC_CREW.indexOf(id);
    if (i < 0) return undefined;
    return lineup.at + (i === 0 ? 0 : FIRST_MS + (i - 1) * STAGGER_MS);
  };
  const seats = lineup ? [...MAGIC_CREW, ...AGENT_IDS.filter((x) => !MAGIC_CREW.includes(x))] : AGENT_IDS;

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-8 py-4 md:py-8">
      <motion.div animate={{ opacity: lineup ? 0.5 : 1 }} className={cn('card w-full p-6 md:p-8', lineup && 'pointer-events-none')}>
        <header className="mb-8">
          <p className="eyebrow mb-3">New formulation</p>
          <h1 className="h1">What should we formulate?</h1>
          <p className="mt-2 max-w-[460px] text-base text-ink2">Paste a link, drop a data sheet or describe it. Helix drafts the brief.</p>
        </header>

        <div className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              Project name <span className="font-normal text-ink3">· optional</span>
            </label>
            <input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. High-strength tile adhesive" className="input" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-ink">Source</label>
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && submit()}
              placeholder="Paste a link, or describe what you want to build..."
              className="input"
            />

            <div className="mt-4 flex gap-3">
              <button onClick={() => fileRef.current?.click()} className="btn btn-md btn-secondary flex-1">
                <FileUp size={16} /> Upload TDS
              </button>
              <button onClick={onStepByStep} className="btn btn-md btn-secondary flex-1">
                <ListOrdered size={16} /> Manual Start
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) start(f.name, 'pdf');
              }}
            />
          </div>

          <button
            onClick={() => submit()}
            disabled={!value.trim() || !!lineup}
            className="btn btn-lg btn-primary mt-2 w-full"
          >
            Start <ArrowRight />
          </button>
        </div>
      </motion.div>

      {lineup && (
        <div className="w-full" aria-label="The crew is joining the run">
          <div className="mb-4 flex items-center gap-3">
            <HelixOrb state="weaving" size={32} speed={1.3} />
            <span className="text-sm text-ink2">Crew joining the run</span>
            <button onClick={() => go(lineup.input, lineup.kind)} className="btn btn-ghost btn-sm ml-auto">
              <FastForward /> Skip <kbd className="mono ml-1 rounded border border-line px-1 text-xs text-ink3">Esc</kbd>
            </button>
          </div>
          <div className="flex flex-wrap items-start gap-x-1 gap-y-1">
            {seats.map((id) => (
              <CrewSeat key={id} id={id} phase="lineup" wokeAt={wokeAt(id)} now={now} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
