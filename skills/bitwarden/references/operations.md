# Bitwarden Public API operations

This index matches the local TypeScript snapshot. Check the [current API documentation](https://bitwarden.com/help/public-api/) for live availability.

- `list_items` · `GET /ciphers` — Historical entry unavailable on the public host.
- `get_item` · `GET /ciphers/{id}` — Historical entry unavailable on the public host.
- `edit_item` · `PUT /ciphers/{id}` — Historical entry unavailable on the public host.
- `delete_item` · `DELETE /ciphers/{id}` — Historical entry unavailable on the public host.
- `create_item` · `POST /ciphers/create` — Historical entry unavailable on the public host.
- `list_org_collections` · `GET /collections` — List all collections in the organization
- `create_org_collection` · `POST /collections` — Create a new collection
- `get_org_collection` · `GET /collections/{id}` — Retrieve a collection
- `edit_org_collection` · `PUT /collections/{id}` — Update a collection
- `delete_org_collection` · `DELETE /collections/{id}` — Delete a collection
- `list_org_members` · `GET /members` — List all members of the organization
- `invite_org_member` · `POST /members` — Invite a new member to the organization
- `get_org_member` · `GET /members/{id}` — Retrieve a member of the organization
- `update_org_member` · `PUT /members/{id}` — Update an organization member
- `remove_org_member` · `DELETE /members/{id}` — Remove a member from the organization
- `reinvite_org_member` · `POST /members/{id}/reinvite` — Re-invite a member to the organization
- `confirm_org_member` · `POST /members/{id}/confirm` — Confirm a member of the organization
- `list_org_groups` · `GET /groups` — List all groups in the organization
- `create_org_group` · `POST /groups` — Create a new group
- `get_org_group` · `GET /groups/{id}` — Retrieve a group
- `update_org_group` · `PUT /groups/{id}` — Update a group
- `delete_org_group` · `DELETE /groups/{id}` — Delete a group
- `get_org_group_member_ids` · `GET /groups/{id}/member-ids` — Get member IDs for a group
- `update_org_group_members` · `PUT /groups/{id}/member-ids` — Update members of a group
- `get_org_events` · `GET /events` — List organization event logs
- `list_org_policies` · `GET /policies` — List all policies for the organization
- `get_org_policy` · `GET /policies/{type}` — Retrieve a policy by type
- `update_org_policy` · `PUT /policies/{type}` — Update a policy
