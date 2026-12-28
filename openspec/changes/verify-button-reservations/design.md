## Decision

Use a shared grid cell for bounded labels. Hidden labels participate in layout and stay outside the accessible name. Let long localized text wrap inside a constrained container. Unbounded values need a stable layout chosen by the product.

## Verification

Compare a character-count floor with an intrinsic grid in headless Chromium. Change the active label and check the accessible name, dimensions, adjacent position and overflow at narrow and wide widths.
