import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const reply = {
  choices: [{ finish_reason:'length', message:{role:'assistant',content:''} }],
  usage: {prompt_tokens:10,prompt_cache_hit_tokens:0,prompt_cache_miss_tokens:10},
};

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(),'probe '));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  writeFileSync(join(home,'curl'),`#!/bin/sh
printf '%s\\n' "$*" >> "$HOME/calls"
while [ "$#" -gt 0 ]; do
  if [ "$1" = "-o" ]; then printf '%s' "$BODY" > "$2"; fi
  shift
done
printf '%s' "$STATUS"
exit "$CODE"
`,{mode:0o755});
  writeFileSync(join(home,'opencode'),'#!/bin/sh\nprintf "ran"\n',{mode:0o755});
  function run(args, extra={}) {
    const env={PATH:home+':'+process.env.PATH, HOME:home,TMPDIR:home,DEEPSEEK_WARM_STAMP_DIR:home,
      DEEPSEEK_API_BASE:'https://test.invalid', DEEPSEEK_API_KEY:'synthetic-token',BODY:JSON.stringify(reply),STATUS:'200',CODE:'0',...extra};
    const r=spawnSync('/bin/bash',[join(import.meta.dirname,'../bin/deepseek-routing.sh'),...args],{env,encoding:'utf8',timeout:5000});
    assert.ifError(r.error);
    assert.doesNotMatch(r.stdout+r.stderr,/synthetic-token|private-marker/);
    return r;
  }
  return {run, home,warm:(env)=>run(['warm','model','prefix','--json'],env)};
}

test('malformed and failed completions never create success stamps',t=>{
  const {home,warm}=fixture(t);
  for(const opts of [{BODY:'private-marker'},{BODY:'{}'},{BODY:JSON.stringify({...reply,error:{}})},
    {BODY:JSON.stringify({...reply,usage:{prompt_tokens:true}})},{BODY:JSON.stringify({...reply,usage:{prompt_tokens:1,prompt_cache_hit_tokens:2}})},
    {STATUS:'429'},{CODE:'7'}]){
    const r=warm(opts);
    assert.equal(r.status,1,r.stderr);
    const result=JSON.parse(r.stdout);
    assert.equal(result.ok,false);
    assert.equal(existsSync(join(home,'warm-'+result.stamp+'.stamp')),false);
  }
});

test('zero hits can be valid and stamps are scoped and checked',t=>{
  const {run,home,warm}=fixture(t);
  const result=JSON.parse(warm().stdout);
  assert.ok(result.ok);
  assert.equal(result.prompt_tokens,10);
  assert.equal(result.cache_hit_tokens,0);
  const state=()=>run(['warm-stamp',result.stamp]).stdout.trim();
  assert.equal(state(),'fresh');
  assert.doesNotMatch(readFileSync(join(home,'calls'),'utf8'),/synthetic-token/);
  assert.notEqual(JSON.parse(warm({DEEPSEEK_API_BASE:'https://other.invalid'}).stdout).stamp,result.stamp);
  for(const value of ['oops','9999999999','1']){
    writeFileSync(join(home,'warm-'+result.stamp+'.stamp'),value);
    assert.equal(state(),'stale');
  }
});

test('lazy failure continues without claiming success',t=>{
  const {run}=fixture(t);
  const r=run(['run','--effort','medium','hello'],{BODY:'{}'});
  assert.equal(r.status,0);
  assert.equal(r.stdout,'ran');
  assert.match(r.stderr,/warm skipped/);
});
