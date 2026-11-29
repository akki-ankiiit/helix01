import { ExternalLink } from 'lucide-react';
import type { Source } from '@/types';
import { Popover } from '@/components/ui/primitives';
import { CHIP_TONE, Tag } from '@/components/ui/Pill';

export function SourceTypeTag({ type }: { type: Source['type'] }) {
  // Source type is a category, not a status: one neutral style, the text carries the meaning.
  return <Tag tone="neutral">{type}</Tag>;
}

export function CitationChip({ n, source, onOpen }: { n: number | string; source?: Source; onOpen?: () => void }) {
  return (
    <Popover
      width={320}
      trigger={() => (
        <button type="button" className={`chip mono ${CHIP_TONE.accent} hover:brightness-95`}>
          [{n}]
        </button>
      )}
    >
      {(close) =>
        source ? (
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <SourceTypeTag type={source.type} />
              <span className="mono text-ink3">{source.year}</span>
            </div>
            <div className="font-medium text-ink">{source.title}</div>
            <div className="text-ink2">{source.snippet ?? source.finding}</div>
            {onOpen && (
              <button className="btn btn-ghost btn-sm -ml-3" onClick={() => (onOpen(), close())}>
                <ExternalLink size={16} /> Open
              </button>
            )}
          </div>
        ) : (
          <div className="text-xs text-ink2">Source not loaded.</div>
        )
      }
    </Popover>
  );
}
