import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DistortionWave, defaultStyle, duration } from 'distortion-waves';
import { LabHero } from '@/components/fx/LabHero';
import { HelixOrb } from '@/components/ai/HelixOrb';
import { Button } from '@/components/ui/Button';
import { useUI } from '@/store/ui';
import { useProjects } from '@/store/project';
import { StepWho } from '@/features/intake/steps/StepWho';
import { prefersReducedMotion } from '@/lib/motion';

/** Safety net: navigate even if the wave never reports finishing (no WebGL2, hidden tab). */
const FALLBACK_MS = Math.round(duration(defaultStyle('vertical')) * 1000) + 400;

/** Step 0 shown once, until the mode is remembered for this user. */
export function OnboardingWho() {
  const nav = useNavigate();
  const mode = useProjects((s) => s.draft.mode);
  const setMode = useUI((s) => s.setMode);
  const button = useRef<HTMLButtonElement>(null);
  const done = useRef(false);
  const fallback = useRef<number | undefined>(undefined);
  const [opening, setOpening] = useState(false);

  useEffect(() => () => window.clearTimeout(fallback.current), []);

  /** Saves the mode and navigates; runs at most once per mount. */
  function openProjects() {
    if (!mode || done.current) return;
    done.current = true;
    window.clearTimeout(fallback.current);
    setMode(mode, true);
    useProjects.getState().patchDraft({ mode: undefined, meta: {} });
    nav('/projects');
  }

  function continueToProjects() {
    if (!mode || opening || done.current) return;
    if (prefersReducedMotion()) {
      openProjects();
      return;
    }
    setOpening(true);
    fallback.current = window.setTimeout(openProjects, FALLBACK_MS);
  }

  return (
    <div className="mx-auto max-w-[900px] py-8">
      <DistortionWave
        className="rounded-xl border border-line bg-surface"
        style={{ overflow: 'hidden' }}
        type="vertical"
        palette="ocean"
        source={button}
        revealed={opening}
        live={false}
        onFinish={(revealed) => {
          if (revealed) openProjects();
        }}
        revealedContent={
          <div className="grid min-h-[480px] place-items-center bg-surface p-8 text-center">
            <div>
              <HelixOrb state="connecting" size={64} className="mx-auto" />
              <p className="mt-3 text-base font-medium text-ink">Opening Projects</p>
            </div>
          </div>
        }
        overlay={
          <div className="pointer-events-none flex h-full items-end justify-end p-5">
            <Button ref={button} className="pointer-events-auto" variant="primary" size="md" disabled={!mode || opening} onClick={continueToProjects}>
              Continue <ArrowRight size={16} />
            </Button>
          </div>
        }
      >
        <div className="space-y-4 bg-surface px-5 pb-24 pt-5 md:px-8" inert={opening}>
          <LabHero text="Who is using Helix?" height={128} fontSize={64} />
          <p className="text-base text-ink2">Sets the language of the next screens. Switch any time from the top bar.</p>
          <StepWho />
        </div>
      </DistortionWave>
      <p role="status" className="sr-only">
        {opening ? 'Opening Projects' : ''}
      </p>
    </div>
  );
}
