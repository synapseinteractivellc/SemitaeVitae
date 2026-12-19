import { projectFile } from './world-sample.mjs';

export async function openSample(page, body) {
  // No server, production files or browser saves are changed. Only substitute the bundle.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://world.invalid') return route.abort();
    if (url.pathname === '/js/generated/content.bundle.js') {
      return route.fulfill({ contentType: 'application/javascript', body });
    }
    if (!/^\/(game\.html|(?:js|css)\/[\w./-]+\.(?:js|css))$/.test(url.pathname)) return route.abort();
    return route.fulfill({ path: projectFile(url.pathname.slice(1)) });
  });
  await page.goto('https://world.invalid/game.html');
}
