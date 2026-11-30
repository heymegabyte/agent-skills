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
