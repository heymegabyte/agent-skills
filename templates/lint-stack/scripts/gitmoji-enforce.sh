#!/usr/bin/env bash
# Share header parsing and generated-message exceptions with commitlint.
set -euo pipefail
MSG_FILE="${1:?commit-msg file path required}"
CONFIG="$(dirname "$0")/../commitlint.config.cjs"

node - "$MSG_FILE" "$CONFIG" <<'JS'
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const [file, config] = process.argv.slice(2);
const { parserPreset, ignores } = require(resolve(config));
const header = readFileSync(file, 'utf8').split(/\r?\n/, 1)[0];
if (!ignores.some(ignore => ignore(header)) && !parserPreset.parserOpts.headerPattern.test(header)) {
  console.error('Start with an emoji and a conventional header, e.g. ✨ feat(ui): add search');
  process.exitCode = 1;
}
JS
