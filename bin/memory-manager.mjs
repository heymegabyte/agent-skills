#!/usr/bin/env node
/**
 * bin/memory-manager.mjs — Unified memory system: 4-tier pyramid, confidence
 * scoring with time decay, learned forgetting, memory-aware retrieval.
 *
 * Usage:
 *   node memory-manager.mjs store <tier> <data>     Store a memory entry
 *   node memory-manager.mjs retrieve <query> [limit]  Search across tiers
 *   node memory-manager.mjs promote <id> <L1|L2>             Promote to next tier
 *   node memory-manager.mjs decay                    Run decay pass (age all entries)
 *   node memory-manager.mjs prune [aggressiveness]   Prune low-confidence entries
 *   node memory-manager.mjs stats                    Show memory health
 *   node memory-manager.mjs consolidate              Run sleep/dream cycle
 *
 * Tiers:
 *   L1 (episodic) — decay can archive weak entries after 30 days
 *   L2 (semantic) — facts and summaries, eligible for explicit pruning
 *   L3 (procedural) — local procedural records
 *   L4 (identity) — outside this CLI, manual review only
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, unlinkSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MEMORY_ROOT = join(__dirname, '..', '..', '..', '..', 'agent-memory');
const EPISODIC_DIR = join(MEMORY_ROOT, 'episodes');
const SEMANTIC_DIR = join(MEMORY_ROOT, 'semantic');
const PROCEDURAL_DIR = join(MEMORY_ROOT, 'procedural');
const ARCHIVE_DIR = join(MEMORY_ROOT, '_archived');
const METRICS_DIR = join(MEMORY_ROOT, '_metrics');
const LESSONS_FILE = join(MEMORY_ROOT, 'lessons.ndjson');

// ── Types ────────────────────────────────────────────────────────────────────

/**
 * @typedef {Object} MemoryEntry
 * @property {string} id - Unique hash
 * @property {'L1'|'L2'|'L3'} tier
 * @property {'fact'|'pattern'|'lesson'|'rule'|'skill'|'agent'|'episode'} kind
 * @property {string} text - Content
 * @property {number} confidence - 0.0 to 1.0
 * @property {number} successCount - Times this memory led to a good outcome
 * @property {number} failureCount - Times this memory was wrong
 * @property {number} accessCount - Recorded observations from stores (retrieval is read-only)
 * @property {number} createdAt - Unix timestamp
 * @property {number} updatedAt - Unix timestamp
 * @property {number} lastAccessedAt - Unix timestamp
 * @property {string[]} tags
 * @property {string|null} supersededBy - ID of memory that replaced this
 * @property {string|null} source - Session ID or 'auto-promoted'
 */

// ── Confidence scoring ───────────────────────────────────────────────────────

/**
 * Calculate confidence with time decay.
 * Formula: base × max(0.1, log(1+success)) × failure penalty × recency decay
 * recency_decay: 1.0 at t=0, decays to 0.2 over 90 days
 */
function calculateConfidence(entry) {
  const base = entry.baseConfidence ?? 0.3;
  const successBonus = Math.max(0.1, Math.log1p(entry.successCount));
  const failurePenalty = 1 / (1 + (entry.failureCount || 0));

  const ageDays = Math.max(0, Date.now() - entry.updatedAt) / (1000 * 60 * 60 * 24);
  const recencyDecay = Math.max(0.2, 1.0 - (ageDays / 90) * 0.8);

  return Math.min(1.0, Math.max(0.0, base * successBonus * failurePenalty * recencyDecay));
}

function usageScore(entry) {
  const accessWeight = Math.min(1, (entry.accessCount || 0) / 10);
  const successRate = (entry.successCount || 0) / Math.max(1, (entry.successCount || 0) + (entry.failureCount || 0));
  return accessWeight * 0.5 + successRate * 0.5;
}

// ── Storage ──────────────────────────────────────────────────────────────────

function tierPath(tier) {
  switch (tier) {
    case 'L1': return EPISODIC_DIR;
    case 'L2': return SEMANTIC_DIR;
    case 'L3': return PROCEDURAL_DIR;
    default: throw new Error('Expected L1, L2 or L3');
  }
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = path + '.' + crypto.randomUUID() + '.tmp';
  try {
    writeFileSync(temporary, JSON.stringify(value, null, 2), { flag: 'wx', mode: 0o600 });
    renameSync(temporary, path);
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}

function writeEntry(entry) {
  writeJson(join(tierPath(entry.tier), entry.id + '.json'), entry);
}

function archive(entry, reason) {
  mkdirSync(ARCHIVE_DIR, { recursive: true, mode: 0o700 });
  const name = [reason, entry.tier, entry.id, crypto.randomUUID()].join('_');
  renameSync(join(tierPath(entry.tier), entry.id + '.json'), join(ARCHIVE_DIR, name + '.json'));
}

const probability = n => Number.isFinite(n) && n >= 0 && n <= 1;
const validId = id => typeof id === 'string' && /^[a-f0-9]{12}$/.test(id);

function validate(data) {
  if (!data || typeof data.text !== 'string' || !data.text.trim() ||
      (data.tags !== undefined && (!Array.isArray(data.tags) || data.tags.some(tag => typeof tag !== 'string'))) ||
      (data.baseConfidence !== undefined && !probability(data.baseConfidence)) ||
      ['success', 'failure'].some(k => data[k] !== undefined && typeof data[k] !== 'boolean') ||
      ['kind', 'source', 'supersededBy'].some(k => data[k] != null && typeof data[k] !== 'string')) {
    throw new Error('Expected memory text, optional string tags and confidence in [0,1]');
  }
}

function readEntry(id, tier) {
  if (!validId(id)) throw new Error('Expected a 12-character hex memory ID');
  const path = join(tierPath(tier), id + '.json');
  if (!existsSync(path)) return null;
  const data = JSON.parse(readFileSync(path, 'utf8'));
  validate(data);
  if (data.tier !== tier || data.id !== id || !probability(data.confidence) ||
      !Array.isArray(data.tags) || typeof data.kind !== 'string' ||
      ['accessCount', 'successCount', 'failureCount', 'createdAt', 'updatedAt', 'lastAccessedAt']
        .some(k => !Number.isSafeInteger(data[k]) || data[k] < 0)) {
    throw new Error('Inconsistent memory record');
  }
  return data;
}

function readAllEntries(tier) {
  const dir = tierPath(tier);
  if (!existsSync(dir)) return [];
  const entries = [];
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    try {
      const entry = readEntry(file.slice(0, -5), tier);
      if (entry) entries.push(entry);
    } catch (error) {
      if (error.code) throw error;
      console.error('[memory] Skipped malformed record in ' + tier);
    }
  }
  return entries;
}

// ── Commands ─────────────────────────────────────────────────────────────────

function storeMemory(tier, data, identity = data) {
  validate(data);
  const id = crypto.createHash('sha256').update(JSON.stringify(identity)).digest('hex').slice(0, 12);
  const now = Date.now();
  const existing = readEntry(id, tier);
  if (identity !== data && existing) return null;

  const entry = {
    id,
    tier,
    kind: data.kind || 'fact',
    text: data.text || '',
    confidence: 0,
    baseConfidence: data.baseConfidence ?? 0.3,
    successCount: (existing?.successCount || 0) + (data.success ? 1 : 0),
    failureCount: (existing?.failureCount || 0) + (data.failure ? 1 : 0),
    accessCount: (existing?.accessCount || 0) + 1,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    lastAccessedAt: now,
    tags: data.tags || [],
    supersededBy: data.supersededBy || existing?.supersededBy || null,
    source: data.source || 'manual',
  };

  entry.confidence = calculateConfidence(entry);
  writeEntry(entry);
  return entry;
}

function retrieveMemory(query, limit = 10) {
  const results = [];
  if (!query?.trim() || !Number.isSafeInteger(limit) || limit < 0) throw new Error('Expected a query and nonnegative integer limit');
  const normalize = value => value.normalize('NFC').toLowerCase();
  const tokens = new Set(normalize(query).split(/\s+/).filter(Boolean));

  for (const tier of ['L2', 'L3', 'L1']) {
    const entries = readAllEntries(tier);
    for (const entry of entries) {
      if (entry.supersededBy) continue;
      let score = 0;
      const searchText = normalize(entry.text);
      const tags = entry.tags.map(normalize);
      for (const token of tokens) {
        if (tags.some(tag => tag.includes(token))) score += 3;
        else if (searchText.includes(token)) score += 1;
      }
      if (score > 0) {
        score *= entry.confidence;
        score *= usageScore(entry);
        results.push({ entry, score, tier });
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}

function promoteMemory(id, fromTier) {
  const tiers = ['L1', 'L2', 'L3'];
  const fromIdx = tiers.indexOf(fromTier);
  if (fromIdx < 0 || fromIdx >= tiers.length - 1) return null;

  const entry = readEntry(id, fromTier);
  if (!entry) return null;

  const newTier = tiers[fromIdx + 1];
  if (entry.supersededBy || readEntry(id, newTier)) return null;
  const promoted = { ...entry, tier: newTier };
  promoted.confidence = Math.min(1, entry.confidence + 0.2);
  promoted.updatedAt = Date.now();
  writeEntry(promoted);
  archive(entry, 'promoted');
  return promoted;
}

function decayMemories() {
  const stats = { decayed: 0, archived: 0, promoted: 0 };

  for (const tier of ['L1', 'L2', 'L3']) {
    const entries = readAllEntries(tier);
    for (const entry of entries) {
      const newConfidence = calculateConfidence(entry);
      if (Math.abs(newConfidence - entry.confidence) > 0.01) {
        entry.confidence = newConfidence;
        writeEntry(entry);
        stats.decayed++;
      }

      // Auto-archive L1 entries >30 days old with confidence <0.15
      const ageDays = (Date.now() - entry.createdAt) / (1000 * 60 * 60 * 24);
      if (tier === 'L1' && ageDays > 30 && newConfidence < 0.15) {
        archive(entry, 'expired');
        stats.archived++;
      }

      // Auto-promote L1 entries with confidence >0.7 and ≥5 successes
      if (tier === 'L1' && newConfidence > 0.7 && entry.successCount >= 5 && entry.accessCount >= 3) {
        if (promoteMemory(entry.id, 'L1')) stats.promoted++;
      }
    }
  }

  return stats;
}

function pruneMemories(aggressiveness = 0.5) {
  if (!probability(aggressiveness)) throw new Error('Expected pruning fraction in [0,1]');
  const stats = { pruned: 0, archived: 0 };

  for (const tier of ['L1', 'L2']) {
    const entries = readAllEntries(tier);
    // Sort by (confidence × usage) ascending
    entries.sort((a, b) => (a.confidence * usageScore(a)) - (b.confidence * usageScore(b)));
    const cutoff = Math.floor(entries.length * aggressiveness * 0.2); // prune bottom 20% × aggressiveness

    for (let i = 0; i < Math.min(cutoff, entries.length); i++) {
      const entry = entries[i];
      const ageDays = (Date.now() - entry.lastAccessedAt) / (1000 * 60 * 60 * 24);
      if (ageDays > 60 && entry.accessCount < 3) {
        archive(entry, 'pruned');
        stats.archived++;
        stats.pruned++;
      }
    }
  }

  return stats;
}

function consolidateCycle() {
  console.error('[memory] Starting sleep/dream consolidation cycle...');
  const startTime = Date.now();

  // SWS Phase: Curate
  const decayStats = decayMemories();
  console.error(`[memory] SWS: ${decayStats.decayed} decayed, ${decayStats.archived} archived, ${decayStats.promoted} promoted`);

  // REM Phase: Abstract — find clusters in L1 and create L2 summaries
  let abstractsCreated = 0;
  const l1Entries = readAllEntries('L1').filter(e => !e.supersededBy);
  if (l1Entries.length >= 10) {
    // Group by kind + tags
    const clusters = new Map();
    for (const entry of l1Entries) {
      const key = JSON.stringify([entry.kind, entry.tags.slice(0, 3).sort()]);
      if (!clusters.has(key)) clusters.set(key, []);
      clusters.get(key).push(entry);
    }

    for (const [key, cluster] of clusters) {
      if (cluster.length < 3) continue; // need at least 3 to abstract
      const summary = cluster.map(e => e.text).join('; ');
      const created = storeMemory('L2', {
        kind: 'pattern',
        text: `Abstracted from ${cluster.length} episodes (${key}): ${summary.slice(0, 500).toWellFormed()}`,
        baseConfidence: Math.min(0.6, cluster.reduce((s, e) => s + e.confidence, 0) / cluster.length),
        tags: cluster[0].tags,
        source: 'sleep-cycle-rem',
      }, { episodes: cluster.map(entry => entry.id) });
      if (created) abstractsCreated++;
    }
    console.error(`[memory] REM: ${abstractsCreated} abstracts created from ${l1Entries.length} L1 entries`);
  }

  // Preserve complete text. Only suppress identical facts, keeping their originals.
  const representatives = new Map();
  let merges = 0;
  for (const entry of readAllEntries('L2').sort((a, b) => b.confidence - a.confidence)) {
    if (entry.supersededBy) continue;
    const key = JSON.stringify([entry.kind, entry.text, [...new Set(entry.tags)].sort(), entry.source]);
    const prior = representatives.get(key);
    if (prior) {
      entry.supersededBy = prior.id;
      writeEntry(entry);
      merges++;
    } else representatives.set(key, entry);
  }
  console.error(`[memory] Consolidation: ${merges} merges`);

  // Prune low-value entries
  const pruneStats = pruneMemories(0.3);
  console.error(`[memory] Prune: ${pruneStats.pruned} pruned, ${pruneStats.archived} archived`);

  const duration = Date.now() - startTime;
  console.error(`[memory] Consolidation complete in ${duration}ms`);

  // Update metrics
  const metrics = {
    lastConsolidation: new Date().toISOString(),
    duration,
    l1Count: readAllEntries('L1').length,
    l2Count: readAllEntries('L2').length,
    l3Count: readAllEntries('L3').length,
    decays: decayStats,
    abstracts: abstractsCreated,
    merges,
    compacted: 0,
    prunes: pruneStats,
  };
  writeJson(join(METRICS_DIR, 'last-consolidation.json'), metrics);

  return metrics;
}

function showStats() {
  return {
    l1Count: readAllEntries('L1').length,
    l2Count: readAllEntries('L2').length,
    l3Count: readAllEntries('L3').length,
    archivedCount: existsSync(ARCHIVE_DIR) ? readdirSync(ARCHIVE_DIR).length : 0,
    lessonsCount: existsSync(LESSONS_FILE) ? readFileSync(LESSONS_FILE, 'utf-8').split('\n').filter(Boolean).length : 0,
    lastConsolidation: existsSync(join(METRICS_DIR, 'last-consolidation.json'))
      ? JSON.parse(readFileSync(join(METRICS_DIR, 'last-consolidation.json'), 'utf-8'))
      : null,
    avgConfidenceL1: averageConfidence('L1'),
    avgConfidenceL2: averageConfidence('L2'),
  };
}

function averageConfidence(tier) {
  const entries = readAllEntries(tier).filter(e => !e.supersededBy);
  if (entries.length === 0) return 0;
  return entries.reduce((s, e) => s + e.confidence, 0) / entries.length;
}

// ── CLI ──────────────────────────────────────────────────────────────────────

const [,, command, ...args] = process.argv;

try {
  switch (command) {
    case 'store': {
      const [tier, ...rest] = args;
      const data = JSON.parse(rest.join(' '));
      const entry = storeMemory(tier, data);
      console.log(JSON.stringify(entry, null, 2));
      break;
    }
    case 'retrieve': {
      const [query, limitStr] = args;
      const results = retrieveMemory(query, limitStr === undefined ? 10 : Number(limitStr));
      for (const r of results) {
        console.log(`[${r.tier}] conf=${r.entry.confidence.toFixed(2)} score=${r.score.toFixed(2)}: ${r.entry.text.slice(0, 200).toWellFormed()}`);
      }
      break;
    }
    case 'promote': {
      const [id, fromTier] = args;
      const result = promoteMemory(id, fromTier);
      if (!result) throw new Error('Expected an active L1/L2 record with an empty target');
      console.log(`Promoted ${id} to ${result.tier}`);
      break;
    }
    case 'decay':
      console.log(JSON.stringify(decayMemories(), null, 2));
      break;
    case 'prune': {
      const agg = args.length ? Number(args[0]) : 0.5;
      console.log(JSON.stringify(pruneMemories(agg), null, 2));
      break;
    }
    case 'consolidate':
      console.log(JSON.stringify(consolidateCycle(), null, 2));
      break;
    case 'stats':
      console.log(JSON.stringify(showStats(), null, 2));
      break;
    default:
      if (command && !['--help', '-h'].includes(command)) process.exitCode = 1;
      console.log('Usage: memory-manager.mjs {store|retrieve|promote|decay|prune|consolidate|stats} [args]');
  }
} catch (err) {
  console.error(`[memory-manager] error: ${err.message}`);
  process.exitCode = 1;
}
