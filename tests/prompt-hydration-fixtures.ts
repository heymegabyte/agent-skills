import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const root = join(import.meta.dirname, '..');
export const manifest = JSON.parse(readFileSync(join(root, 'config', 'prompt-hydration-entrypoints.json'), 'utf8')) as {
  stage: string;
  governedHandoff: {
    entrypoint: string;
    flags: { adapters: string; input: string };
    supportedHarnesses: string[];
    activation: string;
  };
  entrypoints: Array<{ harness: string; support: string; nativePromptHook: boolean; command: string }>;
};

export function governedInput(prompt: string) {
  return {
    prompt, checkout: root, changeId: 'fixture', sourceRevision: 'abc1234',
    trustedAuthoritySourceDigest: 'a'.repeat(64),
    requiredEvidence: ['primary-sources', 'competitors-substitutes'],
    approvedResearchRails: ['fixture:approved'],
    specialists: ['codex', 'claude', 'gemini'].map(family => ({
      family, id: family, expertise: ['product'], architectEligible: true,
    })),
  };
}
