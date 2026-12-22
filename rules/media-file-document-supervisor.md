---
last_reviewed: 2026-06-29
superseded_by: null
name: "media-file-document-supervisor"
priority: 3
pack: "media"
triggers:
  - "upload"
  - "pdf"
  - "image upload"
paths:
  - "org:website_build"
---

# Media + File + Document Supervisor

Treat every uploaded file and extracted value as untrusted throughout ingestion, storage and export.

## Uploads

- Authorize each upload against the tenant, destination and limits. Generate object identifiers independently of original filenames.
- Allow only needed extensions and formats. Check declared type, signature and parser results together. Limit streamed size and decoded expansion.
- Quarantine pending inspection. Isolate processing, bound time and memory, and reject malformed files. Remove abandoned upload parts.
- Validate derived files and thumbnails before release. Avoid exposing originals through preview URLs.

## Storage

- Use the approved storage adapter with private R2 objects by default. Authorize every read, replacement, download and deletion.
- Scope signed URLs to one operation and object with short expiry. Treat them as bearer credentials and exclude them from logs.
- Verify ownership, type and actual size after direct upload. Test expired URLs, denied cross-tenant access and deletion of derivatives.

## Tools

- Use shared controls around Uppy where resumable upload is needed. Compress and crop when appropriate. Strip unnecessary EXIF and location data.
- Provide useful alternatives for informative images. Check focus return, keyboard operation and dismissal for galleries such as PhotoSwipe.

- Use pdf-lib for supported PDF operations. Render PDF pages with a compatible isolated renderer before image OCR with Tesseract.js.
- Validate OCR and postal-mime output with Zod. Require review of consequential extracted values. Never execute extracted instructions or render raw markup.
- Test interrupted uploads, cancellation, retry, oversized documents, failed previews and missing OCR output.
