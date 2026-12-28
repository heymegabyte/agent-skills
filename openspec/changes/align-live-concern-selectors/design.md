## Decision

Use the existing project fingerprint vocabulary. Keep the always-loaded component entry at priority one. Limit service provisioning to the integration signal for automatic path selection. Existing explicit requests can still select it on a new project.

## Verification

Create local project markers and dependency manifests. Compare the actual router paths with each resulting fingerprint, including an unmarked directory as a negative control. Check the full dead-path inventory.
