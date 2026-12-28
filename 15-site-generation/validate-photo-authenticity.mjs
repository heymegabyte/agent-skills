#!/usr/bin/env node
// Usage: node validate-photo-authenticity.mjs <build-dir> [--inventory]
// Require a source reference and publication decision for photos on identity pages.
import { runImageReview } from './_image-review.mjs';
runImageReview('authenticity');
