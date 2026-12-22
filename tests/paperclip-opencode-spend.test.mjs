import assert from "node:assert/strict";
import { test } from "node:test";
import { PaperclipOpenCodeSpend } from "../control-plane/paperclip-opencode-spend.mjs";

const header = "x-litellm-spend-logs-metadata";
const runId = "00000000-0000-4000-8000-000000000001";

test("correlates only Paperclip LiteLLM requests and preserves layered metadata", async () => {
  const originalRunId = process.env.PAPERCLIP_RUN_ID;
  try {
    delete process.env.PAPERCLIP_RUN_ID;
    assert.deepEqual(await PaperclipOpenCodeSpend(), {});
    process.env.PAPERCLIP_RUN_ID = "invalid";
    await assert.rejects(PaperclipOpenCodeSpend, /Invalid Paperclip run ID/);
    process.env.PAPERCLIP_RUN_ID = runId;
    const hook = (await PaperclipOpenCodeSpend())["chat.headers"];
    const provider = {
      id: "litellm",
      options: { headers: { [header]: '{"provider":"kept","shared":"provider"}' } },
    };
    const model = { headers: { [header]: '{"model":"kept","shared":"model"}' } };
    const headers = { [header.toUpperCase()]: '{"hook":"kept"}', "x-unchanged": "yes" };
    await hook({ provider, model }, { headers });
    assert.deepEqual(JSON.parse(headers[header]), {
      provider: "kept",
      model: "kept",
      shared: "model",
      hook: "kept",
      paperclip_run_id: runId,
    });
    assert.equal(headers["x-unchanged"], "yes");
    assert.equal(headers[header.toUpperCase()], undefined);

    const direct = { headers: {} };
    await hook({ provider: { id: "deepseek" }, model }, direct);
    assert.deepEqual(direct.headers, {});
    await assert.rejects(
      hook({ provider, model }, { headers: { [header]: "[]"} }),
      /must be an object/,
    );
  } finally {
    if (originalRunId === undefined) delete process.env.PAPERCLIP_RUN_ID;
    else process.env.PAPERCLIP_RUN_ID = originalRunId;
  }
});

async function withRun(callback) {
  const original = process.env.PAPERCLIP_RUN_ID;
  try {
    process.env.PAPERCLIP_RUN_ID = runId;
    await callback((await PaperclipOpenCodeSpend())["chat.headers"]);
  } finally {
    if (original === undefined) delete process.env.PAPERCLIP_RUN_ID;
    else process.env.PAPERCLIP_RUN_ID = original;
  }
}

for (const layer of ["provider", "model", "request"]) {
  test("rejects invalid " + layer + " metadata without leaking or mutating headers", () => withRun(async hook => {
    for (const invalid of [
      "PRIVATE malformed", '{"PRIVATE":1,"PRIVATE":2}',
      String.raw`{"nested":[{"team":1,"te\u0061m":2}]}`,
      '{"amount":1e999}', '{"id":9007199254740993}', ['{"coerced":true}'],
    ]) {
      const provider = { id: "litellm", options: { headers: {} } };
      const model = { headers: {} };
      const request = { headers: { "x-preserved": "yes" } };
      const target = { provider: provider.options, model, request }[layer];
      target.headers[header.toUpperCase()] = invalid;
      const before = structuredClone({ provider, model, request });
      await assert.rejects(hook({ provider, model }, request), error =>
        error instanceof Error && !error.cause && !String(error.stack).includes("PRIVATE"));
      assert.deepEqual({ provider, model, request }, before);
    }
  }));
}

test("a Fetch request preserves multilingual labels and the native run ID", () => withRun(async hook => {
  const data = { "部署": "東京 🛰️", nested: [{ label: 'a":{}\\' }, { label: "café" }], shared: "provider" };
  const provider = { id: "litellm", options: { headers: { [header]: JSON.stringify(data) } } };
  const model = { headers: { [header]: '{"shared":"model"}' } };
  const headers = { [header.toUpperCase()]: '{"shared":"request","paperclip_run_id":"stale"}' };
  await hook({ provider, model }, { headers });
  const outgoing = new Request("https://gateway.invalid/", { headers }).headers.get(header);
  assert.match(outgoing, /^[\x20-\x7e]+$/);
  assert.deepEqual(JSON.parse(outgoing), { ...data, shared: "request", paperclip_run_id: runId });
}));

test("duplicate header aliases are rejected before mutation", () => withRun(async hook => {
  const headers = { [header]: "{}", [header.toUpperCase()]: "{}" };
  const before = { ...headers };
  await assert.rejects(hook({ provider: { id: "litellm" }, model: {} }, { headers }), /Duplicate/);
  assert.deepEqual(headers, before);
}));
