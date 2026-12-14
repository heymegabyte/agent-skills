---
name: "Testing Matrices"
description: "Exercise sandbox fulfillment, transactional mail, dependency failures, form outcomes, six viewports and content checks."
updated: "2026-12-14"
---

# Testing matrices

## Payment and subscription outcomes

Use isolated sandbox fixtures, synthetic customers and a dedicated test destination. Never send test webhooks to production. For each supported flow establish the expected order, currency, amount in the currency’s minor unit and notification count.

| Case | Required observation |
| --- | --- |
| Immediate success | One paid order and one fulfillment after confirmation |
| Decline or cancellation | Recoverable message, preserved cart and zero fulfillments |
| Delayed method | Pending until confirmed, then one fulfillment or a visible failure |
| Subscription change | Compare the current provider plan and status with the access policy |
| Invoice paid or failed | Verify entitlement and retry policy separately from customer messaging |
| Partial or full refund | Reconcile cumulative refunded amount and apply the configured access policy |
| Missing provider script | Explain the unavailable payment option and retain entered data |

## Duplicate delivery

Verify the provider’s normal webhook validation on the original request body. Test a rejected delivery separately and assert no write. Exercise duplicate deliveries, delayed success and out-of-order events using provider sandbox fixtures. A checkout completion alone does not establish payment.

Supply a sandbox replay adapter and an independent read of a fresh order. The read must wait for the processing queue to settle within a deadline. Count unique logical receipts and actual deliveries independently. Exercise concurrency in a separate run.

```js
export async function checkReplay(send, inspect) {
  async function expectCounts(n) {
    const state = await inspect();
    if (state.receipts !== n || state.deliveries !== n) throw Error('Unexpected effect count');
  }
  await expectCounts(0);
  for (let attempt = 0; attempt < 2; attempt++) {
    const status = await send();
    if (!Number.isInteger(status) || status < 200 || status >= 300) throw Error('Delivery rejected');
    await expectCounts(1);
  }
}

export const sizes = [
  [375, 667], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080],
];

export async function checkImages(page) {
  const images = await page.locator('img').all();
  if (!images.length) throw Error('Expected images');
  for (const image of images) {
    await image.scrollIntoViewIfNeeded({ timeout: 3000 });
    await image.evaluate(async element => {
      await element.decode();
      if (!element.naturalWidth) throw Error('Image has no width');
    });
  }
}
```

## Transactional email

- Use Amazon SES mailbox simulator scenarios for delivery, bounce and complaint handling. Correlate each test with its provider message ID and application operation.
- Check acceptance separately from delivery to a receiving mail server. Use an approved test inbox to inspect the subject, plain text, HTML, links and substituted values.
- Verify bulk subscription preferences and unsubscribe behavior separately in the configured Listmonk test audience.

## Dependencies and forms

Use Playwright routing on the exact test dependency. Exercise blocked scripts, delayed responses, timeouts and recovery. Confirm the core page stays usable and required provider operations remain unavailable until verified.

1. Submit without a required field and check the linked error.
2. Enter an invalid value for each constrained input type.
3. Verify punctuation and non-ASCII text round-trip as text.
4. Check the field’s actual length boundary and one beyond.
5. Check one valid submission and its persisted outcome.
6. Force a recoverable service error and verify retained input and focus.
7. Hold the response and check the announced busy state.
8. Submit twice quickly and verify a single committed operation.

## Layout and content

Run the journey at every width and height in `sizes` using `page.setViewportSize` before navigation. These are CSS viewports. Test touch, keyboard, zoom, device scale and orientation independently.

Wait for the expected content before enumerating images. Use `checkImages` on a fixture containing visible images, with a bounded test timeout. For virtual lists or hidden variants, exercise each visible state separately.

Compare headings, meaningful sections, links and image alternatives with approved content. Review incomplete rows and draft markers in context. Keep failures tied to the route, viewport, release and failing assertion.
