// Local preview: every card in light and dark at GitHub's README width. `npm run preview`, then open the link.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadModel } from './lib/data.mjs';
import { buildLayout } from './lib/layout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'profile/config.json'), 'utf8'));
const layout = buildLayout(cfg, loadModel(cfg, root));
const port = +process.env.PORT || 4173;

export function page(src = f => `/profile/cards/${f}`, width = 830) {
  const col = mode => `<section class="${mode}"><h2>${mode} mode</h2><div class="readme">${layout.map(row =>
    `<p>${row.map(it => `<img src="${src(`${it.id}-${mode}.svg`)}" alt="${it.alt.replace(/"/g, '&quot;')}" style="width:${it.w}">`).join(' ')}</p>`).join('')}</div></section>`;
  return `<!doctype html><meta charset="utf-8"><title>Profile README preview</title>
<style>body{margin:0;font:14px system-ui;display:flex;flex-wrap:wrap;gap:24px;justify-content:center;padding:24px;background:#888}
section{border-radius:8px;padding:0 16px 16px}.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3}
h2{font-size:12px;text-transform:uppercase;letter-spacing:.08em;opacity:.6}.readme{width:${width}px}
.readme p{margin:0 0 16px;text-align:center;font-size:0}.readme img{max-width:100%;vertical-align:top;margin:0 .4%}</style>
${col('light')}${col('dark')}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/') { res.setHeader('content-type', 'text/html'); return res.end(page(undefined, +url.searchParams.get('w') || 830)); }
    const f = path.join(root, path.normalize(decodeURIComponent(url.pathname)));
    if (!f.startsWith(path.join(root, 'profile/cards')) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('content-type', 'image/svg+xml'); res.end(fs.readFileSync(f));
  }).listen(port, () => console.log(`Preview: http://localhost:${port}/   (add ?w=1012 to change the README width)`));
}
