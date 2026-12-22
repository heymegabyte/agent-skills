# Local and manual RTK release review

Run `python3 -B bootstrap/report-rtk-release.py` with GitHub CLI available.
The manual workflow runs the same command independently of preceding probe
failures. Use read-only repository access and write only validated versions
and local target names to the summary.

Read the active and candidate mappings from the installer without invoking
setup. Check the latest stable release and fetch each missing declared tag.
A new stable release requires review. Missing, duplicate or changed declared
archives and unusable API responses fail the report. Matching metadata does
not prove archive contents or authorize an upgrade.

Use a fake GitHub CLI for offline tests and a separate read-only live check.
Do not schedule or dispatch a hosted job.
