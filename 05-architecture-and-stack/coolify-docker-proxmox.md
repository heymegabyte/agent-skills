---
name: "Coolify, Docker, and Proxmox"
description: "Choose a hosting target, plan approved Coolify service changes, validate Docker Compose and verify recovery on Proxmox. Confirm first use per project."
updated: "2026-12-21"
---

# Coolify, Docker, and Proxmox

## First-use confirmation

Before the first Coolify action in a project, obtain explicit approval for the named project, target, operation and likely impact.
Use approval already given for that scope. Reading this guide and validating a local example require no host access.

> May I inspect the service configuration for this project on the named Coolify instance? I will return only the service identity and health.

Confirm new deployments, deletions, restarts, shared environment changes and DNS or network edits when outside the approved scope.
Record the previous release, recovery point and rollback owner before making changes.

## Infrastructure overview

### Proxmox host

- Read [fleet policy](../control-plane/FLEET.md), the local machine profile (for example, `~/.agentskills/machines/ubuntu-proxmox-primary.md` where installed) and the target host repository.
- Identify the actual node, VM, storage pool and owner. The persistent Ubuntu VM profile does not establish where Coolify runs.
- Check storage headroom, VM backup results and the last restore drill. A local ZFS snapshot alone cannot establish off-host recovery.

### OPNsense and ingress

Trace DNS through any Cloudflare Tunnel, firewall, reverse proxy, Authentik middleware and application.
Check the actual VLAN, gateway, TLS termination and forwarded scheme at each hop.
Keep management endpoints private. Confirm routing and access requirements before changing OPNsense or opening a port.

### Coolify access and service inventory

- [Infrastructure ownership](../rules/workstation-shared-provisioning-policy.md) assigns central hosted services such as LiteLLM and Nexus to the Coolify repository.
- Verify actual domains and ownership from approved inventory. A service name does not imply a public subdomain.
- Look for existing identity and monitoring services such as Authentik, Uptime Kuma, Healthchecks, Sentry and PostHog before provisioning.
- Check whether Open WebUI, Bolt.diy, Dify, Postiz, n8n, Firecrawl, Listmonk, Browserless or Home Assistant already meet the need.
- Verify internal-only workloads separately. Coolify service listings omit resources managed outside the selected scope.

## Coolify API reference

### Authentication

Confirm the approved HTTPS origin, enabled self-hosted API and installed version.
Use the [authorization guide](https://coolify.io/docs/api/authorization) and a team-scoped token with minimum permissions.
Supply the complete Bearer token through an approved secret-aware client. Keep it out of arguments, logs and query strings.
Do not forward credentials across redirects. Stop on unexpected origins, HTTP errors or a login page in place of JSON.

### Discover and inspect services

Paths below are relative to the confirmed origin’s `/api/v1`. Use the service UUID returned by Coolify.

| Request | Safe result to retain |
| --- | --- |
| `GET /services` | Matching names and UUIDs within the selected team and project |
| `GET /services/{uuid}` | Identity, status and confirmed routing for the appropriate component |
| `GET /services/{uuid}/envs` | Intended key names only, with values excluded before logging |

Treat response bodies as sensitive. Verify that the requested environment and server match the intended resource before writing.

### Set environment variables

Use `POST /services/{uuid}/envs` to create a key and `PATCH /services/{uuid}/envs` to update an existing one.
Supply `key` and `value` through the protected client. Check literal and multiline handling against the installed API.
Review which consumers share the value and whether deployment is needed. Verify the change through behavior without printing values.

### Create and start a service

1. Validate the Compose document locally. Keep secret values outside it.
2. For a custom stack, send [the service request](https://coolify.io/docs/api/endpoints/services/create-service) to `POST /services`.
3. Include `project_uuid`, `server_uuid`, and either `environment_uuid` or `environment_name`. Include `destination_uuid` when the server has multiple destinations.
4. Put the Base64-encoded Compose document in `docker_compose_raw`. Base64 provides no confidentiality. Reserve `type` for a supported one-click template.
5. Set `instant_deploy` to `false`. Record the returned UUID and inspect domains, mounts and runtime settings before an approved `POST /services/{uuid}/start`.

### Restart and verify health

Use `POST /services/{uuid}/restart` only within the approved interruption window.
If a write times out, inspect the resource and deployment history before retrying to avoid duplicate operations.
Poll status with a deadline. Check container health, the intended authenticated route and one application operation.
Retain sanitized evidence of the release and result. Restore the previous compatible release if the change fails its acceptance checks.

## When to use Coolify or Cloudflare

Prefer ProjectSites.dev and Cloudflare-native capabilities for new product workloads.
Follow [placement policy](../rules/cloudflare-hostable-supervisor.md) and [sandbox routing](../rules/sandbox-execution.md) for heavy engineering work.

| Need | Default | When to consider self-hosting |
| --- | --- | --- |
| HTTP APIs and static assets | Workers with Hono and Workers Static Assets | Existing application with host-specific dependencies |
| Relational data | D1 for SQLite workloads, Neon for managed PostgreSQL | Existing PostgreSQL with a tested operating and recovery plan |
| Objects and cache | R2 for objects, KV for cacheable reads | Existing storage integration with specific locality needs |
| Stateful connections | Durable Objects | Existing daemon with private network dependencies |
| Durable jobs | Workflows and Queues | Continuous processes requiring a host |
| Containerized applications | Check Cloudflare Containers runtime and instance limits | Persistent local storage, custom networking or an existing Django or Rails stack |
| Isolated execution | Select the approved sandbox for the workload | Docker-heavy integration on an approved isolated runner |
| Email | Amazon SES for transactional mail, Listmonk for campaigns | Existing managed Listmonk deployment |

[D1 limits](https://developers.cloudflare.com/d1/platform/limits/) distinguish 500 MB per Free database and 10 GB per Paid database from the 1 TB Paid account allowance.
[Container disks](https://developers.cloudflare.com/containers/faq/) are ephemeral by default. Externalize durable data before relying on sleep or replacement.

## Docker Compose patterns

Use reviewed image digests and a private proxy network. Avoid publishing host ports by default.
Coolify can generate `SERVICE_URL_APP` and `SERVICE_FQDN_APP` for the Compose service `app`.
Check the [installed Compose behavior](https://coolify.io/docs/applications/builds/docker-compose) and actual Domains settings.

### Simple service

Supply `APP_IMAGE` as a complete image reference pinned by digest. Confirm the image writes to the named volume and listens on port 8080.

```yaml
services:
  app:
    image: "${APP_IMAGE:?Set the reviewed application image}"
    restart: unless-stopped
    expose: ["8080"]
    volumes:
      - data:/app/data
volumes:
  data:
```

### Service with PostgreSQL

This example assumes a PostgreSQL 16 image and an app supporting password files. Confirm the deployment supports file-backed secrets.
Provide a protected file accessible to the Compose runtime outside the repository. Do not upload it with the Compose document.
For production, provision a separate least-privileged application role. The bootstrap account below belongs to PostgreSQL only.

```yaml
services:
  app:
    image: "${APP_IMAGE:?Set the reviewed application image}"
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      DB_HOST: db
      DB_NAME: app
      DB_USER: app_runtime
      DB_PASSWORD_FILE: /run/secrets/app_password
    secrets: [app_password]
  db:
    image: "${POSTGRES_IMAGE:?Set the reviewed PostgreSQL 16 image}"
    restart: unless-stopped
    environment:
      POSTGRES_DB: app
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app"]
      interval: 10s
      timeout: 5s
      retries: 6
    volumes:
      - pgdata:/var/lib/postgresql/data
secrets:
  db_password:
    file: "${DB_PASSWORD_PATH:?Set the protected bootstrap file path}"
  app_password:
    file: "${APP_PASSWORD_PATH:?Set the protected application file path}"
volumes:
  pgdata:
```

Validate each file with `docker compose -f compose.yaml config --quiet` using dummy inputs away from project secrets.
For a new database, start the database separately and provision `app_runtime` and its grants before starting the app.
Readiness checks establish server availability. Verify the app’s connection, permissions and migrations separately.

## Disaster recovery

1. Record the recovery objective and compatible versions. Verify the last successful scheduled [Coolify instance backup](https://coolify.io/docs/core/backup-and-recovery/instance-backup).
2. Protect the original `APP_KEY` and required SSH keys separately. An instance backup excludes workload databases and volumes.
3. Capture PostgreSQL with an appropriate backup method, including required roles and extensions. Quiesce writers for consistent volume copies.
4. Keep independently protected off-host copies and test retrieval. Restore into an isolated environment with external jobs disabled.
5. Follow the [instance restore procedure](https://coolify.io/docs/core/backup-and-recovery/instance-restore), restore database and volume data, then start compatible workloads.
6. Verify record counts, access, application operations and recovery time before returning traffic. Keep the prior recovery set until acceptance.

Use the [recovery checklist](../08-deploy-and-runtime-verification/backup-and-disaster-recovery.md) for inventory and verification.

## Troubleshooting

| Symptom | First inspection |
| --- | --- |
| Health check fails or container loops | Check the configured probe, image tools, dependencies and redacted recent logs |
| Service unreachable or redirect loop | Trace proxy upstream, internal port, forwarded scheme, DNS and identity callback |
| Volume permission denied | Compare image UID and GID with mount ownership and access mode before changing permissions |
| Memory pressure | Check container limits, OOM events and VM headroom |
| Disk or inode pressure | Inspect `docker system df -v`, filesystem usage and volume owners. Review retention and recovery before targeted removal |
| TLS failure | Check certificate chain, hostname, renewal events and the actual TLS endpoint |
| API timeout | Check the request lifecycle, proxy and VM resource pressure before retrying |

## Ownership

This guide covers placement, service configuration, deployment verification and recovery planning.
Host inventory belongs in the host repository. Reusable provisioning belongs in install.doctor.
Keep production credentials, private recovery material and live service inventories outside this guide.
