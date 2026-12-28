import { readFileSync, statSync } from 'node:fs';
import { PNG } from 'pngjs';

export function readPng(path) {
  const file = statSync(path);
  if (!file.isFile() || file.size > 32 * 1024 * 1024)
    throw new Error('Expected a PNG up to 32 MiB');
  const bytes = readFileSync(path);
  if (bytes.length < 33 || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('Missing PNG header');
  }
  const pixels = bytes.readUInt32BE(16) * bytes.readUInt32BE(20);
  if (!pixels || pixels > 16_777_216) throw new Error('Expected 1 to 16777216 pixels');
  const image = PNG.sync.read(bytes, { checkCRC: true });
  if (image.data.length !== pixels * 4) throw new Error('Incomplete PNG');
  return image;
}

// Cluster sRGB samples in 4-bit bins per channel. Weight both rank and centroid by alpha.
export function dominantColors({ data }) {
  const bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (!alpha) continue;
    const key = (data[i] >> 4) * 256 + (data[i + 1] >> 4) * 16 + (data[i + 2] >> 4);
    if (!bins.has(key)) bins.set(key, { weight: 0, sums: [0, 0, 0] });
    const bin = bins.get(key);
    bin.weight += alpha;
    for (let c = 0; c < 3; c++) bin.sums[c] += data[i + c] * alpha;
  }
  if (!bins.size) throw new Error('Image is fully transparent');
  return [...bins.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .map(({ sums, weight }) => {
      const [r, g, b] = sums.map((value) => value / weight / 255);
      return { mode: 'rgb', r, g, b };
    });
}
