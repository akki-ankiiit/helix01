import { ArrowRight, FileUp, ListOrdered } from 'lucide-react';
import { useRef, useState } from 'react';
import { isUrl } from '@/lib/format';

export function MagicStart({ onSubmit, onStepByStep }: { onSubmit: (input: string, kind: 'link' | 'pdf' | 'text') => void; onStepByStep: () => void }) {
  const [value, setValue] = useState('');
  const [projectName, setProjectName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = (v = value) => {
    const t = v.trim();
    if (!t) return;
    onSubmit(t, isUrl(t) ? 'link' : 'text');
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-8 py-4 md:py-8">
      <div className="card w-full p-6 md:p-8">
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
                if (f) onSubmit(f.name, 'pdf');
              }}
            />
          </div>

          <button onClick={() => submit()} disabled={!value.trim()} className="btn btn-lg btn-primary mt-2 w-full">
            Start <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
