const metadataHeader = "x-litellm-spend-logs-metadata";
const paperclipRunId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function parseMetadata(text) {
  try {
    if (typeof text !== "string") throw new TypeError();
    let members = 0;
    const parsed = JSON.parse(text, (_, value) => {
      if (typeof value === "number" && (!Number.isFinite(value)
        || (Number.isInteger(value) && !Number.isSafeInteger(value)))) throw new RangeError();
      if (value && typeof value === "object" && !Array.isArray(value)) members += Object.keys(value).length;
      return value;
    });
    // JSON.parse collapses duplicate names. Count separators outside strings in the validated JSON.
    for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) {
      if (token === ":") members--;
    }
    if (members !== 0) throw new SyntaxError();
    return parsed;
  } catch {
    throw new Error("Invalid or ambiguous LiteLLM spend metadata");
  }
}

function readMetadata(headers) {
  const matches = Object.entries(headers ?? {}).filter(
    ([name]) => name.toLowerCase() === metadataHeader,
  );
  if (matches.length > 1) throw new Error("Duplicate LiteLLM spend metadata headers");
  if (matches.length === 0) return {};
  const metadata = parseMetadata(matches[0][1]);
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new Error("LiteLLM spend metadata must be an object");
  }
  return metadata;
}

export async function PaperclipOpenCodeSpend() {
  const runId = process.env.PAPERCLIP_RUN_ID;
  if (!runId) return {};
  if (!paperclipRunId.test(runId)) throw new Error("Invalid Paperclip run ID");

  return {
    "chat.headers": async ({ model, provider }, { headers }) => {
      if (provider.id !== "litellm") return;

      const metadata = {
        ...readMetadata(provider.options?.headers),
        ...readMetadata(model.headers),
        ...readMetadata(headers),
        paperclip_run_id: runId,
      };
      // Escape each UTF-16 code unit so even supplementary characters round-trip through HTTP.
      const encoded = JSON.stringify(metadata).replace(/[^\x20-\x7e]/g,
        unit => "\\u" + unit.charCodeAt(0).toString(16).padStart(4, "0"));
      // Normalize the outgoing header and remove prior hook aliases.
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === metadataHeader) delete headers[name];
      }
      headers[metadataHeader] = encoded;
    },
  };
}
