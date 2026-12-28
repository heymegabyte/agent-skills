---
name: restaurant-site
description: Directive playbook for restaurant, cafe, bar, food truck, ghost kitchen websites.
when_to_use: When the business profile is food-service (NAICS 722) — restaurants, cafes, bars, food trucks, bakeries, breweries, dessert shops.
---

# Restaurant Site Skill

## Goal

Drive reservations, online orders, and walk-ins. Visitors must know what's being served, when, where, and how to order — within 5 seconds of landing.

## Above the fold (mandatory)

- One-sentence value prop ("Wood-fired Neapolitan pizza in Lake Hiawatha since 2007")
- Offer `Reserve a Table` or `Order Online` only for supported flows. Provide a phone fallback.
- Evaluate hours in local time with holiday and overnight exceptions. Omit live status when uncertain.
- Hero photo: the SIGNATURE dish, shot under warm lighting, NEVER a stock photo of "generic food"

## Required sections

1. **Menu** — real items, prices and accessible allergen labels verified by the kitchen. Never infer allergen safety from descriptions or images.
2. **Reservations** — use the active provider. Label a form submission as a request until the provider confirms a reservation.
3. **Order online** — link to existing Toast / Square Online / DoorDash / Uber Eats / Grubhub; never invent an unbuilt ordering flow
4. **Hours & location** — Google Maps embed + interactive driving-directions link + hours grid for the week
5. **About** — 2-paragraph story of the chef/owner, opening year, sourcing philosophy
6. **Gallery** — minimum 12 plated-dish photos (real, not stock) in a lightbox
7. **Reviews** — use licensed content with attribution or link to the source.

## Conversion rules

- Keep the primary action reachable on mobile. Sticky controls must leave keyboard focus visible.
- Link matching dishes to genuine images where available.
- Phone number is `tel:` linked in header, footer, and contact section
- Address is `https://www.google.com/maps/dir/?api=1&destination=…` linked everywhere it appears

## Schema (JSON-LD per route)

- `Restaurant` with `servesCuisine`, `priceRange`, `hasMenu` and `acceptsReservations` when accurate.
- `Menu` + `MenuSection` + `MenuItem` (one entry per dish)
- `OpeningHoursSpecification` for every day of the week
- Keep public address, coordinates and accepted payments on the same restaurant entity.
- Exclude self-serving review markup and imported aggregate ratings. Follow [local SEO](../local-seo.md).

## Anti-patterns

- Never use stock photos of "generic restaurant" hero — every food image must be from this kitchen
- Never list "happy hour" or "weekend brunch" unless the kitchen actually serves it
- Never hide the menu behind a PDF — render it as HTML so search + crawlers index every dish
- Never use the word "exquisite", "culinary journey", "elevated", "curated" — banned per copy-writing rule
