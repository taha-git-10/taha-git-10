// Draws every card twice (light + dark) into profile/cards/ and writes README.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePalette } from './lib/kit.mjs';
import { loadModel } from './lib/data.mjs';
import { loadPhoto } from './lib/photo.mjs';
import { makeIcons } from './lib/icons.mjs';
import * as K from './lib/cards.mjs';
import { buildLayout, readme } from './lib/layout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'profile/config.json'), 'utf8'));
const model = loadModel(cfg, root);
const photo = await loadPhoto(cfg, root);
const icons = await makeIcons();
const out = path.join(root, 'profile/cards');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

if (!model.fetched) console.warn('! No profile/data/github.json: stats, languages, streak and dates use SAMPLE data (labelled on the cards).');

let files = 0, bytes = 0;
for (const name of ['light', 'dark']) {
  const P = makePalette(name, cfg.theme[name]);
  const ctx = { cfg, P, model, photo, icons };
  const lc = K.langEntries(ctx);
  ctx.langColor = n => lc.find(e => e.name === n)?.color || P.hi;
  const list = [
    K.header(ctx), K.about(ctx), K.stack(ctx), K.stats(ctx), K.languages(ctx), K.streak(ctx), K.projectsHeading(ctx),
    ...cfg.projects.map((_, i) => K.project(ctx, i)),
    ...cfg.links.map((_, i) => K.link(ctx, i)),
    K.footer(ctx)
  ];
  for (const card of list) {
    const svg = await card.svg();
    fs.writeFileSync(path.join(out, `${card.id}-${name}.svg`), svg);
    files++; bytes += svg.length;
  }
}
fs.writeFileSync(path.join(root, 'README.md'), readme(buildLayout(cfg, model)));
console.log(`Rendered ${files} SVGs (${(bytes / 1024).toFixed(0)} KB) + README.md${model.fetched ? ` from data fetched ${model.fetchedAt}` : ' with sample data'}`);
