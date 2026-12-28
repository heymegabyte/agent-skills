# github-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

The names match the [local pruning policy](../.mcp-prune-rules.json).

The source retains 1134 disabled branches for reversible pruning. They are excluded below.

These legacy identifiers include slashes. Check [client naming support](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#tool-names) before use.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- For `https://api.github.com`, use a [fine-grained access token](https://docs.github.com/en/rest/authentication/authenticating-to-the-rest-api) limited to the required repositories and permissions.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

## Tools (57)

- `issues/list` — List issues assigned to the authenticated user
- `orgs/get` — Get an organization
- `orgs/list-members` — List organization members
- `repos/list-for-org` — List organization repositories
- `repos/create-in-org` — Create an organization repository
- `repos/get` — Get a repository
- `repos/update` — Update a repository
- `repos/delete` — Delete a repository
- `actions/get-workflow-run` — Get a workflow run
- `actions/cancel-workflow-run` — Cancel a workflow run
- `actions/re-run-workflow` — Re-run a workflow
- `actions/list-repo-workflows` — List repository workflows
- `actions/get-workflow` — Get a workflow
- `actions/create-workflow-dispatch` — Create a workflow dispatch event
- `actions/list-workflow-runs` — List workflow runs for a workflow
- `repos/list-branches` — List branches
- `repos/get-branch` — Get a branch
- `repos/get-branch-protection` — Get branch protection
- `repos/update-branch-protection` — Update branch protection
- `repos/list-commits` — List commits
- `repos/get-commit` — Get a commit
- `repos/compare-commits` — Compare two commits
- `repos/get-content` — Get repository content
- `repos/create-or-update-file-contents` — Create or update file contents
- `issues/list-for-repo` — List repository issues
- `issues/create` — Create an issue
- `issues/get-comment` — Get an issue comment
- `issues/update-comment` — Update an issue comment
- `issues/delete-comment` — Delete an issue comment
- `issues/get` — Get an issue
- `issues/update` — Update an issue
- `issues/list-comments` — List issue comments
- `issues/create-comment` — Create an issue comment
- `issues/lock` — Lock an issue
- `issues/unlock` — Unlock an issue
- `pulls/list` — List pull requests
- `pulls/create` — Create a pull request
- `pulls/get` — Get a pull request
- `pulls/update` — Update a pull request
- `pulls/merge` — Merge a pull request
- `pulls/request-reviewers` — Request reviewers for a pull request
- `pulls/list-reviews` — List reviews for a pull request
- `pulls/create-review` — Create a review for a pull request
- `pulls/submit-review` — Submit a review for a pull request
- `repos/list-releases` — List releases
- `repos/create-release` — Create a release
- `repos/get-latest-release` — Get the latest release
- `repos/get-release` — Get a release
- `repos/update-release` — Update a release
- `search/code` — Search code
- `search/issues-and-pull-requests` — Search issues and pull requests
- `search/repos` — Search repositories
- `users/get-authenticated` — Get the authenticated user
- `repos/list-for-authenticated-user` — List repositories for the authenticated user
- `repos/create-for-authenticated-user` — Create a repository for the authenticated user
- `users/get-by-username` — Get a user
- `repos/list-for-user` — List repositories for a user

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=github-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
