# openai-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- For `https://api.openai.com`, use an authorized [project API key](https://developers.openai.com/api/reference/overview). Model requests can incur charges. Use JSON responses and disable streaming.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

For `createFile`, pass `body.file.filename`, `body.file.base64` and `body.purpose`. The server builds the multipart upload in memory.

## Tools (12)

- `createChatCompletion` — **Starting a new project?** We recommend trying Responses to take advantage of the latest OpenAI platform features. Compare Chat Completions with Responses. --- Creates a model response for the given chat conversation…
- `createCompletion` — Creates a completion for the provided prompt and parameters. Returns a completion object, or a sequence of completion objects if the request is streamed.
- `createEmbedding` — Creates an embedding vector representing the input text.
- `listFiles` — Returns a list of files.
- `createFile` — Upload a file that can be used across various endpoints. Individual files can be up to 512 MB, and each project can store up to 2.5 TB of files in total. There is no organization-wide storage limit. Uploads to this en…
- `deleteFile` — Delete a file and remove it from all vector stores.
- `listPaginatedFineTuningJobs` — List your organization's fine-tuning jobs
- `createFineTuningJob` — Creates a fine-tuning job which begins the process of creating a new model from a given dataset. Response includes details of the enqueued job including job status and the name of the fine-tuned models once complete.…
- `createImage` — Creates an image given a prompt. Learn more.
- `listModels` — Lists the currently available models, and provides basic information about each one such as the owner and availability.
- `retrieveModel` — Retrieves a model instance, providing basic information about the model such as the owner and permissioning.
- `createModeration` — Classifies if text and/or image inputs are potentially harmful. Learn more in the moderation guide.

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=openai-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
