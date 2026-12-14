# Bound the lifetime of the optional animation

The sample registered global listeners after closing and provided no reduced motion behavior.

## Section research

### 06-build-and-slice-loop/easter-eggs.md

- Lines 1–23. Plan a discoverable scoped interaction with a named modal. [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [params](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/getAll), [controls](https://www.w3.org/WAI/ARIA/apg/patterns/button/).
- Lines 24–47. Handle repeated parameters, bound resolution and generate stable geometry. [params](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/getAll), [scale](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio), [canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas).
- Lines 48–83. Control motion with elapsed time and document visibility. [frame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), [reduced](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [motion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
- Lines 84–114. Handle size changes and release listeners, observers and animation work. Ignore queued close events after reopening. [media](https://developer.mozilla.org/en-US/docs/Web/API/MediaQueryList/change_event), [resize](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver), [abort](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener), [cleanup](https://react.dev/reference/react/useEffect), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- Lines 115–121. Check dismissal, still frames and reopening. [play](https://playwright.dev/docs/api/class-keyboard), [mobile](https://playwright.dev/docs/emulation), [visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).
- Lines 122–126. Require QR margins and a verified printable destination. [qr](https://www.qrcode.com/en/howto/code.html), [pdf](https://playwright.dev/docs/api/class-page#page-pdf).

### tests/motion-overlay.test.mjs

- Lines 1–27. Exercise gating and sizing. [test](https://nodejs.org/api/test.html), [params](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/getAll), [scale](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio).

### tests/motion-overlay.runtime.mjs

- Lines 1–74. Verify pause, reduced motion and post-dismissal behavior in Chromium. [frame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [reduced](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [mobile](https://playwright.dev/docs/emulation).

## External boundary

Automated 30-second run only. Print scans, physical devices and subjective motion quality remain unverified.
