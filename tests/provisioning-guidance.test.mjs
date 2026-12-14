import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Guard against a return of specific conflicting advice. Human review still
// determines whether the guidance is correct in context.
for (const name of ['secret-provisioning', 'secret-auto-provisioning']) {
  const read = () => readFileSync(new URL('../rules/' + name + '.md', import.meta.url), 'utf8');
  test(name + ' preserves the host boundary and the instruction budget', () => {
    const text = read();
    assert.ok(text.trimEnd().split('\n').length <= 200);
    assert.match(text, /\(fleet-secret-handling\.md\)/);
    assert.match(text, /\(infisical-profile-topology\.md\)/);
    assert.match(text, /confirmed absent/i);
    assert.match(text, /unknown/i);
    assert.match(text, /recover/i);
    assert.match(text, /rotation/i);
  });

  test(name + ' excludes unsafe legacy instructions', () => {
    assert.doesNotMatch(read(), /safe to call every deploy|skip the check, just write|value\.slice\(|safe to re-run forever|CF scoped token → push to Worker|X-Auth-Key:/i);
  });
}
