// Turns profile/data/github.json (or sample data) into the numbers the cards draw.
import fs from 'node:fs';
import path from 'node:path';
import { rng } from './kit.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (d, withYear = true) => { const [y, m, dd] = d.split('-').map(Number); return `${MON[m - 1]} ${dd}${withYear ? ', ' + y : ''}`; };
export const fmtRange = (a, b) => a === b ? fmtDate(a) : (a.slice(0, 4) === b.slice(0, 4) ? `${fmtDate(a, false)} – ${fmtDate(b)}` : `${fmtDate(a)} – ${fmtDate(b)}`);
const iso = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

export function repoKey(url) { return url.replace(/\.git$/, '').split('/').pop().toLowerCase(); }

function sampleCalendar(today) {
  const R = rng(2026), dow = new Date(today + 'T00:00:00Z').getUTCDay();
  const start = addDays(today, -(52 * 7 + dow));
  const days = [];
  for (let i = 0; i <= 52 * 7 + dow; i++) {
    const p = 0.28 + 0.3 * Math.sin(i / 23) + (i > 200 && i < 221 ? 0.9 : 0);
    days.push({ date: addDays(start, i), count: R() < p ? 1 + Math.floor(R() * R() * 9) : 0 });
  }
  return days;
}

export function streaks(days, today) {
  const ds = days.filter(d => d.date <= today);
  let best = { length: 0 }, run = null;
  for (const d of ds) {
    if (d.count > 0) { run = run ? { ...run, end: d.date, length: run.length + 1 } : { start: d.date, end: d.date, length: 1 }; if (run.length > best.length) best = run; }
    else run = null;
  }
  let i = ds.length - 1;
  if (i > 0 && ds[i].count === 0) i--;
  let cur = { length: 0 };
  if (i >= 0 && ds[i].count > 0) {
    let j = i;
    while (j > 0 && ds[j - 1].count > 0) j--;
    cur = { start: ds[j].date, end: ds[i].date, length: i - j + 1 };
  }
  return { total: ds.reduce((a, d) => a + d.count, 0), current: cur, longest: best, from: ds[0]?.date, to: ds.at(-1)?.date };
}

function levels(days) {
  const nz = days.map(d => d.count).filter(c => c > 0).sort((a, b) => a - b);
  const q = f => nz[Math.min(nz.length - 1, Math.floor(nz.length * f))] ?? 0;
  const [a, b, c] = [q(0.25), q(0.5), q(0.75)];
  return days.map(d => ({ ...d, level: d.count === 0 ? 0 : d.count <= a ? 1 : d.count <= b ? 2 : d.count <= c ? 3 : 4 }));
}

export function loadModel(cfg, root) {
  const file = path.resolve(root, 'profile/data/github.json');
  const gh = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const today = iso(new Date());
  const m = { fetched: !!gh, fetchedAt: gh?.fetchedAt || null, sample: { stats: !gh, languages: !gh, streak: !gh, dates: false } };

  m.stats = gh
    ? { commits: gh.totals.commits, prs: gh.totals.prs, issues: gh.totals.issues, stars: gh.repos.stars, repos: gh.repos.totalCount }
    : { commits: 214, prs: 12, issues: 6, stars: 9, repos: 14 };

  const langs = new Map();
  if (gh) for (const r of gh.repos.nodes) if (!r.isFork) for (const l of r.languages) langs.set(l.name, (langs.get(l.name) || 0) + l.size);
  m.languages = gh ? [...langs].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size)
    : [{ name: 'C++', size: 34 }, { name: 'Java', size: 31 }, { name: 'JavaScript', size: 18 }, { name: 'HTML', size: 11 }, { name: 'CSS', size: 6 }];
  if (gh && !m.languages.length) { m.languages = [{ name: 'No code yet', size: 1 }]; }

  const days = gh ? gh.calendar.days : sampleCalendar(today);
  m.calendar = levels(days);
  m.streak = streaks(days, today);

  // About dates: real repo dates when fetched, otherwise a flagged sample.
  const byRepo = new Map((gh?.repos.nodes || []).map(r => [r.name.toLowerCase(), r]));
  m.dates = {};
  cfg.projects.forEach((p, i) => {
    const r = byRepo.get(repoKey(p.repo));
    if (p.date) m.dates[p.id] = { value: p.date, sample: false };
    else if (r) m.dates[p.id] = { value: r.createdAt.slice(0, 10), sample: false };
    else { m.dates[p.id] = { value: addDays(today, -21 * (i + 1)), sample: true }; m.sample.dates = true; }
  });
  return m;
}
