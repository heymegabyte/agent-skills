#!/usr/bin/env node
// Advisory cross-file lexical review. Findings never block --ci.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const RULES_DIR = join(import.meta.dirname, '..', 'rules');
const RECORD_FILES = new Set(['principles-incident-log.md', 'CHANGELOG.md', 'supremacy-wars.md', 'root-cause-validator-findings.md']);
const VENDOR_GROUPS = [
  ['lefthook', 'husky'],
  ['biome', 'oxlint'],
  ['spartan', 'primeng', 'material'],
  ['resend', 'ses', 'sendgrid'],
  ['pnpm', 'yarn'],
  ['vitest', 'jest'],
  ['tailwind', 'bootstrap'],
];
const VENDOR_TOKENS = new Set(VENDOR_GROUPS.flat());
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'up', 'about', 'into', 'then', 'than', 'that', 'this', 'these', 'those',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'can', 'could',
  'not', 'no', 'nor', 'so', 'yet', 'both', 'either', 'each', 'any', 'all', 'more',
  'most', 'other', 'some', 'such', 'only', 'same', 'also', 'just', 'when', 'where',
  'while', 'if', 'as', 'it', 'its', 'you', 'your', 'we', 'our', 'they', 'their',
  'every', 'always', 'never', 'use', 'avoid', 'prefer', 'ban', 'include', 'exclude',
  'enable', 'disable', 'allow', 'disallow', 'required', 'forbidden', 'must', 'via',
]);

const positive = ['always', 'must', 'required', 'require', 'mandatory', 'use', 'prefer',
  'reach for', 'default to', 'enable', 'turn on', 'activate', 'include', 'add', 'ship with',
  'allow', 'permitted', 'ok to'];
const negative = ['never', 'must not', 'do not', 'forbidden', 'prohibited', 'avoid', 'ban',
  'disable', 'turn off', 'deactivate', 'exclude', 'remove', 'omit', 'disallow', 'not permitted', 'not allowed'];
for (const phrase of [...positive, ...negative]) {
  for (const word of phrase.split(' ')) STOP_WORDS.add(word);
}
const directive = new RegExp('(?<![\\w./-])(' + [...negative, ...positive].join('|') + ')(?![\\w/-])', 'g');

// Match equal-length backtick runs. Keep offsets stable for excerpts and subjects.
function maskCode(text) {
  const runs = [...text.matchAll(/`+/g)];
  const next = new Map();
  const ends = [];
  for (let i = runs.length - 1; i >= 0; i--) {
    const width = runs[i][0].length;
    ends[i] = next.get(width);
    next.set(width, i);
  }
  let result = '';
  let start = 0;
  for (let i = 0; i < runs.length; i++) {
    if (ends[i] === undefined) continue;
    const left = runs[i].index;
    i = ends[i];
    const right = runs[i].index + runs[i][0].length;
    result += text.slice(start, left) + '~'.repeat(right - left);
    start = right;
  }
  return result + text.slice(start);
}

const boundary = new RegExp(
  '[.!?][*_]*(?=\\s)|;|(?:,\\s*(?:(?:and|or|nor|but)\\s+)?|\\s+(?:and|or|nor|but|—)\\s+)(?=[*_]*' +
    directive.source + ')', 'gi',
);

const prohibition = /^[*_]*(never|must not|do not)\b/i;
const newDirective = /^[*_]*(?:always|must|prefer|required|mandatory)\b/i;

// RegExp offsets count UTF-16 units. Expand a clipped edge to keep a whole character.
function excerptRange(text, start, end, limit = text.length) {
  if (start && /[\uDC00-\uDFFF]/.test(text[start])) start--;
  if (end < text.length && /[\uDC00-\uDFFF]/.test(text[end])) end++;
  return (start ? '…' : '') + text.slice(start, end) + (end < limit ? '…' : '');
}

function* clauses(text) {
  const plain = maskCode(text).replace(/https?:\/\/[^\s)]+/gi, url => '~'.repeat(url.length));
  let start = 0;
  let inherited = '';
  // Preserve earlier evidence for readers without assuming it governs every action.
  const conditional = /^[*_]*(?:if|when|unless|only if|only when)\b/i.test(plain);
  // Match only the current action. Keep the original modifier for the displayed excerpt.
  function clause(end) {
    const visible = plain.slice(start, end).trim();
    if (inherited && (prohibition.test(visible) || newDirective.test(visible)
        || /\binstead[.!?*_]*$/i.test(visible))) inherited = '';
    const earlier = conditional && start ? excerptRange(text, 0, Math.min(start, 120), start).trimEnd() : '';
    return { text: text.slice(start, end).trim(), inherited, earlier, leading: conditional && !start };
  }
  for (const divider of plain.matchAll(boundary)) {
    const separator = divider[0];
    const explicit = prohibition.exec(plain.slice(start).trimStart())?.[1];
    // An affirmative alternative such as "use Jest or use Vitest" is one choice.
    if (/\b(?:or|nor)\b/i.test(separator) && !explicit && !inherited) continue;
    const end = divider.index + (/^[.!?]/.test(separator) ? separator.length : 0);
    yield clause(end);
    const coordinated = /^(?:,|\s+(?:and|or|nor)\b)/i.test(separator) && !/\bbut\b/i.test(separator);
    inherited = coordinated ? explicit ?? inherited : '';
    start = divider.index + separator.length;
  }
  yield clause(plain.length);
}

const modifiers = new Set(['must', 'always', 'never', 'must not', 'do not']);
function classify(text) {
  const plain = maskCode(text);
  const verbs = [...plain.matchAll(directive)];
  if (!verbs.length) return;
  const action = verbs.find(v => !modifiers.has(v[0]));
  const verb = action ?? verbs.at(-1);
  const prefix = plain.slice(0, verb.index);
  if (verb[0] === 'required' && /(?:\bnot\s+|\bno\b.*\b(?:is|are)\s+)$/.test(prefix)) return;
  const negated = verbs.some(v => v.index < verb.index && negative.includes(v[0]));
  const prohibited = negative.includes(verb[0]) !== negated;
  // Leave unresolved mixed clauses for human review.
  if (verbs.some(v => v.index > verb.index && negative.includes(v[0]) !== negative.includes(verb[0]))) return;
  return { prohibited, offset: verb.index, end: verb.index + verb[0].length };
}

function vendorChoice(text, policy, vendor) {
  // Only a direct object or explicit requirement identifies a named tool.
  const subject = text.replace(/[`*_\[\]]/g, ' ');
  const after = subject.slice(policy.end).trimStart();
  const before = subject.slice(0, policy.offset).trimEnd();
  const name = vendor === 'material' ? 'material[ -]+ui' : vendor;
  const brand = '(?:amazon\\s+|angular\\s+)?' + name;
  return new RegExp('^(?:(?:only|the|a|an)\\s+)*' + brand + '\\b(?=\\s*(?:$|[.,;:!?(]|(?:as|for|on|to|in|with|when|by|only|instead|and|or)\\b))').test(after) ||
    new RegExp('\\b' + brand + '\\s+(?:is|are|must be)$').test(before);
}

// Resolve only explicit author assignments and single-tool exclusions.
// Keep the full clause for actor checks even when the displayed excerpt is shorter.
function authorScope(text, policy) {
  const instruction = text.slice(policy.offset);
  if (!policy.prohibited) {
    if (/^must be authored by [*_]*(?:[\p{L}\p{N} .-]+\()?`[\w.-]+`/u.test(instruction)) {
      return { assignment: text };
    }
    return;
  }
  const action = instruction.match(/^(?:never|do not|must not) ([a-z]+)\b/);
  const tool = instruction.match(/\bwith `([\w.-]+)`(?: \(([\w .-]+)\))?[.!?*]*$/);
  if (!action || !tool || /\bwith\b/.test(instruction.slice(0, tool.index))) return;
  return { action: action[1], tool: tool[1], alias: tool[2] };
}

function analyze(file, line, { text, inherited, earlier, leading }) {
  const lower = text.toLowerCase().replace(/https?:\/\/[^\s)]+/g, url => ' '.repeat(url.length));
  const policy = classify(lower);
  if (!policy) return;
  if (inherited) policy.prohibited = !policy.prohibited;
  const words = new Set();
  const near = new Set();
  for (const match of lower.matchAll(/[\p{L}\p{N}]+(?:[./_-][\p{L}\p{N}]+)*/gu)) {
    const word = match[0];
    if (STOP_WORDS.has(word) || (word.length < 4 && !VENDOR_TOKENS.has(word))) continue;
    words.add(word);
    if (Math.abs(match.index - policy.offset) <= 90) near.add(word);
  }
  const vendors = new Map();
  for (const group of VENDOR_GROUPS) {
    const hits = group.filter(v => words.has(v));
    if (hits.length === 1 && near.has(hits[0]) && vendorChoice(lower, policy, hits[0])) vendors.set(group, hits[0]);
  }
  const start = Math.max(0, policy.offset - 96);
  const end = Math.min(text.length, policy.end + 160);
  if (leading && start) earlier = excerptRange(text, 0, Math.min(start, 120), start).trimEnd();
  const context = earlier ? '[Earlier on this line] ' + earlier + ' ' : '';
  const excerpt = context + (inherited ? inherited + ' … ' : '') + excerptRange(text, start, end);
  return { file, line, text: excerpt, near, vendors, scope: authorScope(lower, policy), prohibited: policy.prohibited };
}

function* policies(file) {
  const bytes = readFileSync(join(RULES_DIR, file));
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r\n?|\n/);
  const end = lines[0].trimEnd() === '---' ? lines.findIndex((s, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(s)) : -1;
  if (lines[0].trimEnd() === '---' && end < 0) throw new Error('Unclosed frontmatter in ' + file);
  let fence;
  let comment = false;
  for (let i = end + 1; i < lines.length; i++) {
    let raw = lines[i].replace(/^\s*(?:>\s*)*/, '');
    if (fence) {
      if (fence.test(raw)) fence = undefined;
      continue;
    }
    const marker = !comment && raw.match(/^(?:(?:[-+*]|\d+[.)])\s+)?(`{3,}|~{3,})/);
    if (marker) {
      fence = new RegExp('^' + marker[1][0] + '{' + marker[1].length + ',}\\s*$');
      continue;
    }
    if (comment) {
      if (!raw.includes('-->')) continue;
      raw = raw.slice(raw.indexOf('-->') + 3);
      comment = false;
    }
    const masked = maskCode(raw);
    let clean = '';
    let start = 0;
    for (const mark of masked.matchAll(/<!--[\s\S]*?(?:-->|$)/g)) {
      clean += raw.slice(start, mark.index) + ' ';
      start = mark.index + mark[0].length;
      comment = !mark[0].endsWith('-->');
    }
    raw = clean + raw.slice(start);
    const text = raw.replace(/^(?:[\s*#+-]|\d+[.)]\s)+/, '').trim();
    if (/^(?:see(?: also)?|references?)\s*:/i.test(text)) continue;
    const linePolicies = [];
    for (const clause of clauses(text)) {
      const policy = analyze(file, i + 1, clause);
      if (policy) linePolicies.push(policy);
    }
    const bans = linePolicies.filter(p => p.scope?.tool);
    for (const policy of linePolicies) {
      if (policy.scope?.assignment) policy.scope.bans = bans;
      yield policy;
    }
  }
}

function corroborated(positive, negative, shared) {
  const assignment = positive.scope?.assignment;
  const ban = negative.scope;
  if (!assignment || !ban?.tool || assignment.includes(ban.tool)
    || (ban.alias && assignment.includes(ban.alias))) return false;
  // Two independent subject terms must also occur in the local prohibition.
  return positive.scope.bans.some(({ scope, near }) =>
    scope.action === ban.action && scope.tool === ban.tool
    && (!scope.alias || !assignment.includes(scope.alias))
    && shared.filter(word => near.has(word)).length >= 2);
}

function compare(a, b) {
  let vendorClash = null;
  if (a.prohibited && b.prohibited) return;
  if (!a.prohibited && !b.prohibited) {
    for (const [group, vendor] of a.vendors) {
      const other = b.vendors.get(group);
      if (other && vendor !== other) {
        vendorClash = vendor + ' vs ' + other;
        break;
      }
    }
    if (!vendorClash) return;
  }
  const shared = [...a.near].filter(word => b.near.has(word));
  const sameTool = [...a.vendors].some(([group, name]) => b.vendors.get(group) === name);
  if (!vendorClash && !sameTool && shared.length < 2) return;
  if (!vendorClash && !sameTool && corroborated(a.prohibited ? b : a, a.prohibited ? a : b, shared)) return;
  const specific = shared.some(word => /[-./_\d]/.test(word) || VENDOR_TOKENS.has(word));
  return {
    fileA: a.file, lineA: a.line, textA: a.text,
    fileB: b.file, lineB: b.line, textB: b.text,
    shared, vendorClash,
    confidence: vendorClash || sameTool || (specific && shared.length >= 3) ? 'HIGH' : 'MEDIUM',
  };
}

function scan(files) {
  const pairs = new Map();
  const index = new Map();
  for (const file of files) {
    const current = [...policies(file)];
    // Only earlier files can supply matches. A pair may share several index keys.
    for (const b of current) {
      const matches = new Set();
      for (const key of [...b.near, ...b.vendors.keys()]) {
        for (const a of index.get(key) ?? []) matches.add(a);
      }
      for (const a of matches) {
        const candidate = compare(a, b);
        if (!candidate) continue;
        const key = JSON.stringify([a.file, a.line, b.file, b.line]);
        const prior = pairs.get(key);
        if (!prior || (candidate.confidence === prior.confidence
          ? candidate.shared.length > prior.shared.length : candidate.confidence === 'HIGH')) {
          pairs.set(key, candidate);
        }
      }
    }
    for (const a of current) {
      for (const key of [...a.near, ...a.vendors.keys()]) {
        if (!index.has(key)) index.set(key, []);
        index.get(key).push(a);
      }
    }
  }
  return [...pairs.values()].sort((a, b) => a.confidence === b.confidence
    ? b.shared.length - a.shared.length : a.confidence === 'HIGH' ? -1 : 1);
}

try {
  const { values } = parseArgs({ options: { json: { type: 'boolean' }, ci: { type: 'boolean' } } });
  const files = readdirSync(RULES_DIR, { withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.md') && !RECORD_FILES.has(e.name))
    .map(e => e.name).sort();
  if (!files.length) throw new Error('no active Markdown files');
  const candidates = scan(files);
  const totalCandidates = candidates.length;
  if (values.json) {
    console.log(JSON.stringify({ generated: new Date().toISOString(), totalCandidates, candidates }, null, 2));
  } else {
    const high = candidates.filter(c => c.confidence === 'HIGH').length;
    console.log('Contradiction Audit (advisory, human review required)');
    console.log(`Rules scanned: ${files.length} files`);
    console.log(`Total candidate pairs: ${totalCandidates} (HIGH ${high}, MEDIUM ${totalCandidates - high})`);
    if (!totalCandidates) console.log('No contradiction candidates found.');
    for (const c of candidates.slice(0, 10)) {
      console.log(`[${c.confidence}] ${c.vendorClash ?? c.shared.join(', ')}`);
      console.log(`   ${c.fileA}:${c.lineA}  ${c.textA}`);
      console.log(`   ${c.fileB}:${c.lineB}  ${c.textB}`);
    }
    if (totalCandidates > 10) console.log('Run with --json to see all candidates.');
  }
} catch (error) {
  console.error('Contradiction audit (rules/):', error.message);
  process.exitCode = 2;
}
