import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Start with a fresh output directory. Only publish pages and their local
// script/style dependencies, never source catalogs, tests or build tools.
const root = fileURLToPath(new URL('../', import.meta.url));
const target = join(root, '_site');
const files = new Set(['index.html', 'game.html', 'docs/principles-of-ascension.html']);
for (const page of [...files]) {
  const html = readFileSync(join(root, page), 'utf8');
  for (const [, url] of html.matchAll(/<(?:link rel="stylesheet" href|script src)="([^"]+)"/g)) {
    const path = new URL(url, 'https://local.invalid/' + page).pathname.slice(1);
    if (!/^(js\/[\w./-]+\.js|css\/[\w.-]+\.css)$/.test(path)) throw new Error('Unexpected asset ' + url);
    files.add(path);
  }
}
mkdirSync(target);
for (const path of files) {
  const output = join(target, path);
  mkdirSync(dirname(output), { recursive: true });
  copyFileSync(join(root, path), output);
}
console.log('Staged ' + files.size + ' files for Pages.');
