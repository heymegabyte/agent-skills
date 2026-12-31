import { readFileSync } from 'node:fs';

function fragment(name, id) {
  const value = readFileSync(
    new URL('../../policies/' + name + '.md', import.meta.url),
    'utf8',
  ).trimEnd();
  const marker = 'swarml-' + id + '.v1 ';
  if (
    !value.startsWith('<!-- ' + marker + 'begin -->') ||
    !value.endsWith('<!-- ' + marker + 'end -->') ||
    value.split(marker).length !== 3
  )
    throw new Error('Invalid product instruction boundaries');
  return value;
}

function suffix(role) {
  if (typeof role !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(role))
    throw new Error('Check the assigned role');
  const common = fragment('shared-product', 'shared-product');
  const strategy = role === 'ceo' ? '\n\n' + fragment('ceo-maturity', 'ceo-maturity') : '';
  return '\n\n' + common + strategy + '\n<!-- swarml-product-role.v1 ' + role + ' -->\n';
}

const reserved = /swarml-(?:shared-product|ceo-maturity|product-role)/i;

function inspect(content, role) {
  if (typeof content !== 'string') throw new Error('Expected product instructions');
  const addition = suffix(role);
  const present = content.endsWith(addition);
  const original = present ? content.slice(0, -addition.length) : content;
  if (!original.trim() || reserved.test(original))
    throw new Error('Review the current product instructions and role');
  return { addition, original, present };
}

export function projectProductInstructions(content, role) {
  const { original, addition } = inspect(content, role);
  return original + addition;
}

export function withdrawProductInstructions(content, role) {
  const { original, present } = inspect(content, role);
  if (!present) throw new Error('Verify the exact entry before removing policy');
  return original;
}

// A native owner can supply either a new target or the current managed projections.
// Preserve unrelated files outside this interface. Never treat mixed roles as ordinary drift.
export function validateProductTargets(state, runtime, role) {
  const specialist = role !== undefined;
  const current = state.runtime;
  const profile = state.profile;
  const entry = specialist ? 'AGENTS.md' : 'IDENTITY.md';
  function reject() {
    throw new Error('Check the owner’s product instructions and role');
  }
  if (!specialist && profile != null) reject();
  if (profile != null) {
    if (
      typeof profile !== 'object' ||
      Array.isArray(profile) ||
      (Object.hasOwn(profile, 'role') && profile.role !== role)
    )
      reject();
    inspect(profile.instructions, role);
  }
  if (current == null) return;
  if (
    current.id !== runtime.id ||
    !current.files ||
    typeof current.files !== 'object' ||
    Array.isArray(current.files)
  )
    reject();
  const files = current.files;
  if (!Object.hasOwn(files, entry)) reject();
  for (const key of Object.keys(runtime.files)) {
    if (!Object.hasOwn(files, key) || typeof files[key] !== 'string') reject();
    if (key !== entry && reserved.test(files[key])) reject();
  }
  inspect(files[entry], role ?? 'general');
  if (specialist && profile != null && files[entry] !== profile.instructions) reject();
}
