# Unset

**A generative typography instrument.**

Unset transforms text into kinetic editorial compositions. Character fragments, word columns, large typographic blocks and dense paragraphs evolve through a continuous, seed-driven sequence. Entrance and exit are part of the composition itself, rather than opacity fades.

**Version:** 1.0.0  
**Developer:** [Druhin Tarafder](https://druh.in)

## Get started

Clone this repository and serve it from any static HTTP server.

```sh
git clone https://github.com/Druhin13/unset.git
cd unset
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080) in a modern browser. No build step, package installation or runtime dependencies are required.

## Studio

- **Design:** Enter text, choose a composition and palette, set the aspect ratio, and explore seeded variations.
- **Motion:** Adjust duration, rhythm, playback, progressive entrance and exit, and interaction.
- **Export:** Save PNG, WebM, standalone HTML, website embeds or reusable JSON setups.

All five composition options share the same 23-stage art direction. The studio follows the browser's light/dark preference, uses native form controls, and starts playback paused.

## Website integration

Select **Export → Website** in the studio and choose an inline loading indicator or continuous loop. Paste the exported HTML into an existing website section (including a Webflow Code Embed). The export is self-contained; it does not load the studio.

- [Inline continuous loop](examples/inline-loop.html)
- [Inline loading indicator](examples/loading-indicator.html)

The indicator can release on DOM readiness, the window load event or an explicit application signal. In manual mode:

```js
window.TypeCutLoader?.done();
```

The indicator reserves its layout space, does not lock scrolling or block pointer interactions, and has a configurable hard deadline (default 2200 ms). Fast-loading pages can skip rendering entirely. The continuous loop pauses off-screen or when the document is hidden.

The runtime limits its canvas resolution, adapts the render cadence and respects reduced-motion preferences. Loading mode uses a restrained rendering sequence and idle scheduling where supported. The low-flash option is not a formal photosensitivity safety certification; rapid high-contrast cuts may be unsuitable for some viewers.

## Exports and attribution

| Format | Software provenance |
| --- | --- |
| PNG | Embedded iTXt metadata |
| WebM | EBML container tags |
| Standalone HTML | Metadata tags |
| Website embeds | Source comments |
| JSON | Structured `_unset` metadata |

Exports identify Unset, its version, developer, website, official GitHub repository and export time. The copyright year updates automatically. Attribution is invisible in the generated artwork and identifies the software, not ownership of the artwork. Third-party tools may strip metadata.

WebM export and transparent video playback depend on browser and codec support.

## Project structure

```text
index.html           Studio entry point
src/engine.js        Deterministic Canvas renderer
src/runtime.js       Inline runtime and standalone embed generator
src/studio.js        Studio controls and export handlers
src/metadata.js      Export provenance and binary metadata helpers
src/styles.css       Responsive UI and automatic themes
examples/            Inline integration examples
tests/smoke.py       Optional Chromium smoke checks
```

## Development and testing

The product has no runtime dependencies. The optional browser smoke test uses Playwright as a development-only dependency:

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/smoke.py
```

Set `CHROMIUM_EXECUTABLE` to use an existing Chromium binary. The test checks loop endpoints, the 23-stage sequence, light/dark desktop and mobile layouts, export provenance, and inline runtime behavior.

See [CHANGELOG.md](CHANGELOG.md) for release history. Real-world website performance and full cross-browser accessibility testing remain to be verified.

## Inspiration & credits

Unset was inspired by the kinetic typography featured in **The Designers List** by @slobzheninov, published by **TYPE01** for **TYPEONE Magazine #06**, featuring creative coding artist **Ksawery Komputery**.

[View the original reference on Pinterest](https://in.pinterest.com/pin/677651075230346889/)

Unset is an independently implemented generative typography engine, developed in HTML, CSS and JavaScript. It is not affiliated with TYPE01 or Ksawery Komputery.

---

Software copyright © 2026 [Druhin Tarafder](https://druh.in).
