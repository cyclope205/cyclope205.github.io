// Génère data.json : étoiles, forks, téléchargements (toutes versions), dernière version (et sa date), 3 dernières versions,
// 3 derniers workflows terminés et date de dernière activité de chaque intégration.
import { writeFileSync } from 'node:fs';

const OWNER = 'cyclope205';
const REPOS = ['recettes-express','suivi-stock-pellet','programme-tnt-fr','sidebar-shortcuts','anniversary-celebration','changelog-traduction','suivi-conso-eau','suivi-chaine-free','mark-lviii-fr'];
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
  let dl = 0, ver = null, date = null, rel3 = [];
  for (let page = 1; ; page++) {
    const rel = await get(`https://api.github.com/repos/${OWNER}/${name}/releases?per_page=100&page=${page}`);
    if (page === 1 && rel.length) {
      const last = rel.find(x => !x.draft && !x.prerelease) || rel[0];
      ver = last.tag_name;
      date = (last.published_at || last.created_at || '').slice(0, 10) || null;
      rel3 = rel.filter(x => !x.draft).slice(0, 3).map(x => [x.tag_name, (x.published_at || x.created_at || '').slice(0, 10)]);
    }
    for (const e of rel) for (const a of e.assets) dl += a.download_count;
    if (rel.length < 100) break;
  }
  // Derniers workflows terminés. En cas d'échec de cet appel, on le signale dans le journal et on laisse ci à null :
  // la page garde alors ses valeurs de secours (le reste des chiffres est quand même mis à jour).
  let ci = null;
  try {
    const runs = await get(`https://api.github.com/repos/${OWNER}/${name}/actions/runs?status=completed&per_page=3`);
    ci = runs.workflow_runs.map(x => [x.name, x.conclusion, (x.created_at || '').slice(0, 10)]);
  } catch (e) {
    console.error('AVERTISSEMENT : workflows non relevés pour ' + name + ' : ' + e.message);
  }
  out.repos[name] = { stars: repo.stargazers_count, forks: repo.forks_count, dl, ver, date, rel: rel3, ci, pushed: (repo.pushed_at || '').slice(0, 10) || null };
}
writeFileSync('data.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out));
