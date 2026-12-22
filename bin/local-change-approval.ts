import type { createModelOpenSpecCompiler } from './model-openspec-compiler.ts';
import { isRepositoryOwnedPath, issueArchitectAssignment } from './swarm-execution-kernel.ts';

type ApproveChanges = Parameters<typeof createModelOpenSpecCompiler>[0]['approve'];
type Approval = Awaited<ReturnType<ApproveChanges>> extends ReadonlyMap<string, infer Value> ? Value : never;

export interface LocalChangeScope {
  ownedPaths: readonly string[];
  execution: Approval['execution'];
}

/** Bind the architect's draft to the change and source paths approved by the host. */
export function createLocalChangeApproval(
  authorized: (input: Parameters<ApproveChanges>[0]) => ReadonlyMap<string, LocalChangeScope>,
): ApproveChanges {
  return async (input, plan) => {
    const scopes = authorized(input);
    const ids = new Set(plan.changes.map((change) => change.changeId));
    if (!ids.has(input.changeId) || scopes.size !== plan.changes.length || ids.size !== scopes.size) {
      throw new Error('Architect draft does not match the authorized change set');
    }
    const { receiptDigest: _receipt, schemaVersion: _schema, ...authority } = input.assignment;
    const approvals = new Map<string, Approval>();
    for (const draft of plan.changes) {
      const scope = scopes.get(draft.changeId);
      if (!scope || !draft.ownedPaths.length || !draft.ownedPaths.every(isRepositoryOwnedPath)
        || !scope.ownedPaths.every(isRepositoryOwnedPath) || draft.ownedPaths.some((path) =>
          !scope.ownedPaths.some((approved) => path === approved || path.startsWith(`${approved}/`)))) {
        throw new Error(`Architect draft exceeds host file ownership for ${draft.changeId}`);
      }
      const assignment = draft.changeId === input.changeId
        ? input.assignment
        : issueArchitectAssignment({ ...authority, changeId: draft.changeId }, { digest: authority.authoritySourceDigest });
      approvals.set(draft.changeId, { assignment, execution: structuredClone(scope.execution) });
    }
    return approvals;
  };
}
