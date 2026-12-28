import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const procedure=new URL('../paperclip-operations/references/daytona.md', import.meta.url);
for (const path of ['paperclip-operations/SKILL.md','skills/paperclip/SKILL.md',
  '.agents/skills/paperclip-operations.md','.agents/skills/paperclip-operations/SKILL.md']) {
  test(path+' routes directly to one portable procedure', ()=>{
    const file=new URL('../'+path,import.meta.url);
    const link=readFileSync(file,'utf8').match(/\[Daytona delegation\]\(([^)]+)\)/);
    assert.ok(link);
    assert.equal(new URL(link[1], file).href,procedure.href);
    assert.match(readFileSync(procedure,'utf8'), /Paperclip alone/);
  });
}
test('the worker contract covers funding, safety, completion and operational evidence',()=>{
  const text=readFileSync(procedure,'utf8');
  for(const anchor of ['theme.tools','UTC','worst-case','no paid overage','atomic checkout',
      'skip_missed','Infisical','OpenCode','LiteLLM','ownership','reconcile','pinned main',
      'independent review','fast-forward','deployed revision','rollback','stop','48 hours',
      'two','five','ten','Daytona','organization','E2B','public journeys','no fallback']) {
    assert.ok(text.toLowerCase().includes(anchor.toLowerCase()),anchor);
  }
  assert.doesNotMatch(text,/\b(?:sk-|dtn_|dtn-)[\w-]{20,}|Bearer\s+\S+|[A-Fa-f0-9-]{36}/);
  const files=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).files;
  assert.ok(files.includes('paperclip-operations/**')&&files.includes('skills/paperclip/**'));
});
