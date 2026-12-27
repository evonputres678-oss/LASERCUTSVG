// Generate preload hints from the actual esbuild graph, not hard-coded hashes.
// Dynamic chunks (e.g. ZIP writer, importers) must remain lazy.
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
const [metaPath, htmlPath] = process.argv.slice(2);
const { outputs } = JSON.parse(await readFile(metaPath, 'utf8'));
const html = await readFile(htmlPath, 'utf8');
const preloads = new Set();
function visit(path) {
  if (preloads.has(path)) return;
  const output = outputs[path];
  if (!output) throw new Error('Missing esbuild output: ' + path);
  preloads.add(path);
  for (const dependency of output.imports) {
    if (dependency.kind === 'import-statement' && !dependency.external) visit(dependency.path);
  }
}
for (const entry of ['public/app.js', 'public/ui.js', 'public/dashboard.js']) {
  const path = Object.keys(outputs).find(k => outputs[k].entryPoint === entry);
  if (!path) throw new Error('Missing browser entry: ' + entry);
  visit(path);
}
// Entry scripts are discovered by the HTML parser. Hint only their otherwise
// delayed shared dependencies to avoid competing with the stylesheet.
const tags = [...preloads].filter(path => !outputs[path].entryPoint).map(path => `<link rel="modulepreload" fetchpriority="low" href="${basename(path)}">`).join('\n');
const marker = '<link rel="stylesheet" href="style.css">';
if (!html.includes(marker)) throw new Error('Cannot locate stylesheet link for preload hints');
await writeFile(htmlPath, html.replace(marker, marker + '\n' + tags));
