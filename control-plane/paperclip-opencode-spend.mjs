const metadataHeader = "x-litellm-spend-logs-metadata";
const paperclipRunId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readMetadata(headers) {
  const matches = Object.entries(headers ?? {}).filter(
    ([name]) => name.toLowerCase() === metadataHeader,
  );
  if (matches.length > 1) throw new Error("Duplicate LiteLLM spend metadata headers");
  if (matches.length === 0) return {};
  const metadata = JSON.parse(matches[0][1]);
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
      // Normalize the outgoing header and remove prior hook aliases.
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === metadataHeader) delete headers[name];
      }
      headers[metadataHeader] = JSON.stringify(metadata);
    },
  };
}
