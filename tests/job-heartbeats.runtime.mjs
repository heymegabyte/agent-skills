// Run in a consumer workspace with Miniflare 5.20261208.1.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import test from 'node:test';
import assert from 'node:assert/strict';

const { Miniflare } = createRequire(resolve('package.json'))('miniflare');
const guide = readFileSync(
  new URL('../05-architecture-and-stack/heartbeat-polling.md', import.meta.url),
  'utf8',
);
const code = (lang) => guide.split('```' + lang + '\n')[1].split('```')[0];
const script =
  code('js') +
  `
import { WorkflowEntrypoint } from 'cloudflare:workers';
export class TestJob extends WorkflowEntrypoint {
  async run(event,step){
    const db=this.env.DB;
    return observe(step,{
      start:async key=>{
        await db.prepare('INSERT INTO build_jobs(operation_key,job_id,input_hash,deadline_ms) VALUES (?,?,?,?)')
          .bind(key,'j1','v1',event.payload.deadline).run();
        return {id:'j1'};
      },
      status:async id=>{
        const row=await db.prepare('SELECT state FROM build_jobs WHERE job_id=?').bind(id).first();
        if(row.state==='queued'){
          await db.prepare("UPDATE build_jobs SET state='succeeded',artifact_key='out',file_count=2 WHERE job_id=?").bind(id).run();
          return {state:'queued'};
        }
        return {state:'succeeded',key:'out',files:2};
      },
      verify:async(id,key,files)=>{
        const row=await db.prepare('SELECT * FROM build_jobs WHERE job_id=?').bind(id).first();
        return row.artifact_key===key && row.file_count===files;
      }
    },event.payload);
  }
}
export default {
  async fetch(request,env){
    if(request.method==='POST'){
      const instance=await env.JOBS.create({params:{key:'local-1',deadline:Date.now()+60000,maxPolls:3,interval:200}});
      return Response.json({id:instance.id});
    }
    const instance=await env.JOBS.get(new URL(request.url).pathname.slice(1));
    return Response.json(await instance.status());
  }
};`;

test(
  'complete a local workflow with a durable wait and D1 job record',
  { timeout: 45000 },
  async (t) => {
    const mf = new Miniflare({
      telemetry: { enabled: false },
      workers: [
        {
          config: {
            name: 'observe',
            compatibilityDate: '2026-06-01',
            manifest: {
              mainModule: 'observe.mjs',
              modulesRoot: process.cwd(),
              modules: { 'observe.mjs': { type: 'esm', contents: script } },
            },
            env: {
              DB: { type: 'd1', id: 'local' },
              JOBS: { type: 'workflow', name: 'jobs', worker: 'observe', exportName: 'TestJob' },
            },
            exports: {},
          },
        },
      ],
    });
    t.after(() => mf.dispose());
    const db = await mf.getD1Database('DB');
    await db.prepare(code('sql')).run();
    const request = async (path, method = 'GET') => {
      const response = await mf.dispatchFetch('https://site.example/' + path, { method });
      assert.equal(response.status, 200);
      return response.json();
    };
    const { id } = await request('', 'POST');
    let result;
    for (let i = 0; i < 100; i++) {
      result = await request(id);
      if (['complete', 'errored', 'terminated'].includes(result.status)) break;
      await pause(150);
    }
    assert.equal(result.status, 'complete', JSON.stringify(result));
    assert.deepEqual(result.output, { state: 'succeeded', key: 'out', files: 2 });
    assert.equal(
      await db.prepare("SELECT count(*) AS n FROM build_jobs WHERE state='succeeded'").first('n'),
      1,
    );
  },
);
