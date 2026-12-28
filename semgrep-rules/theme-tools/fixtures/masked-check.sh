#!/usr/bin/env bash
# Static fixtures only. None of the functions are called.
bad_examples() {
  # ruleid: theme-bash-masked-check
  pnpm lint || true
  # ruleid: theme-bash-masked-check
  npm run typecheck || true
  # ruleid: theme-bash-masked-check
  pnpm run test || true # Swallows the failing exit code.
  # ruleid: theme-bash-masked-check
  npm test || true # bare `npm test` (alias for `npm run test`) — the common form.
  # ruleid: theme-bash-masked-check
  pnpm test --silent || true # args before `||` no longer evade.
  # ruleid: theme-bash-masked-check
  yarn lint || true # yarn is covered too.
  # ruleid: theme-bash-masked-check
  npm test || : # the `:` no-op swallows failure just like `true`.
  # ruleid: theme-bash-masked-check
  bun run test --watch || true
  # ruleid: theme-bash-masked-check
  pnpm run lint \
    || true
  # ruleid: theme-bash-masked-check
  CI=1 npm test || true
  # ruleid: theme-bash-masked-check
  yarn run typecheck --pattern 'a|b' || :
}
accepted_examples() {
  # ok: theme-bash-masked-check
  pnpm lint || return 1
  # ok: theme-bash-masked-check
  npm run typecheck
  # ok: theme-bash-masked-check
  printf '%s\n' 'pnpm lint || true'
  # ok: theme-bash-masked-check
  npm test || exit 1 # propagates the failure — not masked.
  # ok: theme-bash-masked-check
  pnpm test && printf 'passed' # `&&` is not a mask.
  # ok: theme-bash-masked-check
  npm test # avoid || true
  # ok: theme-bash-masked-check
  npm run lint || return 1 # avoid || true
  # ok: theme-bash-masked-check
  yarn test --pattern "alpha || true"
  # ok: theme-bash-masked-check
  pnpm run test-data || true
  # ok: theme-bash-masked-check
  bun run test || return 2
}
