// Writes public/free/meta.json: how many free files each group holds, so the start screen can show the counts
// without loading the whole pack. Run it again whenever public/free/pack.json changes (test/shopfree37.mjs checks it).
import { readFile, writeFile } from 'node:fs/promises';
const pub = new URL('../public/free/', import.meta.url);
const pack = JSON.parse(await readFile(new URL('pack.json', pub), 'utf8'));
const n = {}; for (const it of pack.items) n[it[1]] = (n[it[1]] || 0) + 1;
const meta = { n: pack.items.length, cats: pack.cats.map(c => [c.id, c.en, n[c.id] || 0]) };
await writeFile(new URL('meta.json', pub), JSON.stringify(meta) + '\n');
console.log('free/meta.json:', meta.n, 'files in', meta.cats.length, 'groups');
