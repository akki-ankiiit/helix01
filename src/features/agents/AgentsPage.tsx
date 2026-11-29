import { useState } from 'react';
import { AGENT_IDS, type AgentId } from '@/agents/registry';
import { AgentCard } from '@/components/agents/AgentCard';
import { PageHeader } from '@/components/ui/primitives';
import { useIsScientist } from '@/store/ui';
import { AgentDrawer } from './AgentDrawer';

/** The crew: 14 specialists, each named after a chemist, each with its own bot. */
export function AgentsPage() {
  const [open, setOpen] = useState<AgentId | null>(null);
  const sci = useIsScientist();
  return (
    <div>
      <PageHeader title="Agents" sub={sci ? 'Fourteen specialists, each named after a chemist. Every value they fill is signed.' : 'A team of helpers. Each one has one job and signs its work.'} />
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {AGENT_IDS.map((id) => (
          <AgentCard key={id} id={id} onOpen={() => setOpen(id)} />
        ))}
      </div>
      <AgentDrawer id={open} onClose={() => setOpen(null)} />
    </div>
  );
}
