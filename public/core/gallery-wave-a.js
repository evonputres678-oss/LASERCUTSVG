// Wave A: original parametric variations of the built-in Laser SVG Maker generators.
// Concept research only: no protected pin image, tracing, purchased SVG, or copied artwork.
// Entry: [existing-section-id, existing-base-id, new-id, title, editable overrides]
export const WAVE_A = [
  // Functional storage and workshop organization
  ['boxes', 'bx-chest-finger', 'wa3-drawer-button', 'Six-drawer sewing and button cabinet', { boxDrawers: '6', boxL: 185, boxW: 125, boxH: 235, boxPull: 'finger', boxMotif: 'flower', projText1: 'Sewing studio', projText2: '', projFont1: 'playfair' }],
  ['boxes', 'bx-grid', 'wa3-floss-grid', 'Twelve-compartment embroidery floss case', { boxGrid: '3x4', boxL: 260, boxW: 155, boxH: 38, boxMotif: 'leafbranch', projText1: 'Embroidery threads', projFont1: 'cinzel' }],
  ['boxes', 'bx-watch', 'wa3-watch-six', 'Six-watch display case with window lid', { boxSlots: '6', boxL: 318, boxW: 110, boxH: 62, projText1: 'Time collection', projFont1: 'poppins' }],
  ['boxes', 'bx-wallorg', 'wa3-wall-art-tools', 'Six-pocket wall organizer for craft supplies', { boxPockets: '2x3', boxL: 228, boxW: 80, boxH: 75, projText1: 'Art studio', projFont1: 'fredoka' }],
  ['boxes', 'bx-open', 'wa3-remote-tray', 'Shallow remote-control and glasses tray', { boxL: 220, boxW: 130, boxH: 28, boxMotif: '', projText1: 'Living room', projFont1: 'cinzel' }],
  ['boxes', 'bx-duo', 'wa3-seed-drawers', 'Two-drawer garden seed organizer', { boxL: 170, boxW: 120, boxH: 98, boxMotif: 'leafbranch', projText1: 'Seeds', projText2: 'Garden', projFont1: 'lobster' }],
  ['jewelry', 'jw-mirror', 'wa3-mirror-compact', 'Compact vanity case with small round mirror', { boxL: 116, boxW: 85, boxH: 45, boxMirrorSize: 'small', boxMirror: 'round', boxMotif: 'flower', projText1: 'Little beauty', projFont1: 'greatvibes' }],
  ['makers', 'mk-tiered3', 'wa3-jewel-display', 'Compact three-tier accessory display', { mkSize: 180, mkDowel: 10, mkTiers: '3', mkLine1: 'Adornment', mkFont: 'cinzel' }],
  ['workshop', 'wk-earrings', 'wa3-boutique-earrings', 'Wide boutique earring display stand', { wkSize: 230, wkLine1: 'Handmade', wkLine2: 'Jewelry', wkFont: 'playfair', wkFont2: 'poppins' }],
  ['office', 'of-laptop', 'wa3-laptop-minimal', 'Wide minimalist laptop riser', { ofDeco: 'none', ofLine1: '', ofLine2: '', ofSize: 300, ofAngle: 20, ofWidth: 255 }],
  ['dental2', 'ev2-keyholder', 'wa3-six-keyholder', 'Six-hook entryway key holder', { ev2W: 305, ev2Number: '6', ev2Line1: 'Home begins here', ev2Name: 'Family keys', ev2Theme: 'hearts', ev2Font: 'cinzel' }],
  ['homeg', 'hk-house', 'wa3-house-arabic', 'Raised house number with Arabic family name', { hkSize: 300, hkLine1: '24', hkLine2: 'دار العائلة', hkFont: 'naskh', hkFont2: 'naskh' }],
  ['makers', 'mk-menu-ar', 'wa3-menu-french', 'Compact French weekly menu board', { mkLang: 'fr', mkLine1: 'À table !', mkSize: 230, mkFont: 'playfair', mkFont2: 'poppins' }],
  ['tray', 'st-lattice', 'wa3-vanity-tray', 'Long low vanity tray with floral corners', { trL: 295, trW: 125, trH: 26, trHandles: 'none', trWall: 'waves', trBase: 'floral', trWords: 'Everyday essentials', trWords2: '', trFont: 'greatvibes' }],
  // Original jewelry shape and assembly variations
  ['makers', 'mk-earrings-moon', 'wa3-ear-circle-lace', 'Round lace-window earrings', { mkShape: 'circle', mkStyle: 'lace', mkSize: 48 }],
  ['makers', 'mk-earrings-drop', 'wa3-ear-drops', 'Open-frame teardrop earrings', { mkShape: 'drop', mkStyle: 'frame', mkSize: 42 }],
  ['makers', 'mk-earrings-leaf', 'wa3-ear-leaf-engraved', 'Solid botanical leaf earrings', { mkShape: 'leaf', mkStyle: 'solid', mkSize: 54 }],
  ['makers', 'mk-earrings-lace', 'wa3-ear-star-open', 'Lightweight open-frame star earrings', { mkShape: 'star', mkStyle: 'frame', mkSize: 34 }],
  ['flat3d', 'sk-vase', 'wa3-vase-hex', 'Layered hexagonal vase for dried stems', { stShape: 'hexagon', stProfile: 'vase', stLayers: 18, stSize: 120, stWall: 9, stTop: '', stPins: true, stGuides: false }],
  ['flat3d', 'sk-star-steps', 'wa3-step-pedestal', 'Stepped circular display pedestal', { stShape: 'circle', stProfile: 'steps', stLayers: 9, stSize: 108, stTop: '', stPins: true }],
  // Wedding and personalized gift projects
  ['boxes', 'bx-hex', 'wa3-floral-hex-box', 'Compact six-sided floral keepsake box', { boxD: 105, boxH2: 48, boxMotif: 'flower', projText1: 'Always', projText2: '', projFont1: 'greatvibes' }],
  ['boxes', 'bx-ring', 'wa3-ring-single-arabic', 'Single-ring engagement box with Arabic engraving', { boxL: 54, boxW: 54, boxH: 28, boxRings: '1', boxMotif: 'heart', projText1: 'نعم للأبد', projText2: '2027', projFont1: 'naskh', projFont2: 'poppins' }],
  ['tags2', 'tg2-place-leaf', 'wa3-leaf-base', 'Botanical reception place cards on stands', { tg2Names: 'Leen\nMaya\nAdam\nNoah', tg2How: 'base', tg2Frame: 'leaf', tg2Size: 90, tg2Font: 'playfair' }],
  ['tags2', 'tg2-favor', 'wa3-favor-arabic', 'Arabic wedding favor hearts', { tg2Names: 'مريم ويوسف', tg2Line: '2027-05-14', tg2Size: 68, tg2Font: 'naskh', tg2Font2: 'poppins' }],
  ['tags2', 'tg2-sleeve', 'wa3-sleeve-arabic', 'Arabic birthday gift-card sleeve', { tg2Names: 'ليان', tg2Line: 'عيد ميلاد سعيد', tg2Size: 100, tg2Font: 'naskh', tg2Font2: 'naskh' }],
  ['weddings', 'wd-leafy', 'wa3-leaf-cake-arabic', 'Leafy arch wedding topper with Arabic names', { wedUse: 'cake', wedW: 155, wedName1: 'مريم', wedName2: 'يوسف', wedDate: '2027', wedLine: 'معاً للأبد', wedFont: 'naskh', wedFont2: 'naskh' }],
  ['love', 'lv-heartnames', 'wa3-anniversary-arabic', 'Arabic hanging anniversary name heart', { loveUse: 'hang', loveName1: 'نور', loveName2: 'آدم', loveJoiner: 'و', loveW: 138, loveFont: 'naskh', loveFont2: 'naskh', loveAccent: 'rose' }],
  ['frames', 'fr-wedding', 'wa3-anniversary-french', 'French porcelain wedding anniversary frame', { frameShape: 'oval', framePhoto: '13x18', frameOrient: 'landscape', frameBorder: 30, frameMotif: 'flower', framePlace: 'around', frameHow: 'engrave', frameStand: 'both', projText1: '20 ans ensemble', projText2: 'Toujours', projFont1: 'greatvibes', projFont2: 'cinzel' }],
  ['wordframe', 'wf-family', 'wa3-memories-wall', 'Modern four-photo wall collage', { wfWord: 'MOMENTS', wfSmall: 'Little things', wfPhotos: 4, wfShapes: 'rect', wfSeed: 17, wfMirror: false, wfCouple: false, wfTextHow: 'engrave', wfW: 320, wfRim: 10, wfLayers: 'back', wfStand: 'wall', wfFont: 'poppins' }],
  // Multilingual name, family and learning gifts
  ['office', 'of-nameplate-ar', 'wa3-ar-nameplate-studio', 'Arabic creative-studio desk nameplate', { ofLine1: 'ليان', ofLine2: 'استوديو الفن', ofDeco: 'eleaf', ofSize: 260, ofFont: 'naskh', ofFont2: 'naskh' }],
  ['keychains', 'kc-layer', 'wa3-kurdi-layered', 'Layered Kurdish name keyrings', { keyNames: 'ئاڤین\nهێلین\nدیار', keyFont: 'naskh', keyW: 78, keyStyle: 'layered' }],
  ['more', 'mo-alqosh', 'wa3-sureth-home-tag', 'Sureth and English peace ornament', { ornShape: 'plaque', ornMotif: 'dove', ornMotifHow: 'engrave', ornW: 95, ornCount: 3, projText1: 'ܫܠܡܐ', projFont1: 'syriac', projText2: 'Peace', projFont2: 'cinzel' }],
  ['treestand', 'ts-hearts', 'wa3-kurdi-family-tree', 'Kurdish family tree with rounded cross-foot base', { tsNames: 'دایک\nباب\nئاڤین\nدیار', tsFamily: 'مالبات', tsNameHow: 'engrave', tsFamHow: 'engrave', tsBase: 'round', tsFoot: 'cross', tsLeaves: 'hearts', tsSize: 290, tsFont: 'naskh', tsFont2: 'naskh', tsSeed: 23 }],
  ['ruler', 'rl-ar', 'wa3-arabic-planet-ruler', 'Two-layer Arabic planet name ruler', { rlTheme: 'planets', rlLen: '30', rlName: 'ليان', rlLayers: 'two', rlW: 34, rlHearts: false, rlFont: 'naskh' }],
  ['flat3d', 'sk-love', 'wa3-arabic-word-block', 'Layered Arabic name sculpture', { stShape: 'words', stProfile: 'straight', stLayers: 8, stSize: 195, stWords: 'نور', stFont: 'naskh', stPins: true, stGuides: true, stNumbers: true }],
];
