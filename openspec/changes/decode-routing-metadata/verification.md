# Metadata verification

- Compared all 246 indexed sources against decoded YAML. The original parser missed trigger lists on four rules. All fields in the comparison now match.
- The 43 Python router tests passed under both the default Python and Python 3.9.6. All 22 routing scenarios passed twice with deterministic selections.
- Invalid input and unavailable directory tests leave the previous index intact. The interpreter running the hook must provide PyYAML 6.
