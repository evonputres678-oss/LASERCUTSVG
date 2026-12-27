# Gallery and workspace usability regression

This change keeps the gallery shell (search, categories, filters and sort) mounted,
reconciles cards by design ID, and updates favourites/recent counts in place.
A pending search can no longer overwrite a category chosen afterwards. Enter
submits immediately, Escape clears, and IME composition is not interrupted.

Free-shape data is still loaded only when requested; the hidden free-library
modal does not build an SVG grid until opened. Searchable shape titles are
normalized once per interface language. Opening ready designs from either the
main gallery or the library modal gives the editor/preview focus, and the
browser Back action restores the gallery.

## Local browser comparison

Baseline: `046ee33` (LASERCUTSVG V2, 895 ready designs). Candidate: same source
and geometry engines with the gallery workflow changes. Both were run locally
through `serve.mjs` in real headless Chromium on the same cloud computer. These
are UI-workflow timings from a small run, not network latency or universal
mobile-device performance guarantees. Structural DOM counts are deterministic
for the same search and card selection.

| Check | Before | After |
|---|---:|---:|
| First typed search, input to rendered search summary (ms) | 382.9 | 256.8 |
| Warm Enter search (ms) | 378.3 | 54.4 |
| Search DOM elements added / removed | 534 / 537 | 401 / 404 |
| Overlapping cards retained, 'cross' → 'cross with' | 0 of 20 | 20 of 20 |
| Favourite toggle elements added / removed | 535 / 535 | 0 / 0 |
| Hidden free-library descendants after gallery search | 540 | 0 |
| Category selected while a search is pending | Overwritten | Preserved |
| Search input node / focused favourite button retained | No / no | Yes / yes |
| Select from All designs; editor position relative to viewport | 2,647px below top | 68px from top |
| Recently opened count immediately after modal selection | 0 | 1 |
| Favourite change reflected across dialog and dashboard | No | Yes |
| Keyboard pagination places focus on results | No | Yes |
| All designs after an empty Favourites dialog | Stuck in Favourites | Ready designs |
| IME input preserved until composition completion | No | Yes |

The before/after export of the same `pa-floral` ready design was identical:
367,031 bytes, SVG viewport 400 × 400 mm, SHA-256
`116ca0e866251f6a04cee45fba4037a2fbc7dda0f1ca304c2bf6aa8e203bbf13`.
The export test does not alter or run a physical laser.

## Reproduce

Use a local Chromium executable and Python Playwright (optional test dependency):

```sh
CHROMIUM_PATH=/path/to/chromium python test/gallery-workflow-browser.py
CHROMIUM_PATH=/path/to/chromium python test/gallery-workflow-browser.py --baseline --repo /path/to/baseline
```

The script starts its own local server, tests desktop at 1440px, mobile at
390px including Arabic RTL and search, and a 320px viewport including the
expanded More downloads menu. It checks gallery/workshop navigation and SVG
download. It does not call remote AI, connect a laser, send a Telegram file or
deploy. Also run the existing `test:dashboard`, `test:preview`,
`test:studio` and `test:deployment` scripts (with their dependencies installed).
