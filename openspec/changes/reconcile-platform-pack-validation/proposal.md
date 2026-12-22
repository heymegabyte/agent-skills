## Why

The approved parallel-delivery rule moved into the platform pack in source commit `d791e90d`. Before `42a5c851`, the scoped policy manifest and validation list still described the previous membership and rejected the updated pack.

## What Changes

Register the existing rule in the scoped manifest and validator, preserving strict rejection of unregistered members.
