// Storage keys written by earlier Laser SVG Maker versions. The current app
// uses sessionStorage for design data; never clear an unrelated app's origin
// storage or remove the explicitly persistent dashboard layout preference.
export const LEGACY_STORAGE_KEYS = Object.freeze([
  'laser-svg-maker-v1', 'laser-svg-maker-svgs', 'laser-svg-maker-designs',
  'laser-fav', 'laser-recent', 'laser-recent-mine', 'freeUsed',
  'laser-svg-key', 'laser-lang', 'laser-tg',
]);
export function clearLegacyStorage(storage) {
  for (const key of LEGACY_STORAGE_KEYS) storage.removeItem(key);
}
