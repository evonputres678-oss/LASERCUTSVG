// Compact production-oriented designs from the original editable template engines.
// Entry: [existing section ID, existing base ID, new ID, display title, overrides].
export const WAVE_A_NEXT = [
  // Small, inexpensive batches for workshops, makers and craft markets.
  ['workshop', 'sc-tags', 'wa4-bin-labels', 'Twelve miniature workshop storage labels', { tagShape: 'rounded', tagMotif: '', tagNames: 'SCREWS\nWASHERS\nBOLTS\nNUTS\nPINS\nCLIPS\nBEADS\nBUTTONS\nRINGS\nWIRE\nHOOKS\nTABS', tagLine2: '', tagFont: 'poppins', tagW: 52, tagH: 22, tagHole: 'none' }],
  ['workshop', 'sc-bag', 'wa4-cord-identifiers', 'Clip-corner cord identification tags', { tagShape: 'tag', tagMotif: '', tagNames: 'USB\nAUDIO\nCAMERA\nDISPLAY\nLIGHT\nCHARGER', tagLine2: '', tagFont: 'alfa', tagW: 48, tagH: 22, tagHole: 'left' }],
  ['workshop', 'mo-birthday', 'wa4-product-oval', 'Oval craft-market product category tags', { tagShape: 'oval', tagMotif: '', tagNames: 'JEWELRY\nGIFTS\nHOME\nCUSTOM\nNEW\nSALE', tagLine2: '', tagFont: 'cinzel', tagW: 65, tagH: 38, tagHole: 'top' }],
  ['homeg', 'ra-tags', 'wa4-seed-circles', 'Round seed packet identification tags', { tagShape: 'circle', tagMotif: 'leafbranch', tagNames: 'Mint\nBasil\nSage\nDill\nThyme\nParsley', tagLine2: '', tagFont: 'poppins', tagW: 48, tagH: 48, tagHole: 'top' }],
  ['more', 'sc-bag', 'wa4-travel-luggage', 'Personalized cut-corner travel luggage tags', { tagShape: 'tag', tagMotif: '', tagNames: 'Maya\nAdam\nNoah\nLeen', tagLine2: 'MY TRAVEL BAG', tagFont: 'cinzel', tagW: 92, tagH: 45, tagHole: 'left' }],
  ['keychains', 'kc-engrave', 'wa4-locker-keys', 'Compact numbered locker keyrings', { keyStyle: 'engrave', keyNames: '01\n02\n03\n04\n05\n06\n07\n08', keyFont: 'alfa', keyMotif: '', keyW: 42 }],
  ['keychains', 'kc-letter-set', 'wa4-initial-bag', 'Small initial and name bag charms', { keyStyle: 'letter', keyNames: 'M Maya\nL Leen\nN Noah\nA Adam', keyLetterFont: 'archivo', keyFont: 'poppins', keyW: 40, keyMotif: '' }],
  ['qr', 'qr-tag', 'wa4-qr-care', 'Engraved QR product-care instruction tag', { qrWhat: 'text', qrText: 'Keep dry. Wipe gently with a soft cloth. Handmade with care.', qrExtra: '', qrKind: 'tag', qrSize: 68, qrTop: 'CARE GUIDE', qrBottom: 'Scan to read', qrLevel: 'M', qrLook: 'square', qrQuiet: 4, qrFont: 'poppins', qrInvert: false }],
  ['qr', 'qr-plate', 'wa4-qr-email', 'Mini email contact QR plaque', { qrWhat: 'email', qrText: 'maker@example.com', qrExtra: '', qrKind: 'plate', qrSize: 62, qrTop: 'CONTACT', qrBottom: 'Scan to email', qrLevel: 'Q', qrQuiet: 4, qrLook: 'square', qrFont: 'poppins', qrInvert: false }],
  // Reusable event pieces and compact countertop accessories.
  ['tags2', 'tg2-drink-heart', 'wa4-heart-drink-numbers', 'Eight reusable numbered heart drink markers', { tg2Names: '01\n02\n03\n04\n05\n06\n07\n08', tg2Shape: 'heart', tg2Size: 36, tg2Font: 'alfa' }],
  ['workshop', 'wk-tokens', 'wa4-party-tokens', 'Sixteen numbered reusable party-game coins', { wkShape: 'round', wkLine1: 'PLAY', wkLine2: '', wkCount: 16, wkSize: 29, wkFont: 'alfa' }],
  ['makers', 'mk-earrings-lace', 'wa4-ear-mini-heart', 'Mini open-heart earrings', { mkShape: 'heart', mkStyle: 'frame', mkSize: 31 }],
  ['tags2', 'tg2-book-flowers', 'wa4-heart-bookmark-trio', 'Small heart-window bookmark trio', { tg2Names: 'Read\nDream\nImagine', tg2Pattern: 'hearts', tg2Size: 120, tg2Font: 'cinzel' }],
  ['makers', 'mk-tablenum', 'wa4-table-number-mini', 'Mini reception table-number stand', { mkLine1: '3', mkLine2: 'Welcome', mkSize: 105, mkFont: 'playfair', mkFont2: 'alfa' }],
  ['stands', 'sn-names', 'wa4-tea-napkins', 'Small engraved tea-time napkin holder', { standStyle: 'names', standUse: 'napkin', standW: 135, standH: 92, standGap: 35, standWords: 'Tea time', standFont: 'lobster' }],
  ['tags2', 'tg2-plate', 'wa4-reserved-counter', 'Compact reserved-table sign with a triangular base', { tg2Names: 'Reserved', tg2Line: 'Thank you', tg2Size: 110, tg2Font: 'playfair', tg2Font2: 'poppins' }],
  // Small original variations of boxes and functional home goods.
  ['boxes', 'bx-hex', 'wa4-triangle-gift', 'Triangular star-engraved gift box', { boxStyle: 'tri', boxD: 90, boxH2: 36, boxMotif: 'star', projText1: 'Wish', projText2: '', projFont1: 'greatvibes' }],
  ['boxes', 'bx-hex', 'wa4-pentagon-leaf', 'Pentagonal botanical keepsake box', { boxStyle: 'penta', boxD: 95, boxH2: 38, boxMotif: 'leafbranch', projText1: 'Little treasures', projText2: '', projFont1: 'cinzel' }],
  ['boxes', 'bx-grid', 'wa4-four-compartment', 'Four-compartment miniature charm sorter', { boxGrid: '2x2', boxL: 98, boxW: 98, boxH: 30, boxMotif: 'heart', projText1: 'Charms', projText2: '', projFont1: 'playfair' }],
  ['boxes', 'bx-drawer', 'wa4-heart-drawer', 'Miniature heart-front gift drawer', { boxFront: 'heart', boxL: 78, boxW: 68, boxH: 36, boxMotif: 'heart', projText1: 'For you', projText2: '', projFont1: 'greatvibes' }],
  ['flexboxes', 'fx-cloud', 'wa4-cloud-tray', 'Open cloud-shaped bedside trinket tray', { flexShape: 'cloud', flexW: 112, flexH: 25, flexLid: false, flexMotif: '', flexRound: 4, projText1: '', projText2: '' }],
  ['games', 'gm-ttt', 'wa4-travel-tic-tac-toe', 'Compact travel tic-tac-toe board', { gmSize: 125, gmLine1: 'Play anywhere', gmLine2: '', gmFont: 'fredoka' }],
  ['office', 'of-phone', 'wa4-phone-plain', 'Minimal compact phone stand', { ofDeco: 'none', ofLine1: '', ofLine2: '', ofSize: 84, ofAngle: 60, ofSlot: 15, ofWidth: 62 }],
  ['office', 'of-cards', 'wa4-gift-card-display', 'Compact gift-card countertop display', { ofLine1: 'Gift cards', ofLine2: '', ofDeco: 'none', ofSize: 94, ofSlot: 22, ofFont: 'playfair', ofFont2: 'poppins' }],
];
