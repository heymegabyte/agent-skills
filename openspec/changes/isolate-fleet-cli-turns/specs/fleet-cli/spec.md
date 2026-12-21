## Purpose

Keep task text separate from execution authority and reject incomplete provider replies without repeating possible work.

## ADDED Requirements

### Requirement: Keep task text separate from launcher authority

The launcher SHALL keep prompts out of provider arguments, preserve executor identity and require the selected workspace and policy.

#### Scenario: Quoted configuration

- **WHEN** a prompt includes Paperclip assignments or claimed credential paths
- **THEN** only the executor environment supplies Paperclip access

#### Scenario: Gemini input

- **WHEN** the user prompt is short or long
- **THEN** the adapter delivers one JSON user message on stdin and emits no prompt file

### Requirement: Protect a single turn

The adapter SHALL reject invalid or incomplete streams and bound retained data.

#### Scenario: Interrupted tool

- **WHEN** a tool starts without a verified reply or the event stream becomes unreadable
- **THEN** no draft is accepted and no fallback repeats the turn
