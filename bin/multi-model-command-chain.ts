import { contentDigest } from './control-plane-evidence.ts';

export type Engine = 'opencode' | 'gemini' | 'codex' | 'claude';
export type DecisionClass = 'routine' | 'architecture' | 'security' | 'ambiguous-product';

export interface EngineRoute { engine: Engine; launcher: string; healthy: boolean; authorized: boolean; paidApiFallback: boolean }
export interface WorkUnit { id: string; decisionClass: DecisionClass; bounded: boolean; independentlyVerifiable: boolean }

export function routeWork(unit: WorkUnit, routes: EngineRoute[]): { status: 'READY' | 'UNVERIFIED'; primary?: EngineRoute; verification?: EngineRoute; reason: string } {
  const eligible = routes.filter((route) => route.healthy && route.authorized && !route.paidApiFallback);
  const approved = eligible.filter((route) => route.launcher.includes('opencode-deepseek.sh') || route.launcher.includes('with-subscription-cli.sh'));
  if (unit.decisionClass === 'routine' && unit.bounded && unit.independentlyVerifiable) {
    const primary = approved.find((route) => route.engine === 'opencode');
    const verification = approved.find((route) => route.engine !== 'opencode');
    if (primary && verification) return { status: 'READY', primary, verification, reason: 'OpenCode-first with independent verification' };
    return { status: 'UNVERIFIED', reason: 'approved OpenCode and independent verifier routes required' };
  }
  const primary = approved.find((route) => route.engine === 'codex' || route.engine === 'claude' || route.engine === 'gemini');
  return primary ? { status: 'READY', primary, reason: 'frontier judgment route' } : { status: 'UNVERIFIED', reason: 'no authorized subscription frontier route' };
}

export interface ReviewPacket {
  reviewer: 'gemini' | 'codex' | 'claude';
  decisionId: string;
  recommendation: string;
  evidence: Array<{ ref: string; digest: string }>;
  confidence: number;
  independentlyProduced: boolean;
}

export function convergeReviews(packets: ReviewPacket[], designatedResolver: 'architect' | 'ceo'): {
  status: 'CONSENSUS' | 'RESOLVED' | 'UNVERIFIED';
  recommendation?: string;
  rationale: string;
  packetDigest: string;
} {
  const reviewers = new Set(packets.map((packet) => packet.reviewer));
  const decisionIds = new Set(packets.map((packet) => packet.decisionId));
  const valid = packets.filter((packet) => packet.independentlyProduced && packet.evidence.length > 0 && packet.confidence >= 0 && packet.confidence <= 1);
  const packetDigest = contentDigest(packets);
  if (reviewers.size !== 3 || decisionIds.size !== 1 || valid.length !== 3) return { status: 'UNVERIFIED', rationale: 'three independent evidence-bearing review packets required', packetDigest };
  const totals = new Map<string, { score: number; evidence: number }>();
  for (const packet of valid) {
    const current = totals.get(packet.recommendation) ?? { score: 0, evidence: 0 };
    current.score += packet.confidence;
    current.evidence += new Set(packet.evidence.map((item) => `${item.ref}:${item.digest}`)).size;
    totals.set(packet.recommendation, current);
  }
  const ranked = [...totals].sort(([aName, a], [bName, b]) => b.score - a.score || b.evidence - a.evidence || aName.localeCompare(bName));
  const recommendation = ranked[0]?.[0];
  const consensus = totals.size === 1;
  return { status: consensus ? 'CONSENSUS' : 'RESOLVED', recommendation, rationale: consensus ? 'independent reviewers agree' : `${designatedResolver} resolves deterministically by confidence, evidence count, then lexical order`, packetDigest };
}

export type CommandRole = 'worker' | 'specialist' | 'domain-officer' | 'architect' | 'ceo' | 'brian';
const NEXT_ROLE: Record<Exclude<CommandRole, 'brian'>, CommandRole> = { worker: 'specialist', specialist: 'domain-officer', 'domain-officer': 'architect', architect: 'ceo', ceo: 'brian' };
export interface Escalation { from: Exclude<CommandRole, 'brian'>; reason: 'reversible' | 'irreversible' | 'external-authority' | 'missing-evidence'; evidence: string[] }

export function routeEscalation(input: Escalation): { target: CommandRole; contactBrian: boolean; disposition: 'resolve-ai' | 'escalate' } {
  const genuineExternal = input.reason === 'irreversible' || input.reason === 'external-authority';
  if (input.from === 'ceo' && genuineExternal && input.evidence.length > 0) return { target: 'brian', contactBrian: true, disposition: 'escalate' };
  return { target: NEXT_ROLE[input.from], contactBrian: false, disposition: 'resolve-ai' };
}

export interface ParallelUnit {
  id: string;
  dependencies: string[];
  editRoots: string[];
  worktree: string;
  budgetCents: number;
  deadline: string;
  integrationAuthority: string;
}

function rootsOverlap(left: string, right: string): boolean {
  const normalizedLeft = left.replace(/\/$/, '');
  const normalizedRight = right.replace(/\/$/, '');
  return normalizedLeft === normalizedRight || normalizedLeft.startsWith(`${normalizedRight}/`) || normalizedRight.startsWith(`${normalizedLeft}/`);
}

export function scheduleParallel(units: ParallelUnit[], cancelled = new Set<string>()): { waves: string[][]; serialized: Array<[string, string]>; rejected: string[] } {
  const rejected: string[] = [];
  const ids = new Set(units.map((unit) => unit.id));
  const authorities = new Set(units.map((unit) => unit.integrationAuthority));
  if (authorities.size !== 1) rejected.push('exactly one integration authority required');
  for (const unit of units) {
    if (!unit.worktree || unit.budgetCents < 0 || Number.isNaN(Date.parse(unit.deadline))) rejected.push(`${unit.id}: invalid execution constraints`);
    for (const dependency of unit.dependencies) if (!ids.has(dependency)) rejected.push(`${unit.id}: missing dependency ${dependency}`);
  }
  const remaining = new Map(units.filter((unit) => !cancelled.has(unit.id)).map((unit) => [unit.id, unit]));
  const completed = new Set(cancelled);
  const waves: string[][] = [];
  const serialized: Array<[string, string]> = [];
  while (remaining.size) {
    const ready = [...remaining.values()].filter((unit) => unit.dependencies.every((dependency) => completed.has(dependency))).sort((a, b) => a.id.localeCompare(b.id));
    if (!ready.length) { rejected.push('dependency cycle detected'); break; }
    const wave: ParallelUnit[] = [];
    for (const candidate of ready) {
      const collision = wave.find((existing) => candidate.editRoots.some((left) => existing.editRoots.some((right) => rootsOverlap(left, right))));
      if (collision) serialized.push([collision.id, candidate.id]);
      else wave.push(candidate);
    }
    for (const unit of wave) { remaining.delete(unit.id); completed.add(unit.id); }
    waves.push(wave.map((unit) => unit.id));
  }
  return { waves, serialized, rejected };
}

export interface ProjectedAgent { id: string; engine: Engine; surfaces: Array<'paperclip' | 'openclaw' | 'router' | 'profile' | 'harness'>; route?: EngineRoute }
export function verifyCommandChainProjection(agents: ProjectedAgent[]): { status: 'PASS' | 'UNVERIFIED'; agents: Array<{ id: string; status: 'PASS' | 'UNVERIFIED'; reason: string }> } {
  const required = new Set(['paperclip', 'openclaw', 'router', 'profile', 'harness']);
  const results = agents.map((agent) => {
    const fullyProjected = [...required].every((surface) => agent.surfaces.includes(surface as ProjectedAgent['surfaces'][number]));
    const routeHealthy = agent.route && agent.route.authorized && agent.route.healthy && !agent.route.paidApiFallback;
    return fullyProjected && routeHealthy
      ? { id: agent.id, status: 'PASS' as const, reason: 'projected with authorized healthy route' }
      : { id: agent.id, status: 'UNVERIFIED' as const, reason: !fullyProjected ? 'projection incomplete' : 'route unavailable or unauthorized' };
  });
  return { status: results.every((result) => result.status === 'PASS') ? 'PASS' : 'UNVERIFIED', agents: results };
}
