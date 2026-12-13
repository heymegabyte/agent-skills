## Why

Gate 14 reported two rule-count errors but missed a 30-versus-37 platform heading, a 36-versus-37 template count and obsolete category rows. Reformatting platforms.json also changed its computed count. These errors mislead readers and allow drift after a successful release check.

## What Changes

P1. Codex owns the gate and fixture tests end to end. Check the existing entry files, checklist, manifest and category table against tracked sources. Keep the Bash CLI and JSON contract. Require Git and the repository's Node runtime. The parallel entry-document update supplies the corrected claims.
