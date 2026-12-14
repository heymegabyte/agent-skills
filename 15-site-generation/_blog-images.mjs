import { createHash } from 'node:crypto';
import { link, lstat, mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { PNG } from 'pngjs';
import { REAL_UA_DESKTOP } from './_real-ua.mjs';

const MAX_BYTES = 16 * 1024 * 1024;
const MAX_TOTAL = 128 * 1024 * 1024;
const MAX_PIXELS = 16_777_216;
const PREFIX = '/images/blog/';
const OWNED = /^\/images\/blog\/(import-([0-9a-f]{64})\.(?:png|jpg|gif|webp|avif))$/;
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

function raster(bytes) {
  if (bytes.length < 20) throw new Error('Incomplete blog image');
  const ascii = (a, b) => bytes.toString('latin1', a, b);
  if (
    bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    bytes.length >= 45 &&
    ascii(12, 16) === 'IHDR' &&
    bytes.readUInt32BE(16) * bytes.readUInt32BE(20) <= MAX_PIXELS
  ) {
    const { width, height } = PNG.sync.read(bytes, { checkCRC: true });
    if (width && height) return 'png';
  }
  if (
    ['GIF87a', 'GIF89a'].includes(ascii(0, 6)) &&
    bytes.readUInt16LE(6) &&
    bytes.readUInt16LE(8) &&
    bytes.includes(0x2c, 13) &&
    bytes.at(-1) === 0x3b
  )
    return 'gif';
  if (
    ascii(0, 4) === 'RIFF' &&
    bytes.readUInt32LE(4) + 8 === bytes.length &&
    ascii(8, 12) === 'WEBP' &&
    ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(12, 16)) &&
    bytes.readUInt32LE(16) > 0 &&
    20 + bytes.readUInt32LE(16) <= bytes.length
  )
    return 'webp';
  if (
    ascii(4, 8) === 'ftyp' &&
    bytes.readUInt32BE(0) <= bytes.length &&
    ['avif', 'avis'].includes(ascii(8, 12)) &&
    bytes.includes('meta') &&
    bytes.includes('mdat')
  )
    return 'avif';
  if (bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9) {
    let frame = false;
    for (let i = 2; i + 4 < bytes.length && bytes[i] === 255;) {
      const marker = bytes[i + 1],
        length = bytes.readUInt16BE(i + 2);
      if (length < 2 || i + 2 + length > bytes.length) break;
      if (
        [192, 193, 194, 195].includes(marker) &&
        length >= 11 &&
        bytes.readUInt16BE(i + 5) &&
        bytes.readUInt16BE(i + 7)
      )
        frame = true;
      if (marker === 218 && frame && length >= 8 && i + length + 4 < bytes.length) return 'jpg';
      i += length + 2;
    }
  }
  throw new Error('Unsupported or malformed blog image');
}

async function download(url, budget) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: {
      'User-Agent': process.env.REAL_UA || REAL_UA_DESKTOP,
      Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif',
    },
  });
  const limit = Math.min(MAX_BYTES, budget);
  if (res.status !== 200 || !res.body || Number(res.headers.get('content-length')) > limit) {
    await res.body?.cancel();
    throw new Error('Image download failed or exceeded byte limit (HTTP ' + res.status + ')');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > limit) throw new Error('Blog image byte limit exceeded');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks, size);
  const ext = raster(bytes);
  const type = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (
    type &&
    type !== 'application/octet-stream' &&
    type !== 'image/' + (ext === 'jpg' ? 'jpeg' : ext)
  ) {
    throw new Error('Image media type conflicts with file content');
  }
  return { bytes, ext };
}

// Low-frequency 8×8 DCT excluding the constant term. Only for editorial review.
async function fingerprint(sharp, bytes) {
  const samples = await sharp(bytes, { limitInputPixels: MAX_PIXELS })
    .rotate()
    .flatten()
    .resize(32, 32, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer();
  const cos = Array.from({ length: 8 }, (_, k) =>
    Array.from({ length: 32 }, (_, x) => Math.cos(((2 * x + 1) * k * Math.PI) / 64)),
  );
  const terms = [];
  for (let v = 0; v < 8; v++)
    for (let u = 0; u < 8; u++) {
      if (!v && !u) continue;
      let sum = 0;
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) sum += samples[y * 32 + x] * cos[u][x] * cos[v][y];
      terms.push(u && v ? sum : sum / Math.SQRT2);
    }
  const median = terms.toSorted((a, b) => a - b)[31];
  return terms.map((x) => x > median);
}

async function verified(path, hash) {
  try {
    const file = await lstat(path);
    return file.isFile() && file.size <= MAX_BYTES && digest(await readFile(path)) === hash;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export async function prepareImages(posts, imagesDir) {
  const dir = resolve(imagesDir);
  const files = new Map(),
    urls = new Map(),
    heroes = [],
    nearMatches = [];
  const sharp = await import('sharp').then((module) => module.default).catch(() => null);
  let remaining = MAX_TOTAL;
  for (const { imageUrl, slug } of posts) {
    if (imageUrl == null || imageUrl === '') {
      heroes.push(null);
      continue;
    }
    const url = new URL(imageUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('Expected HTTP(S) image URL');
    url.hash = '';
    if (!urls.has(url.href)) {
      const { bytes, ext } = await download(url, remaining);
      remaining -= bytes.length;
      const hash = digest(bytes);
      const name = 'import-' + hash + '.' + ext;
      if (!files.has(name)) {
        const bits = sharp ? await fingerprint(sharp, bytes) : null;
        if (bits) {
          for (const other of files.values()) {
            const distance = bits.reduce((d, bit, i) => d + Number(bit !== other.bits[i]), 0);
            if (distance <= 6) {
              nearMatches.push({ slug, other: other.slug, distance });
              break;
            }
          }
        }
        files.set(name, { bytes, hash, bits, slug });
      }
      urls.set(url.href, PREFIX + name);
    }
    heroes.push(urls.get(url.href));
  }

  let published = false;
  async function publish() {
    if (files.size) {
      await mkdir(dir, { recursive: true });
      if (!(await lstat(dir)).isDirectory()) throw new Error('Expected an image directory');
      const stage = await mkdtemp(join(dir, '.blog-import-'));
      try {
        for (const [name, { bytes, hash }] of files) {
          const path = join(dir, name);
          if (await verified(path, hash)) continue;
          const pending = join(stage, name);
          await writeFile(pending, bytes, { flag: 'wx', flush: true });
          try {
            await link(pending, path);
          } catch (error) {
            if (error.code !== 'EEXIST' || !(await verified(path, hash))) throw error;
          }
        }
      } finally {
        await rm(stage, { recursive: true, force: true });
      }
    }
    published = true;
  }
  async function cleanup(previousHeroes) {
    if (!published) throw new Error('Publish blog images before cleanup');
    let removed = 0;
    for (const hero of new Set(previousHeroes)) {
      const match = typeof hero === 'string' && OWNED.exec(hero);
      if (!match || files.has(match[1])) continue;
      const path = join(dir, match[1]);
      if ((await verified(path, match[2])) && (await lstat(dir)).isDirectory()) {
        await unlink(path);
        removed++;
      }
    }
    return removed;
  }
  return { heroes, nearMatches, publish, cleanup };
}
