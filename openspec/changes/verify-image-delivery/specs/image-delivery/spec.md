## Purpose

Serve verified image variants at their actual dimensions while preserving originals, transparency and working fallbacks.

## ADDED Requirements

### Requirement: Publish only verified derivatives

The image guides SHALL preserve originals and transparency, publish only available candidates with true dimensions and reject missing fallback evidence.

#### Scenario: Narrow source

- **WHEN** the source width is below the smallest planned width
- **THEN** the recipe emits the native width without enlargement and uses a real fallback

#### Scenario: Interrupted processing

- **WHEN** a variant fails or the upload has been replaced
- **THEN** the release keeps the previous verified manifest and omits the incomplete set

### Requirement: Validate rendering and delivery costs

The guides SHALL apply shared media limits and verify selected sources after decoding.

#### Scenario: Lazy image

- **WHEN** a required offscreen image enters the viewport
- **THEN** the check waits for decoding and verifies the selected candidate and its intrinsic dimensions
