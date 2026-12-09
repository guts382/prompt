import React from 'react';
import { Cpu, CloudRain, Navigation, PackageCheck, Truck, Warehouse } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AgentId } from '../../types/domain';

interface SwarmGraphProps {
  activeAgents: AgentId[];
}

const NODES: Array<{
  id: AgentId;
  x: number;
  y: number;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'orchestrator', x: 180, y: 85, icon: Cpu },
  { id: 'weather', x: 55, y: 35, icon: CloudRain },
  { id: 'supplier', x: 305, y: 35, icon: Warehouse },
  { id: 'route', x: 55, y: 135, icon: Navigation },
  { id: 'order', x: 305, y: 135, icon: PackageCheck },
  { id: 'fleet', x: 180, y: 162, icon: Truck }
];

const EDGES: Array<[AgentId, AgentId]> = [
  ['orchestrator', 'weather'],
  ['orchestrator', 'supplier'],
  ['orchestrator', 'route'],
  ['orchestrator', 'order'],
  ['orchestrator', 'fleet'],
  ['weather', 'route'],
  ['supplier', 'order'],
  ['route', 'fleet'],
  ['order', 'fleet']
];

export const SwarmGraph: React.FC<SwarmGraphProps> = ({ activeAgents }) => {
  const { t } = useTranslation();
  const nodeMap = new Map(NODES.map((n) => [n.id, n]));

  return (
    <section aria-labelledby="swarm-graph-heading" className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 id="swarm-graph-heading" className="font-display text-sm font-bold text-white">
            {t('agents.title')}
          </h2>
          <p className="text-xs text-slate-400">{t('agents.subtitle')}</p>
        </div>
        <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
          {activeAgents.length}/6 {t('agents.states.active')}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-2">
        <svg viewBox="0 0 360 190" className="h-44 w-full" role="img" aria-label="Multi-agent swarm graph">
          {EDGES.map(([a, b]) => {
            const na = nodeMap.get(a)!;
            const nb = nodeMap.get(b)!;
            const lit = activeAgents.includes(a) && activeAgents.includes(b);
            return (
              <line
                key={`${a}-${b}`}
                x1={na.x}
                y1={na.y}
                x2={nb.x}
                y2={nb.y}
                stroke={lit ? '#22d3ee' : '#334155'}
                strokeWidth={lit ? 2.2 : 1.2}
                strokeDasharray={lit ? undefined : '4 4'}
              />
            );
          })}
          {NODES.map((node) => {
            const active = activeAgents.includes(node.id);
            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={active ? 18 : 15}
                  fill={active ? 'rgba(34, 211, 238, 0.2)' : 'rgba(15, 23, 42, 0.95)'}
                  stroke={active ? '#22d3ee' : '#475569'}
                  strokeWidth={active ? 2 : 1.2}
                />
                <text
                  x={node.x}
                  y={node.y + 27}
                  textAnchor="middle"
                  fill={active ? '#e2e8f0' : '#94a3b8'}
                  fontSize="9.5"
                  fontWeight="600"
                >
                  {t(`agents.names.${node.id}`).split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {NODES.map(({ id, icon: Icon }) => {
          const active = activeAgents.includes(id);
          return (
            <div
              key={id}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                active
                  ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-100'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span className="truncate font-medium">{t(`agents.names.${id}`)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
