#!/usr/bin/env bash
# Review recurring lint IDs locally. Only --auto-draft invokes the provider wrapper.
set -euo pipefail
unset CDPATH
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
# shellcheck source=lib/emit-json.sh
. "$root/bin/lib/emit-json.sh"
usage() {
  printf 'Usage: lint-auto-improve.sh [--json] [--auto-draft] [project-dir]\n' >&2
  exit 2
}
filter=default
json=0
project=''
for arg in "$@"; do
  case "$arg" in
    --auto-draft) filter=auto-draft ;;
    --json) json=1 ;;
    -*) usage ;;
    *)
      [[ -z "$project" && -n "$arg" ]] || usage
      project="$arg"
      ;;
  esac
done
cd -- "${project:-$PWD}"
meta=''
if [[ "$json" == 1 ]]; then
  meta="$(emit_meta_block "$PWD" "$(emit_iso_ts)" "$(emit_git_sha "$PWD")" "$filter")"
fi

# One inventory for counting and clustering. No grep/head pipelines under pipefail.
exec python3 -I - "$root" "$filter" "$meta" <<'PY'
from collections import Counter
from pathlib import Path
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time

root, mode, meta = sys.argv[1:]
history = Path('.lint-history')
output = history / 'proposals'
now = time.time()
stamp = time.strftime('%Y%m%dT%H%M%SZ', time.gmtime(now))
counts = Counter()
logs = 0

def log(message):
    print(message, file=sys.stderr)

# Match a diagnostic ID in the final column, never arbitrary path fragments.
part = r'[A-Za-z][A-Za-z0-9_-]*'
plugin = rf'@?{part}(?:/{part})+'
core = r'[A-Za-z][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)+'
ansi = re.compile(r'\x1b\[[0-9;]*m')
ending = re.compile(rf'(?:^|\s)({plugin})$')
eslint = re.compile(rf'\b(?:error|warning)\s+.*\s+({core})$')
shellcheck = re.compile(r'(?:^|\s)(SC\d{4})\b')
semgrep = re.compile(rf'^[❯❱]+\s+((?:{part}\.)*{part})$')

def finding(line):
    line = ansi.sub('', line).strip()
    match = (ending.search(line) or eslint.search(line) or shellcheck.search(line)
             or semgrep.fullmatch(line))

    return match.group(1) if match else None

if history.is_symlink() or output.is_symlink():
    sys.exit('Refusing linked lint history or proposals directory')
if history.exists():
    with os.scandir(history) as entries:
        for item in entries:
            if not item.name.endswith('.log') or not item.is_file(follow_symlinks=False):
                continue
            if not 0 <= now - item.stat(follow_symlinks=False).st_mtime < 30 * 86400:
                continue
            logs += 1
            if item.name.startswith(("knip-", "jscpd-")):
                continue
            with open(item.path, encoding='utf-8', errors='replace') as stream:
                for line in stream:
                    key = finding(line)
                    if key:
                        counts[key] += 1

log(f'{logs} log file(s) in the last 30 days')
ranked = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
proposals = [{'pattern': key, 'count': count} for key, count in ranked[:20] if count >= 3]
summary = dict(total=len(proposals), draft_emitted=0, draft_validated=0,
               draft_path='', proposal_path='')

def artifact(prefix, suffix):
    return tempfile.NamedTemporaryFile(mode='w', dir=output, encoding='utf-8',
        prefix=f'{prefix}-{stamp}-', suffix=suffix, delete=False)

def draft(key):
    rail = Path(root) / 'bin/opencode-deepseek.sh'
    model = 'deepseek/deepseek-chat'
    prompt = f'Draft one Semgrep rule for {key}. Return only YAML. Do not use tools or modify files.'
    try:
        with tempfile.TemporaryDirectory() as scratch:
            result = subprocess.run([rail, 'run', '--pure', '-m', model, prompt],
                cwd=scratch, capture_output=True, timeout=120, check=True)
    except (OSError, subprocess.SubprocessError):
        log('Draft unavailable. Review the local proposal.')
        return
    if not result.stdout.strip():
        log('No draft returned.')
        return
    with artifact('draft', '.yml') as stream:
        stream.write(f'# Review before use. Model {model}, ID {key}, UTC {stamp}\n')
        stream.write(result.stdout.decode('utf-8', 'replace'))
    path = Path(stream.name)
    if shutil.which('semgrep'):
        try:
            subprocess.run(['semgrep', '--validate', '--metrics=off', '--config', str(path)],
                capture_output=True, timeout=60, check=True)
            summary['draft_validated'] = 1
        except (OSError, subprocess.SubprocessError):
            path = path.rename(str(path) + '.invalid')
            log('Draft validation failed.')
    else:
        log('Semgrep unavailable. Review and validate manually.')
    summary.update(draft_emitted=1, draft_path=str(output / path.name))
    log(f'Review draft at {summary["draft_path"]}')

if proposals:
    output.mkdir(exist_ok=True)
    with artifact('proposal', '.md') as stream:
        stream.write(f'# Recurring lint findings at {stamp}\n\n')
        for row in proposals:
            line = f'{row["count"]}x `{row["pattern"]}`'
            stream.write(f'- {line}\n')
            log(line)
        stream.write('\nReview existing coverage and test positive and negative examples before adoption.\n')
    summary['proposal_path'] = str(output / Path(stream.name).name)
    log(f'Review proposal at {summary["proposal_path"]}')
    if mode == 'auto-draft':
        draft(proposals[0]['pattern'])
else:
    log('No recurring lint IDs.')
if meta:
    result = json.loads('{' + meta + '}')
    result.update(proposals=proposals, summary=summary)
    print(json.dumps(result))
PY
