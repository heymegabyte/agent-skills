## Evidence

- Resolve [document base URLs](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/base) using the [URL API](https://developer.mozilla.org/en-US/docs/Web/API/URL_API/Resolving_relative_references). Check real files using [Node directory entries](https://nodejs.org/api/fs.html).
- Account for [link relations](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/link), [poster and video](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video), [source elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/source) and [Open Graph images](https://ogp.me/).
- Reuse candidate splitting from image review for [responsive images](https://html.spec.whatwg.org/multipage/images.html). Keep commas inside [data URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data).
- Check [CSS URLs](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/url_function) and [imports](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@import) against the stylesheet location. Browser checks remain necessary for generated and dynamic requests.

Codex owns this related change and the integrated build fixtures. Preserve the installed portable entry point.
