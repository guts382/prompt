import { AgentId, SwarmLogEntry } from '../types/domain';

export function createSwarmLog(params: {
  fromAgent: AgentId;
  toAgent: AgentId | 'all';
  kind: SwarmLogEntry['kind'];
  summary: string;
  detail?: string;
  orderId?: string;
}): SwarmLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fromAgent: params.fromAgent,
    toAgent: params.toAgent,
    kind: params.kind,
    summary: params.summary,
    detail: params.detail,
    orderId: params.orderId,
    timestamp: new Date().toISOString()
  };
}
