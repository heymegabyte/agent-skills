import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { IndexEntry } from './index-builder.js';
import { classifyTaskProfile, formatMcpServerRoutes, matchMcpServers, MCP_SERVERS_CATALOG, ROLE_SKILL_PACKS, routeTask } from './router.js';
import { TOOL_DEFINITIONS } from './tools.js';

test('CLI route and route-mcp work with a synthetic catalog and no stdio server', t => {
  const root = mkdtempSync(join(tmpdir(), 'local-router-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const gateway = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const fixture = join(root,'mcp-servers','skills-gateway-mcp');
  mkdirSync(fixture,{recursive:true});
  symlinkSync(gateway,join(fixture,'mcp-server'),'dir');
  mkdirSync(join(root,'05-architecture-and-stack'));
  writeFileSync(join(root,'05-architecture-and-stack','SKILL.md'),'---\nname: architecture-and-stack\ndescription: Gateway sample\n---\n\nLocal content\n');
  const call=(...args:string[])=>{
    const result = spawnSync(process.execPath,[resolve(gateway,'../../../bin/paperclip-mcp.ts'),...args],{
      cwd:root,encoding:'utf8',timeout:5000,
      env:{SKILLS_GATEWAY_ROOT:root, SKILLS_GATEWAY_NO_CACHE:'1',HOME:root,PATH:dirname(process.execPath)}
    });
    assert.equal(result.status,0,result.stderr);
    return result.stdout;
  };
  assert.match(call('route','PostgreSQL migration'),/05-architecture-and-stack\/SKILL.md/);
  assert.match(call('route-mcp','route skills'),/search_skills/);
  assert.match(call('load-skill','05-architecture-and-stack/SKILL.md'),/Local content/);
});

test('selects portal workflows and keeps per-human Composio outside the static catalog', () => {
  const examples = new Map([
    ['Orca and Paperclip', 'swarmlink'], ['Orca Multi-Agent', 'orca-coordination'],
    ['Paperclip heartbeat', 'paperclip-coordination'], ['Composio MCP', 'composio-mcp'],
    ['LiteLLM gateway', 'litellm-routing'], ['Cloudflare MCP portal', 'cloudflare-portal'],
    ['Codex Cloud', 'codex-portal'], ['Claude Code on the web', 'claude-portal'],
    ['Antigravity Remote Agents', 'google-portal'], ['Gemini web app', 'google-portal'],
  ]);
  const entries = [...new Set(examples.values())].map((name): IndexEntry => ({
    name, kind: 'skill', path: 'skills/' + name + '/SKILL.md', aliases: [],
    description: '', summary: '', terms: '', sections: [], priority: null, modifiedMs: 0, sizeBytes: 0,
  }));
  for (const [prompt, name] of examples) {
    const result = routeTask(entries, { prompt, max_skills: 1 });
    assert.ok(result.includes('skills/' + name + '/SKILL.md'), prompt);
  }
  for (const report of [formatMcpServerRoutes('Composio'), routeTask(entries, {prompt: 'Composio'})]) {
    assert.match(report, /LiteLLM.*personal OAuth/);
    assert.doesNotMatch(report, /mcp\.composio-|:execute_action/);
  }
  assert.ok(!MCP_SERVERS_CATALOG.some(s => s.id === 'composio'));
  assert.doesNotMatch(formatMcpServerRoutes('Gmail integration'), /Composio/);
});

test('catalog tools match local declarations and role references resolve',()=>{
  const gateway = MCP_SERVERS_CATALOG.find(s=>s.id==='skills-gateway-mcp')!;
  assert.deepEqual(gateway.keyTools,TOOL_DEFINITIONS.map(t=>t.name));
  assert.equal(gateway.toolCount,gateway.keyTools.length);
  const ids=new Set(MCP_SERVERS_CATALOG.map(s=>s.id));
  assert.equal(ids.size,MCP_SERVERS_CATALOG.length);
  for(const [name,role] of Object.entries(ROLE_SKILL_PACKS)) {
    assert.equal(role.role,name);
    for(const id of role.primaryMcpIds)assert.ok(ids.has(id),id);
  }
  assert.match(formatMcpServerRoutes('GitHub'),/verify/i);
});

test('complete-word routing suppresses incidental matches and inherited roles',()=>{
  const plan=routeTask([],{prompt:'Build a PostgreSQL migration',agent_role:'constructor'});
  assert.match(plan,/Database Schema/);
  assert.doesNotMatch(plan,/BLOG EDITORIAL|UI CONVERGENCE|Agent Role Pack/);
  assert.equal(classifyTaskProfile('permissions for API'),'API Service');
  assert.equal(classifyTaskProfile('charity website'),'Nonprofit');
  assert.match(routeTask([],{prompt:'feature flag in UI'}),/Feature Flags/);
  assert.match(routeTask([],{prompt:'POST /api/records'}),/CF WORKERS/);
  assert.doesNotMatch(routeTask([],{prompt:'POST /api/records'}),/BLOG EDITORIAL/);
  assert.match(routeTask([],{prompt:'publish a blog post'}),/BLOG EDITORIAL/);
});

test('catalog matching supports phrases, Unicode boundaries and strict limits',()=>{
  for(const query of ['notional','hyperclickable','égithubé','superstripe','mycloudflare']) {
    assert.deepEqual(matchMcpServers(query).map(hit=>hit.server.id),['skills-gateway-mcp'],query);
  }
  assert.equal(matchMcpServers('pull request')[0].server.id,'github');
  assert.equal(matchMcpServers('cloudflare_list_zones')[0].server.id,'cloudflare');
  assert.equal(matchMcpServers('','  Qa  ')[0].score,15);
  assert.deepEqual(matchMcpServers('GitHub',undefined,-1),[]);
  assert.doesNotMatch(formatMcpServerRoutes('GitHub',0),/^## /m);
});

test('a nested skill cannot replace its parent and load suggestions use paths',()=>{
  const skill=(path:string,name:string):IndexEntry=>({
    path,name,kind:'skill',aliases:[],description:'example',summary:'',terms:'',sections:[],priority:null,modifiedMs:0,sizeBytes:0
  });
  const root=skill('05-architecture-and-stack/SKILL.md','architecture-and-stack');
  const nested=skill('05-architecture-and-stack/skills/child/SKILL.md','child');
  const plan=routeTask([root,nested],{prompt:'PostgreSQL migration',max_skills:1});
  assert.match(plan,/load_skill\(\{ name: "05-architecture-and-stack\/SKILL.md"/);
  assert.doesNotMatch(plan,/child/);
});

test('task routes carry their intended servers and choose Square only when specified',()=>{
  const plan=routeTask([],{prompt:'Hono API'});
  assert.match(plan,/Cloudflare/);
  assert.match(plan,/mcp\.cloudflare/);
  const entry=(name:string):IndexEntry=>({name,kind:'skill',path:'skills/'+name+'/SKILL.md',aliases:[],description:'payment',summary:'',terms:'',sections:[],priority:null,modifiedMs:0,sizeBytes:0});
  const entries=[entry('stripe'),entry('square')];
  assert.doesNotMatch(routeTask(entries,{prompt:'payment'}),/skills\/square/);
  assert.match(routeTask(entries,{prompt:'Square payment',max_skills:1}),/skills\/square/);
});

test('each local catalog namespace is unique and its exact tool signals still route',()=>{
  const namespaces = new Set(MCP_SERVERS_CATALOG.map(server=>server.gatewayNamespace));
  assert.equal(namespaces.size,MCP_SERVERS_CATALOG.length);
  for(const server of MCP_SERVERS_CATALOG){
    assert.equal(matchMcpServers(server.id,undefined,1)[0]?.server.id,server.id);
    for(const tool of server.keyTools){
      assert.ok(matchMcpServers(tool).some(hit=>hit.server.id===server.id),server.id+' '+tool);
    }
  }
});
