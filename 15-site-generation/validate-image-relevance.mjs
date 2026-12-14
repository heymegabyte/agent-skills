#!/usr/bin/env node
// Usage: node validate-image-relevance.mjs <build-dir> [--inventory]
// Review records are produced separately by an authorized reviewer. No network calls.
import { runImageReview } from './_image-review.mjs';
runImageReview('relevance');
