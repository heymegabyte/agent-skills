# Requirement ledger

Use the ledger to connect requirements to acceptance criteria, tests, journeys and decisions. A link records what to check. Run the linked check separately before claiming success.

## Run the packaged CLI

Run commands from the target project root. With the npm package installed locally, use Node.js 24 and the script path below. The package does not register a global `req` command.

```bash
ledger="node_modules/@heymegabyte/agent-skills/bin/req.mjs"
node "$ledger" help
```

For a source checkout or another installation layout, set `ledger` to the absolute path of its `bin/req.mjs`. Keep the same working directory.

## Storage and integrity

- The working directory determines the ledger at `.pcc/ledger/requirements.jsonl`. Running from a subdirectory selects a different ledger.
- A missing ledger reads as empty. The first successful `add` creates it. Each UTF-8 line contains one JSON object.
- A writer creates `requirements.jsonl.lock` exclusively, writes and syncs the complete replacement there, then renames it into place. Reads see the last committed file.
- If a lock exists, check for a running writer. Preserve both files for inspection before recovering an interrupted write. Never delete another writer's lock.
- Use ordinary directories and a regular ledger file. Invalid UTF-8, malformed JSON, duplicate IDs or invalid link arrays stop processing. Repair the source data before retrying.

## Records and commands

- `add` requires `--title`. Priority defaults to `should`. Allowed values are `must`, `should`, `could` and `wont`. New records start `open`.
- Use `--description`, `--intent` and `--source` to capture context and provenance. Repeat `--acceptance` for separate criteria. The CLI records creation and update timestamps.
- IDs increment from the highest stored ID. Closing a record retains its ID. `show`, `update` and `close` accept `R-001`, `r-1` or `R1` for the same record.
- `list` accepts `--status` and `--priority` together. Use `show ID --json` for a complete record. Both `list` and `coverage` also support `--json`.
- `update ID` accepts `--title`, `--description`, `--priority` and `--status`. Status values are `open`, `in-progress`, `blocked` and `closed`.
- Link tests, journey IDs, routes and decisions with `--link-test`, `--link-golden-path`, `--link-route` and `--link-decision`. Add criteria or evidence with `--add-acceptance` and `--add-evidence`.
- These list options can repeat on update. Existing values are skipped. An update containing only duplicate links fails with exit 1.

## Interpret coverage and closure

- `coverage --json` counts every non-closed record in `open`, including blocked and in-progress work. The `must_open` list includes only literal `open` records with priority `must`.
- `no_test`, `no_golden_path` and `no_acceptance` identify gaps among active records. `counts` gives each list's size.
- Exit 2 means `must_uncovered` contains at least one active must with neither a test nor a golden path. Routes, decisions and evidence strings alone cannot satisfy this check.
- Exit 0 means the link gate passed. An empty ledger can pass. Check `total` and the expected IDs. The CLI never opens the linked test or verifies its result.
- Exit 1 signals a command, data or storage error, including refused closure. Inspect stderr before consuming any JSON.
- `close ID` and `update ID --status closed` require at least one criterion and either kind of coverage link, regardless of priority. An update may add the required links and criteria in the same command.
- `close ID --force` bypasses these checks. A forced closure drops out of active coverage. Record the exception separately because the saved status alone cannot distinguish it.

## Example in a disposable project

Start with an empty ledger and an existing local test at `tests/search.test.mjs`. Use the actual ID returned by `add` if it differs from `R-001`.

```bash
node "$ledger" add --title "Search finds an exact match" --priority must \
  --acceptance "The matching title appears first" --source "Search brief"
node "$ledger" update R-001 --status in-progress --link-test tests/search.test.mjs
node "$ledger" show R-001 --json
node "$ledger" coverage --json
```

Confirm the expected record and criteria. Run the test against the intended revision, inspect its assertions and results, then close only if the outcome is verified.

```bash
mkdir -p reports
node --test --test-reporter=tap tests/search.test.mjs > reports/search.tap
```

After verification, retain the test report with the revision and record its location as evidence before closing.

```bash
node "$ledger" update R-001 --add-evidence "reports/search.tap"
node "$ledger" close R-001
node "$ledger" list --status closed --priority must --json
```
