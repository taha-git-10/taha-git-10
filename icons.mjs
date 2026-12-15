// Logos from simple-icons; a simple 24px line icon is drawn when simple-icons has no logo.
const LINE = {
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  java: '<path d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c1 1.5-1 2.5 0 4M12 3c1 1.5-1 2.5 0 4"/>',
  oop: '<rect x="3" y="3" width="8" height="7" rx="1.5"/><rect x="13" y="14" width="8" height="7" rx="1.5"/><path d="M7 10v7h6"/>',
  wave: '<path d="M2 12h3l2-6 3 12 3-9 2 5 2-2h5"/>',
  qoder: '<circle cx="11" cy="11" r="7.5"/><path d="M15.5 15.5L21 21"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-7M12 13c0-2 1.5-3 3-3s3 1 3 3v4"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
  github: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="9" r="2.5"/><path d="M6 7.5v9M18 11.5c0 4-6 3-12 5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  generic: '<rect x="4" y="4" width="16" height="16" rx="3"/>'
};

export async function makeIcons() {
  const bySlug = new Map();
  try {
    const si = await import('simple-icons');
    for (const v of Object.values(si)) if (v && v.slug && v.path) bySlug.set(v.slug, v);
  } catch {
    console.warn('! simple-icons not installed: using line icons for every logo. Run "npm install".');
  }
  /** Returns SVG markup for an icon of `size` px with its top-left at (x,y). */
  return function icon(spec, x, y, size, color) {
    const hit = (spec.slugs || []).map(s => bySlug.get(s)).find(Boolean);
    const k = size / 24;
    if (hit) return `<g transform="translate(${x} ${y}) scale(${k.toFixed(4)})"><path d="${hit.path}" fill="${color}"/></g>`;
    const body = LINE[spec.fallback] || LINE.generic;
    return `<g transform="translate(${x} ${y}) scale(${k.toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  };
}
