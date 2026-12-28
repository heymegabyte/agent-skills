# Make gateway retrieval reproducible

Search discarded non-Latin text, scored repeated words repeatedly, reported the wrong strongest field and could split a Unicode character in previews. A failed rule read silently returned a cached summary.

- Retain exact handles, normalize query and index text consistently and rank distinct terms.
- Preserve UTF-16 boundaries and identify rule sources by path. Report unavailable sources explicitly.
- Build and pack a runnable gateway, check it via stdio and document the limits of local estimates.
