# First download after a focused native edit

A text or number input emits `input` as the person edits and another
`change` when it loses focus. Previously both events requested a fresh
preview. If the design was already rendered while the input still held
focus, pressing a download blurred it: the redundant change disabled the
button between pointer-down and click, so the first click did not download.

The fix records the exact value and input revision for trusted native
deferred-change fields. A corresponding trusted change with that same
value and revision is consumed once, without another rebuild. Other
revisions, changed values, synthetic changes, select/checkbox/range events
and per-field handlers still run normally. The export's full-quality and
stale-revision checks are unchanged. A pending genuine edit still disables
exports until it is rendered.

## Verified in real local Chromium (baseline 796f083)

At 1440px, after the preview had settled but the input remained focused:

| Native interaction | Before | After |
|---|---|---|
| Name → Download SVG | Second click | First click |
| Name → Download ZIP | Second click | First click |
| Name → PDF layout | Second click | First click |
| Name → Download editable JSON | Second click | First click |
| Width number → Download SVG | Second click | First click |

All five baseline interactions emitted trusted change and made the preview
busy again; all five candidate interactions still emitted trusted change
but did not make it busy. The files were valid SVG, ZIP, PDF and editable
JSON (tested the actual local downloads).

Also checked a focused Workshop names textarea, a native touch download at
390px, keyboard Tab, ordinary undo of a numeric setting, genuine input
disabling the previous export, synthetic change without an input, and
dependent Workshop select controls.

## Reproduce

```sh
CHROMIUM_PATH=/path/to/chromium python test/native-export-focus-browser.py
CHROMIUM_PATH=/path/to/chromium python test/native-export-focus-browser.py \
  --baseline --repo /path/to/old/checkout
npm run test:preview
npm run test:bundle
npm run test:pdf
npm run test:editable
```

The browser test starts and stops its own local server. It simulates real
browser downloads and does not connect to a laser or remote service.
