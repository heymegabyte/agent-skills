## Why

The last package contains only one utility source and omits the utility conventions guide. Node excludes dependencies from automatic TypeScript stripping. The JSON Schema checks require a loader at the installed path.

## What changes

Publish the two independent utility sources and guide, re-export UUID helpers in the source barrel and run CLI checks from a real offline installation. Keep Zod a consumer dependency when copying that template.
