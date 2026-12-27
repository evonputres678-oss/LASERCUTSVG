// Text shaping with HarfBuzz (correct joining for Syriac / Sureth, Arabic and Kurdish) -> SVG paths in mm.
import { parsePath, transformCmds, cmdsToD, flatten, ringsBBox, moveD } from './geom.js';
export { moveD };

export const LANGS = { en: 'English', ar: 'Arabic', ku: 'Kurdish', kmr: 'Kurdish (Latin letters)', syr: 'Sureth (Syriac)', tr: 'Turkish', fr: 'French' };
// langs = languages the font was checked for (every letter shapes, no missing glyph). vars = weight used for variable fonts.
export const FONTS = {
  syriac:   { file: 'SyriacE-Bold.ttf',  label: 'Sureth (East Syriac)', script: 'Syrc', langs: ['syr'] },
  syrE:     { file: 'NotoSansSyriacEastern-VF.ttf', label: 'Sureth Noto Eastern (bold)', script: 'Syrc', langs: ['syr'], vars: { wght: 800 } },
  syrW:     { file: 'NotoSansSyriacWestern-VF.ttf', label: 'Sureth Serto (Western, bold)', script: 'Syrc', langs: ['syr'], vars: { wght: 800 } },
  syrEstr:  { file: 'NotoSansSyriac-VF.ttf', label: 'Sureth Estrangela (bold)', script: 'Syrc', langs: ['syr'], vars: { wght: 800 } },
  syrEstrB: { file: 'NotoSansSyriac-VF.ttf', label: 'Sureth Estrangela (black, best for cutting)', script: 'Syrc', langs: ['syr'], vars: { wght: 900 } },
  syrEstrR: { file: 'NotoSansSyriac-VF.ttf', label: 'Sureth Estrangela (regular, engrave)', script: 'Syrc', langs: ['syr'], vars: { wght: 500 } },
  syrEB:    { file: 'NotoSansSyriacEastern-VF.ttf', label: 'Sureth Noto Eastern (black)', script: 'Syrc', langs: ['syr'], vars: { wght: 900 } },
  syrER:    { file: 'NotoSansSyriacEastern-VF.ttf', label: 'Sureth Noto Eastern (regular, engrave)', script: 'Syrc', langs: ['syr'], vars: { wght: 500 } },
  syrWB:    { file: 'NotoSansSyriacWestern-VF.ttf', label: 'Sureth Serto (black)', script: 'Syrc', langs: ['syr'], vars: { wght: 900 } },
  syrWR:    { file: 'NotoSansSyriacWestern-VF.ttf', label: 'Sureth Serto (regular, engrave)', script: 'Syrc', langs: ['syr'], vars: { wght: 500 } },
  amiri:    { file: 'Amiri-Bold.ttf',    label: 'Arabic Amiri (classic)', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'] },
  naskh:    { file: 'Naskh-Bold.ttf',    label: 'Arabic / Kurdish Naskh', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'] },
  kufi:     { file: 'Kufi-Bold.ttf',     label: 'Arabic / Kurdish Kufi (bold)', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'] },
  vazir:    { file: 'Vazirmatn-VF.ttf',  label: 'Arabic / Kurdish Vazirmatn (modern bold)', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'], vars: { wght: 800 } },
  reemkufi: { file: 'ReemKufi-VF.ttf',   label: 'Arabic / Kurdish Reem Kufi', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'], vars: { wght: 700 } },
  harmattan:{ file: 'Harmattan-Bold.ttf', label: 'Arabic / Kurdish Harmattan', script: 'Arab', langs: ['ar', 'ku', 'en', 'fr'] },
  lateef:   { file: 'Lateef-Bold.ttf',   label: 'Arabic / Kurdish Lateef', script: 'Arab', langs: ['ar', 'ku', 'en', 'fr'] },
  scheher:  { file: 'ScheherazadeNew-Bold.ttf', label: 'Arabic / Kurdish Scheherazade', script: 'Arab', langs: ['ar', 'ku', 'en', 'fr'] },
  ruqaa:    { file: 'ArefRuqaa-Bold.ttf', label: 'Arabic / Kurdish Ruqaa (handwriting)', script: 'Arab', langs: ['ar', 'ku', 'en', 'fr'] },
  mirza:    { file: 'Mirza-Bold.ttf',    label: 'Arabic / Kurdish Mirza', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'] },
  jomhuria: { file: 'Jomhuria-Regular.ttf', label: 'Arabic / Kurdish Jomhuria (display)', script: 'Arab', langs: ['ar', 'ku', 'en', 'tr', 'fr'] },
  cairo:    { file: 'Cairo-VF.ttf',      label: 'Arabic Cairo (modern bold)', script: 'Arab', langs: ['ar', 'en', 'tr', 'fr'], vars: { wght: 800 } },
  lalezar:  { file: 'Lalezar-Regular.ttf', label: 'Arabic Lalezar (heavy)', script: 'Arab', langs: ['ar', 'en', 'tr', 'fr'] },
  rakkas:   { file: 'Rakkas-Regular.ttf', label: 'Arabic Rakkas (display)', script: 'Arab', langs: ['ar', 'en', 'tr', 'fr'] },
  alfa:     { file: 'AlfaSlabOne.ttf',   label: 'English slab (very bold)', script: 'Latn', langs: ['en', 'fr'] },
  lobster:  { file: 'Lobster.ttf',       label: 'English script (joined)', script: 'Latn', langs: ['en', 'fr'] },
  pacifico: { file: 'Pacifico.ttf',      label: 'English brush script', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  fredoka:  { file: 'Fredoka.ttf',       label: 'English rounded (kids)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  cinzel:   { file: 'Cinzel-Bold.ttf',   label: 'English classic capitals', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  berkshire:{ file: 'BerkshireSwash.ttf',label: 'English swash', script: 'Latn', langs: ['en', 'fr'] },
  poppins:  { file: 'Poppins-Bold.ttf',  label: 'Latin Poppins (clean bold)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  montserrat:{ file: 'Montserrat-VF.ttf', label: 'Latin Montserrat (extra bold)', script: 'Latn', langs: ['en', 'tr', 'fr'], vars: { wght: 800 } },
  bebas:    { file: 'BebasNeue-Regular.ttf', label: 'Latin Bebas (tall capitals)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  anton:    { file: 'Anton-Regular.ttf', label: 'Latin Anton (condensed heavy)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  archivo:  { file: 'ArchivoBlack-Regular.ttf', label: 'Latin Archivo Black', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  playfair: { file: 'PlayfairDisplay-VF.ttf', label: 'Latin Playfair (elegant serif)', script: 'Latn', langs: ['en', 'tr', 'fr'], vars: { wght: 800 } },
  righteous:{ file: 'Righteous-Regular.ttf', label: 'Latin Righteous (rounded retro)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  bungee:   { file: 'Bungee-Regular.ttf', label: 'Latin Bungee (blocky signs)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  amatic:   { file: 'AmaticSC-Bold.ttf', label: 'Latin Amatic (hand drawn)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  greatvibes:{ file: 'GreatVibes-Regular.ttf', label: 'Latin Great Vibes (wedding script)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  dancing:  { file: 'DancingScript-VF.ttf', label: 'Latin Dancing Script (joined)', script: 'Latn', langs: ['en', 'tr', 'fr'], vars: { wght: 700 } },
  sacramento:{ file: 'Sacramento-Regular.ttf', label: 'Latin Sacramento (thin script, engrave)', script: 'Latn', langs: ['en', 'tr', 'fr'] },
  // more open fonts (December 2026): Google Fonts files, made static at the weight shown; licences in fonts/licenses
  tajawal: { file: 'Tajawal-ExtraBold.ttf', label: "Arabic Tajawal (modern bold)", script: 'Arab', langs: ["ar"] },
  almarai: { file: 'Almarai-ExtraBold.ttf', label: "Arabic Almarai (clean bold)", script: 'Arab', langs: ["ar"] },
  messiri: { file: 'ElMessiri-700.ttf', label: "Arabic El Messiri (elegant)", script: 'Arab', langs: ["ar"] },
  changa: { file: 'Changa-800.ttf', label: "Arabic Changa (square bold)", script: 'Arab', langs: ["ar"] },
  markazi: { file: 'MarkaziText-700.ttf', label: "Arabic Markazi (book serif)", script: 'Arab', langs: ["ar"] },
  notokufi: { file: 'NotoKufiArabic-800.ttf', label: "Arabic / Kurdish Noto Kufi (bold)", script: 'Arab', langs: ["ar", "ku"] },
  notonaskh: { file: 'NotoNaskhArabic-700.ttf', label: "Arabic / Kurdish Noto Naskh (bold)", script: 'Arab', langs: ["ar", "ku"] },
  notosansar: { file: 'NotoSansArabic-800.ttf', label: "Arabic / Kurdish Noto Sans (extra bold)", script: 'Arab', langs: ["ar", "ku"] },
  readex: { file: 'ReadexPro-700.ttf', label: "Arabic Readex Pro (rounded)", script: 'Arab', langs: ["ar"] },
  plexar: { file: 'IBMPlexSansArabic-Bold.ttf', label: "Arabic / Kurdish IBM Plex Sans (bold)", script: 'Arab', langs: ["ar", "ku"] },
  alexandria: { file: 'Alexandria-800.ttf', label: "Arabic Alexandria (geometric)", script: 'Arab', langs: ["ar"] },
  marhey: { file: 'Marhey-700.ttf', label: "Arabic / Kurdish Marhey (playful)", script: 'Arab', langs: ["ar", "ku"] },
  lemonada: { file: 'Lemonada-700.ttf', label: "Arabic Lemonada (soft rounded)", script: 'Arab', langs: ["ar"] },
  mada: { file: 'Mada-900.ttf', label: "Arabic / Kurdish Mada (black)", script: 'Arab', langs: ["ar", "ku"] },
  kufam: { file: 'Kufam-800.ttf', label: "Arabic / Kurdish Kufam (wide Kufi)", script: 'Arab', langs: ["ar", "ku"] },
  gulzar: { file: 'Gulzar-Regular.ttf', label: "Arabic Gulzar (Nastaliq)", script: 'Arab', langs: ["ar"] },
  rubikar: { file: 'Rubik-800.ttf', label: "Arabic Rubik (rounded bold)", script: 'Arab', langs: ["ar"] },
  zain: { file: 'Zain-ExtraBold.ttf', label: "Arabic / Kurdish Zain (modern)", script: 'Arab', langs: ["ar", "ku"] },
  blaka: { file: 'Blaka-Regular.ttf', label: "Arabic Blaka (gothic display)", script: 'Arab', langs: ["ar"] },
  katibeh: { file: 'Katibeh-Regular.ttf', label: "Arabic / Kurdish Katibeh (calligraphy display)", script: 'Arab', langs: ["ar", "ku"] },
  baloobh: { file: 'BalooBhaijaan2-800.ttf', label: "Arabic Baloo Bhaijaan (bubbly)", script: 'Arab', langs: ["ar"] },
  qahiri: { file: 'Qahiri-Regular.ttf', label: "Arabic Qahiri (Kufi calligraphy)", script: 'Arab', langs: ["ar"] },
  reemfun: { file: 'ReemKufiFun-700.ttf', label: "Arabic / Kurdish Reem Kufi Fun", script: 'Arab', langs: ["ar", "ku"] },
  playpenar: { file: 'PlaypenSansArabic-700.ttf', label: "Arabic / Kurdish Playpen (handwriting)", script: 'Arab', langs: ["ar", "ku"] },
  ruwudu: { file: 'Ruwudu-Bold.ttf', label: "Arabic Ruwudu (Maghrebi style)", script: 'Arab', langs: ["ar"] },
  oswald: { file: 'Oswald-700.ttf', label: "Latin Oswald (tall bold)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  robotoslab: { file: 'RobotoSlab-800.ttf', label: "Latin Roboto Slab (bold)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  lilita: { file: 'LilitaOne-Regular.ttf', label: "Latin Lilita One (round display)", script: 'Latn', langs: ["en", "fr"] },
  luckiest: { file: 'LuckiestGuy-Regular.ttf', label: "Latin Luckiest Guy (cartoon)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  bangers: { file: 'Bangers-Regular.ttf', label: "Latin Bangers (comic)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  marker: { file: 'PermanentMarker-Regular.ttf', label: "Latin Permanent Marker", script: 'Latn', langs: ["en", "fr"] },
  abril: { file: 'AbrilFatface-Regular.ttf', label: "Latin Abril Fatface (heavy serif)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  ultra: { file: 'Ultra-Regular.ttf', label: "Latin Ultra (slab black)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  rye: { file: 'Rye-Regular.ttf', label: "Latin Rye (western)", script: 'Latn', langs: ["en", "fr"] },
  cinzeldeco: { file: 'CinzelDecorative-Black.ttf', label: "Latin Cinzel Decorative", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  lora: { file: 'Lora-700.ttf', label: "Latin Lora (serif)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  raleway: { file: 'Raleway-800.ttf', label: "Latin Raleway (extra bold)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  nunito: { file: 'Nunito-900.ttf', label: "Latin Nunito (rounded black)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  baloo: { file: 'Baloo2-800.ttf', label: "Latin Baloo (bubbly)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  comfortaa: { file: 'Comfortaa-700.ttf', label: "Latin Comfortaa (rounded)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  quicksand: { file: 'Quicksand-700.ttf', label: "Latin Quicksand (rounded)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  josefin: { file: 'JosefinSans-700.ttf', label: "Latin Josefin Sans (bold)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  bevan: { file: 'Bevan-Regular.ttf', label: "Latin Bevan (slab)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  carter: { file: 'CarterOne.ttf', label: "Latin Carter One", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  titan: { file: 'TitanOne-Regular.ttf', label: "Latin Titan One (chunky)", script: 'Latn', langs: ["en", "fr", "kmr"] },
  orbitron: { file: 'Orbitron-800.ttf', label: "Latin Orbitron (space age)", script: 'Latn', langs: ["en", "fr"] },
  audiowide: { file: 'Audiowide-Regular.ttf', label: "Latin Audiowide (tech)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  sigmar: { file: 'SigmarOne-Regular.ttf', label: "Latin Sigmar One (heavy)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  shrikhand: { file: 'Shrikhand-Regular.ttf', label: "Latin Shrikhand (bold italic)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  chewy: { file: 'Chewy-Regular.ttf', label: "Latin Chewy (kids)", script: 'Latn', langs: ["en", "fr"] },
  allura: { file: 'Allura-Regular.ttf', label: "Latin Allura (wedding script, thin: engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  parisienne: { file: 'Parisienne-Regular.ttf', label: "Latin Parisienne (script, thin: engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  alexbrush: { file: 'AlexBrush-Regular.ttf', label: "Latin Alex Brush (script, thin: engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  pinyon: { file: 'PinyonScript-Regular.ttf', label: "Latin Pinyon Script (fine script, thin: engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  satisfy: { file: 'Satisfy-Regular.ttf', label: "Latin Satisfy (joined, thin: engrave)", script: 'Latn', langs: ["en", "fr"] },
  kaushan: { file: 'KaushanScript-Regular.ttf', label: "Latin Kaushan (brush)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  courgette: { file: 'Courgette-Regular.ttf', label: "Latin Courgette (joined)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  cookie: { file: 'Cookie-Regular.ttf', label: "Latin Cookie (script, thin: engrave)", script: 'Latn', langs: ["en", "fr"] },
  yellowtail: { file: 'Yellowtail-Regular.ttf', label: "Latin Yellowtail (retro script)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  rochester: { file: 'Rochester-Regular.ttf', label: "Latin Rochester (script, thin: engrave)", script: 'Latn', langs: ["en", "fr"] },
  italianno: { file: 'Italianno-Regular.ttf', label: "Latin Italianno (fine script, thin: engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  stardos: { file: 'StardosStencil-Bold.ttf', label: "Latin Stardos Stencil", script: 'Latn', langs: ["en", "fr"] },
  allerta: { file: 'AllertaStencil-Regular.ttf', label: "Latin Allerta Stencil", script: 'Latn', langs: ["en"] },
  bigstencil: { file: 'BigShouldersStencil-800.ttf', label: "Latin Big Shoulders Stencil", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  sairast: { file: 'SairaStencilOne-Regular.ttf', label: "Latin Saira Stencil", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  blackops: { file: 'BlackOpsOne-Regular.ttf', label: "Latin Black Ops One (army stencil)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  russo: { file: 'RussoOne-Regular.ttf', label: "Latin Russo One", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  passion: { file: 'PassionOne-Bold.ttf', label: "Latin Passion One (bold)", script: 'Latn', langs: ["en", "fr"] },
  bowlby: { file: 'BowlbyOneSC-Regular.ttf', label: "Latin Bowlby One (heavy capitals)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  fjalla: { file: 'FjallaOne-Regular.ttf', label: "Latin Fjalla One (condensed)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  kalam: { file: 'Kalam-Bold.ttf', label: "Latin Kalam (handwriting)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  caveat: { file: 'Caveat-700.ttf', label: "Latin Caveat (handwriting)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"] },
  // more open fonts (December 21): stencil, wide, display and engraving fonts; use = what each is best for
  sirin: { file: 'SirinStencil-Regular.ttf', label: "Latin Sirin Stencil (elegant stencil)", script: 'Latn', langs: ["en", "fr"], use: ["stencil", "cut"] },
  wallpoet: { file: 'Wallpoet-Regular.ttf', label: "Latin Wallpoet (stencil, wide)", script: 'Latn', langs: ["en", "fr"], use: ["stencil", "cut", "wide"] },
  emblema: { file: 'EmblemaOne-Regular.ttf', label: "Latin Emblema One (stencil display)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["stencil", "display"] },
  zendots: { file: 'ZenDots-Regular.ttf', label: "Latin Zen Dots (wide round)", script: 'Latn', langs: ["en", "fr"], use: ["wide", "display", "cut"] },
  goldman: { file: 'Goldman-Bold.ttf', label: "Latin Goldman (wide bold)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "cut"] },
  krona: { file: 'KronaOne-Regular.ttf', label: "Latin Krona One (extra wide)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "cut"] },
  syncopate: { file: 'Syncopate-Bold.ttf', label: "Latin Syncopate (wide capitals)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "display"] },
  michroma: { file: 'Michroma-Regular.ttf', label: "Latin Michroma (wide tech)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "display"] },
  unbounded: { file: 'Unbounded-800.ttf', label: "Latin Unbounded (wide heavy)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "cut", "display"] },
  rubikmono: { file: 'RubikMonoOne-Regular.ttf', label: "Latin Rubik Mono (wide blocks)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "cut"] },
  monoton: { file: 'Monoton-Regular.ttf', label: "Latin Monoton (neon lines, engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave", "display"] },
  stintux: { file: 'StintUltraExpanded-Regular.ttf', label: "Latin Stint Ultra Expanded (wide serif)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["wide", "display"] },
  bagel: { file: 'BagelFatOne-Regular.ttf', label: "Latin Bagel Fat One (fat round)", script: 'Latn', langs: ["en", "fr"], use: ["cut", "display"] },
  rammetto: { file: 'RammettoOne-Regular.ttf', label: "Latin Rammetto One (heavy)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut", "display"] },
  paytone: { file: 'PaytoneOne-Regular.ttf', label: "Latin Paytone One (bold round)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut"] },
  squada: { file: 'SquadaOne-Regular.ttf', label: "Latin Squada One (square condensed)", script: 'Latn', langs: ["en"], use: ["cut", "display"] },
  fugaz: { file: 'FugazOne-Regular.ttf', label: "Latin Fugaz One (fast italic)", script: 'Latn', langs: ["en", "fr"], use: ["cut", "display"] },
  changaone: { file: 'ChangaOne-Regular.ttf', label: "Latin Changa One (black)", script: 'Latn', langs: ["en", "fr"], use: ["cut", "display"] },
  cherrybomb: { file: 'CherryBombOne-Regular.ttf', label: "Latin Cherry Bomb (bubbly)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut", "display"] },
  sniglet: { file: 'Sniglet-ExtraBold.ttf', label: "Latin Sniglet (rounded kids)", script: 'Latn', langs: ["en", "fr"], use: ["cut"] },
  boogaloo: { file: 'Boogaloo-Regular.ttf', label: "Latin Boogaloo (fun)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut", "display"] },
  chango: { file: 'Chango-Regular.ttf', label: "Latin Chango (wide heavy)", script: 'Latn', langs: ["en", "fr"], use: ["wide", "cut", "display"] },
  spicyrice: { file: 'SpicyRice-Regular.ttf', label: "Latin Spicy Rice (party)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut", "display"] },
  staatliches: { file: 'Staatliches-Regular.ttf', label: "Latin Staatliches (poster capitals)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut", "display"] },
  poiret: { file: 'PoiretOne-Regular.ttf', label: "Latin Poiret One (thin art deco, engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave"] },
  julius: { file: 'JuliusSansOne-Regular.ttf', label: "Latin Julius Sans (thin wide, engrave)", script: 'Latn', langs: ["en", "fr"], use: ["engrave", "wide"] },
  marcellus: { file: 'Marcellus-Regular.ttf', label: "Latin Marcellus (classic, engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave"] },
  cormorant: { file: 'CormorantGaramond-700.ttf', label: "Latin Cormorant Garamond (book serif)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave"] },
  tangerine: { file: 'Tangerine-Bold.ttf', label: "Latin Tangerine (fine script, engrave)", script: 'Latn', langs: ["en", "fr"], use: ["engrave"] },
  reenie: { file: 'ReenieBeanie.ttf', label: "Latin Reenie Beanie (pen writing, engrave)", script: 'Latn', langs: ["en", "fr"], use: ["engrave"] },
  shadows: { file: 'ShadowsIntoLight.ttf', label: "Latin Shadows Into Light (pen, engrave)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave"] },
  homemade: { file: 'HomemadeApple-Regular.ttf', label: "Latin Homemade Apple (handwriting, engrave)", script: 'Latn', langs: ["en", "fr"], use: ["engrave"] },
  indie: { file: 'IndieFlower-Regular.ttf', label: "Latin Indie Flower (handwriting)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["engrave"] },
  lobster2: { file: 'LobsterTwo-Bold.ttf', label: "Latin Lobster Two (joined bold)", script: 'Latn', langs: ["en", "fr"], use: ["cut"] },
  damion: { file: 'Damion-Regular.ttf', label: "Latin Damion (joined script)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut"] },
  leckerli: { file: 'LeckerliOne-Regular.ttf', label: "Latin Leckerli One (joined thick)", script: 'Latn', langs: ["en", "fr"], use: ["cut", "display"] },
  grandhotel: { file: 'GrandHotel-Regular.ttf', label: "Latin Grand Hotel (joined retro)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut"] },
  norican: { file: 'Norican-Regular.ttf', label: "Latin Norican (joined script)", script: 'Latn', langs: ["en", "fr", "tr", "kmr"], use: ["cut"] },
  oleo: { file: 'OleoScript-Bold.ttf', label: "Latin Oleo Script (joined heavy)", script: 'Latn', langs: ["en", "fr"], use: ["cut", "display"] },
  cairoplay: { file: 'CairoPlay-800.ttf', label: "Arabic Cairo Play (bold, playful)", script: 'Arab', langs: ["ar"], use: ["cut", "display"] },
  beiruti: { file: 'Beiruti-800.ttf', label: "Arabic Beiruti (modern heavy)", script: 'Arab', langs: ["ar", "ku"], use: ["cut", "display"] },
  badeen: { file: 'BadeenDisplay-Regular.ttf', label: "Arabic Badeen Display (thick display)", script: 'Arab', langs: ["ar"], use: ["cut", "display"] },
  vibes: { file: 'Vibes-Regular.ttf', label: "Arabic Vibes (display)", script: 'Arab', langs: ["ar"], use: ["display"] },
  alkalami: { file: 'Alkalami-Regular.ttf', label: "Arabic Alkalami (calligraphy)", script: 'Arab', langs: ["ar"], use: ["engrave", "display"] },
  nastaliq: { file: 'NotoNastaliqUrdu-700.ttf', label: "Arabic / Kurdish Nastaliq (calligraphy, engrave)", script: 'Arab', langs: ["ar", "ku"], use: ["engrave"] },
  // round 33: 3D and shadow, outline, printing and poster, real italics, more joined scripts
  bungeeshade: { file: 'BungeeShade-Regular.ttf', label: "Latin Bungee Shade (3D shadow)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "display"] },
  bungeeinline: { file: 'BungeeInline-Regular.ttf', label: "Latin Bungee Inline (lined, engrave)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["display", "engrave"] },
  bungeeoutline: { file: 'BungeeOutline-Regular.ttf', label: "Latin Bungee Outline (outline)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["outline", "engrave"] },
  rampart: { file: 'RampartOne-Regular.ttf', label: "Latin Rampart One (3D blocks)", script: 'Latn', langs: ["en", "fr"], use: ["3d", "display"] },
  londrinashadow: { file: 'LondrinaShadow-Regular.ttf', label: "Latin Londrina Shadow (3D shadow)", script: 'Latn', langs: ["en", "fr"], use: ["3d", "display", "engrave"] },
  londrinaoutline: { file: 'LondrinaOutline-Regular.ttf', label: "Latin Londrina Outline (outline)", script: 'Latn', langs: ["en", "fr"], use: ["outline", "engrave"] },
  londrina: { file: 'LondrinaSolid-Black.ttf', label: "Latin Londrina Solid (poster black)", script: 'Latn', langs: ["en", "fr"], use: ["print", "cut"] },
  rubikshadow: { file: 'RubikDoodleShadow-Regular.ttf', label: "Latin Rubik Doodle Shadow (3D doodle)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "display"] },
  moonrocks: { file: 'RubikMoonrocks-Regular.ttf', label: "Latin Rubik Moonrocks (3D rocks)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "display"] },
  zillahl: { file: 'ZillaSlabHighlight-Bold.ttf', label: "Latin Zilla Slab Highlight (3D slab)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "display"] },
  tiltwarp: { file: 'TiltWarp.ttf', label: "Latin Tilt Warp (3D tilted)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "display"] },
  tiltprism: { file: 'TiltPrism.ttf', label: "Latin Tilt Prism (3D prism lines, engrave)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["3d", "engrave"] },
  faster: { file: 'FasterOne-Regular.ttf', label: "Latin Faster One (speed lines)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["display", "engrave"] },
  plaster: { file: 'Plaster-Regular.ttf', label: "Latin Plaster (poster stencil)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["stencil", "print"] },
  graduate: { file: 'Graduate-Regular.ttf', label: "Latin Graduate (college letters)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "display"] },
  holtwood: { file: 'HoltwoodOneSC-Regular.ttf', label: "Latin Holtwood (wood type poster)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "cut"] },
  leaguegothic: { file: 'LeagueGothic.ttf', label: "Latin League Gothic (tall poster)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "cut"] },
  barlowcond: { file: 'BarlowCondensed-ExtraBold.ttf', label: "Latin Barlow Condensed (print bold)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "cut"] },
  teko: { file: 'Teko-700.ttf', label: "Latin Teko (print condensed)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "cut"] },
  racing: { file: 'RacingSansOne-Regular.ttf', label: "Latin Racing Sans (sport italic)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "print", "cut"] },
  patua: { file: 'PatuaOne-Regular.ttf', label: "Latin Patua One (print slab)", script: 'Latn', langs: ["en", "fr"], use: ["print", "cut"] },
  arvo: { file: 'Arvo-Bold.ttf', label: "Latin Arvo (print slab bold)", script: 'Latn', langs: ["en"], use: ["print", "cut"] },
  knewave: { file: 'Knewave-Regular.ttf', label: "Latin Knewave (heavy brush)", script: 'Latn', langs: ["en", "fr"], use: ["script", "cut", "display"] },
  dmserif: { file: 'DMSerifDisplay-Regular.ttf', label: "Latin DM Serif Display (print serif)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "display"] },
  fraktur: { file: 'UnifrakturMaguntia-Book.ttf', label: "Latin Fraktur (old print, blackletter)", script: 'Latn', langs: ["en", "fr"], use: ["print", "display"] },
  pirata: { file: 'PirataOne-Regular.ttf', label: "Latin Pirata One (blackletter)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["print", "display"] },
  gravitas: { file: 'GravitasOne.ttf', label: "Latin Gravitas One (heavy print)", script: 'Latn', langs: ["en", "fr"], use: ["print", "cut", "display"] },
  poppinsi: { file: 'Poppins-BoldItalic.ttf', label: "Latin Poppins Bold Italic", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "cut"] },
  montserrati: { file: 'Montserrat-Italic-800.ttf', label: "Latin Montserrat Extra Bold Italic", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "cut"] },
  playfairi: { file: 'PlayfairDisplay-Italic-wght.ttf', label: "Latin Playfair Bold Italic (elegant)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "display"], vars: { wght: 800 } },
  lorai: { file: 'Lora-Italic-wght.ttf', label: "Latin Lora Bold Italic (serif)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic"], vars: { wght: 700 } },
  ralewayi: { file: 'Raleway-Italic-wght.ttf', label: "Latin Raleway Extra Bold Italic", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "cut"], vars: { wght: 800 } },
  nunitoi: { file: 'Nunito-Italic-900.ttf', label: "Latin Nunito Black Italic (rounded)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["italic", "cut"] },
  mrdafoe: { file: 'MrDafoe-Regular.ttf', label: "Latin Mr Dafoe (joined signature)", script: 'Latn', langs: ["en", "fr"], use: ["script", "cut"] },
  yesteryear: { file: 'Yesteryear-Regular.ttf', label: "Latin Yesteryear (joined retro)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "cut"] },
  marck: { file: 'MarckScript-Regular.ttf', label: "Latin Marck Script (joined pen)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  playball: { file: 'Playball-Regular.ttf', label: "Latin Playball (joined sport script)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "cut"] },
  clicker: { file: 'ClickerScript-Regular.ttf', label: "Latin Clicker Script (joined)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  arizonia: { file: 'Arizonia-Regular.ttf', label: "Latin Arizonia (fine script, engrave)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "engrave"] },
  merienda: { file: 'Merienda-wght.ttf', label: "Latin Merienda (bold handwriting)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "cut"], vars: { wght: 800 } },
  niconne: { file: 'Niconne-Regular.ttf', label: "Latin Niconne (joined, slanted)", script: 'Latn', langs: ["en", "fr"], use: ["script"] },
  stylescript: { file: 'StyleScript-Regular.ttf', label: "Latin Style Script (joined)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  imperial: { file: 'ImperialScript-Regular.ttf', label: "Latin Imperial Script (wedding, engrave)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "engrave"] },
  corinthia: { file: 'Corinthia-Bold.ttf', label: "Latin Corinthia (wedding script)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  birthstone: { file: 'BirthstoneBounce-Medium.ttf', label: "Latin Birthstone Bounce (joined)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  waterbrush: { file: 'WaterBrush-Regular.ttf', label: "Latin Water Brush (brush script)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script"] },
  sansita: { file: 'SansitaSwashed-800.ttf', label: "Latin Sansita Swashed (swash display)", script: 'Latn', langs: ["en", "fr", "tr"], use: ["script", "display", "cut"] },
  blakahollow: { file: 'BlakaHollow-Regular.ttf', label: "Arabic Blaka Hollow (outline)", script: 'Arab', langs: ["ar"], use: ["outline", "display"] },
  handjet: { file: 'Handjet-700.ttf', label: "Arabic / Latin Handjet (pixel print)", script: 'Arab', langs: ["ar"], use: ["print", "display"] },
};

// What a font is best for: stencil (letters keep their middles), cut (thick, joins well), engrave (thin or fine), wide, display.
export const FONT_USES = { cut: 'Good for cutting', stencil: 'Stencil (safe to cut)', engrave: 'Engrave (thin or fine)', wide: 'Wide', display: 'Display (big titles)', script: 'Cursive (joined script)', italic: 'Italic', '3d': '3D and shadow', outline: 'Outline', print: 'Printing and posters' };
export function fontUse(k) {
  const f = FONTS[k]; if (!f) return [];
  if (f.use) return f.use;
  const l = f.label.toLowerCase(), u = [];
  if (l.includes('stencil')) u.push('stencil', 'cut');
  if (/engrave|thin|fine|regular, engrave/.test(l)) u.push('engrave');
  else if (/bold|black|heavy|slab|chunky|fat|blocky|capitals|cutting|display|poster|condensed|cartoon|comic|bubbly|kids|rounded/.test(l)) u.push('cut');
  if (/wide|extended|expanded/.test(l)) u.push('wide');
  if (/display|poster|signs|titles|decorative|calligraphy|swash|western|space|tech|retro|party/.test(l)) u.push('display');
  if (!u.length) u.push('cut');
  if (/script|handwriting|joined|brush|ruqaa|nastaliq|calligraphy/.test(l)) u.push('script');
  if (/italic/.test(l)) u.push('italic');
  return [...new Set(u)];
}

const LANG_SCRIPT = { en: 'Latn', tr: 'Latn', fr: 'Latn', kmr: 'Latn', ar: 'Arab', ku: 'Arab', syr: 'Syrc' };
// Latin fonts checked for Turkish also have every Kurdish (Latin) letter: ç ê î ş û.
for (const f of Object.values(FONTS)) if (f.script === 'Latn' && f.langs.includes('tr') && !f.langs.includes('kmr')) f.langs.push('kmr');
// Fonts made for that language's script that also have all its letters (Arabic fonts that carry Latin letters are not offered for English).
export function fontsFor(lang) { return Object.keys(FONTS).filter(k => !lang || (FONTS[k].langs.includes(lang) && FONTS[k].script === LANG_SCRIPT[lang])); }

// Guess the language of typed text from its letters.
export function detectLang(text = '') {
  if (/[\u0700-\u074F]/.test(text)) return 'syr';
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) return /[ڤێۆڕڵڎھە]/.test(text) ? 'ku' : 'ar';
  if (/[şŞ]/.test(text) && /[êÊîÎûÛ]/.test(text)) return 'kmr';
  if (/[ğĞşŞıİ]/.test(text)) return 'tr';
  if (/[éèêëàâçœæîïôùûüÿÉÈÊËÀÂÇŒÎÏÔÙÛ]/.test(text)) return 'fr';
  return 'en';
}

let hb = null;
const cache = new Map();

// Letter style for every word in the design: bold makes each letter thicker (it is drawn a little wider all round),
// italic slants it. Works with every font, also those that have no bold or italic of their own.
let LETTER = { bold: 0, slant: 0 };
export const LETTER_STYLES = { '': 'Normal', bold: 'Bold', xbold: 'Extra bold', italic: 'Italic', bolditalic: 'Bold italic' };
export function setLetterStyle(v = '') { LETTER = { bold: v === 'xbold' ? 0.04 : /bold/.test(v) ? 0.025 : 0, slant: /italic/.test(v) ? 0.21 : 0 }; }
export const letterStyle = () => ({ ...LETTER });

export async function initText(hbModuleUrl, fontBaseUrl, loader) {
  if (!hb) hb = await import(hbModuleUrl);
  return {
    async font(key) {
      if (cache.has(key)) return cache.get(key);
      const info = FONTS[key];
      const buf = loader ? await loader(fontBaseUrl + info.file) : await (await fetch(fontBaseUrl + info.file)).arrayBuffer();
      const face = new hb.Face(new hb.Blob(buf));
      const font = new hb.Font(face);
      if (info.vars) font.setVariations(Object.entries(info.vars).map(([t, v]) => new hb.Variation(t, v)));
      const f = { key, face, font, upem: face.upem, glyphCache: new Map() };
      cache.set(key, f);
      return f;
    },
    shape,
  };
}

// Shape one line. sizeMM = font em size in mm. tracking = extra mm between glyphs (negative = overlap).
// Returns { d: [paths in mm, baseline y=0, x starting 0], width, bbox }
export function shape(f, text, sizeMM, tracking = 0) {
  const buf = new hb.Buffer();
  buf.addText(text);
  buf.guessSegmentProperties();
  hb.shape(f.font, buf);
  const infos = buf.getGlyphInfos(), pos = buf.getGlyphPositions();
  const s = sizeMM / f.upem;
  let pen = 0;
  const ds = [];
  infos.forEach((g, i) => {
    let gd = f.glyphCache.get(g.codepoint);
    if (gd === undefined) { gd = f.font.glyphToPath(g.codepoint); f.glyphCache.set(g.codepoint, gd); }
    if (gd) {
      const x = (pen + pos[i].xOffset) * s, y = -pos[i].yOffset * s;
      const cmds = parsePath(gd);
      let d = cmdsToD(transformCmds(cmds, [s, 0, LETTER.slant * s, -s, x, y]));
      if (LETTER.bold) {
        // the same letter moved a little in 8 directions, in one path: filled together they make a thicker letter
        const r = LETTER.bold * sizeMM;
        for (let a = 0; a < 8; a++) d += cmdsToD(transformCmds(cmds, [s, 0, LETTER.slant * s, -s, x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)]));
      }
      ds.push(d);
    }
    pen += pos[i].xAdvance;
    if (tracking && i < infos.length - 1) pen += tracking / s;
  });
  const width = pen * s;
  const rings = ds.flatMap(d => flatten(parsePath(d), 0.1));
  const bbox = rings.length ? ringsBBox(rings) : { x0: 0, y0: -sizeMM * 0.7, x1: width, y1: 0, w: width, h: sizeMM * 0.7 };
  return { d: ds, width, bbox };
}



export function bboxOf(ds) {
  const rings = ds.flatMap(d => flatten(parsePath(d), 0.1));
  return rings.length ? ringsBBox(rings) : null;
}
