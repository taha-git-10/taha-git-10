// Small SVG toolkit: palette maths, text wrapping and the Card class with a CSS-keyframe motion registry.
import { embedFont } from './font.mjs';

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r2 = n => Math.round(n * 100) / 100;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
};

/** n shades interpolated through the four non-empty levels (index 0 = weakest, n-1 = strongest). */
export function shades(levels, n = 7) {
  const st = levels.slice(1);
  return Array.from({ length: n }, (_, i) => {
    const p = (i / (n - 1)) * (st.length - 1);
    const k = Math.min(Math.floor(p), st.length - 2);
    return mix(st[k], st[k + 1], p - k);
  });
}

export function makePalette(name, t) {
  return { name, dark: name === 'dark', card: t.card, border: t.border, text: t.text, sub: t.sub, lv: t.levels, hi: t.levels[3], sh: shades(t.levels, 7) };
}

export function wrap(str, max) {
  const lines = [];
  let cur = '';
  for (const w of str.split(/\s+/)) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function fmtNum(n) {
  if (n >= 100000) return Math.round(n / 1000) + 'k';
  if (n >= 10000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
}

// ---- motion -----------------------------------------------------------------
// Every card loops: build (ripple of per-element start times) -> hold -> clear (all together) -> build again.
// All elements share one duration D, so start times are encoded in the keyframe percentages (no animation-delay),
// which keeps every loop perfectly in sync. Resting (non-animated) state is always the finished card.
const KINDS = {
  pop:  { from: 'opacity:0;transform:scale(.2)', to: 'opacity:1;transform:scale(1)', over: 'opacity:1;transform:scale(1.18)', clear: 'opacity:0;transform:scale(.2)' },
  flip: { from: 'opacity:0;transform:scaleX(0)', to: 'opacity:1;transform:scaleX(1)', clear: 'opacity:0;transform:scaleX(0)' },
  drop: { from: 'opacity:0;transform:translateY(-28px)', to: 'opacity:1;transform:translateY(0)', clear: 'opacity:0;transform:translateY(12px)' },
  fade: { from: 'opacity:0', to: 'opacity:1', clear: 'opacity:0' },
  grow: { from: 'opacity:1;transform:scaleY(0)', to: 'opacity:1;transform:scaleY(1)', clear: 'opacity:0;transform:scaleY(1)', origin: '50% 0%' },
  glint: {}
};

export class Card {
  constructor(ctx, { id, w, h, D = 12, title }) {
    Object.assign(this, { ctx, P: ctx.P, id, w, h, D, title });
    this.out = [];
    this.motion = new Map();
    this.chars = { 400: new Set(' '), 700: new Set(' ') };
    this.sampleLabel = false;
  }

  push(s) { this.out.push(s); return this; }

  /** Register a motion; returns the class string to put on the element. */
  fx(kind, at = 0, dur = 0.45) {
    const D = this.D;
    const s = Math.min(84, Math.round((at / D) * 200) / 2);
    const e = Math.min(88, Math.max(s + 0.5, Math.round(((at + dur) / D) * 200) / 2));
    const key = `${kind}|${s}|${e}`;
    if (!this.motion.has(key)) this.motion.set(key, { idx: this.motion.size, kind, s, e });
    return (kind === 'glint' ? 'g a m' : 'a m') + this.motion.get(key).idx;
  }

  frame() {
    return this.push(`<rect x="1" y="1" width="${this.w - 2}" height="${this.h - 2}" rx="14" fill="${this.P.card}" stroke="${this.P.border}" stroke-width="2"/>`);
  }

  cls(o) { return o.fx ? this.fx(o.fx, o.at ?? 0, o.dur) : o.cls || ''; }

  rect(x, y, w, h, o = {}) {
    const c = this.cls(o);
    return this.push(`<rect${c ? ` class="${c}"` : ''} x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"${o.rx ? ` rx="${o.rx}"` : ''} fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 1}"` : ''}${o.op != null ? ` fill-opacity="${o.op}"` : ''}/>`);
  }

  path(d, o = {}) {
    const c = this.cls(o);
    return this.push(`<path${c ? ` class="${c}"` : ''} d="${d}" fill="${o.fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 1.5}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`);
  }

  text(x, y, str, o = {}) {
    const bold = !!o.bold;
    for (const ch of str) this.chars[bold ? 700 : 400].add(ch);
    const c = this.cls(o);
    return this.push(`<text${c ? ` class="${c}"` : ''} x="${r2(x)}" y="${r2(y)}" font-size="${o.size || 16}"${bold ? ' font-weight="700"' : ''} fill="${o.fill || this.P.text}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(str)}</text>`);
  }

  g(o, fn) {
    const c = this.cls(o);
    this.push(`<g${c ? ` class="${c}"` : ''}>`);
    fn();
    return this.push('</g>');
  }

  sample() { this.sampleLabel = true; return this; }

  motionCss() {
    const D = this.D;
    let css = '';
    for (const { idx, kind, s, e } of this.motion.values()) {
      let frames;
      if (kind === 'glint') {
        frames = `0%,${s}%{opacity:0}${r2(s + (e - s) * 0.4)}%{opacity:.75}${e}%,100%{opacity:0}`;
      } else {
        const k = KINDS[kind];
        const mid = k.over ? `${r2(s + (e - s) * 0.65)}%{${k.over}}` : '';
        frames = `0%,${s}%{${k.from}}${mid}${e}%{${k.to}}90%{${k.to}}94%,100%{${k.clear}}`;
      }
      css += `@keyframes k${idx}{${frames}}.m${idx}{animation:k${idx} ${D}s ease-out infinite${KINDS[kind].origin ? `;transform-origin:${KINDS[kind].origin}` : ''}}`;
    }
    return css;
  }

  async svg() {
    if (this.sampleLabel) this.text(this.w - 20, this.h - 14, 'Sample data', { size: 11, fill: this.P.sub, anchor: 'end' });
    const fonts = await embedFont(this.chars);
    const css = `${fonts}text{font-family:JBM,"JetBrains Mono","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}.a{transform-box:fill-box;transform-origin:center}.g{opacity:0}${this.motionCss()}@media (prefers-reduced-motion:reduce){.a{animation:none!important}}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-labelledby="t"><title id="t">${esc(this.title)}</title><style>${css}</style>${this.out.join('')}</svg>\n`;
  }
}
