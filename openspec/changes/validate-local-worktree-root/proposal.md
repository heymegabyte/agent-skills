## Why

An invalid worktree root should fail before provider construction or checkout mutation. A configured symlink can be retargeted between validation and worktree creation, so both consumers need to use the directory resolved during validation.

## What Changes

Validate the configured root as an existing directory and report distinct, path-specific errors for a missing root and a regular file. Resolve valid directory symlinks and reuse one canonical binding for scheduler configuration and Git worktree creation.
