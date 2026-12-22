## Purpose

Make automated site reads identifiable and limit blog fetches to their approved destination.

## ADDED Requirements

### Requirement: Truthful scripted requests

Site-generation downloads SHALL identify the script without asserting interactive browser navigation.

#### Scenario: A blog reader receives a denial

- **WHEN** a feed or image request is denied
- **THEN** it stops without retrying under an alternate identity

#### Scenario: A source redirects

- **WHEN** the blog source points to another origin
- **THEN** the reader refuses the redirect before requesting the new destination
