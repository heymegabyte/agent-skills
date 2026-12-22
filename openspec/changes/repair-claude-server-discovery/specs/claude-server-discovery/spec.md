## Purpose

Make the two declared server integrations discoverable with valid client configuration.

## ADDED Requirements

### Requirement: Declare the remote transport

The project SHALL declare the Cloudflare server as an HTTP endpoint without embedded credentials.

#### Scenario: Client reads the project configuration

- **WHEN** the client reads the Cloudflare entry
- **THEN** it receives an explicit HTTP transport and the existing HTTPS endpoint

### Requirement: Resolve the language server

The Claude plugin SHALL reference the packaged language server definition and declare TypeScript and TSX language identifiers.

#### Scenario: TypeScript client starts

- **WHEN** the executable from @vtsls/language-server is on PATH
- **THEN** the definition starts vtsls over stdio without a runtime package download

#### Scenario: Missing or redirected definition

- **WHEN** a release omits the definition path or points outside the packaged location
- **THEN** release profile validation fails
