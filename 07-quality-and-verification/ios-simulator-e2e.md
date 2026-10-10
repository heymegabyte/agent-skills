---
name: "iOS Simulator E2E"
description: "Drive the iOS Simulator for Capacitor/Ionic app E2E — xcrun simctl lifecycle, accessibility-tree-over-pixels navigation (idb), token-preset screenshots, simctl log streaming. Closes the native-iOS test gap for our Angular+Ionic+Capacitor path. Absorbed from conorluddy/ios-simulator-skill."
updated: "2026-10-10"
always-load: false
---

# iOS Simulator E2E

We ship iOS via **Capacitor** (Angular + Ionic) but the Playwright 6-breakpoint mandate only covers the web shell. Native-container behavior (deep links, push, permissions, status-bar, safe-area, WKWebView quirks) needs the Simulator. This closes that gap. Principle stolen from the source skill: **navigate by the accessibility tree, not pixels** — `describe-all` costs 10–50 tokens vs 1,600–6,300 for a screenshot, and text/type/id selectors survive UI changes.

## Lifecycle — pure `xcrun simctl` (no Simulator.app needed)

```bash
xcrun simctl list devices -j                     # structured inventory → pick a UDID
xcrun simctl boot <udid>                          # headless boot
xcrun simctl list devices booted                  # resolve the booted UDID
xcrun simctl erase <udid>                          # reset state, preserves UUID (faster than delete+create)
xcrun simctl shutdown <udid>
```

Default to `"booted"` as the target when you don't need a specific device: `xcrun simctl launch booted <bundle-id>`.

## App control + state injection

```bash
npx cap sync ios && xcodebuild -workspace ios/App/App.xcworkspace -scheme App -sdk iphonesimulator   # build the Capacitor app
xcrun simctl install booted ios/App/build/.../App.app
xcrun simctl launch booted com.megabyte.<app>          # add --wait-for-debugger to attach
xcrun simctl openurl booted "myapp://deep/link"         # test deep links / universal links
xcrun simctl push booted com.megabyte.<app> payload.apns # simulated push notification
xcrun simctl privacy booted grant camera com.megabyte.<app>  # 13 TCC services: camera, photos, location, …
xcrun simctl ui booted appearance dark                  # dark mode / Dynamic Type / locale
xcrun simctl status_bar booted override --time 9:41 --batteryLevel 100 --cellularBars 4  # clean screenshots
```

- Launch env vars inject as `SIMCTL_CHILD_*` (e.g. `SIMCTL_CHILD_API_BASE=https://staging...`).

## Accessibility-tree navigation (via `idb`)

`simctl` has no tap/type; use `idb` (`idb-companion` ≥ 1.5.1). **Find elements by accessibility, act, screenshot only to verify:**

```bash
idb ui describe-all --json       # the a11y tree — cheap; locate by AXLabel / type / identifier
idb ui tap <x> <y>               # coordinates resolved from describe-all, not guessed
idb ui text "hello@megabyte.space"
idb ui swipe <x1> <y1> <x2> <y2>
idb ui key <keycode>
```

## Screenshots — token-preset discipline

```bash
xcrun simctl io booted screenshot /tmp/step.png
```

Then downscale before inlining to an agent: `full` (~5K tokens) · `half` (~1.6K, default) · `quarter` (~800). Keep a coordinate-transform (downscaled → device px) if you tap off a screenshot. Screenshots are for **visual verification + diff**, never for discovery.

## Log capture (crash + console triage)

```bash
# scoped stream — only this app's lines
xcrun simctl spawn booted log stream --predicate 'processImagePath CONTAINS "<AppName>"'
# high-volume capture → compress → explore (HangBuster pattern)
xcrun simctl spawn booted log stream --style ndjson | gzip > /tmp/ios.ndjson.gz   # ~15-19x gzip
zcat /tmp/ios.ndjson.gz | jq 'select(.eventMessage | test("error|crash"; "i"))'
```

## Wire into our gates

- Add an `ios` project to the Playwright/E2E matrix that runs the simctl flow post-`cap sync`; assert: app launches, main WebView renders (`idb ui describe-all` non-empty), deep link routes, console/`log stream` is error-free, safe-area respected at notch devices.
- Keep it behind a feature flag + a CI lane gated on `runner.os == macOS` (simulators need macOS runners) per `rules/conditional-ci-gates.md`.

## When NOT to use

- Pure web/SSR projects with no Capacitor target — the Playwright 6-breakpoint web matrix is sufficient.
- CI without a macOS runner — simctl is macOS-only; don't block the pipeline on it elsewhere.

## See

- `rules/e2e-tdd-organization.md` · `07-quality-and-verification/testing-matrices.md` (breakpoint matrix) · `07-quality-and-verification/evidence-collection.md` (screenshots) · `rules/conditional-ci-gates.md` (macOS-gated lane).
- Source: [conorluddy/ios-simulator-skill](https://github.com/conorluddy/ios-simulator-skill).
