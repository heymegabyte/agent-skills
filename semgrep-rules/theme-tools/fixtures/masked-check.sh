#!/usr/bin/env bash
# Static fixtures only. None of the functions are called.
bad_examples() {
  # ruleid: theme-bash-masked-check
  pnpm lint || true
  # ruleid: theme-bash-masked-check
  npm run typecheck || true
  # ruleid: theme-bash-masked-check
  pnpm run test || true # Swallows the failing exit code.
}
accepted_examples() {
  # ok: theme-bash-masked-check
  pnpm lint || return 1
  # ok: theme-bash-masked-check
  npm run typecheck
  # ok: theme-bash-masked-check
  printf '%s\n' 'pnpm lint || true'
}
