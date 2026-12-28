import {
  lstatSync,
  mkdtempSync,
  renameSync,
  rmSync,
  readFileSync,
  writeFileSync,
  statSync,
  existsSync,
} from 'node:fs';
import { join, resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import {
  imageSources,
  buildFiles,
  inspectDocument,
  isOfflineFallback,
} from './_offline-document.mjs';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
const target =
  /(?:^|[/_-])(?:team|about|gallery|staff|leadership|people|portfolio|projects)(?=[./_-]|$)/i;

function inventory(dist, context, photo, failures, gaps) {
  const files = directory(dist) ? buildFiles(dist) : [];
  const available = new Set(files);
  const items = [];
  const hashes = new Map();
  let pages = 0;
  for (const file of files) {
    if (!/\.html?$/i.test(file) || isOfflineFallback(dist, file)) continue;
    const page = relative(dist, file).split(sep).join('/');
    pages++;
    if (photo && !target.test(page)) continue;
    const bytes = readFileSync(file);
    const html = digest(bytes);
    const { images, base, head } = inspectDocument(bytes.toString('utf8'));
    let origin = 'https://static.invalid',
      pageUrl;
    try {
      origin = new URL(head.get('link:canonical') || '/', origin).origin;
      pageUrl = new URL('/' + page.split('/').map(encodeURIComponent).join('/'), origin);
      if (base !== undefined) pageUrl = new URL(base, pageUrl);
    } catch {
      gaps.push(page + ': invalid document base');
      continue;
    }
    for (const [index, image] of images.entries()) {
      const label = page + ' image ' + (index + 1);
      const refs = new Set([image.src, ...image.sets.flatMap(imageSources)].filter(nonempty));
      if (!refs.size) {
        failures.push(label + ': no active source');
        continue;
      }
      if (image.alt === null && !photo) failures.push(label + ': missing alt attribute');
      for (const ref of refs) {
        let url, path;
        try {
          url = new URL(ref, pageUrl);
          path = decodeURIComponent(url.pathname);
        } catch {
          failures.push(label + ': invalid source');
          continue;
        }
        if (photo && /\.svg$/i.test(path)) continue;
        if (!['https:', 'http:'].includes(url.protocol) || url.origin !== origin) {
          gaps.push(label + ': external or embedded candidate needs separate byte verification');
          continue;
        }
        const asset = join(dist, path);
        if (!available.has(asset)) {
          failures.push(label + ': missing local asset');
          continue;
        }
        if (!hashes.has(asset)) {
          const data = readFileSync(asset);
          if (!data.length) {
            failures.push(label + ': empty local asset');
            continue;
          }
          hashes.set(asset, digest(data));
        }
        const entry = {
          page,
          index,
          asset: relative(dist, asset).split(sep).join('/'),
          alt: image.alt,
          sha256: hashes.get(asset),
        };
        const id = digest(JSON.stringify([1, html, context, ref, entry]));
        items.push({ id, ...entry });
      }
    }
  }
  if (!pages) gaps.push('No public HTML files');
  return items;
}

function directory(path) {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory();
}

function readRecords(path, gaps) {
  const records = new Map();
  if (!existsSync(path)) return records;
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (data.version !== 1 || !Array.isArray(data.records)) throw Error();
    for (const record of data.records) {
      if (!nonempty(record?.id) || records.has(record.id)) throw Error();
      records.set(record.id, record);
    }
  } catch {
    gaps.push('Invalid or duplicate review records');
  }
  return records;
}

function publishReport(root, summary) {
  const report = join(root, '_photo_authenticity_report.json');
  const existing = lstatSync(report, { throwIfNoEntry: false });
  if (existing && !existing.isFile()) throw Error('Expected a regular report');
  const staging = mkdtempSync(join(root, '.photo-report-'));
  try {
    const temporary = join(staging, 'summary.json');
    writeFileSync(temporary, JSON.stringify(summary, null, 2) + '\n', {
      flag: 'wx',
      mode: 0o600,
    });
    renameSync(temporary, report);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

export function runImageReview(mode) {
  const photo = mode === 'authenticity';
  const root = resolve(process.argv[2] || '.');
  const dist = directory(join(root, 'dist')) ? join(root, 'dist') : root;
  const research = join(root, '_research.json');
  const context = existsSync(research) ? digest(readFileSync(research)) : null;
  const failures = [],
    gaps = [];
  const candidates = inventory(dist, context, photo, failures, gaps);
  if (photo && candidates.length) {
    try {
      const input = JSON.parse(readFileSync(research, 'utf8'));
      if (!nonempty((input.business ?? input.profile)?.name)) throw Error();
    } catch {
      gaps.push('Missing business identity in _research.json');
    }
  }
  if (process.argv[3] === '--inventory') {
    console.log(JSON.stringify({ version: 1, mode, candidates, failures, gaps }, null, 2));
    process.exitCode = failures.length ? 1 : gaps.length ? 2 : 0;
    return;
  }
  const records = readRecords(join(root, '_image_reviews.json'), gaps);
  let reviewed = 0;
  for (const { id, page, index } of candidates) {
    const record = records.get(id);
    const label = page + ' image ' + (index + 1) + ' [' + id.slice(0, 12) + ']';
    if (!nonempty(record?.reviewer) || !nonempty(record.reason)) {
      gaps.push(label + ': missing current decision');
      continue;
    }
    if (photo) {
      if (record.approved === false || record.authentic === false)
        failures.push(label + ': source or publication rejected');
      else if (record.approved !== true || record.authentic !== true || !nonempty(record.source)) {
        gaps.push(label + ': missing source, authenticity or publication approval');
        continue;
      }
    } else {
      if (
        !Number.isFinite(record.score) ||
        record.score < 0 ||
        record.score > 10 ||
        typeof record.semantic_match !== 'boolean'
      ) {
        gaps.push(label + ': invalid relevance decision');
        continue;
      }
      if (record.score < 8 || !record.semantic_match) failures.push(label + ': relevance rejected');
    }
    reviewed++;
  }
  const status = failures.length
    ? 'failed'
    : gaps.length
      ? 'incomplete'
      : candidates.length
        ? 'passed'
        : 'not applicable';
  const summary = {
    ok: status === 'passed',
    status,
    mode,
    candidate_count: candidates.length,
    reviewed_count: reviewed,
    failures,
    gaps,
  };
  if (photo && dist !== root) {
    try {
      publishReport(root, summary);
    } catch {
      const diagnostics = failures.length ? failures : gaps;
      diagnostics.unshift(
        'Cannot publish _photo_authenticity_report.json. Check the destination and permissions.',
      );
      summary.ok = false;
      if (!failures.length) summary.status = 'incomplete';
    }
  }
  console.log(`Image ${mode}: ${summary.status} (${reviewed}/${candidates.length} reviewed)`);
  for (const error of [...failures, ...gaps].slice(0, 30)) console.error(error);
  process.exitCode = failures.length ? 1 : gaps.length ? 2 : 0;
}
