# Surgical repair — scalloped hanging tab
Studio 2.3 includes this scoped fix to the scalloped ornament geometry. It changes only the hanging-tab join when the hanging option is enabled; non-hanging outlines and other shapes are unchanged.

## Reproduced pre-existing fault
Scalloped outline has 18 lobes spaced 20 degrees from phase zero. Its top
midpoint 270 degrees lies between two lobes; the normal 5-mm radius hanging
tab can span over a gap at smaller sizes, leaving a second unwanted interior
cut, or be wholly separate at larger sizes.
A baseline sweep using the existing cleanPaths engine reproduced the issue. Sample W80/100: no extra cut; W110–150: unwanted
closed gap grows from 0.386 to 6.033 mm²; W160/175/200/220/250/280: two
separate positive-area outlines, so the hanging tab would detach entirely.
Affected gallery defaults: nx2-newroz-sun (110 mm), wb3-ramadan-engraved
(115 mm), wp3-orn-round-crescent (115 mm). The five other default W80
scalloped hanging presets have identical before/after cut paths.

## Fix
Compute optional rounded 6-mm neck from tab center into central disc in
moreOrnament only for 'scalloped'. Append the neck to the existing union
only when the hanging-hole checkbox is on. Re-use existing holeFor() for
ornament, birth and star-sign cases. The original scalloped silhouette
(without hanging hole) and all other shapes stay identical; baseline raw
input comparison across all 251 widths × 14 shapes (3514 cases) confirmed.

## Verification
- Every integer width 30–280, hole enabled and disabled, full and fast
  tracing: 251 sizes / 1004 cases, all one connected outer contour;
  exactly one enclosed hanging hole if requested, none otherwise.
- Full-quality minimum measured hole rim 2.596 mm, neck chord 5.724 mm;
  quick-preview minima 2.462 mm rim, 5.600 mm neck (sampling tolerance).
  These minima reflect numerical contour measurements, not physical
  material strength guarantees. Default 6-mm neck and nominal 3-mm hole rim.
- Actual app: all 8 existing scalloped hanging gallery presets and 6
  boundary fixtures for ornament W30/W250, birth W40/W280, stars W50/W280
  passed actual SVG, DXF, LightBurn export (42 files total), with no browser
  errors or severe warnings. Each max-size SVG has exactly 2 contours
  (one outer plus one enclosed hole), each no-hole min-size exactly one.
  These six boundary fixtures are not gallery entries.
- Before/after actual cut contours for affected 3 gallery IDs show the
  second cut removed; exact physical bounds unchanged, intended decorative
  cut contours unchanged.
- Only the affected three default gallery thumbnails/meta are included.
  Other default designs have identical cut commands; no need to replace.

Repeat the exhaustive numerical sweep with `node test/scallop-hang.mjs`. The actual editor can be re-audited with `AUDIT_IDS=nx2-newroz-sun,wb3-ramadan-engraved,wp3-orn-round-crescent node test/studio-collection-exports.mjs --render /tmp/scallop-audit`.

This validates geometry and file structure only. No hardware or
third-party laser software was used, and no physical material was tested.
