## Decisions

- [Representation guidelines](https://support.google.com/business/answer/3038177) and [service areas](https://support.google.com/business/answer/9157481) support separate handling of mobile and hybrid businesses. Default to the existing storefront contract. Require a boolean and public service area text for the exception.
- Check [map links](https://developers.google.com/maps/documentation/urls/get-started) and [embed queries](https://developers.google.com/maps/documentation/embed/embedding-map) locally. The static gate cannot verify actual rendered pins or visibility.
- Codex owns the integrated contact policy and CLI. Test synthetic fixtures with no API access, including an address hidden in structured data and mismatched telephone links.
