import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const page = 'https://app.example.org/';
const fixture = `
globalThis.fetch=async (url,options)=>{
 const mode=process.env.PROBE
 const health=String(url)==='https://app.example.org/api/health'
 if(mode==='invalid')throw Error('unexpected fetch')
 if(mode==='basic')return new Response('missing',{status:404})
 if(!health && String(url)!=='https://app.example.org/')throw Error('wrong URL')
 if(options.redirect!=='error'||!options.signal||options.cache!=='no-store')throw Error('unsafe options')
 if(mode==='redirect'||(mode==='healthRedirect'&&health))throw TypeError('redirect blocked')
 if(health){
 if(mode==='failure')throw Error('private-body')
 if(mode==='fallback')return new Response('<html>private-body</html>',{headers:{'content-type':'text/html'}})
 if(mode==='malformed')return new Response('private-body',{headers:{'content-type':'application/json'}})
 return Response.json({ok:mode==='unhealthy'?'true':true,revision:mode==='stale'?'old':'abc1234'},{status:mode==='unavailable'?503:200})
 }
 return new Response('<html>expected</html>',{headers:{'content-type':mode==='badPage'?'text/plain':'text/html; charset=utf-8'}})
}
`;
function run(mode, args, exit) {
  const child = spawnSync(
    process.execPath,
    [
      '--import',
      'data:text/javascript,' + encodeURIComponent(fixture),
      'control-plane/ccctl.mjs',
      'verify',
      ...args,
    ],
    { encoding: 'utf8', env: { PROBE: mode }, timeout: 5000 },
  );
  assert.equal(child.status, exit, mode + child.stderr + child.stdout);
  assert.doesNotMatch(child.stdout + child.stderr, /private-body/);
  const report = JSON.parse(child.stdout);
  assert.equal(report.ok, exit === 0);
  return report;
}
const flags = ['--revision', 'abc1234', '--asset', '/api/health'];
test('release probe checks direct HTML and matching health while retaining basic status checks', () => {
  run('basic', [page, '--status', '404'], 0);
  run('ok', [page, ...flags, '--contains', 'expected'], 0);
  run('ok', [page, '--revision', 'abc1234'], 0);
  run('ok', [page, ...flags, '--contains', 'absent'], 1);
  for (const mode of [
    'badPage',
    'redirect',
    'healthRedirect',
    'failure',
    'fallback',
    'malformed',
    'stale',
    'unhealthy',
    'unavailable',
  ])
    run(mode, [page, ...flags], 1);
});
test('invalid release targets and conflicting arguments fail before requesting evidence', () => {
  for (const url of [
    'http://example.org',
    'https://user:pass@example.org/',
    'https://app.example.org/?secret=yes',
    'garbage',
  ])
    run('invalid', [url, ...flags], 2);
  for (const asset of [
    '//example.org',
    'https://example.org/',
    '/\\example.org',
    '/health?secret=yes',
    '',
    '#x',
  ])
    run('invalid', [page, '--revision', 'abc1234', '--asset', asset], 2);
  for (const extra of [
    ['--revision', ''],
    ['--revision', '  '],
    ['--revision', 'abc', '--status', '404'],
  ])
    run('invalid', [page, ...extra], 2);
});
for (const cmd of ['deploy', 'ship'])
  test(cmd + ' documents scoped release verification', () => {
    const text = readFileSync('commands/' + cmd + '.md', 'utf8');
    assert.doesNotMatch(text, /X-Auth-(Email|Key)|CLOUDFLARE_API_KEY/i);
    assert.match(text, /CLOUDFLARE_API_TOKEN/);
    assert.match(text, /--revision/);
    assert.match(text, /production remains unverified/i);
  });
