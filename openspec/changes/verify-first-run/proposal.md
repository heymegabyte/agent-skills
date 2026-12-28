# Verify first-run outcomes

## Why

A hard-coded progress bar and independent flags could show completion before the user saved anything. Requiring invitations excluded solo users. The activation targets lacked cohort definitions.

## What changes

Use a persisted first draft as the activation milestone. Separate guide dismissal and optional invitations from success. Define a closed observation window with a tested denominator.

## Impact

This change covers the onboarding guide and its offline SQLite fixtures. It requires no live accounts or analytics delivery.
