import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('load_skill recovers long Unicode bodies, detects changes and preserves short results', async () => {
  const root = mkdtempSync(join(tmpdir(), 'gateway-pages-'));
  const dir = join(root, 'skills', 'large');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'SKILL.md');
  const header = '# large (skill)\npath: skills/large/SKILL.md\n\n';
  const body = 'x'.repeat(59_899 - header.length) + '🌊' + 'abc'.repeat(48_000) + 'the end';
  const put = (text: string) => writeFileSync(path, '---\nname: large\ndescription: Large sample\n---\n' + text);
  put(body);
  const client = new Client({ name: 'gateway-pages', version: '1.0' });
  const call = (cursor?: string) => client.callTool({ name: 'load_skill', arguments: { name: 'large', cursor } });
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('./index.js', import.meta.url))],
      env: { SKILLS_GATEWAY_ROOT: root, SKILLS_GATEWAY_WATCH: '0', SKILLS_GATEWAY_NO_CACHE: '1' },
      stderr: 'ignore',
    }));
    let cursor: string | undefined;
    let first: string | undefined;
    let joined = '';
    for (let page = 0; page < 10; page++) {
      const result = await call(cursor);
      assert.ok(!result.isError);
      const text = (result.content as {text: string}[])[0].text;
      assert.ok(text.length <= 60_000);
      assert.equal(Buffer.from(text).toString(), text);
      cursor = (result.structuredContent as {nextCursor?: string} | undefined)?.nextCursor;
      if (!cursor) { joined += text; break; }
      first ??= cursor;
      const marker = '\n\n<!-- next_cursor=' + cursor + ' -->';
      assert.ok(text.endsWith(marker));
      joined += text.slice(0, -marker.length);
    }
    assert.ok(first);
    assert.equal(joined.length, header.length + body.length);
    assert.equal(joined, header + body);
    assert.equal((await call('bad')).isError, true);
    put('z'.repeat(body.length));
    assert.equal((await call(first)).isError, true);
    put('short');
    assert.deepEqual((await call()).content, [{ type: 'text', text: header + 'short' }]);
    for (const [prefix, markdown] of [
      ['', '---\nVisible prose\n---\nEnd'],
      ['', '----\nVisible prose\n----\nEnd'],
      ['---\nname: large\n---\n', '\n\n# Leading blank lines\n'],
      ['---\r\nname: large\r\n---\r\n', '\r\n# First\r\nBody\r\n'],
      ['---\nname: large\n---', ''],
    ]) {
      writeFileSync(path, prefix + markdown);
      assert.deepEqual((await call()).content, [{ type: 'text', text: header + markdown }]);
    }
  } finally {
    await client.close();
    rmSync(root, { recursive: true, force: true });
  }
});
