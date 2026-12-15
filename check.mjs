// Validates every SVG in profile/cards (well-formed XML, GitHub's rules) and the README references.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'profile/cards');
const problems = [];
const bad = (f, m) => problems.push(`${f}: ${m}`);

function wellFormed(src) {
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const stack = [];
  let last = 0, m, roots = 0;
  const text = t => { if (t.includes('<')) throw new Error('stray "<" in text'); if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(t)) throw new Error('bare "&" in text'); };
  while ((m = re.exec(src))) {
    text(src.slice(last, m.index));
    last = re.lastIndex;
    if (!m[2]) continue;
    const [, close, name, attrs, self] = m;
    if (close) { if (stack.pop() !== name) throw new Error(`mismatched </${name}>`); }
    else {
      const names = [...attrs.matchAll(/([\w:-]+)\s*=/g)].map(a => a[1]);
      if (new Set(names).size !== names.length) throw new Error(`duplicate attribute on <${name}>`);
      if (!stack.length) roots++;
      if (!self) stack.push(name);
    }
  }
  text(src.slice(last));
  if (stack.length) throw new Error(`unclosed <${stack.at(-1)}>`);
  if (roots !== 1) throw new Error('expected exactly one root element');
}

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.svg')) : [];
if (!files.length) bad('profile/cards', 'no SVG files, run "npm run render"');
for (const f of files) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  try { wellFormed(s); } catch (e) { bad(f, e.message); }
  if (!/^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(s)) bad(f, 'root is not an <svg> with xmlns');
  if (!/viewBox="0 0 \d+ \d+"/.test(s) || !/ width="\d+"/.test(s) || !/ height="\d+"/.test(s)) bad(f, 'missing width/height/viewBox');
  if (/<script|<foreignObject|\son\w+\s*=/i.test(s)) bad(f, 'contains script / foreignObject / event handler');
  if (/<image|<use|<link|@import|url\(\s*["']?(https?:|\/\/|\.\.?\/)|href\s*=|:hover/i.test(s)) bad(f, 'references an outside file or uses hover');
  if (!/<title id="t">[^<]+<\/title>/.test(s)) bad(f, 'missing <title> (accessible name)');
  const names = [...s.matchAll(/animation:(k\d+) /g)].map(m => m[1]);
  for (const n of new Set(names)) if (!s.includes(`@keyframes ${n}{`)) bad(f, `animation ${n} has no @keyframes`);
  if (!s.includes('prefers-reduced-motion:reduce')) bad(f, 'no prefers-reduced-motion rule');
  const dur = [...s.matchAll(/ (\d+(?:\.\d+)?)s ease-out infinite/g)].map(m => +m[1]);
  if (dur.some(d => d < 10 || d > 14)) bad(f, `loop length outside 10-14s: ${[...new Set(dur)]}`);
  if (s.length > 1.5e6) bad(f, `very large (${(s.length / 1e6).toFixed(1)} MB)`);
  if (/<text/.test(s) && !/@font-face/.test(s)) console.warn(`  note: ${f} has no embedded font (run npm install, then render)`);
}
const readme = path.join(root, 'README.md');
if (fs.existsSync(readme)) {
  const md = fs.readFileSync(readme, 'utf8');
  for (const m of md.matchAll(/(?:srcset|src)="(profile\/cards\/[^"]+)"/g)) if (!fs.existsSync(path.join(root, m[1]))) bad('README.md', `missing ${m[1]}`);
  for (const m of md.matchAll(/<img [^>]*>/g)) if (!/ alt="[^"]+"/.test(m[0])) bad('README.md', 'image without alt text');
}
if (problems.length) { console.error(`✗ ${problems.length} problem(s):\n  ` + problems.join('\n  ')); process.exit(1); }
console.log(`✓ ${files.length} SVGs valid (well-formed, no scripts/hover/outside files, keyframes defined, loops 10-14s, reduced-motion rule) and README references resolve.`);
