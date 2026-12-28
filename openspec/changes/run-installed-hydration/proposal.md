# Run prompt hydration from an npm installation

The CLI, hook and explicit wrapper in the 4ac1aa50 archive all returned ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING after an offline npm install. The unpacked directory test missed this. Fix all three entry points and validate an actual consumer install, including the executable link.

High priority. Codex owns the entry points, package checks, documentation and tests. Target Node 24, retain the Python routing requirement and preserve existing provider permissions. No registry release or live provider request is required.
