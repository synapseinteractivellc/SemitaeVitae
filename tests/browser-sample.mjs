import { projectFile } from './world-sample.mjs';
import { readFileSync } from 'node:fs';

export async function openSample(page, body, measure = false) {
  // Serve a test bundle in isolation. Optional timers wrap the actual index scripts.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://world.invalid') return route.abort();
    if (!/^\/(game\.html|(?:js|css)\/[\w./-]+\.(?:js|css))$/.test(url.pathname)) return route.abort();
    const generated = url.pathname === '/js/generated/content.bundle.js';
    const metric = generated ? 'catalog' : url.pathname === '/js/content/world.js' ? 'world'
      : url.pathname === '/js/skills.js' ? 'skills' : null;
    if (measure && metric) {
      const source = generated ? body : readFileSync(projectFile(url.pathname.slice(1)), 'utf8');
      return route.fulfill({ contentType: 'application/javascript',
        body: `'use strict';performance.mark('${metric}');\n${source}\nperformance.measure('${metric}', '${metric}');` });
    }
    if (generated) return route.fulfill({ contentType: 'application/javascript', body });
    return route.fulfill({ path: projectFile(url.pathname.slice(1)) });
  });
  await page.goto('https://world.invalid/game.html');
}
