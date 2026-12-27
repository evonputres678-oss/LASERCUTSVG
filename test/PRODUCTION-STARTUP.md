# Production entry point and offline-screen regression

The production build now generates low-priority modulepreload hints for the
static shared imports in the esbuild graph. Hints for the entry scripts
themselves were deliberately excluded: in an initial Chrome comparison they
competed with the stylesheet and delayed first paint. Dynamic chunks remain
lazy. The small dashboard and page helpers initialize before the large design
engine so layout restoration and navigation do not wait for its download.

The large local drawing readers (DXF/PDF/Studio) are requested only when selected.
The same 20 MiB preflight is performed before requesting the parser; the
existing importer export remains available. The generated parser and other
fingerprinted lazy chunks receive immutable cache headers.

The installable app intentionally still needs a connection to open. The service
worker caches just the offline HTML/icon, uses that icon when the network is
unavailable, cleans up only cache names beginning with its own
`laser-offline-` prefix, and leaves normal app code network-served.

## Real browser comparison

Base: main commit `034bc78` (2.2.1, 1,042 ready designs); candidate: same
data and geometry, source changes in this patch. The same built-output local
HTTP server serves gzip-compressed assets. Three independent cold Chromium
runs per variant at 390px, alternating order, simulated 150ms latency,
1.6Mbps download, 720kbps upload and 4× CPU throttling. These are small local
samples, not production network promises or physical-phone measurements.

| Median Chrome observation | Baseline | Candidate |
|---|---:|---:|
| Dashboard layout mode initialized | 6,165 ms | 1,133 ms |
| Search/gallery controls and cards mounted | 6,292 ms | 5,974 ms |
| First contentful paint | 752 ms | 676 ms |
| Earliest static shared chunk request | 5,050 ms | 202 ms |
| Script encoded bytes observed at gallery-ready | 694,961 | 688,120 |

The app's own minified JS file went from 1,714,563 to 1,695,740 bytes.
A separate native-touch test held app.js for three seconds: the saved workshop
layout restored, the gallery-mode switch accepted a touch, and engine startup
preserved the newly chosen mode. A synthetic closed-rectangle DXF upload
triggered the new lazy importer and a valid SVG preview, after demonstrating
that the importer was not requested on initial load.

For the service-worker check, seed a prior owned cache and an unrelated cache
before installation, activate, go offline, reload, and go back online.
Previously the unrelated cache disappeared and the offline screen's icon did
not load. Both are fixed; old owned caches are removed, and the online app
reopens. No private designs or full app bundles are added to CacheStorage.

## Reproduce

Use a local Chromium executable and Python Playwright; no external service,
machine connection or deployment is needed.

```sh
sh build.sh
CHROMIUM_PATH=/path/to/chromium python test/production-startup-browser.py
# Optional: separately build the unchanged baseline and compare.
CHROMIUM_PATH=/path/to/chromium python test/production-startup-browser.py \
  --baseline /path/to/old/dist --runs 3
npm run test:dashboard
npm run test:import
npm run test:preview
npm run test:deployment
```

The test launches and tears down its own local gzip-serving HTTP origins. It
tests a production build, not the unbundled source server. The measurements
include download and JavaScript startup, but don't wait for every lazy thumbnail.
