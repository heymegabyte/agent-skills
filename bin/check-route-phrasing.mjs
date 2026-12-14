#!/usr/bin/env node
// Keep the existing Node entry point for lint-all and direct callers.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const gate = fileURLToPath(new URL('./check-route-phrasing.py', import.meta.url));
const result = spawnSync('python3', ['-B', gate], { stdio: 'inherit', timeout: 30000 });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
