---
name: "Easter Eggs"
version: "2.1.0"
updated: "2026-12-14"
description: "Plan a discoverable, dismissible site surprise with bounded canvas motion, reduced-motion support and a printable QR flyer."
---

# Easter eggs and the printable flyer

## Choose a site-specific idea

Include one audience-appropriate hidden detail in each site plan. Use the project flag and a dedicated query parameter. Keep the main experience fully usable without the surprise. An optional hint such as an egg in a source comment can preserve discovery.

- For a nonprofit, draw a constellation around a mission word. Keep service contacts available through ordinary navigation.
- For a portfolio, turn project milestones into stars. For a product, use a playful turtle or a squirrel collecting acorns.
- Use original art and local assets. Keep payment, emergency and form completion paths free of interruptions.

## Prepare the shared dialog

Compose a named modal, decorative canvas, short text description, Pause and Close controls from the shared UI system. Supply the mounted elements below. Give the canvas a CSS width and height independent of its backing buffer, for example 100% by 60dvh. Keep the controls visible at narrow widths.

Show the overlay only when `requested(location.search, enabled)` returns true. Provide a visible launcher for reopening. Run this adapter in a browser effect and return its cleanup function. Use a dedicated dialog without another animation controller.

```js
export function requested(search, enabled) {
  const values = new URLSearchParams(search).getAll('Stars');
  return enabled === true && values.length === 1 && ['', '1'].includes(values[0]);
}

export function constellation() {
  return Array.from({ length: 64 }, (_, i) => {
    const angle = i * 2.399963;
    const radius = 0.46 * Math.sqrt((i + 1) / 64);
    return [0.5 + radius * Math.cos(angle), 0.5 + radius * Math.sin(angle)];
  });
}

export function surface(width, height, ratio) {
  const scale = Math.min(2, ratio, 4096 / Math.max(1, width, height));
  return [width, height].map(x => Math.max(1, Math.round(x * scale)));
}

export function show({ dialog, canvas, pause, close }) {
  const ctx = canvas.getContext('2d');
  if (!ctx || dialog.open) return () => {};
  const previous = document.activeElement;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = constellation();
  let paused = false;
  let frame;
  let last;
  let elapsed = 0;

  function draw() {
    const { width, height } = canvas;
    ctx.fillStyle = '#060610';
    ctx.fillRect(0, 0, width, height);
    const unit = Math.min(width, height);
    for (const [i, [x, y]] of stars.entries()) {
      const wave = Math.sin(elapsed / 1400 + i * 0.21);
      const radius = Math.max(1, unit * (0.004 + 0.002 * wave));
      ctx.beginPath();
      ctx.fillStyle = ['#00E5FF', '#50AAE3', '#7C3AED'][i % 3];
      ctx.arc(x * width, y * height, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick(now) {
    if (last !== undefined) elapsed += Math.min(100, now - last);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = undefined;
    pause.hidden = reduced.matches;
    pause.textContent = paused ? 'Resume' : 'Pause';
    draw();
    if (!paused && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(() => {
    [canvas.width, canvas.height] = surface(canvas.clientWidth, canvas.clientHeight, devicePixelRatio);
    draw();
  });

  function dispose() {
    if (controller.signal.aborted) return;
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    dialog.close();
    if (previous?.isConnected) previous.focus();
  }

  dialog.showModal();
  close.focus();
  observer.observe(canvas);
  pause.addEventListener('click', () => { paused = !paused; sync(); }, options);
  close.addEventListener('click', dispose, options);
  canvas.addEventListener('click', dispose, options);
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose(); }, options);
  dialog.addEventListener('close', () => { if (!dialog.open) dispose(); }, options);
  document.addEventListener('visibilitychange', sync, options);
  reduced.addEventListener('change', sync, options);
  sync();
  return dispose;
}
```

## Verify the experience

- Check missing, disabled and repeated query values. Test at 375 CSS pixels, desktop width and after rotation. Use a visible focus indicator and accessible names.
- Watch a 30-second session for dropped frames and unexpected motion. Verify the pattern stays stable on resize, Pause and Resume work and reduced motion renders a still frame.
- Test Escape, Close and canvas dismissal. Confirm focus returns, ordinary controls work again and no frame requests or observers remain after unmount. Test reopening.

## Print a useful flyer

Generate `/flyer.pdf` as a separate, approved one-page artifact from the shared print layout. Include the site name, approved logo, verified contact details, a readable URL and a clear invitation to scan. Provide the same information on an accessible web page.

Encode the canonical HTTPS URL. Keep a clear margin of at least four modules on all sides of a standard QR Code. Verify the decoded destination, print at actual size and scan on supported devices. Keep the flyer accessible without a hidden gesture.
