## Collection and usage

- Lines 1–144 and 316–418 use [subprocess timeouts](https://docs.python.org/3/library/subprocess.html#subprocess.run) and [JSON decoding](https://docs.python.org/3/library/json.html#json.loads). The existing private source and discovery contracts remain in place.
- Lines 145–315 use a [bounded recursive query](https://www.sqlite.org/lang_with.html#recursive_common_table_expressions) to collect events. Session and part identity suppress repeated observations.
- Lines 419–490 preserve the collector's own distinction. A complete step increments `observed_steps`. Each incomplete step increments `steps_missing_usage` separately. Either can exceed the other. No complete steps means no measured token totals.

## Aggregation

- Lines 491–718 use [Counter.update](https://docs.python.org/3/library/collections.html#collections.Counter.update) to sum accepted observations. Validate a receipt's disjoint events before adding it. Truncated and persisted payloads may overlap those events.
- A contradictory partition cannot certify observed zero. Ignore an excessive family breakdown independently so a valid aggregate stays available. Missing detail cannot imply extra commands.
- Lines 719–824 read the [SQLite journal in read-only mode](https://docs.python.org/3/library/sqlite3.html#how-to-work-with-sqlite-uris). [SQLite length](https://www.sqlite.org/lang_corefunc.html#length) counts bytes for blobs and characters for text. Bound the encoded payload before decoding.
- Exclude the [reserved zero trace ID](https://www.w3.org/TR/trace-context/#trace-id) from paired observations. Retain the original row count to distinguish storage volume from usable evidence.

## Verification boundaries

- Lines 825–1068 cover recovery totals, [shell tokenization](https://docs.python.org/3/library/shlex.html#shlex.split) and [CLI source selection](https://docs.python.org/3/library/argparse.html#mutual-exclusion). These unchanged paths received a source review only.
- Run `python3 -m unittest discover -s control-plane/tests -p test_metrics_totals.py` and the metrics and telemetry journal cases in `test_fleet.py`. Fixtures cover duplicated event IDs, partial usage, contradictory totals, byte limits and trace identity.
- Counts describe supplied records. No provider availability, billing reconciliation or real account history is verified.
