## Why

The guarded Claude DeepSeek launcher is qualified with admitted graph evidence. The isolated gateway relay currently serves Codex and LiteLLM, while the registered Claw Router profile reaches DeepSeek's Anthropic-compatible endpoint at api.deepseek.com.

## What Changes

Pin a separate Claude DeepSeek relay selector to api.deepseek.com:443. Preserve the Codex default, the LiteLLM selector, and the private Unix socket. Verify exact authority enforcement and TLS from the Ubuntu worker network namespace.

## Impact

This is a prerequisite for a scheduled Claude DeepSeek graph worker. It depends on the existing host-owned relay and leaves scheduler admission, credential staging, and worker profile packaging to their own change.
