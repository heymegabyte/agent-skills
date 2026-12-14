# Verify published search results

## Why

The search recipe trusted a client site ID, placed filters outside retrieval options and read a missing results array. Stale snippets could survive unpublication.

## What changes

Prioritize server-selected scope, indexed metadata equality and a current publication check. Use a stable result shape across the public route and agent tool.

## Impact

The guide and local regression fixtures cover indexing and retrieval. Consumers supply a publication source and a configured provider.
