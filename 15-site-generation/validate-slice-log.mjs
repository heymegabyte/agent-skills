#!/usr/bin/env node
// node validate-slice-log.mjs <build-dir>
// Validate recorded outcomes. Compare the sequence against the approved plan separately.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const text = (value) => typeof value === 'string' && value.trim().length > 0;
const integer = (value) => Number.isSafeInteger(value) && value >= 0;
const list = (value) => Array.isArray(value) && value.every(text);

function timestamp(value) {
  if (!text(value) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return NaN;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value ? time : NaN;
}

function validate(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('Expected a nonempty slice array');
  const ids = new Set();
  for (const [index, row] of rows.entries()) {
    const requireField = (condition, reason) => {
      if (!condition) throw new Error('slice ' + index + ' — ' + reason);
    };
    requireField(row && typeof row === 'object' && !Array.isArray(row), 'expected an object');
    const id = row.slice_id;
    requireField(integer(id) || text(id), 'invalid slice_id');
    const key = String(id).trim();
    requireField(!ids.has(key), 'duplicate slice_id');
    ids.add(key);
    requireField(
      text(row.route) && /^\/(?!\/)[^\s?#\\]*$/.test(row.route),
      'expected a route path',
    );
    requireField(index !== 0 || row.route === '/', 'start at the homepage');
    requireField(text(row.role), 'missing role');
    const elapsed = timestamp(row.ended_at) - timestamp(row.started_at);
    requireField(
      integer(row.duration_ms) && row.duration_ms === elapsed,
      'check UTC dates and duration_ms',
    );
    requireField(list(row.files_changed) && row.files_changed.length, 'missing files_changed');
    requireField(
      Number.isFinite(row.visual_score) && row.visual_score >= 9 && row.visual_score <= 10,
      'expected visual_score from 9 to 10',
    );
    for (const name of ['console_errors', 'broken_links']) {
      requireField(Array.isArray(row[name]) && !row[name].length, 'expected empty ' + name);
    }
    requireField(integer(row.cite_count), 'invalid cite_count');
    for (const name of ['scope_cuts', 'recommendations_emitted']) {
      requireField(list(row[name]), 'expected string array for ' + name);
    }
  }
}

try {
  const file = resolve(process.argv[2] || '.', '_slice_log.json');
  const rows = JSON.parse(readFileSync(file, 'utf8'));
  validate(rows);
  console.log('Checked slice records', rows.length);
} catch (error) {
  console.error('[validate-slice-log]', error.message);
  process.exitCode = 1;
}
