// Shared static checks for the portable favicon and PWA commands. Node 24.
import { readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { crc32, inflateSync } from 'node:zlib';
import { buildFiles } from './_offline-document.mjs';

export const nonblank = (value) => typeof value === 'string' && value.trim() !== '';
export const tokens = (value) => (nonblank(value) ? value.trim().toLowerCase().split(/\s+/) : []);
export const origin = 'https://static.invalid';
const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const depths = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
const passes = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
];

// Verify the envelope, critical chunks, bounded inflation and scanline filters.
// This does not determine whether the painted pixels depict the intended mark.
export function pngSize(bytes) {
  if (!bytes?.subarray(0, 8).equals(signature)) return null;
  let offset = 8,
    width,
    height,
    bits,
    interlaced,
    indexed,
    palette = false,
    ended = false;
  const data = [];
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const end = offset + 8 + length;
    if (
      end + 4 > bytes.length ||
      crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)
    )
      return null;
    const type = bytes.toString('latin1', offset + 4, offset + 8);
    const body = bytes.subarray(offset + 8, end);
    if (!width && type !== 'IHDR') return null;
    if (type === 'IHDR') {
      if (offset !== 8 || length !== 13) return null;
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const depth = body[8],
        color = body[9];
      if (
        !width ||
        !height ||
        width * height > 16000000 ||
        !depths[color]?.includes(depth) ||
        body[10] ||
        body[11] ||
        body[12] > 1
      )
        return null;
      bits = depth * [1, 0, 3, 1, 2, 0, 4][color];
      interlaced = body[12];
      indexed = color === 3;
    } else if (type === 'PLTE') {
      if (palette || data.length || !length || length > 768 || length % 3) return null;
      palette = true;
    } else if (type === 'IDAT') {
      if (ended || (indexed && !palette)) return null;
      data.push(body);
    } else if (type === 'IEND') {
      if (length || end + 4 !== bytes.length || !data.length) return null;
      const rows = [];
      let size = 0;
      for (const [x, y, dx, dy] of interlaced ? passes : [[0, 0, 1, 1]]) {
        if (x >= width || y >= height) continue;
        const row = 1 + Math.ceil((Math.ceil((width - x) / dx) * bits) / 8);
        const count = Math.ceil((height - y) / dy);
        size += row * count;
        rows.push([row, count]);
      }
      if (size > 67108864) return null;
      try {
        const raw = inflateSync(Buffer.concat(data), { maxOutputLength: size });
        if (raw.length !== size) return null;
        let pos = 0;
        for (const [row, count] of rows)
          for (let i = 0; i < count; i++, pos += row) if (raw[pos] > 4) return null;
        return [width, height];
      } catch {
        return null;
      }
    } else {
      if (!/^[a-z][A-Za-z]{3}$/.test(type)) return null;
      if (data.length) ended = true;
    }
    offset = end + 4;
  }
  return null;
}

export function icoSizes(bytes) {
  if (!bytes || bytes.length < 100 || bytes.length > 200000 || bytes.readUInt32LE(0) !== 65536)
    return null;
  const count = bytes.readUInt16LE(4);
  const table = 6 + count * 16;
  if (!count || table > bytes.length) return null;
  const sizes = new Set();
  for (let pos = 6; pos < table; pos += 16) {
    const w = bytes[pos] || 256,
      h = bytes[pos + 1] || 256;
    const size = bytes.readUInt32LE(pos + 8),
      offset = bytes.readUInt32LE(pos + 12);
    if (!size || offset < table || offset + size > bytes.length || w !== h) return null;
    const frame = bytes.subarray(offset, offset + size);
    if (frame.subarray(0, 8).equals(signature)) {
      const dim = pngSize(frame);
      if (!dim || dim[0] !== w || dim[1] !== h) return null;
    } else {
      if (
        size < 40 ||
        frame.readUInt32LE(0) < 40 ||
        frame.readUInt32LE(0) > size ||
        frame.readInt32LE(4) !== w ||
        frame.readInt32LE(8) !== h * 2 ||
        frame.readUInt16LE(12) !== 1
      )
        return null;
      const depth = frame.readUInt16LE(14);
      if (
        ![1, 4, 8, 16, 24, 32].includes(depth) ||
        size < frame.readUInt32LE(0) + 4 * h * Math.ceil((w * depth) / 32)
      )
        return null;
    }
    sizes.add(w);
  }
  return sizes;
}

export function resources() {
  const root = resolve(process.argv[2] || '.');
  const dir = (path) => statSync(path, { throwIfNoEntry: false })?.isDirectory();
  const dist = dir(join(root, 'dist')) ? join(root, 'dist') : root;
  const files = new Map(
    (dir(dist) ? buildFiles(dist) : []).map((file) => [
      '/' + relative(dist, file).split(sep).join('/'),
      file,
    ]),
  );
  const errors = [];
  const fail = (message) => errors.push(message);
  function localURL(ref, base) {
    if (!nonblank(ref)) return;
    try {
      const url = new URL(ref, base);
      if (url.origin !== new URL(base).origin || !['http:', 'https:'].includes(url.protocol))
        return;
      return url;
    } catch {
      return;
    }
  }
  function pathFor(ref, base = origin) {
    const url = localURL(ref, base);
    if (!url) return;
    try {
      return decodeURIComponent(url.pathname);
    } catch {
      return;
    }
  }
  function read(path, label = path) {
    const file = files.get(path);
    if (!file || !statSync(file).size) {
      fail(label + ': missing or empty local resource');
      return;
    }
    return readFileSync(file);
  }
  const manifestPath = files.has('/site.webmanifest')
    ? '/site.webmanifest'
    : '/manifest.webmanifest';
  const manifestURL = new URL(manifestPath, origin);
  // Scope uses the serialized URL path. An encoded slash is not a path separator.
  const navigationPath = (ref) => localURL(ref, manifestURL)?.pathname;
  const raw = read(manifestPath);
  let manifest;
  try {
    if (raw) manifest = JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    fail('Manifest JSON is malformed');
  }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    fail('Manifest must be an object');
    manifest = {};
  }
  function image(item, label) {
    if (!nonblank(item?.src)) {
      fail(label + ': missing src');
      return;
    }
    const path = pathFor(item.src);
    const bytes = read(path, label);
    if (!bytes) return;
    if (
      /\.png$/i.test(path) ||
      item.type === 'image/png' ||
      bytes.subarray(0, 8).equals(signature)
    ) {
      const dims = pngSize(bytes);
      if (!dims) {
        fail(label + ': invalid PNG');
        return;
      }
      if (item.type && item.type !== 'image/png') fail(label + ': incorrect PNG type');
      if (item.sizes !== undefined && !tokens(item.sizes).includes(dims.join('x')))
        fail(label + ': declared sizes disagree with PNG');
      return dims;
    }
    if (!(
      (bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217) ||
      (bytes.toString('ascii', 0, 4) === 'RIFF' &&
        bytes.toString('ascii', 8, 12) === 'WEBP' &&
        bytes.length > 20) ||
      /<svg[\s>]/i.test(bytes.toString('utf8', 0, 1024))
    ))
      fail(label + ': unsupported image or invalid signature');
  }
  const ordinary = new Set();
  let maskable = false;
  for (const [index, icon] of (Array.isArray(manifest.icons) ? manifest.icons : []).entries()) {
    const label = 'icons[' + index + ']';
    const dims = image(icon, label);
    const purposes = icon?.purpose === undefined ? ['any'] : tokens(icon.purpose);
    if (!purposes.some((p) => ['any', 'maskable', 'monochrome'].includes(p)))
      fail(label + ': no recognized purpose');
    if (!dims || dims[0] !== dims[1] || !tokens(icon.sizes).includes(dims.join('x'))) continue;
    if (purposes.includes('any')) ordinary.add(dims[0]);
    if (purposes.includes('maskable') && dims[0] >= 192) maskable = true;
  }
  for (const size of [192, 512])
    if (!ordinary.has(size)) fail('Missing general-purpose ' + size + 'px PNG');
  if (!maskable) fail('Missing square maskable PNG of at least 192px with declared dimensions');
  function finish(name) {
    if (errors.length) {
      console.error(name + ' failed (' + errors.length + '): ' + errors.slice(0, 30).join('\n'));
      process.exitCode = 1;
    } else
      console.log(
        name +
          ' static checks passed. Verify rendered installation and offline behavior separately.',
      );
  }
  return { dist, files, read, pathFor, navigationPath, manifestPath, manifest, fail, image, finish };
}
