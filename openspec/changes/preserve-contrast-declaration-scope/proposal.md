## Why

A descendant override can change the static result for an inherited alias. A later font shorthand can also leave a stale large-text exemption in effect. Both can hide low contrast.

## What changes

Resolve root aliases before inheritance and track shorthand resets with the existing declaration priority. Compare browser results and portable checks using isolated fixtures.
