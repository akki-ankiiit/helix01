import { useState } from 'react';
import { useProjects, useProject } from '@/store/project';
import { useUI } from '@/store/ui';
import { uid } from '@/lib/format';
import { renderInline } from '@/components/ai/TypeText';
import { AgentBot } from '@/components/agents/AgentBot';
import { HumanAvatar } from '@/components/agents/AgentTag';
import { AGENTS, type AgentId } from '@/agents/registry';

/** Older entries were signed "helix" only: route them to the agent whose work they describe. */
function agentForActivity(text: string): AgentId {
  if (/literature|source/i.test(text)) return 'scholar';
  if (/pathway|variant/i.test(text)) return 'weaver';
  if (/iteration .* accepted|trials? /i.test(text)) return 'mixer';
  if (/lab result/i.test(text)) return 'lab';
  if (/targets met|proposed/i.test(text)) return 'analyst';
  if (/brief|report|dossier/i.test(text)) return 'scribe';
  return 'conductor';
}

const PEOPLE = ['Atul K.', 'Priya S.', 'Saijal R.', 'Lab Tech 1'];

/** Comment thread on any stage, row or cell — supports @mentions. */
export function CommentsThread({ projectId, target }: { projectId: string; target: string }) {
  const p = useProject(projectId);
  const user = useUI((s) => s.userName);
  const update = useProjects((s) => s.update);
  const [text, setText] = useState('');
  const list = p?.comments.filter((c) => c.target === target) ?? [];
  const mention = text.match(/@(\w*)$/)?.[1];
  const add = () => {
    if (!text.trim()) return;
    update(projectId, (x) => ({ ...x, comments: [...x.comments, { id: uid('c'), target, author: user, text, at: new Date().toISOString() }] }));
    setText('');
  };
  return (
    <div className="space-y-3">
      {list.map((c) => (
        <div key={c.id} className="flex gap-3 text-sm">
          {c.agent ? <AgentBot id={c.agent} size={28} placement={`comment-${c.id}`} /> : <HumanAvatar name={c.author} size={24} />}
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              {c.agent ? <span className="sr-only">{AGENTS[c.agent].name}</span> : <span className="text-sm font-medium text-ink">{c.author}</span>}
              <span className="mono text-xs text-ink3">{new Date(c.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="mt-0.5 text-ink2">{renderInline(c.text.replace(/@(\w+\.?)/g, '**@$1**'))}</div>
          </div>
        </div>
      ))}
      <div className="relative flex gap-2">
        <input className="input" placeholder="Comment… use @ to mention" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        {mention !== undefined && (
          <div className="absolute top-full z-20 mt-1 w-48 rounded-md border border-line bg-surface p-1 shadow-pop">
            {PEOPLE.filter((x) => x.toLowerCase().startsWith(mention.toLowerCase())).map((x) => (
              <button key={x} onClick={() => setText(text.replace(/@\w*$/, `@${x.split(' ')[0]} `))} className="block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface2">
                {x}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** `limit` shows the latest few entries with a "Show all" toggle, so the rail stays quiet by default. */
export function ActivityLog({ projectId, limit }: { projectId: string; limit?: number }) {
  const p = useProject(projectId);
  const [all, setAll] = useState(false);
  if (!p) return null;
  const items = p.activity.slice(0, 40);
  const shown = limit && !all ? items.slice(0, limit) : items;
  return (
    <>
    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-line">
      {shown.map((a) => {
        const agent = a.who === 'helix' || a.agent ? (a.agent ?? agentForActivity(a.text)) : undefined;
        return (
          <li key={a.id} className="relative flex gap-3 text-sm">
            <span className="relative z-10 rounded-md bg-surface">{agent ? <AgentBot id={agent} size={28} placement={`activity-${projectId}`} /> : <HumanAvatar name={a.who} size={24} />}</span>
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                {agent ? <span className="sr-only">{AGENTS[agent].name}</span> : <span className="truncate font-medium text-ink">{a.who}</span>}
                <span className="mono shrink-0 text-xs text-ink3">{new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short' })}</span>
              </div>
              <p className="mt-0.5 text-ink2">{a.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
    {limit && items.length > limit && (
      <button onClick={() => setAll((v) => !v)} className="mt-3 text-xs font-medium text-accent hover:underline">
        {all ? 'Show less' : `Show all ${items.length}`}
      </button>
    )}
    </>
  );
}
