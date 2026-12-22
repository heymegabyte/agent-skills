# Shared middleware and feature logic

Use this [architecture rule](../rules/inverted-abstraction-pyramid.md) to separate a verified request identity from resource-specific access checks.

## Request boundary

- Use the application's established session verifier. Validate identity, tenant membership and the action grant on the server before constructing an actor.
- A client-supplied tenant, role or header cannot establish a grant. When policy depends on the individual resource, enforce it in the scoped query as well.
- Handle expected authentication failures at the authentication boundary. Keep the downstream handler outside that catch block.
- Route dependency failures to the application error handler. Return a safe error and correlation ID. Exclude raw URLs, request bodies, credentials and stacks from ordinary logs.

## Read-only feature example

The example assumes tenant-wide read access and an already validated project identifier. The adapter must constrain the query by tenant and ID.
A second check prevents an incorrectly scoped adapter from returning a different record. Return only the fields needed by this consumer.

```ts
interface Actor {
  tenant: string;
  canRead: boolean;
}

interface Project {
  id: string;
  tenant: string;
  title: string;
}

export async function readProject(
  actor: Actor | null,
  id: string,
  lookup: (tenant: string, id: string) => Promise<Project | null>,
) {
  if (!actor) return { status: 401 };
  if (!actor.canRead) return { status: 403 };
  const project = await lookup(actor.tenant, id);
  if (!project || project.tenant !== actor.tenant || project.id !== id) {
    return { status: 404 };
  }
  return { status: 200, title: project.title };
}
```

- Validate external input at runtime with the project schema. TypeScript declarations alone do not check received values.
- A Hono handler maps these results to the project's response contract. Include the applicable authentication challenge on a 401 response.
- Test absent identity, denied access, valid reads, missing resources, mismatched tenants, wrong IDs and storage failures.
- Run `node --test tests/practice-guidance.test.mjs` from the checkout. Fixtures use local data and never create a subscription.

## Billing and webhook boundaries

- Keep plan eligibility, discounts, seat rules and customer mapping in the billing domain. Resolve approved prices on the server.
- Authorize the exact operation, persist a stable operation key and reconcile uncertain provider results before retrying.
- A created subscription can still require payment or customer action. Grant entitlements only after verifying the applicable state.
- Keep provider-specific verification close to each adapter. Share durable delivery mechanics under [webhook guidance](../rules/webhook-receiver-architecture.md).
