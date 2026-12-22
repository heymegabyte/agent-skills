## Navigation

Use the shared URL parser and same-origin check. Resolve relative navigation values against the manifest URL. Follow the [manifest scope algorithm](https://www.w3.org/TR/appmanifest/#dfn-within-scope) by comparing serialized paths without query or fragment. Preserve prefix semantics even when scope has no trailing slash.

## Resource lookup

Decode local filenames only for resource access. Preserve malformed resource handling and the existing static origin profile. Runtime redirects and installation remain browser checks.
