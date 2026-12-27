# LASERCUTSVG — Laser SVG Maker V2

**Live site:** [LASERCUTSVG at Saleem Studio](https://lasercutsvg.saleemstudio.workers.dev/)

Original Laser SVG Maker by Dr. Saleem Andraws. This development copy is configured for a separate Cloudflare Worker and does not deploy to the original domain.

See [V2 release and deployment](DEPLOYMENT.md) for the new features, testing and free-hosting setup.

**Studio collection 2.2:** 1,042 editable designs, including 147 new original projects for makers, business, home, faith, cultural gifts, schools, celebrations, geometric decor and wall/desk displays. Includes new modular pegboards, interchangeable label holders, and cable comb/soft-tie tag kits for loose low-voltage data leads. Download a single ZIP containing the separate SVG sheets and assembly/cut notes. [Project bundles](docs/PROJECT-BUNDLES.md) · [Export compatibility](docs/EXPORT-COMPATIBILITY.md) · [Importing drawings and pictures](docs/IMPORT-ROBUSTNESS.md).

Turn a picture, a typed name (Sureth/Syriac, Arabic, Kurdish, English) or a short idea into an SVG that a laser cutter can use straight away.

## Studio 2.5 highlights

The ready-design gallery now offers **1,202 editable templates**, plus the separate free-shape collection. The final release adds 39 original templates for home, business, education, gifts, games, stencils and handcrafts, including eight independently drawn flowing motifs and an adjustable hand-weaving kit with coordinated frame, shuttle and comb. Use gentle tension with soft yarn, smooth yarn-contact edges, and test a scrap; these are digital designs, not strength-tested products.

See the [final preparation notes](docs/STUDIO-FINAL-DESIGNS.md). Supported editable Workshop designs include the new weaving kit. Focused text and number edits no longer trigger a duplicate preview rebuild on download, and the PDF vector reader supports bounded standard ASCII85 and Flate filter chains. Every original template includes a rendered thumbnail and metadata. No physical fabrication or particular machine performance is guaranteed.

## Finding a design by material sheets

Gallery cards now show the estimated sheet count at preset settings. Filter for one or multiple sheets, cut-only, engraving-only, engraving or scoring. These are reference estimates, not a guarantee that a design fits your own stock or bed; adjust the project dimensions and inspect the actual layout before cutting.

## Studio 2.4 highlights

The ready-design gallery now contains **1,163 editable templates** and the separate free-shape library. This release includes 56 new original projects for celebrations, education, crafts and home organization, 10 independently drawn heritage-inspired geometric motifs, and a measured drawer grid with adjustable width, depth, height, rows and columns. The drawer supplies its own bottom and walls; it is meant for lightweight dry items only. See [preparation notes](docs/STUDIO-LATE-DESIGNS.md) for material and fit reminders.

Printable vector PDF layouts are available for the current sheet or all separate sheets. The app also clears only known legacy app storage keys, preserving unrelated browser data. Supported self-contained text and project designs can be downloaded as editable JSON and reopened in another session, without uploading the file. Images, manual part changes and split arrangements are excluded; see [editable project scope](test/EDITABLE-PROJECT.md).

## Studio 2.3 highlights

The gallery includes **1,107 editable ready designs**, plus the separate free-shape collection. This release adds 65 original templates for heritage and family gifts, seasonal projects, retail and wedding displays, workshop stationery, and geometric decor. The adjustable tiered display kit generates 2–4 shelves, removable labels and optional branding, for light decorative goods only. The new geometric craft motif library contains 12 independently drawn shapes.

The gallery now validates and retries its size/operation manifest, keeps browsing available when details fail to load, and distinguishes cut-only from engraving/score projects. Every ready template has a metadata record and referenced thumbnail. Scalloped hanging ornaments now use a connected, overlapping neck; the original unholed geometry is unchanged. Selected cards have optional English material and fit notes (see [preparation notes](docs/STUDIO-MORNING-DESIGNS.md)); use actual measured material thickness and test scrap before fabrication.

Software validation verifies editable geometry and SVG/DXF/LightBurn files, not physical cuts, load capacity, material compatibility with a particular machine or actual imports in third-party software.

## Printable vector PDF layouts

Open More downloads → PDF layout for the current material sheet, or PDF all sheets for a single multi-page PDF with one actual-size page per separate sheet. Black filled vector areas, blue score lines and red cut lines use the same physical millimetre geometry as other vector exports. Print at 100% (actual size, no fit-to-page), check printer margins and verify a measured test. It is a printable layout, not a machine job; photo engraving and machine power/speed settings are intentionally excluded. Use SVG for those designs.

## What it makes
- **Engrave**: black filled areas to burn, with a red cut line around the piece.
- **Cut out**: the shape itself is cut (letters and parts joined if you raise "Join letters/parts").
- **Stencil**: holes cut out, with bridges added so middles of letters (O, A, ܘ …) stay in place.
- **Score line**: thin blue lines for light marking (line art).
- **Layered**: 2 to 6 sheets to glue in a stack (pictures by brightness; names as raised letters on a backing plate).
- **Photo engrave**: dithered picture at a chosen lines per mm, inside a cut frame.

### Picture tracing
- **How to trace**: dark areas (Otsu threshold), drawings with uneven light or shadows (local threshold), or the
  outlines of shapes (edge detection, good for score lines).
- **Remove the background**: flood-fills the plain colour around the picture to white. **Trim** cuts away empty edges.
- **Smooth curves**: outlines are fitted with Bézier curves and sharp corners are kept, so cuts run smoothly.

### Ready projects (Projects tab)
Exact vector parts, packed onto sheets that fit the bed, with assembly notes:
- **Ornaments**: circle, bauble, star, heart, bell, tree, egg, hexagon, snowflake; hanging loop; words engraved and a
  picture engraved or cut through; many copies at once.
- **3D Christmas tree**: two pieces that slide together at right-angled slots (slot width set under Material and fit).
- **Tissue box cover** and **jewelry box with lift-off lid and dividers**: finger joints for the chosen thickness,
  with kerf compensation so joints fit tight.
- **Name tags**: one per line of names, auto-sized, with a common second line and a small picture.
- **Name and date of birth**: name, date (three ways to write it), the star sign picked from the date with its
  drawing, and an extra line, on any ornament shape.
- **Photo frame**: 9 shapes (rectangle, rounded, oval, circle, heart, arch, scalloped, cloud, hexagon) for photos from
  9 × 13 to 20 × 25 cm. Four pieces: front with the window, a spacer (photo slides in from the top, or is trimmed for
  round shapes), a back and a stand whose tabs push into the back (and/or a keyhole to hang it). Words under the photo
  and pictures at the top, in the corners or all around, engraved or cut through.
- **3D illusion lamp**: an acrylic plate with lines that follow the picture's edge inwards (own method: distance from
  the edge, thin bands), so it glows like a 3D shape on a bought LED base. Plate shape, number of lines, a tab to fit
  the base's slot, and mirroring to engrave the back. The X20 Pro is a blue diode laser: it cannot cut or engrave
  clear acrylic properly. Use dark or coloured acrylic, cover clear acrylic first, or have it cut on a CO2 laser.
- **More options**: a star on top of the tree and words on both tree pieces; engraved or cut-out patterns on the
  back and sides of the tissue box; patterns on the jewelry box walls and an engraved border on its lid.

- **Heart keepsakes** (new, December 2026): six of our own heart gifts that slot into an engraved base: a heart family tree with name hearts (raised to glue on, or engraved) and a back heart with words, a round tree of life with curly roots (names raised, engraved or cut in open hearts), a heartbeat heart with "&", a couple under a tree of little hearts, a heart of doves round a couple, and couple stands in a heart, arch, circle or moon with names and a date. Ideas from shop photos Saleem sent; the drawings are made in code (core/keepsakes.js, test/keepsakes17.mjs). Each piece stays within the 400 mm bed.

### Ready designs (Projects tab > Ready designs)
About 110 ready designs in 13 sections, each with a short note on sizes and pieces and a picture of the finished
piece: Christmas ornaments, Christmas trees with names, tissue boxes, jewelry boxes, photo frames, name and date of
birth, star signs, Easter, New Year, school, Ramadan and Eid, 3D illusion lamps, and more occasions. Tapping one fills
in the project; then change the words, sizes and pictures. All drawings are the app's own (core/motifs2.js: 41 new
shapes for Christmas, Easter, New Year, school, Ramadan and the 12 star signs). The lamp section takes only the
general idea of illusion lamps; no outside artwork is used. Pictures in public/gallery are made by
`node test/gallery.mjs` (needs jsdom and resvg, see the top of that file).

### Finished look, instructions and copies
- **Finished look** (button above the preview): a picture of the piece as it will look once cut and put together, in wood, with engraving and the board's thickness. Boxes show in 3D, the tree shows its two pieces crossed, ornaments and tags hang on a ribbon. **Save picture** downloads it as a PNG with "© Doctor Saleem Andraws" in the corner.
- **How to cut and put it together**: numbered steps under the preview for every project and design; **Download the instructions** saves them as a text file.
- **Copy SVG** copies the file to the clipboard for LightBurn or Inkscape. **Save a copy** keeps the design (settings and picture) under **My designs** in this browser, to open and change later.
- Every SVG carries "Made with Laser SVG Maker, © Doctor Saleem Andraws" in its title and description.

### Pictures from Pinterest
Take a screenshot of the pin and press **Paste picture** (or Ctrl+V), or drag the picture from the Pinterest page into the picture box. Once online, a pin link (pinterest.com/pin/… or pin.it/…) also works: the server fetches only Pinterest addresses (`/api/fetch-image`). Pins belong to the people who made them.

### AI (once online)
- **Idea (AI)**: a few words become a black-and-white picture (flux-1-schnell), then traced.
- **Redraw with AI** (Picture tab): Gemma looks at the picture, describes it in one line, and flux redraws it as a
  clean silhouette, line art or stencil.
- **Ask AI for ideas** (Projects tab): Gemma suggests four projects for any occasion, as buttons that fill in a project.
All three run on Workers AI inside the free daily allowance; when it is used up, the app says so and resets next day.

File rules (same as the workshop's): units in mm, red `#ff0000` 0.1 mm stroke = cut, black fill = engrave,
blue `#0000ff` 0.1 mm stroke = score, groups `cut` / `engrave` / `score`. Warnings show when a piece is bigger
than the bed (default 300 × 300 mm), when parts are thinner than the wood bridge minimum (default 2 mm, shown orange),
or when the cut falls apart into several pieces. Optional hanging hole (vector circle on shaped borders, tab on free shapes).

## How it works
- All tracing runs in the browser (`public/core/*`, in a Web Worker): grey picture → threshold (Otsu) → clean-up
  (specks, holes, smoothing with distance transforms) → marching squares → simplified paths. Text is shaped with
  HarfBuzz (WASM) so Syriac and Arabic letters join correctly.
- Projects are built from exact geometry in `public/core/templates.js` (finger joints, tree, shapes, packing);
  engraved words and pictures are re-traced into clean outlines by `public/core/projects.js`.
- `src/worker.js` is a Cloudflare Worker that serves the page and `POST /api/idea`, `/api/redraw` and `/api/ideas`
  (Workers AI `flux-1-schnell` and `gemma-4-26b-a4b-it`, inside the free daily allowance).

## Run it on your computer
```
node serve.mjs          # page only, http://localhost:8787 (AI ideas off)
npm install && npx wrangler dev   # full app with AI (needs a Cloudflare login)
npm test                # traces the sample designs into test/out/
```

## Put it online (Cloudflare, free plan)
```
npm install
npx wrangler login
npx wrangler deploy                 # gives https://lasercutsvg.<your-subdomain>.workers.dev
npx wrangler secret put APP_KEY     # optional: access code for the AI buttons
```

The Worker name is `lasercutsvg` in `wrangler.jsonc`. It uses your own Cloudflare account’s workers.dev address. No original account ID, custom domain, KV namespace or Telegram cron is reused. See [DEPLOYMENT.md](DEPLOYMENT.md).

Easiest way without a computer setup: keep this folder in a GitHub repository, then in Cloudflare go to Workers & Pages > Create > Import a repository, pick it and press Deploy. Every later push deploys again.

### Google Drive (optional)
The Google Drive box under the preview saves a design (SVG files, finished picture, instructions) into a "Laser SVG
Maker" folder in your Drive, opens pictures or SVG files from Drive, and saves My SVG files there. It uses Google's own
sign-in window and asks only for the drive.file permission, so the app sees only the files it made and the ones you
pick. It works once the app is online and has a Google key. One-time setup, in your own Google account:
1. console.cloud.google.com > create a project (for example "Laser SVG Maker").
2. APIs & Services > Library: turn on "Google Drive API" and "Google Picker API".
3. OAuth consent screen: External, app name, your email; add the scope `.../auth/drive.file`; add your Gmail as a
   test user (or publish the app).
4. Credentials > Create credentials > OAuth client ID > Web application. Authorized JavaScript origin:
   your new workers.dev URL. Copy the client ID.
5. Credentials > Create credentials > API key. Restrict it to the Picker API and to the website
   your new workers.dev URL plus /*.
6. The project number is on the project's dashboard (Project info).
7. In Cloudflare: Workers & Pages > lasercutsvg > Settings > Variables and secrets, add `GOOGLE_CLIENT_ID`,
   `GOOGLE_API_KEY` and `GOOGLE_APP_ID` (the project number), then deploy again.
The keys stay in Cloudflare, never in this repository. Both are made for use in a browser and are locked to your site.

Fonts are under the SIL Open Font License or Apache 2.0 (see `public/fonts/LICENSE.txt` and `public/fonts/licenses/`); HarfBuzz under its own MIT-style license.

## Shapes: faith, places and your own SVG files

- **Ready shapes.** Next to every shape list there is "Pick by picture". It opens a window with four groups:
  - **Faith:** Church of the East cross, Assyrian cross with flared arms, budded cross, cross in a circle, eight-point cross, Latin cross, dove with olive branch, fish, chalice, open Bible, church, candle, Star of Bethlehem, mosque, crescent and star, Star of David, and the peacock (Yazidi).
  - **Places and landmarks:** Rabban Hormizd Monastery, Alqosh village, Lalish temple, Amedi on its mountain, Erbil Citadel, Al-Hadba minaret, Malwiya minaret, a ziggurat, a lamassu and the Ishtar Gate.
  - **Christmas, Easter, New Year, School, Ramadan and Eid, Star signs, Other celebrations:** the new occasion shapes and the ones that were there before.
  - **My SVG files:** your own files.
  All shapes were drawn for this app (core/shapes.js), so they are free to cut and sell.
- **My SVG files.** Add .svg files (or drop them on the window). Each one becomes a shape you can put on a name, an ornament, a tag or a box lid, or use on its own.
  - Filled parts stay filled. Lines with no fill, like red cut lines, become outlines with holes; "Lines as: thin lines" keeps them as lines instead.
  - Text inside a file is skipped: turn text into outlines (paths) first. Pictures inside a file are skipped too.
  - An .svg opened on the Picture tab is kept under My SVG files as well.
  - Files are kept in this browser on this device (localStorage). Use Download to keep a copy. A shared library across phone and computer would need the app online with cloud storage (for example Cloudflare R2 or KV).


## Maps (Kurdistan, Iraq and nearby countries)

- Project "Maps" and the Maps tile on the first screen: the Kurdistan Region (Duhok, Erbil, Sulaymaniyah, Halabja), each of the 19 governorates of Iraq, Iraq, and Turkey, Syria, Iran, Jordan, Kuwait, Saudi Arabia and Lebanon, alone or together.
- Styles: cut out (lines between governorates engraved), on a plaque (rounded, rectangle, circle, heart, shield; filled or outline), city pins and names, one place engraved dark (for example Duhok inside Iraq), filled with lines, dots, hearts or stars (engraved or cut through), filled with a name, two layers (map glued on a plaque), and a small ornament or keychain with a hang hole. A heart can mark one town (Alqosh, Zakho, Amedi, Akre, Duhok, Erbil, ...).
- Code: public/core/maps.js (drawing), public/core/mapdata.js (outlines, made once from the open data below, simplified). Tests: test/maps.mjs.

### Map data

- Iraq governorates: [geoBoundaries](https://www.geoboundaries.org) IRQ ADM1 (gbOpen, CC0 1.0). Halabja: geoBoundaries IRQ ADM2 district "Halabcha" (source Iraq Central Statistics Office and OCHA Iraq, CC BY 3.0 IGO), cut out of Sulaymaniyah because the governorate data has no Halabja yet. Citation: Runfola, D. et al. (2020) geoBoundaries: A global database of political administrative boundaries. PLoS ONE 15(4): e0231866.
- Countries: [Natural Earth](https://www.naturalearthdata.com) 1:50m admin 0 countries (public domain).
- The outlines are simplified for laser cutting. They are for decoration, not exact borders.

## Looks and photo styles (ideas from VectorWitch, own code)

- **Pick a look.** One tap sets the mode and settings: Clean engraving, Silhouette cut-out, Line drawing, Outline, Stencil, Layered 3D, Dotted photo, Halftone, Stipple, Engraving lines, Wavy lines, Cross-hatch, Jigsaw puzzle.
- **Sharp vector photo styles** (Photo engrave, "Dots / lines" list): halftone dots on a honeycomb grid, stipple dots, engraving lines that thicken in dark areas, wavy lines, and cross-hatch (blue score lines). Spacing slider 0.6 to 4 mm. These are real vector shapes, so they stay sharp at any size and LightBurn treats them like any engraving (core/tones.js).
- **Jigsaw puzzle.** Cuts the photo into rows × columns of pieces with knobs (Photo engrave, rectangle border).
- **Mandala / round coaster project.** A shape repeated in a ring around a centre shape, with dots, a small ring or a band at the edge; engraved or cut through; optional hanging hole.

## AI shapes and moving shapes (ideas from laserburn, own code)

- **Draw as shapes** (Idea (AI) tab): the free AI draws your idea straight as clean vector shapes, in one of six kinds: silhouette, logo mark, badge, scene, pattern or line art. The drawing is checked and cleaned (no scripts, pictures or text), becomes your design and is kept under My SVG files.
- **Change** it with a short note ("make the wings bigger"), or **Go back one change**.
- **Move or remove shapes**: drag a shape, nudge it with the arrow keys (Shift for bigger steps), delete it, undo. Works for AI drawings and for any file in My SVG files.
- AI parts work once the app runs online on Cloudflare.

## Your laser: Atomstack X20 Pro

- **Your laser** (step 2) sets the bed to 400 × 400 mm and fills in speed and power to start from for 3 mm plywood: engrave 6000 mm/min at 25 %, score 3000 mm/min at 12 %, cut 400 mm/min at 100 %, 1 pass, 10 engrave lines per mm. Test a small square on a scrap first and change them under "Laser speed and power".
- **LightBurn file** saves a .lbrn2 project with the layers already set: 00 black = Engrave (fill), 01 blue = Score (line), 02 red = Cut (line), in that order. The dotted (dithered) photo is not inside the LightBurn file, only its cut line; for that one use G-code, or open the SVG in LightBurn.
- **G-code** saves a GRBL file (M4 laser mode, S0 to S1000) for LaserGRBL or LightBurn. Engraving runs line by line in both directions, then score lines, then cuts, inner holes before outlines. "Start the job from": where the laser head stands (front-left corner of the job, G92) or the machine home corner.
- **Send to laser** sends the job over the USB cable from the browser (Web Serial, Chrome or Edge on a computer; it works once the app is online, not inside the preview). Connect reads the laser's settings ($30 full power, $130/$131 bed, $32 laser mode). Frame moves round the job with the laser off. Start, Pause, Go on and Stop (soft reset, laser off).

## More makers and laser tools (December 2026)

- First screen: a bar of buttons opens the ready designs by occasion (Christmas, events, boxes, tissue boxes, name tags and keychains, star signs, frames and lamps).
- New projects: boxes in 11 styles (sliding, hinged, lift-off lid, drawer, two drawers, book, 3 to 8 sides), bendy living-hinge boxes in 17 shapes or a letter, keychains (engraved, cut-out name, two layers, big initial), star signs drawn as their real stars, and 8 more tissue box styles with cut-out patterns.
- Fonts: 26 more free (OFL) fonts, picked by language: English, Arabic, Kurdish, Sureth, Turkish and French.
- Fonts (December 2026): 114 fonts in all. English 65, French 64, Turkish 50, Kurdish in Latin letters 51 (ç ê î ş û), Arabic 39, Kurdish in Arabic letters 22 (ڤ ڕ ێ ۆ ڵ ە), Sureth 10 (Estrangela, Eastern and Serto, each in black for cutting and regular for engraving). New ones come from Google Fonts (OFL or Apache), made static at one weight; each licence is in `public/fonts/licenses/`. Every font is checked for every letter of its languages (`test/fonts.mjs`). Fonts too thin to cut out say "thin: engrave". The Fonts button (and Aa beside each line) shows every font with your own words, by language, with search; a font file loads only when it is seen or picked (`test/fonts16.mjs`).
- Import: DXF and PDF drawings. Silhouette Studio (.studio3) is a closed format: the app opens it only when the file holds an SVG copy; otherwise it explains how to export DXF or PDF from Silhouette Studio and offers the file's preview picture for tracing.
- Tracing: HD quality with a detail slider.
- Laser: materials with starting speed and power, DXF export, G-code with the start point at any corner or the centre, holding tabs, dotted (perforated) lines with the laser truly off in the gaps, dynamic power (M4), a speed and power test card and a focus test.
- Tests: node test/boxes2.mjs, flex.mjs, laserjob.mjs, stars.mjs, tissue2.mjs, fonts.mjs, importers.mjs, hd.mjs; JSDOM=... node test/smoke2.mjs.

## Gears and bendy panels

- Project "Gears and bendy panels" (core/mech.js): involute spur gears (teeth, module, 20° pressure angle, 0.1 mm play, round or D-shaft hole, spokes / round holes / solid, a name on the face), a second meshing gear with a plate whose axle holes sit exactly m (z1 + z2) / 2 apart, gear wall decor or a gear clock (3 to 5 meshing gears on a back plate that follows them, hour marks and an 8 mm hole for a quartz movement), and living-hinge panels in 6 patterns (straight, wavy, diamonds, honeycomb, oval slots, crosses) over a band or the whole panel.
- Our own code from the textbook maths. Ideas only came from public GitHub gear and hinge makers (for example etk66296/svgGears, Gernreich/living-hinge, skeptomai/living-hinge-generator); no code was copied.
- Test: node test/mech.mjs (tooth counts, simple outlines, a pair turning a whole tooth without overlapping, decor chains, hinge cuts inside the panel).

## QR codes

- Projects > "QR code": a code phones can scan, holding a link or any text, a WhatsApp chat, a phone number, a Wi-Fi name and password, an email or a text message.
- Pieces: the code alone (to engrave on your own piece), a square plate, a hanging tag, a keychain, a table sign that stands in a slotted base, a business card (85.6 × 54 mm) and a round coaster, with words above and below in any language.
- Four strength levels (L, M, Q, H), square modules or round dots, a border of 1 to 4 squares, and an inverted code for dark acrylic or slate.
- The QR encoder (public/core/qrcode.js) is our own code, written from the QR standard (byte mode, versions 1 to 20). The idea comes from the QR tools in LightBurn and xTool. test/qr.mjs reads every code back with the jsQR decoder.

## Popular projects under the preview

Picture cards of ready designs with filter chips (New, Love and weddings, Family, Christmas, Faith, Home and gifts, Kids and parties), an idea taken from atomm's project listing. Tap a card and the design opens ready to change.

## Free files inside the app

- Free designs > "Free files inside this app": 794 ready shapes in 18 groups (animals, birds, sea, plants, trees, faith, love, winter, home, food, sport, music, kids, travel, sky, medical, ornaments, tools), with search in English, Arabic and French. "Use" makes the shape the whole design (it is then kept under "Free files you used"); "⬇ SVG" downloads it 100 mm wide.
- Every shape was checked to import as closed, filled shapes (tools/free-check.mjs draws contact sheets).
- Inside every section (December 2026): "Pick by picture" beside every shape and picture list opens a **★ Free files** tab with all of them, by group and with search, so a free shape goes straight on an ornament, a tissue box, a frame, a tag, a lid, a night light, a dream catcher, a Christmas ornament or a desk stand. The picture lists of single makes (night light, dream catcher, Alqosh ornament, office stands) take any shape now, also from My SVG files.
- In the Free designs window, **Add** puts the shape on what is open (the project's picture list, or beside the words of the name design) and **On its own** makes it the whole design.
- On the start screen, a **★ Free shapes** category holds all of them, the matching categories (Christmas, Faith, Love, Events, Name tags, Star signs, Logos) show their free shapes after the ready designs, and the search finds them. `free/meta.json` holds only the counts (`node test/freemeta.mjs` makes it again); the pack itself loads only when free shapes are shown.
- Fonts in every section: the date, star sign and extra line of "Name and date of birth", the name and sign of "Star signs" and the second line of name tags have their own font lists now, and follow the language typed. `test/fontsweep37.mjs` switches every font list of every project and names any that does not change the drawing.
- Test: JSDOM=... node test/freein37.mjs.
- Sources, all allow sharing again (full credit in public/free/CREDITS.txt):
  - Game Icons, game-icons.net, by Lorc, Delapouite and other artists, CC BY 3.0 (credit needed when sharing the files).
  - Health Icons by Resolve to Save Lives, healthicons.org, public domain (CC0).
  - Font Awesome Free 6 solid icons, fontawesome.com, CC BY 4.0 (credit needed; no brand logos).
  - Fluent Emoji High Contrast by Microsoft, MIT (licence notice kept in CREDITS.txt).
- Sites whose files are free to use but not to share again (InfySVG, Openclipart search, SVG Repo, Thingiverse, Printables, Instructables, 3axis, FreeSVG, Atomm, DXF Downloads, Ameede, Master Bundles, Vectorsfile, FreeVector, DXF for CNC, Free DXF) stay as links in the same window.
- Test: JSDOM=... node test/free15.mjs.
