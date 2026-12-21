## Purpose

Keep Bitwarden organization administration separate from vault item access in both shipped MCP servers.

## ADDED Requirements

### Requirement: Organization tool boundary

Each Bitwarden server SHALL advertise only the retained 23 organization tools and reject retired item calls before transport.

#### Scenario: Client refreshes discovery

- **WHEN** a client requests the tool list from either package
- **THEN** the organization tools appear in their existing order with no item operations

#### Scenario: Client uses a cached item name

- **WHEN** a client requests list_items, get_item, edit_item, delete_item or create_item
- **THEN** the server returns an unknown tool error without making an HTTP request
