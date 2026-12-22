# Emdash OS — Open Source Marketplace Plan

The original proposal targets `emdash-os` under MIT. The [current license](../LICENSE) is Rutgers and the [existing plugin](../.claude-plugin/plugin.json) is `claude-skills`. This plan grants no new rights.

## Proposed public subset

Start with an empty release directory. Copy only reviewed files and their approved dependencies.

| Component | Candidate sources | Review |
| --- | --- | --- |
| Five lifecycle skills | `01-operating-system/`, `02-goal-and-brief/`, `05-architecture-and-stack/`, `06-build-and-slice-loop/`, `08-deploy-and-runtime-verification/` | Include each selected skill’s referenced modules. |
| Agent library | `agents/` | Review each profile, its tools and any required permissions. |
| Hooks | [Hook manifest](../hooks/hooks.json) | Inspect each script, transitive import and startup side effect before enabling it. |
| Commands | `commands/` | Verify the installed command names and route references. |
| Rules | `rules/` | Include only portable conventions that the shipped skills can resolve. |

## Private material

- Exclude personal preferences, voice profiles, financial context, project memories, machine inventories, credentials, traces and agent reports.
- Review generated output, fixture data, links and package metadata for private hosts, accounts and local paths. Reject links escaping the release directory.
- Inspect the exact artifact and any Git history to be shared. Remove sensitive material from the candidate and rotate exposed credentials through the authorized process.

## License and naming

- Record rights-holder approval and review third-party notices before changing the license. Keep the license file, plugin metadata and any npm metadata consistent.
- Proposed destinations are `HeyMegabyte/emdash-os` on GitHub and `@heymegabyte/emdash-os` on npm. Verify ownership and availability before use.
- Put the [plugin manifest](https://code.claude.com/docs/en/plugins-reference) in `.claude-plugin/plugin.json` and the [marketplace catalog](https://code.claude.com/docs/en/plugin-marketplaces) in `.claude-plugin/marketplace.json`.
- The catalog entry needs a plugin name and source. Match the plugin name and keep component directories at the plugin root.

## Launch checklist

1. Run `claude plugin validate .` in the candidate marketplace root. Review each plugin separately and resolve warnings about missing sources or invalid fields.
2. In an isolated workspace, add the reviewed local marketplace with `claude plugin marketplace add .` and install using `claude plugin install <plugin>@<marketplace>` with the actual names.
3. Confirm skill discovery and command names after reloading. Exercise one workflow and a missing-dependency case without production secrets or external writes.
4. For npm, inspect `npm pack --dry-run --ignore-scripts --json` and the final tarball separately. Test installation from those exact bytes in a clean environment.
5. Record the tested revision, artifact digest, supported clients, setup steps and rollback target. Obtain release authorization for each destination before publishing.

## Maintenance

- Repeat the privacy and dependency review on every release. The earlier plan referenced a stripping script that this repository does not provide.
- Version each plugin, document public changes and check upgrades from the previous release. Verify that private files remain excluded.
- Track the [five candidate packs](marketplace-publishing-plan.md) separately from the Emdash OS proposal.
