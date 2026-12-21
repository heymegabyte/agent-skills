# Verify review-only scanner reports

## Why

- Both Knip invocations unconditionally succeed after errors. The duplication check can succeed without analyzing any sources.
- Relative output paths move when the scanner changes directory. Reusing a date directory can make an old report look current.
- Generic exclusions can override repository settings discovered in the package manifest or config directory.

## What Changes

- Retain advisory findings and surface execution failures. Run every requested scanner and preserve the first failure.
- Use a private per-invocation directory below the UTC date, resolve output from the caller and ignore default local evidence in this repository.
- Preserve scanner configuration, check the JSON evidence and keep raw scanner diagnostics out of the workflow console.

## Impact

- Consumers should use the printed reports directory. Existing workflow artifact collection already includes the entire output tree.
- No scheduler, workflow activation or source deletion. Review third-party repository configuration before executing its tools.
