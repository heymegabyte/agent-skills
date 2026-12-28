## Report semantics

Track every usable record as activity. Calculate success from completed outcomes and duration from timed completed runs. Show unavailable rates without implying a failure. Count a no-op as a failure and also report it separately.

Keep integer totals exact and round fractional usage after aggregation. Reject overflow instead of emitting nonstandard JSON. Optional external observations have their own time windows and remain separate.
