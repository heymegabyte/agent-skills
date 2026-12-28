## Purpose

Pair visual judgments from authorized subscription clients with browser measurements that substantiate functional and contrast claims.

## ADDED Requirements

### Requirement: Visual review authority

Internal screenshot review guidance SHALL use supported subscription clients for visual judgments and measured browser evidence for functional claims.

#### Scenario: Unavailable reviewer

- **WHEN** a required reviewer returns no usable result
- **THEN** the checkpoint stays incomplete without switching billing modes

#### Scenario: Logo comparison

- **WHEN** a reviewer flags low contrast
- **THEN** verify the composited foreground and background with a measured ratio and distinguish project policy from WCAG exceptions
