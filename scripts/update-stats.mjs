// Génère data.json : étoiles, forks, téléchargements (toutes versions) et dernière version (et sa date) de chaque intégration.
import { writeFileSync } from 'node:fs';

const OWNER = 'cyclope205';
const REPOS = ['recettes-express','suivi-stock-pellet','programme-tnt-fr','sidebar-shortcuts','anniversary-celebration','changelog-traduction'];
const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

async function get(url) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(url + ' -> ' + r.status);
  return r.json();
}

const out = { updated: new Date().toISOString().slice(0, 10), repos: {} };
for (const name of REPOS) {
  const repo = await get(`https://api.github.com/repos/${OWNER}/${name}`);
  let dl = 0, ver = null, date = null;
  for (let page = 1; ; page++) {
    const rel = await get(`https://api.github.com/repos/${OWNER}/${name}/releases?per_page=100&page=${page}`);
    if (page === 1 && rel.length) {
      const last = rel.find(x => !x.draft && !x.prerelease) || rel[0];
      ver = last.tag_name;
      date = (last.published_at || last.created_at || '').slice(0, 10) || null;
    }
    for (const e of rel) for (const a of e.assets) dl += a.download_count;
    if (rel.length < 100) break;
  }
  out.repos[name] = { stars: repo.stargazers_count, forks: repo.forks_count, dl, ver, date };
}
writeFileSync('data.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out));
