// Reads public data from the GitHub GraphQL API -> profile/data/github.json.
// Needs GITHUB_TOKEN. Without one it says so and exits cleanly (cards then use labelled sample data).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'profile/config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. Cards will use sample data (set a token to use real numbers).');
  process.exit(0);
}

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
    body: JSON.stringify({ query, variables })
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API error (${res.status}): ${JSON.stringify(json.errors || json.message)}`);
  return json.data;
}

const login = cfg.github.username;

// 1. profile + repositories (paged) + language sizes
const repoQuery = `query($login:String!,$after:String){user(login:$login){
  createdAt followers{totalCount}
  repositories(first:100,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC,orderBy:{field:CREATED_AT,direction:DESC}){
    totalCount pageInfo{hasNextPage endCursor}
    nodes{name createdAt pushedAt stargazerCount isFork primaryLanguage{name}
      languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
  }}}`;
let after = null, nodes = [], user;
do {
  const d = (await gql(repoQuery, { login, after })).user;
  user ??= d;
  nodes = nodes.concat(d.repositories.nodes);
  after = d.repositories.pageInfo.hasNextPage ? d.repositories.pageInfo.endCursor : null;
} while (after);

// 2. contribution calendar (last year) + per-year totals since the account was created
const first = new Date(user.createdAt).getUTCFullYear(), now = new Date(), last = now.getUTCFullYear();
const years = [];
for (let y = first; y <= last; y++) years.push(y);
const yearFields = years.map(y => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y === last ? now.toISOString() : y + '-12-31T23:59:59Z'}"){totalCommitContributions totalPullRequestContributions totalIssueContributions}`).join('\n');
const c = (await gql(`query($login:String!){user(login:$login){
  calendar:contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
  ${yearFields}}}`, { login })).user;

const sum = k => years.reduce((a, y) => a + c['y' + y][k], 0);
const days = c.calendar.contributionCalendar.weeks.flatMap(w => w.contributionDays).map(d => ({ date: d.date, count: d.contributionCount }));

const out = {
  fetchedAt: now.toISOString(),
  login,
  followers: user.followers.totalCount,
  totals: { commits: sum('totalCommitContributions'), prs: sum('totalPullRequestContributions'), issues: sum('totalIssueContributions') },
  repos: {
    totalCount: user.repositories.totalCount,
    stars: nodes.reduce((a, r) => a + r.stargazerCount, 0),
    nodes: nodes.map(r => ({
      name: r.name, createdAt: r.createdAt, pushedAt: r.pushedAt, stargazerCount: r.stargazerCount, isFork: r.isFork,
      primaryLanguage: r.primaryLanguage?.name || null,
      languages: r.languages.edges.map(e => ({ name: e.node.name, size: e.size }))
    }))
  },
  calendar: { total: c.calendar.contributionCalendar.totalContributions, days }
};
fs.mkdirSync(path.join(root, 'profile/data'), { recursive: true });
fs.writeFileSync(path.join(root, 'profile/data/github.json'), JSON.stringify(out, null, 2));
console.log(`Saved profile/data/github.json: ${out.totals.commits} commits, ${out.totals.prs} PRs, ${out.totals.issues} issues, ${out.repos.stars} stars, ${out.repos.totalCount} repos, ${days.length} calendar days.`);
