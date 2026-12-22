## Decisions

- Separate citation syntax from factual support. Follow the installed site validators and [structured data policies](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
- Use [ACS language data](https://www.census.gov/topics/population/language-use/about.html) for service areas and preserve manual opt-in.
- Keep archive rights, photograph identity and image descriptions distinct.
- Render customer entries as text. [Marked](https://marked.js.org/) does not sanitize output.
- Preserve superseded decision records for future maintainers.

## Verification

Check rule metadata, local references and Markdown. Run the site citation and research fixtures. Review negative examples for private content, invalid rollout announcements and unsupported locale inference.
