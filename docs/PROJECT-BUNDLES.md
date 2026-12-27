# Project ZIP bundles

Use **Download ZIP** next to **Download SVG** after the design preview finishes. The single archive contains every separate SVG sheet, the assembly instructions (when available), readable cut notes and a JSON manifest with the physical sheet dimensions, part labels, geometry operations, notes and warnings.

The SVG entries use the same data as the existing individual downloads. Combined layouts, LightBurn files, DXF files and machine-control G-code are not included. The ZIP is not a program ready to run on the laser. Import the SVGs separately and verify the material, units, bed area and enabled operations in your machine software. The normal individual and combined download controls are unchanged.

The ZIP writer is loaded only when requested and uses standard uncompressed ZIP32 (STORE), with UTF-8 basenames and CRC-32 checksums. It does not add a dependency, upload artwork or change machine settings. There is a 256 MiB ZIP limit to bound browser memory usage; for larger designs, download the sheets individually.

Run `node test/project-bundle.mjs` to exercise the actual application entry point and native browser download path (with JSDOM). The regression validates ZIP directory records, UTF-8 filenames, CRCs, byte-identical SVG and instruction files for single- and multi-sheet designs, stale-preview blocking and translations.
