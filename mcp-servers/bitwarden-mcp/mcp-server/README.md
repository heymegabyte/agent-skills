# bitwarden-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

## Tools (28)

- `list_items` — List all items in the organization vault
- `get_item` — Retrieve a vault item
- `edit_item` — Update a vault item
- `delete_item` — Delete a vault item
- `create_item` — Create a new vault item in an existing collection
- `list_org_collections` — List all collections in the organization
- `create_org_collection` — Create a new collection
- `get_org_collection` — Retrieve a collection
- `edit_org_collection` — Update a collection
- `delete_org_collection` — Delete a collection
- `list_org_members` — List all members of the organization
- `invite_org_member` — Invite a new member to the organization
- `get_org_member` — Retrieve a member of the organization
- `update_org_member` — Update an organization member
- `remove_org_member` — Remove a member from the organization
- `reinvite_org_member` — Re-invite a member to the organization
- `confirm_org_member` — Confirm a member of the organization
- `list_org_groups` — List all groups in the organization
- `create_org_group` — Create a new group
- `get_org_group` — Retrieve a group
- `update_org_group` — Update a group
- `delete_org_group` — Delete a group
- `get_org_group_member_ids` — Get member IDs for a group
- `update_org_group_members` — Update members of a group
- `get_org_events` — List organization event logs
- `list_org_policies` — List all policies for the organization
- `get_org_policy` — Retrieve a policy by type
- `update_org_policy` — Update a policy

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=bitwarden-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
