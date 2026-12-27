# Editable local project backups, v1

## Use

1. Customize a supported design and wait for its preview.
2. Under **More downloads**, choose **Download editable project (.json)**.
3. Keep the downloaded `.laser-project.json` file yourself.
4. Use **Open editable project** under the dashboard's Tools to reopen the file
   in Laser SVG Maker (on a phone, first expand Tools).

This file is a small editable-settings document, not an SVG, ZIP sheet archive
or machine program. The app regenerates the design when opened. My designs
remains session-only, and the backup is made only on the user's explicit local
browser download; it does not send a file to Telegram or any other service.
Opening a valid backup replaces the active design's supported settings. It
does not change the recipient's machine type, speed, power, job notes or cost
preferences. Check material fit and the machine settings before cutting.

## v1 scope and validation

Supported:

- Text and built-in shapes in engrave, cut-out, stencil, score and layered modes.
- Parametric ornaments, mandalas, 3D trees, tissue boxes, jewelry boxes, photo
  frames without merged pictures, general boxes, and the current Workshop
  project kinds. Measured drawer-divider width, depth, height, rows and columns
  are explicitly included; those fields do not change other Workshop files.
- Declarative bed size, material thickness, slot and kerf, normal copies (up
  to 100), and one-piece joining.

Not supported: image/AI sources, merge pictures, imported or free-library
shapes, manually altered parts, split/placed arrangements, photo engrave, other
project families, or any design beyond this format's field and size limits.
The UI refuses these rather than exporting incomplete settings. SVG or ZIP
remains available for their geometry. The editable file contains only the
chosen family's v1 setting fields (including alternate-style settings within
that family) and the words in the design. It can contain personal names if the
design itself does; do not share such a file unintentionally.

The schema has an explicit format/version, exact field sets, known project
types and select/font values, boolean and bounded numeric values, string and
file-size limits (128 KiB), no embedded markup or arbitrary fields, and no
credentials, images, URL inputs or laser commands. Text designs are limited
to 12 lines, 160 characters per line and 500 characters total. Validation does
not mutate the current document, and verified assignment precedes the normal
preview rebuild. Earlier manual part edits in this session are not silently
applied when opening an unmodified parametric backup.

## Reproduce

```sh
node test/editable-project.mjs
CHROMIUM_PATH=/path/to/chromium python test/editable-project-browser.py
```

The optional browser test uses actual local native downloads, file selection,
and SVG regeneration at 1440px and mobile 390/320px. It compares ordinary
SVG sheet bytes after reopening backups in a different browser context;
checks multilingual text, measured material fit, conditional Workshop fields,
malformed/oversized/unknown/private settings without prior-preview mutation,
manual editing limits, and Arabic picker/menu localization. It neither
connects to a laser nor calls AI or other remote services.

An existing export UI detail is deliberately accounted for in this test:
typing in a name field, waiting for the preview without leaving the field,
then clicking an export can trigger a native blur/change and a fresh revision
before the click fires. The test finalizes the edit and waits for the current
preview before exporting. Do not weaken stale-revision checks to work around
this behavior.
