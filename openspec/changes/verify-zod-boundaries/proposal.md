## Why

The template fails to load under Node 24 native TypeScript. Invalid JSON produces a plain Error posing as a ZodError. Requests silently discard repeated parameters and cannot validate asynchronous refinements. Error text can expose user input through schema messages.

## What changes

Retain the four helpers and three public error classes. Use erasable syntax, real Zod errors, consistent query decoding, asynchronous request parsing and bounded diagnostic messages. Exercise both classic Zod majors through the repository dependency.

## Impact

A repeated parameter becomes an ordered array for validation. Missing selected keys retain their null value. The nonstandard method fallback reads a supplied body and reports malformed JSON. Diagnostic details remain on the original error for trusted consumers.
