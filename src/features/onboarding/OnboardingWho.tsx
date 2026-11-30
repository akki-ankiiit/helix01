import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DistortionWave, defaultStyle, duration } from 'distortion-waves';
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
    <div className="mx-auto max-w-[820px] py-2 sm:py-6">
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
          <div className="grid min-h-[360px] place-items-center bg-surface p-8 text-center">
            <div>
              <HelixOrb state="connecting" size={64} className="mx-auto" />
              <p className="mt-3 text-base font-medium text-ink">Opening Projects</p>
            </div>
          </div>
        }
        overlay={
          <div className="pointer-events-none flex h-full items-end justify-end p-4 sm:p-5">
            <Button ref={button} className="pointer-events-auto" variant="primary" size="md" disabled={!mode || opening} onClick={continueToProjects}>
              Continue <ArrowRight size={16} />
            </Button>
          </div>
        }
      >
        <div className="space-y-4 bg-surface px-4 pb-20 pt-5 sm:px-6 sm:pt-6" inert={opening}>
          <header>
            <h1 className="font-display text-2xl font-medium text-ink sm:text-[32px]">Who is using Helix?</h1>
            <p className="mt-1 text-sm text-ink2">Choose how Helix explains formulations. You can switch views any time from the top bar.</p>
          </header>
          <StepWho compact />
        </div>
      </DistortionWave>
      <p role="status" className="sr-only">
        {opening ? 'Opening Projects' : ''}
      </p>
    </div>
  );
}
