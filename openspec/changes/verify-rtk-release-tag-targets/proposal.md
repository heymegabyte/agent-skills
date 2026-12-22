## Why

Matching archive digests do not prove the current Git tag still points to the source revision named by the installer. An incomplete upload can also retain a matching digest in a report fixture.

## What changes

Verify both declared Git references against the installer and require uploaded, nonempty archives. Keep release reporting read-only and preserve the manual workflow and both pins.
