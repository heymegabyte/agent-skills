## Implementation

- Use the [Babel TypeScript parser](https://babeljs.io/docs/babel-parser) on the module. Locate one direct named export and splice only its initializer by source offsets.
- Recognize simple data nodes from [Babel’s AST definitions](https://babeljs.io/docs/babel-types). Unwrap type annotations including [satisfies](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html) while leaving outer annotations in the source.
- Reject duplicate keys and prototype setters because [object initializers differ from JSON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Object_initializer). Never evaluate expressions.
- Reject lossy values before [JSON serialization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify). Preserve all literal fields, including project-specific nested data.
- When the length is unchanged, splice only changed records. Preserve array comments and untouched records byte-for-byte. Rewritten records or resized arrays use normalized JSON formatting and lose internal comments.

## Verification

Round-trip imported and legacy posts. Check surrounding declarations, Unicode text, malformed expressions, slug collisions, unsupported values and invalid updates.
