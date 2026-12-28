# Maintain room-scoped presence

## Why

The room examples forward a different path than the object handles and contain several competing message handlers.

## What changes

The sample SHALL route one verified room to one object, restore connection metadata, handle departures and stop reconnecting on intentional closure.

## Impact

The architecture guides and catalog tests will use local fixtures and no production operations.
