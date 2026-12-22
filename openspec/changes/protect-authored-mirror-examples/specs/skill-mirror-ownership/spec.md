## Purpose

Protect authored Markdown when refreshing generated skills.

## ADDED Requirements

### Requirement: Mirror ownership

Generation SHALL require a recognized source declaration and body banner before replacing or removing a skill.

#### Scenario: Authored collision

- WHEN an expected path contains a banner in a fenced example
- THEN fail before changing any files

#### Scenario: Unrelated retired path

- WHEN a file outside the expected set quotes a generated example
- THEN preserve the file during cleanup

#### Scenario: Authored source

- WHEN a source skill or agent quotes a mirror banner
- THEN check its real policy section and preserve the example
