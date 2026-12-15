// JetBrains Mono, cut down to the characters a card uses, returned as @font-face CSS.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

let ready;
const cache = new Map();

async function init() {
  if (ready) return ready;
  ready = (async () => {
    try {
      const subset = (await import('subset-font')).default;
      const require = createRequire(import.meta.url);
      const dir = path.join(path.dirname(require.resolve('@fontsource/jetbrains-mono/package.json')), 'files');
      const files = {};
      for (const w of [400, 700]) files[w] = fs.readFileSync(path.join(dir, `jetbrains-mono-latin-${w}-normal.woff`));
      return { subset, files };
    } catch (e) {
      console.warn(`! Font embedding skipped (${e.code || e.message}). Run "npm install" so cards embed JetBrains Mono.`);
      return null;
    }
  })();
  return ready;
}

export async function embedFont(chars) {
  const f = await init();
  if (!f) return '';
  let css = '';
  for (const w of [400, 700]) {
    const set = chars[w];
    if (!set || set.size < 2) continue;
    const text = [...set].sort().join('');
    const key = `${w}:${text}`;
    if (!cache.has(key)) cache.set(key, (await f.subset(f.files[w], text, { targetFormat: 'woff2' })).toString('base64'));
    css += `@font-face{font-family:JBM;font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${cache.get(key)}) format("woff2")}`;
  }
  return css;
}
