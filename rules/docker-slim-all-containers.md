---
last_reviewed: 2026-12-14
superseded_by: null
name: docker-slim-all-containers
description: Use when reviewing a Dockerfile or preparing a custom container image for linting, slimming and workload checks.
pack: "infra"
priority: 3
triggers:
  - "docker"
  - "dockerfile"
  - "container"
  - "hadolint"
  - "slim"
---

<!-- grow-ok -- frontmatter grew with triggers/paths during 50-idea sweep; content is essential mandate -->
# DockerSlim All Containers

Lint every custom Dockerfile with Hadolint before building. Run SlimToolkit for custom images we build and push, including development images and CI sidecars. If the smaller image breaks the workload, reject it and preserve the working version.

Cross-links: `[[cloudflare-lock-in-is-leverage]]` `[[verification-loop]]` `[[supply-chain-integrity]]` `[[cost-per-request-accountability]]` `[[lint-doctrine]]`

## The mandate

- **Lint every Dockerfile with Hadolint FIRST**. Check the actual build file and enforce the threshold below in lefthook and on the independent runner. Pin base digests, run as a non-root user and remove package caches in the install layer.
- **Slim every custom image**. Exercise the intended workload and record measured size changes. Include lazy paths explicitly.
- **Functional-test the slimmed image** — the slim is only accepted if the container still boots AND serves its real workload (HTTP 2xx on its health/route, or its CLI entrypoint exits 0). No test = no ship.
- **Preserve functionality**. If the workload uses a template, runtime import or helper binary that the probe missed, include it and repeat the test.
- Provision reviewed versions of Hadolint and SlimToolkit via the shared toolchain. Confirm the installed flags before executing the pipeline.

## Cloudflare Containers

- For a Dockerfile path such as `image = "./Dockerfile"`, deployment builds from that source. A separate local SlimToolkit output has no effect on this build.
- Use a multi-stage Dockerfile, an appropriate pinned runtime base and a narrow build context. Measure the local slim candidate and fold verified removals into the final stage. Test the resulting build again.
- To ship a prebuilt slim image, publish the tested artifact to a supported registry and configure its immutable reference. Verify that the deployed digest matches. Local tags alone do not publish anything.

## The pipeline (per image)

Run this HTTP example in an isolated build workspace with a dedicated Docker daemon or unique per-run tags. The service must listen on port 8080 and expose `/health`.

```bash
set -euo pipefail
hadolint --failure-threshold error path/Dockerfile
docker build -t myimg:fat -f path/Dockerfile path/

slim build --http-probe --http-probe-cmd /health --target myimg:fat --tag myimg:slim
CID=$(docker run -d --rm -p 127.0.0.1::8080 myimg:slim)
trap 'docker rm -f "$CID" >/dev/null' EXIT
ADDRESS=$(docker port "$CID" 8080/tcp)
for ATTEMPT in {1..15}; do
  CODE=$(curl --silent --max-time 3 --output /dev/null --write-out "%{http_code}" "http://$ADDRESS/health") || CODE=000
  [[ "$CODE" == 2[0-9][0-9] ]] && break
  (( ATTEMPT < 15 )) || exit 1
  sleep 1
done
BEFORE=$(docker image inspect --format '{{.Size}}' myimg:fat)
AFTER=$(docker image inspect --format '{{.Size}}' myimg:slim)
printf 'Image bytes %s -> %s\n' "$BEFORE" "$AFTER"
(( AFTER > 0 && AFTER <= BEFORE ))
```

- **Include-list escape hatch** when the probe under-covers: `--include-path /app/templates --include-bin /usr/bin/git --include-exe node --include-shell`.
- For a CLI image, replace the HTTP probe with `--http-probe=false --exec "node dist/cli.js --version"` and the server smoke check with a representative CLI invocation. Require the expected output and a zero exit code.

## Workload checks

- On every Dockerfile change run the project’s verified build and smoke script on an independent runner. Block on a failed check or image growth. Test at least one real operation beyond the health endpoint.
- Historical example from projectsites.dev (2026-06-19) — `apps/project-sites/scripts/slim-containers.sh`. Confirm its location and arguments in that checkout before relying on it.

## Audit cadence

- Any new `Dockerfile*` (not under `node_modules/` or `.claude/worktrees/`) → add to the slim script + smoke-test it the same turn (`[[drift-detection]]`).
- Re-measure on base-image bumps — a new base can re-introduce unused weight.
