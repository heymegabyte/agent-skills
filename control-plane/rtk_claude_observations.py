"""Read sanitized per-run counters from Claude's private RTK observations."""

from collections import Counter
import json
import os
from pathlib import Path
import stat
import sys

from rtk_output import COMMAND_FAMILIES, receipt_provenance, run_binding


CLASSES = ("filtered", "unchanged", "exact", "unqualified", "raw", "disabled", "degraded", "native_persisted")


def collect_claude_observations(logdir):
    root = logdir / 'rtk-claude-recovery'
    try:
        if root.is_symlink() or not root.is_dir():
            return None
        flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
        with os.fdopen(os.open(root / 'observations.jsonl', flags), 'rb') as source:
            info = os.fstat(source.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
                return None
            data = source.read(66561)
        if len(data) > 66560:
            return None
    except OSError:
        return None

    counts = Counter()
    totals = Counter()
    provenance = None
    observed_binding = None
    persisted_filtered = failures = interruptions = unknown_interrupts = 0
    uncovered_counts = Counter()
    uncovered_bytes = Counter()
    fields = ('raw_bytes', 'presented_bytes', 'presentation_ms')
    for line in data.splitlines():
        try:
            row = json.loads(line)
        except (ValueError, RecursionError):
            continue
        if not isinstance(row, dict):
            continue
        failure = row.get('event') == 'native_bash_failure'
        if failure:
            interrupted = row.get('interrupted')
            failures += 1
            interruptions += interrupted is True
            unknown_interrupts += type(interrupted) is not bool
        else:
            if row.get('classification') not in CLASSES:
                continue
            values = [row.get(key) for key in fields]
            if any(type(value) is not int or not 0 <= value <= 2**31 - 1 for value in values):
                continue
            if values[1] > values[0]:
                continue
        binding = run_binding(row.get("launcher_run_id"), row.get("launcher_run_source"))
        observed_binding = binding if observed_binding is None or observed_binding == binding else {}
        observed_provenance = receipt_provenance(row)
        provenance = observed_provenance if provenance is None else {
            key: value for key, value in provenance.items() if observed_provenance.get(key) == value
        }
        if failure:
            continue
        counts[row['classification']] += 1
        if row['classification'] != 'native_persisted':
            totals.update(dict(zip(fields, values)))
        if row['classification'] == 'filtered' and row.get('persisted') is True:
            persisted_filtered += 1
        family = row.get('command_family')
        if row['classification'] == 'unqualified' and family in COMMAND_FAMILIES:
            uncovered_counts[family] += 1
            uncovered_bytes[family] += values[0]
    if not counts and not failures:
        return None
    ranked_families = [
        {'family': family, 'commands': uncovered_counts[family], 'raw_bytes': size}
        for family, size in sorted(uncovered_bytes.items(), key=lambda item: (-item[1], item[0]))
    ]
    return {
        'harness': 'claude',
        **({'provenance': provenance} if provenance else {}),
        **({'runBinding': observed_binding} if observed_binding else {}),
        'adapterObservations': {
            'observed_completed_bash_payloads': sum(counts.values()),
            **({
                'bash_tool_events': sum(counts.values()) + failures,
                'observed_native_bash_failures': failures,
                'observed_native_bash_interruptions': interruptions,
                'native_bash_failures_missing_exit_status': failures,
                'native_bash_failures_missing_interrupt_status': unknown_interrupts,
            } if failures else {}),
            'confirmed_eligible_commands': counts['filtered'] + counts['unchanged'],
            'classifications': dict(counts),
            **({'native_persisted_payloads': counts['native_persisted']}
               if counts['native_persisted'] else {}),
            **({'persisted_filtered_payloads': persisted_filtered} if persisted_filtered else {}),
            **({'unqualified_by_raw_bytes': ranked_families} if ranked_families else {}),
            **{key + '_observed': totals[key] for key in fields if key in totals},
        },
        'actualProviderUsage': None,
    }


if __name__ == "__main__":
    receipt = collect_claude_observations(Path(sys.argv[1]))
    if receipt and sys.argv[2:] != ["--receipt"]:
        receipt = receipt["adapterObservations"]
    print(json.dumps(receipt or {}))
