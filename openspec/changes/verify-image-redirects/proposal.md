# Preserve legacy blog image URLs

## Why

The old generator examines its own installation and misses renames and pending deletions.

## What changes

The generator SHALL use the selected project, map missing blog images to byte-identical local files and preserve every live path.

## Impact

Update the distributed site generation tool and exercise it in standalone fixtures.
