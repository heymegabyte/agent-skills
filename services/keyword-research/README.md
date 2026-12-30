# Keyword research

This standalone package contains the keyword scorer, clustering and reporting code, data adapters, CLI, schema and Worker handlers. It has its own lockfile. Installing the skills catalog does not start this service.

## Local checks

Run the following commands in this directory with Node 24. The tests use local fixtures and in-memory data.

~~~sh
npm ci --ignore-scripts
npm run typecheck
npm test
~~~

The example Worker configuration has placeholder bindings and no scheduled trigger. It does not provision a database, queue, access policy or budget. Keep provider credentials out of Git. Review provider costs, access and resource bindings before using live data.
