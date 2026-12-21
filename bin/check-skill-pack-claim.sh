#!/usr/bin/env bash
# Check numbered skill pack claims. Clean and drift reports exit 0 and 1.
# Invalid usage or an incomplete inventory exits 2 without a report.
set -euo pipefail

if (($# > 1)) || { (($# == 1)) && [[ "$1" != --json ]]; }; then
  printf '%s\n' 'Usage: bash bin/check-skill-pack-claim.sh [--json]' >&2
  exit 2
fi

unset CDPATH
cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")/.." || exit 2

META=""
if (($# == 1)); then
  # shellcheck source-path=SCRIPTDIR source=lib/emit-json.sh
  . "$PWD/bin/lib/emit-json.sh"
  META_TS=$(emit_iso_ts)
  META_GIT_SHA=$(emit_git_sha "$PWD")
  META_BLOCK=$(emit_meta_block "$PWD" "$META_TS" "$META_GIT_SHA" "default")
  META="{$META_BLOCK}"
fi

# The shared manifest glob skips empty directories and removed categories.
# Reconcile both inventory sources before the shared audit emits any rows.
exec python3 -B - "$META" <<'PY'
import sys

# Match the file-based launcher's import root instead of adding the checkout.
sys.path[:] = ["bin/lib"] + [entry for entry in sys.path if entry]
from pathlib import Path
from pack_contract import pack_members
from skill_audit import audit

try:
    categories = {
        Path(member)
        for members in pack_members().values()
        for member in members
        if "/" not in member
    }
    for entry in Path(".").iterdir():
        if entry.match("[0-9][0-9]-*") and (entry.is_symlink() or entry.is_dir()):
            categories.add(entry)
    if not categories:
        raise ValueError("No numbered skill categories found")

    for category in sorted(categories):
        manifest = category / "SKILL.md"
        if category.is_symlink() or manifest.is_symlink() or not manifest.is_file():
            raise ValueError(f"Expected a local regular file at {manifest}")

    status = audit("pack-claim", sys.argv[1])
except (OSError, ValueError) as error:
    print("Pack audit incomplete:", ascii(str(error)), file=sys.stderr)
    sys.exit(2)
sys.exit(status)
PY
