const KINDS = new Set(['maintenance', 'learning', 'triad-sync', 'improvement', 'prompt-hook']);
const text = value => typeof value === 'string' && value.trim() && !/[\u0000-\u001f\u007f]/u.test(value);

export function normalizeMaintenanceTrigger(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const depths = ['depth', 'recursionDepth'].filter(key => Object.hasOwn(input, key)).map(key => input[key]);
  if (depths.some(depth => !Number.isSafeInteger(depth) || depth < 0 || depth !== depths[0])) return null;
  const depth = depths[0] ?? 0;
  if (!Object.hasOwn(input, 'triggerId')) {
    if (depth || ['kind', 'evidenceRevision', 'coveredTriggerIds', 'coveredIdentities'].some(key => Object.hasOwn(input, key))) return null;
    return { kind: 'maintenance', triggerId: '', evidenceRevision: 'unversioned', identity: '', depth, covered: [] };
  }
  if (!text(input.triggerId) || (Object.hasOwn(input, 'kind') && !KINDS.has(input.kind))) return null;
  const triggerId = input.triggerId.trim();
  const separator = triggerId.indexOf(':');
  const inferredKind = separator < 0 ? 'maintenance' : triggerId.slice(0, separator);
  const kind = input.kind ?? (KINDS.has(inferredKind) ? inferredKind : 'maintenance');
  const revision = Object.hasOwn(input, 'evidenceRevision') ? input.evidenceRevision :
    (separator < 0 ? 'unversioned' : triggerId.slice(separator + 1));
  if (!text(revision) || revision.includes('#')) return null;
  const evidenceRevision = revision.trim();
  const covered = new Set();
  for (const key of ['coveredTriggerIds', 'coveredIdentities']) {
    if (!Object.hasOwn(input, key)) continue;
    if (!Array.isArray(input[key])) return null;
    for (const value of input[key]) {
      if (!text(value)) return null;
      covered.add(value.trim());
    }
  }
  const identity = `${kind}@${evidenceRevision}#${triggerId}`;
  return { kind, evidenceRevision, triggerId, identity, depth, covered: [...covered] };
}

export function evaluateMaintenanceAdmission(input = {}, activeIdentity = '') {
  const trigger = normalizeMaintenanceTrigger(input);
  if (!trigger) return { admitted: false, reason: 'invalid-maintenance' };
  if (!trigger.triggerId) return { ...trigger, admitted: true, reason: 'not-maintenance' };
  if (trigger.depth > 4) return { ...trigger, admitted: false, reason: 'recursion-depth-exceeded' };
  const equivalentCovered = trigger.covered.includes(trigger.identity) || trigger.covered.includes(trigger.triggerId);
  if (equivalentCovered || (trigger.depth > 0 && activeIdentity === trigger.identity)) return { ...trigger, admitted: false, reason: 'equivalent-trigger-covered' };
  return { ...trigger, admitted: true, reason: 'new-trigger-or-evidence' };
}
