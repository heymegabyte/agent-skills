# Design

In the existing private temporary directory, write only the synthetic fixture. Give that file the exact mode under test and assert the mode before invoking the client. Preserve the original content and delivery assertions. Do not change any real telemetry file or the process mask.
