---
name: "UI Completeness Sweep"
description: "Verify named controls, expected states, links, forms, images and independent visual evidence before release."
updated: "2026-12-14"
related: visual-inspection-loop.md (3-round per-page vision), completeness-verification.md (5-pass full-project)
---

# UI completeness sweep

## Inventory before interaction

Start from the homepage and follow real navigation. Map each required route, role, feature flag, viewport and state to an expected outcome. Assign a synthetic fixture and a safe reset for each action. Exclude operations that would affect real users or publish content.

Use a tracked source scan to identify candidates for review. Check the rendered context for legitimate placeholder attributes, help examples and deliberately unavailable features. An empty match set cannot establish completeness.

```bash
git grep -n -i -E 'coming soon|lorem ipsum|not implemented|placeholder' -- '*.tsx' '*.html' '*.ts'
```

## Verify one planned action at a time

Scope the locator to a unique named region if the same label occurs in several places. Check the initial state before each action. A click needs a separate assertion on the visible result and, where applicable, a readback of the saved change.

```js
export async function exercise(scope, name, enabled, verify) {
  if (typeof enabled !== 'boolean' || typeof verify !== 'function' || !name?.trim()) {
    throw Error('Incomplete control contract');
  }
  const button = scope.getByRole('button', { name, exact: true });
  await button.waitFor({ state: 'visible', timeout: 3000 });
  if (await button.isEnabled() !== enabled) throw Error('Unexpected availability');
  if (enabled) await button.click({ timeout: 3000 });
  await verify();
}

export function image({ alt, width }, decorative) {
  if (typeof decorative !== 'boolean' || !Number.isFinite(width) || width <= 0) {
    throw Error('Missing image evidence');
  }
  if (typeof alt !== 'string' || (decorative ? alt !== '' : !alt.trim())) {
    throw Error('Review alternative text');
  }
}

export async function checkDetails(page) {
  const panel = page.getByRole('region', { name: 'Details', exact: true });
  await panel.waitFor({ state: 'hidden', timeout: 3000 });
  await exercise(page, 'Show details', true, () =>
    panel.waitFor({ state: 'visible', timeout: 3000 }));
}
```

- For a disabled action, verify the reason and the condition that enables it. Check keyboard behavior separately. An ARIA state alone cannot suppress the handler.
- For each expected image, wait for its rendered state and decoding. Pass the element’s `getAttribute('alt')` and `naturalWidth` as `alt` and `width` to the helper. Review purpose, linked-image names and complex descriptions manually.
- For links, resolve the intended route, query and fragment. Verify the destination heading or named target. Test downloads and external links only within the approved scope.
- Exercise the [form matrix](testing-matrices.md). Verify visible labels, focus, linked errors, correction, submission count and recovery.
- Cover first use, no matches, populated results, delayed responses and service errors with isolated data. Check announcements and Retry behavior. Do not clear shared application data.

## Independent visual review

Capture the viewport and full page at each [required size](testing-matrices.md). Follow the [visual inspection loop](visual-inspection-loop.md). Inspect narrow layouts, text expansion, focus, overlays, draft content, icons and preview assets. Reproduce suspected behavior in the browser.

Record the route, build, viewport, input, expected result, observation and artifact for each finding. Apply the project’s 9/10 visual floor separately from functional and accessibility gates.

## Close the loop

The implementation owner fixes findings. Independent reviewers repeat affected journeys and verify the serving revision. Preserve failing controls as regression tests. After three unsuccessful review rounds record unresolved cases and keep release blocked.

Provide the completeness reviewer, visual reviewer and deployment verifier with the same evidence index. An available stop hook can check that all required reviews refer to this release.
