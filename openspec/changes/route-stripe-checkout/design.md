## Context

On revision 03d77fb2, a website request for Stripe checkout and social login put the payments rule outside the 15 visible results at 200,000 tokens. At 54,000 tokens it fell outside the budget without a deferred reference.

## Decisions

- Match the product name as a phrase. The router already ranks longer matches and exposes specific references dropped for budget.
- Keep both existing single words for general requests. Preserve the seven reserved site references.
- Test the actual hook with temporary local state. Inspect only the router section to avoid incidental matches elsewhere.

## Verification

Run the route health suite before and after changing the metadata. Require payment guidance in the default shortlist. The lean profile may instead show it on the bounded deferred line.
