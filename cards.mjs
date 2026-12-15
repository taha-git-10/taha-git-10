// Every card. Each function returns a Card (see kit.mjs); render.mjs turns it into light/dark SVG files.
import { createHash } from 'node:crypto';
import { Card, rng, wrap, fmtNum } from './kit.mjs';
import { glyphCells } from './pixelfont.mjs';
import { fmtDate, fmtRange } from './data.mjs';

const CW = 0.6; // JetBrains Mono advance = 0.6em

const label = (c, x, y, s, o = {}) => c.text(x, y, s, { size: 13, bold: true, fill: c.P.sub, ls: 2, ...o });

/* 1 ─ HEADER ─────────────────────────────────────────────────────────────── */
export function header(ctx) {
  const { cfg, P, photo } = ctx;
  const c = new Card(ctx, { id: 'header', w: 1280, h: 420, D: 12, title: `${cfg.name}: ${cfg.role[0].replace(/^\S+\s/, '')}, ${cfg.location.replace(/^\S+\s/, '')}` });
  const R = rng(7);
  c.frame();

  // photo: 40x40 grid of rounded squares in 7 accent shades; shades flip between light and dark mode
  const N = 40, px = 40, py = 30, pitch = 9, sz = 7;
  for (let i = 0; i < N * N; i++) c.rect(px + (i % N) * pitch, py + Math.floor(i / N) * pitch, sz, sz, { fill: P.lv[0], rx: 2 });
  for (let i = 0; i < N * N; i++) {
    if (!photo.mask[i]) continue;
    const r = Math.floor(i / N), k = i % N;
    const t = P.dark ? photo.lum[i] : 1 - photo.lum[i];
    c.rect(px + k * pitch, py + r * pitch, sz, sz, { fill: P.sh[Math.round(t * 6)], rx: 2, fx: 'pop', at: 0.1 + ((r + k) / 78) * 1.7 + R() * 0.12 });
  }
  if (photo.placeholder) c.text(px, 408, 'Placeholder portrait: add profile/photo.jpg', { size: 11, fill: P.sub });

  // name grid: random contribution graph, then the name lights up left -> right, then a light sweeps across
  const word = glyphCells(cfg.name), GX = 440, GY = 30, GW = 792, rows = 9;
  const cols = Math.max(33, word.w + 4), gp = GW / cols, gs = gp - 4;
  const c0 = Math.floor((cols - word.w) / 2), r0 = 1;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const v = R(), lvl = v < 0.42 ? 0 : v < 0.75 ? 1 : 2; // weak shades only, so the name stands out
    c.rect(GX + k * gp, GY + r * gp, gs, gs, { fill: P.lv[lvl], rx: 3, fx: 'pop', at: 0.1 + (k / cols) * 2.2 + R() * 0.25 });
  }
  for (const [x, y] of word.cells) c.rect(GX + (x + c0) * gp, GY + (y + r0) * gp, gs, gs, { fill: P.lv[4], rx: 3, fx: 'pop', at: 3.3 + x * (1.6 / word.w) });
  for (const [x, y] of word.cells) c.rect(GX + (x + c0) * gp, GY + (y + r0) * gp, gs, gs, { fill: '#FFFFFF', rx: 3, fx: 'glint', at: 6 + x * (2 / word.w) + y * 0.04, dur: 0.7 });

  const ty = GY + rows * gp + 34;
  cfg.role.forEach((line, i) => c.text(GX, ty + i * 27, line, { size: 17, bold: i === 0, fx: 'fade', at: 4.9 + i * 0.25, dur: 0.5 }));
  c.text(GX, ty + cfg.role.length * 27, cfg.location, { size: 17, fill: P.sub, fx: 'fade', at: 4.9 + cfg.role.length * 0.25, dur: 0.5 });
  return c;
}

/* 2 ─ ABOUT: git log --graph ─────────────────────────────────────────────── */
export function about(ctx) {
  const { cfg, P, model } = ctx;
  const items = cfg.about.order.map(id => cfg.projects.find(p => p.id === id));
  const bodyMax = Math.floor((1240 - 165) / (14 * CW));
  const blocks = items.map(p => ({ p, desc: wrap(p.description, bodyMax) }));
  const heights = blocks.map(b => 40 + 22 + b.desc.length * 21 + 22);
  const h = 92 + heights.reduce((a, b) => a + b, 0) + 12;
  const c = new Card(ctx, { id: 'about', w: 1280, h, D: 13, title: `About: git log of ${items.length} projects, newest first` });
  c.frame();
  [0, 1, 2].forEach(i => c.rect(28 + i * 18, 26, 12, 12, { fill: P.lv[i + 1], rx: 3 }));
  c.text(100, 38, '$ git log --graph --decorate', { size: 15, fill: P.sub, fx: 'fade', at: 0.1 });

  const lx = 52;
  c.rect(lx - 2, 100, 4, h - 100 - 40, { fill: P.lv[2], fx: 'grow', at: 0.4, dur: items.length * 1.0 });
  let top = 92;
  blocks.forEach(({ p, desc }, i) => {
    const t = 0.5 + i * 1.0, d = model.dates[p.id];
    const hash = createHash('sha1').update(`${p.title}|${d.value}`).digest('hex').slice(0, 7);
    c.rect(lx - 7, top + 1, 14, 14, { fill: i === 0 ? P.hi : P.lv[3], rx: 3, fx: 'pop', at: t });
    c.text(84, top + 14, hash, { size: 17, bold: true, fill: P.hi, fx: 'fade', at: t + 0.1 });
    if (i === 0) c.text(84 + 8 * 17 * CW, top + 14, '(HEAD -> main)', { size: 17, bold: true, fill: P.sh[P.dark ? 6 : 5], fx: 'fade', at: t + 0.1 });
    c.text(84 + 24 * 17 * CW, top + 14, p.title, { size: 17, bold: true, fx: 'fade', at: t + 0.15 });
    c.text(1240, top + 14, fmtDate(d.value), { size: 15, fill: P.sub, anchor: 'end', fx: 'fade', at: t + 0.15 });
    c.text(165, top + 40, p.tech.join(', '), { size: 14, fill: P.hi, bold: true, fx: 'fade', at: t + 0.3 });
    desc.forEach((l, k) => c.text(165, top + 62 + k * 21, l, { size: 14, fill: P.text, fx: 'fade', at: t + 0.4 + k * 0.1 }));
    top += heights[i];
  });
  if (model.sample.dates) c.sample();
  return c;
}

/* 3 ─ STACK ──────────────────────────────────────────────────────────────── */
export function stack(ctx) {
  const { cfg, P, icons } = ctx;
  const per = 8, gap = 16, tw = (1200 - gap * (per - 1)) / per, th = 136;
  const rows = Math.ceil(cfg.stack.length / per);
  const c = new Card(ctx, { id: 'stack', w: 1280, h: 76 + rows * (th + gap) + 8, D: 11, title: `Stack: ${cfg.stack.map(s => s.name).join(', ')}` });
  c.frame();
  label(c, 40, 42, 'STACK');
  cfg.stack.forEach((s, i) => {
    const x = 40 + (i % per) * (tw + gap), y = 64 + Math.floor(i / per) * (th + gap);
    c.g({ fx: 'flip', at: 0.3 + i * 0.22, dur: 0.5 }, () => {
      c.rect(x, y, tw, th, { fill: P.lv[0], rx: 12, stroke: P.border, sw: 2 });
      c.push(icons(s, x + tw / 2 - 22, y + 22, 44, P.hi));
      const lines = wrap(s.name, 15);
      lines.forEach((l, k) => c.text(x + tw / 2, y + (lines.length > 1 ? 98 : 108) + k * 17, l, { size: 13, bold: true, anchor: 'middle' }));
    });
  });
  return c;
}

/* 4 ─ STATS ──────────────────────────────────────────────────────────────── */
export function stats(ctx) {
  const { P, model } = ctx, s = model.stats;
  const items = [['commits', s.commits], ['PRs', s.prs], ['issues', s.issues], ['stars', s.stars], ['repos', s.repos]];
  const c = new Card(ctx, { id: 'stats', w: 630, h: 334, D: 12, title: 'Stats: ' + items.map(([k, v]) => `${v} ${k}`).join(', ') });
  c.frame();
  label(c, 28, 42, 'STATS');
  const max = Math.max(1, ...items.map(i => i[1])), B = 9, base = 272, colW = 114;
  items.forEach(([name, v], i) => {
    const cx = 30 + colW * i + colW / 2, n = v <= 0 ? 0 : Math.max(1, Math.round(B * Math.log1p(v) / Math.log1p(max)));
    for (let j = 0; j < n; j++) c.rect(cx - 32, base - (j + 1) * 20 + 3, 64, 17, { fill: P.lv[1 + Math.min(3, Math.floor(j * 0.4))], rx: 4, fx: 'drop', at: 0.3 + i * 0.35 + j * 0.08, dur: 0.35 });
    c.text(cx, base - n * 20 - 8, fmtNum(v), { size: 17, bold: true, anchor: 'middle', fx: 'fade', at: 0.5 + i * 0.35 + n * 0.08 });
    c.text(cx, base + 26, name, { size: 13, fill: P.sub, anchor: 'middle' });
  });
  c.text(28, 318, 'log scale', { size: 11, fill: P.sub });
  if (model.sample.stats) c.sample();
  return c;
}

/* 5 ─ LANGUAGES ──────────────────────────────────────────────────────────── */
export function langEntries(ctx) {
  const L = ctx.model.languages, total = L.reduce((a, b) => a + b.size, 0) || 1;
  const ents = L.slice(0, 5).map(l => ({ name: l.name, size: l.size }));
  const rest = L.slice(5).reduce((a, b) => a + b.size, 0);
  if (rest > 0) ents.push({ name: 'Other', size: rest });
  const raw = ents.map(e => (e.size / total) * 100), sq = raw.map(Math.floor);
  let left = 100 - sq.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) sq[i]++; });
  const k = ents.length - (rest > 0 ? 1 : 0); // entries that are not "Other"
  return ents.map((e, i) => ({
    ...e, pct: raw[i], squares: sq[i],
    color: e.name === 'Other' ? ctx.P.sh[0] : ctx.P.sh[k <= 1 ? 6 : Math.round(6 - i * (5 / (k - 1)))]
  }));
}

export function languages(ctx) {
  const { P, model } = ctx, ents = langEntries(ctx);
  const c = new Card(ctx, { id: 'languages', w: 630, h: 334, D: 12, title: 'Languages: ' + ents.map(e => `${e.name} ${e.pct.toFixed(1)}%`).join(', ') });
  c.frame();
  label(c, 28, 42, 'LANGUAGES');
  const cells = ents.flatMap((e, i) => Array(e.squares).fill(i));
  for (let k = 0; k < 100; k++) {
    const x = 28 + (k % 10) * 22, y = 64 + Math.floor(k / 10) * 22;
    c.rect(x, y, 19, 19, { fill: P.lv[0], rx: 4 });
    if (cells[k] != null) c.rect(x, y, 19, 19, { fill: ents[cells[k]].color, rx: 4, fx: 'pop', at: 0.3 + k * 0.035, dur: 0.3 });
  }
  ents.forEach((e, i) => {
    const y = 84 + i * 34;
    c.g({ fx: 'fade', at: 0.5 + i * 0.4 }, () => {
      c.rect(290, y - 12, 14, 14, { fill: e.color, rx: 3 });
      c.text(314, y, e.name, { size: 15, bold: true });
      c.text(602, y, e.pct >= 10 ? e.pct.toFixed(0) + '%' : e.pct.toFixed(1) + '%', { size: 15, fill: P.sub, anchor: 'end' });
    });
  });
  c.text(290, 318, '1 square = 1%', { size: 11, fill: P.sub });
  if (model.sample.languages) c.sample();
  return c;
}

/* 6 ─ STREAK ─────────────────────────────────────────────────────────────── */
export function streak(ctx) {
  const { P, model } = ctx, days = model.calendar, S = model.streak;
  const c = new Card(ctx, { id: 'streak', w: 1280, h: 282, D: 13, title: `Contribution streak: ${S.total} contributions in the past year, current streak ${S.current.length} days, longest streak ${S.longest.length} days` });
  c.frame();
  label(c, 40, 42, 'CONTRIBUTIONS · PAST YEAR');
  const x0 = 76, y0 = 84, pitch = 17, off = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => c.text(40, y0 + (i * 2 + 1) * pitch + 11, d, { size: 11, fill: P.sub }));
  const pos = new Map();
  let lastMonth = -1;
  days.forEach((d, i) => {
    const col = Math.floor((i + off) / 7), row = (i + off) % 7, x = x0 + col * pitch, y = y0 + row * pitch;
    pos.set(d.date, [x, y]);
    c.rect(x, y, 14, 14, { fill: P.lv[d.level], rx: 3, fx: 'pop', at: 0.1 + col * 0.04 + row * 0.012, dur: 0.3 });
    const mo = +d.date.slice(5, 7);
    if (row === 0 && mo !== lastMonth && col < 51) { lastMonth = mo; c.text(x, 70, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][mo - 1], { size: 11, fill: P.sub }); }
  });
  // the longest streak lights up one day at a time
  if (S.longest.length) {
    const inWin = days.filter(d => d.date >= S.longest.start && d.date <= S.longest.end);
    const dt = Math.min(0.12, 3.2 / Math.max(1, inWin.length));
    inWin.forEach((d, i) => { const [x, y] = pos.get(d.date); c.rect(x - 0.5, y - 0.5, 15, 15, { fill: P.lv[4], stroke: P.text, sw: 1.5, rx: 3, fx: 'pop', at: 3.4 + i * dt, dur: 0.3 }); });
  }
  // legend
  const lgx = x0 + 53 * pitch - 7 * 17 - 70;
  c.text(lgx, 234, 'Less', { size: 11, fill: P.sub });
  P.lv.forEach((col, i) => c.rect(lgx + 34 + i * 17, 223, 14, 14, { fill: col, rx: 3 }));
  c.text(lgx + 34 + 5 * 17 + 4, 234, 'More', { size: 11, fill: P.sub });
  // numbers
  const days_ = n => `${n} ${n === 1 ? 'day' : 'days'}`;
  const blocks = [
    ['TOTAL CONTRIBUTIONS', fmtNum(S.total), `${fmtDate(S.from)} – ${fmtDate(S.to)}`],
    ['CURRENT STREAK', days_(S.current.length), S.current.length ? fmtRange(S.current.start, S.current.end) : 'No active streak'],
    ['LONGEST STREAK', days_(S.longest.length), S.longest.length ? fmtRange(S.longest.start, S.longest.end) : 'None yet']
  ];
  blocks.forEach(([l, v, d], i) => {
    const y = 54 + i * 76;
    c.text(1000, y, l, { size: 12, bold: true, fill: P.sub, ls: 1, fx: 'fade', at: 2.4 + i * 0.5 });
    c.text(1000, y + 32, v, { size: 28, bold: true, fill: i === 2 ? P.hi : P.text, fx: 'fade', at: 2.6 + i * 0.5 });
    c.text(1000, y + 52, d, { size: 12, fill: P.sub, fx: 'fade', at: 2.8 + i * 0.5 });
  });
  if (model.sample.streak) c.sample();
  return c;
}

/* 7 ─ PROJECTS ───────────────────────────────────────────────────────────── */
export function projectsHeading(ctx) {
  const { P, cfg } = ctx;
  const c = new Card(ctx, { id: 'projects-heading', w: 1280, h: 112, D: 11, title: 'Projects' });
  c.frame();
  c.text(40, 60, 'PROJECTS', { size: 34, bold: true, fx: 'fade', at: 0.2 });
  c.text(40, 90, `${cfg.projects.length} repositories · click a card to open it`, { size: 15, fill: P.sub, fx: 'fade', at: 0.6 });
  for (let i = 0; i < 24; i++) c.rect(740 + i * 21, 40 + (i % 2) * 0 , 17, 17, { fill: P.lv[(i * 7 + 3) % 5], rx: 4, fx: 'pop', at: 0.3 + i * 0.07, dur: 0.3 });
  for (let i = 0; i < 24; i++) c.rect(740 + i * 21, 61, 17, 17, { fill: P.lv[(i * 3 + 1) % 5], rx: 4, fx: 'pop', at: 0.6 + i * 0.07, dur: 0.3 });
  return c;
}

const PW = 630, PCHARS = Math.floor((PW - 56) / (14 * CW));
export function projectHeight(ctx) {
  return Math.max(...ctx.cfg.projects.map(p => 104 + wrap(p.description, PCHARS).length * 22 + 16 + 26 + 26));
}

export function project(ctx, i) {
  const { P, cfg, langColor } = ctx, p = cfg.projects[i];
  const c = new Card(ctx, { id: `project-${i + 1}`, w: PW, h: projectHeight(ctx), D: 12, title: `${p.name}: ${p.language}. ${p.description}` });
  c.frame();
  // tiny 3x3 repo glyph
  for (let k = 0; k < 9; k++) c.rect(28 + (k % 3) * 9, 28 + Math.floor(k / 3) * 9, 7, 7, { fill: P.lv[(k * 2 + i) % 4 + 1], rx: 2, fx: 'pop', at: 0.2 + k * 0.06, dur: 0.3 });
  c.text(68, 50, p.name, { size: 20, bold: true, fx: 'fade', at: 0.4 });
  c.rect(28, 66, 12, 12, { fill: langColor(p.language), rx: 3, fx: 'pop', at: 0.7, dur: 0.3 });
  c.text(48, 77, p.language, { size: 13, fill: P.sub, fx: 'fade', at: 0.7 });
  wrap(p.description, PCHARS).forEach((l, k) => c.text(28, 112 + k * 22, l, { size: 14, fx: 'fade', at: 0.9 + k * 0.18 }));
  let x = 28;
  const ty = c.h - 52;
  p.tags.forEach((t, k) => {
    const w = t.length * 12 * CW + 20;
    c.g({ fx: 'pop', at: 1.8 + k * 0.2 }, () => {
      c.rect(x, ty, w, 26, { fill: P.lv[0], rx: 7, stroke: P.border, sw: 1.5 });
      c.text(x + w / 2, ty + 17.5, t, { size: 12, fill: P.hi, bold: true, anchor: 'middle' });
    });
    x += w + 8;
  });
  return c;
}

/* 8 ─ LINKS ──────────────────────────────────────────────────────────────── */
export function link(ctx, i) {
  const { P, cfg, icons } = ctx, l = cfg.links[i];
  const c = new Card(ctx, { id: `link-${l.id}`, w: 300, h: 100, D: 10, title: `${l.label}: ${l.handle}` });
  c.frame();
  c.g({ fx: 'pop', at: 0.2 + i * 0.25, dur: 0.4 }, () => {
    c.rect(20, 22, 56, 56, { fill: P.lv[0], rx: 12, stroke: P.border, sw: 2 });
    c.push(icons(l, 32, 34, 32, P.hi));
  });
  c.text(92, 48, l.label, { size: 22, bold: true, fx: 'fade', at: 0.5 + i * 0.25 });
  c.text(92, 72, l.handle, { size: 13, fill: P.sub, fx: 'fade', at: 0.7 + i * 0.25 });
  for (let k = 0; k < 4; k++) c.rect(262 + (k % 2) * 10, 14 + Math.floor(k / 2) * 10, 7, 7, { fill: P.lv[k + 1], rx: 2, fx: 'pop', at: 1 + i * 0.25 + k * 0.1, dur: 0.3 });
  return c;
}

/* 9 ─ FOOTER ─────────────────────────────────────────────────────────────── */
export function footer(ctx) {
  const { P, cfg } = ctx, cmd = cfg.footer.command;
  const c = new Card(ctx, { id: 'footer', w: 1280, h: 200, D: 11, title: `$ ${cmd}: ${cfg.footer.done}` });
  c.frame();
  const sz = 22, cw = sz * CW;
  c.text(40, 62, '$', { size: sz, bold: true, fill: P.hi });
  [...cmd].forEach((ch, i) => { if (ch !== ' ') c.text(40 + (i + 2) * cw, 62, ch, { size: sz, fx: 'fade', at: 0.4 + i * 0.05, dur: 0.1 }); });
  const n = 60;
  for (let i = 0; i < n; i++) {
    c.rect(40 + i * 19, 94, 15, 15, { fill: P.lv[0], rx: 3 });
    c.rect(40 + i * 19, 94, 15, 15, { fill: P.lv[1 + Math.min(3, Math.floor((i / n) * 4))], rx: 3, fx: 'pop', at: 1.8 + i * 0.04, dur: 0.25 });
  }
  c.text(1240, 108, '100%', { size: 16, bold: true, anchor: 'end', fx: 'fade', at: 4.3 });
  c.text(40, 160, cfg.footer.done, { size: sz, bold: true, fill: P.hi, fx: 'fade', at: 4.6, dur: 0.5 });
  return c;
}
