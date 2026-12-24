// Puts the whole app into one file, presentation.html, which opens with a double-click and works offline.
import { readFileSync as read, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const text = (p) => read(at(p), 'utf8');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');

export function build() {
  const css = text('css/app.css').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${read(at(f)).toString('base64')})`);
  return text('index.html')
    .replace('<link rel="stylesheet" href="css/app.css">', () => `<style>${css}</style>`)
    .replace('<script src="js/talk.js">', () => `<script id="talk" type="text/markdown">${safe(text('scripts/talk.md'))}</script>\n<script src="js/talk.js">`)
    .replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => `<script>${safe(text(f))}</script>`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(at('presentation.html'), build());
  console.log('Wrote presentation.html');
}
