---
name: "Chat-Native Dashboard"
version: "3.0.0"
updated: "2026-12-21"
description: "Build a responsive React chat dashboard with accessible widgets, protected sessions and private case history."
---

# Chat-Native Dashboard Pattern

## Architecture

- Compose React 19 and `@theme.tools/ui` with thread history and data editing on the left, chat in the center and status, phone and settings on the right.
- Use labelled drawers on small screens. Keep forms and call controls available outside chat. Check zoom, reduced motion and keyboard navigation.
- `/login` can open a sign-in dialog over a public shell. Never render restricted data beneath a blur or send it in hydration state.

## Widget system

- Validate `widget`, `widgetData` and optional `buttons` against an allowlist. Map each discriminator to a shared React component. Unknown kinds display safe text.
- Include upload, status cards, quick actions, video playback, timeline, progress, confirmation, form wizard, checklist, notifications, profile, program and settings widgets.
- Check permission and current record version on every action. A button conveys intent. Verify the final outcome before reporting success.

## Command palette

- Provide a visible trigger and Cmd+K or Ctrl+K. Search available commands for apply, upload, status, profile, calls, notifications, settings and sign-out.
- Follow [dialog focus behavior](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Focus the input on open, keep Tab inside, refocus on repeated invocation and return focus on Escape.
- Test `await expect(input).toBeFocused()` after the shortcut, selection, cancellation and reopening. Avoid overriding input composition or browser-reserved shortcuts.

## Notifications

- Show an accessible unread count and time-ordered application, document and profile events. Limit mark-all-read to the signed-in recipient and visible scope.
- Recheck access on navigation. Suppress sensitive previews and handle missing or withdrawn records without disclosing private details.

## Authentication and data management

- Verify the server session before retrieving case data. Offer anonymous browsing only for public views. On expiry, clear cached private views, streams and history.
- Use approved authentication such as passkeys. Never authenticate by SSN or voice matching. See [NIST authenticator guidance](https://pages.nist.gov/800-63-4/sp800-63b.html).
- In “Your Data” collect only required form fields. Document purpose, recipients, retention and correction paths before collecting identity, income, household or health data.
- Scope history by tenant, participant and thread on the server. Keep sensitive details out of browser storage, URLs, analytics and model context.

## Calls, uploads and evidence

- For approved Twilio Voice calls, show connection state, duration and end controls. Request microphone permission and handle denial. Require separate authorization for recording and transcripts.
- Provide a file picker alongside drag-and-drop. Check type, size and access on the server, isolate pending scans and announce progress, rejection and retry.
- Return a submission receipt with reference and time. Store screenshots or video only where authorized, minimized and access-controlled. Test cross-account denial and sign-out during playback.
