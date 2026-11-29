import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateSharedCapabilityReleaseChain } from '@theme.tools/sdk/release-lineage';

const lock = JSON.parse(readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'));
const sdk = lock.packages['node_modules/@theme.tools/sdk'];
assert.equal(sdk.version, '1.0.4');
assert.equal(sdk.resolved, 'https://nexus.megabyte.space/repository/npm-group/@theme.tools/sdk/-/sdk-1.0.4.tgz');
assert.equal(sdk.integrity, 'sha512-8ZzDyEm7fQCy2JvUsYsqRB21iMKyDfHiO14Fy/Usr4hPnAupG3CaZQUjVbbSxB1ze9BAL5e1yJyFWWgA4ddkEQ==');

const result = evaluateSharedCapabilityReleaseChain({
  capabilityId: 'operational-prompt-hydration-workflow',
  owner: 'theme.tools',
  consumer: 'agent-skills',
  claimedAdoption: 'adopted',
  evidence: [],
});
assert.equal(result.claimValid, false);
assert.equal(result.nextRequiredStage, 'source-validation');
console.log(JSON.stringify({ version: sdk.version, registry: sdk.resolved, integrity: sdk.integrity,
  claimValid: result.claimValid, nextRequiredStage: result.nextRequiredStage }));
