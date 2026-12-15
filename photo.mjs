// Photo -> 40x40 grid. Returns { mask, lum }: mask[i]=1 where there is subject, lum[i]=0..1 brightness.
import fs from 'node:fs';
import path from 'node:path';

export const N = 40;

export async function loadPhoto(cfg, root) {
  const p = path.resolve(root, cfg.photo.path);
  if (!fs.existsSync(p)) {
    console.warn(`! No photo at ${cfg.photo.path}: drawing a placeholder portrait. Add your photo there and re-run.`);
    return placeholder();
  }
  let sharp;
  try { sharp = (await import('sharp')).default; } catch {
    console.warn('! sharp is not installed: drawing a placeholder portrait. Run "npm install".');
    return placeholder();
  }
  const upright = await sharp(p).rotate().toBuffer();
  let img = sharp(upright);
  const c = cfg.photo.crop;
  if (c) {
    const m = await sharp(upright).metadata();
    img = img.extract({
      left: Math.round(c.left * m.width), top: Math.round(c.top * m.height),
      width: Math.round(c.width * m.width), height: Math.round(c.height * m.height)
    });
  }
  const { data } = await img
    .resize(N, N, { fit: 'cover', position: c ? 'centre' : sharp.strategy.attention })
    .flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return analyse(data, N, cfg.photo.threshold ?? 34);
}

/** px: RGB bytes (n*n*3). */
export function analyse(px, n, threshold = 34) {
  const at = (x, y) => (y * n + x) * 3;
  const ring = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (x < 2 || y < 2 || x >= n - 2 || y >= n - 2) ring.push(at(x, y));
  const med = ch => { const v = ring.map(i => px[i + ch]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const bg = [med(0), med(1), med(2)];
  let mask = new Uint8Array(n * n);
  const lum = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = at(x, y), k = y * n + x;
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    lum[k] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    mask[k] = Math.hypot(r - bg[0], g - bg[1], b - bg[2]) > threshold ? 1 : 0;
  }
  const around = (m, x, y) => { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && m[(y + dy) * n + x + dx] !== undefined && x + dx >= 0 && x + dx < n) s += m[(y + dy) * n + x + dx]; return s; };
  for (let pass = 0; pass < 2; pass++) {       // drop specks, fill pin-holes
    const next = mask.slice();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = around(mask, x, y), k = y * n + x;
      if (mask[k] && s < 3) next[k] = 0;
      if (!mask[k] && s >= 6) next[k] = 1;
    }
    mask = next;
  }
  const v = [];
  for (let k = 0; k < n * n; k++) if (mask[k]) v.push(lum[k]);
  v.sort((a, b) => a - b);
  const lo = v[Math.floor(v.length * 0.04)] ?? 0, hi = v[Math.floor(v.length * 0.96)] ?? 1;
  for (let k = 0; k < n * n; k++) lum[k] = Math.min(1, Math.max(0, (lum[k] - lo) / Math.max(0.05, hi - lo)));
  return { mask, lum };
}

/** Generic pixel-portrait used until a real photo is added. */
export function placeholder() {
  const mask = new Uint8Array(N * N), lum = new Float32Array(N * N);
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x;
    let ink = -1;
    if (ell(x, y, 20, 40, 17, 11)) ink = 0.6;                       // shoulders
    if (x >= 17 && x <= 23 && y >= 26 && y <= 31) ink = 0.45;       // neck
    if (ell(x, y, 20, 16, 9.5, 12)) ink = 0.3;                      // face
    if (ell(x, y, 20, 12, 10.5, 9) && y < 10) ink = 0.92;           // hair
    if ((x === 16 || x === 24) && (y === 16 || y === 17)) ink = 0.9; // eyes
    if (y === 14 && ((x >= 14 && x <= 18) || (x >= 22 && x <= 26))) ink = 0.75; // brows
    if (y === 23 && x >= 17 && x <= 23) ink = 0.7;                  // mouth
    if (ink >= 0) { mask[k] = 1; lum[k] = 1 - ink; }
  }
  return { mask, lum, placeholder: true };
}
