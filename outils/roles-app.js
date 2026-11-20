// Usage : node outils/roles-app.js [parties] [tables, ex. 2,3,4,5]
// % de victoire de chaque rôle et score moyen avec le moteur de l'appli (app/rules) et son IA v2,
// mêmes profils que outils/roles-ia.js (outils/profils.js : même niveau, styles différents).
// Part équitable : 50 / 33 / 25 / 20 % à 2 / 3 / 4 / 5 joueurs.
const R = require('./app-moteur.js');
const N = +process.argv[2] || 500;
const tables = (process.argv[3] || '2,3,4,5').split(',').map(Number);
const rows = {}, score = {};
const t0 = Date.now();
for (const n of tables) {
  const ip = {}, w = {}; let sc = 0, bo = 0, np = 0;
  for (let s = 1; s <= N; s++) {
    const g = R.simulateGame({ n, seed: (s * 7919 + n * 31) >>> 0, profiles: Array.from({ length: n }, (_, i) => i) });
    for (const p of g.players) { for (const r of p.roles) { ip[r] = (ip[r] || 0) + 1; w[r] = (w[r] || 0) + (p.win ? 1 : 0); } sc += p.score; bo += p.bonus; np++; }
  }
  for (const r of R.ROLES) (rows[r] = rows[r] || []).push(ip[r] ? (100 * w[r] / ip[r]).toFixed(0).padStart(3) + ' %' : '  –  ');
  score[n] = `${(sc / np).toFixed(1)} (bonus ${(bo / np).toFixed(1)})`;
}
console.log(`\n=== Moteur de l'appli, IA v2 — ${N} parties par table — tables ${tables.join(' / ')} j — ${((Date.now() - t0) / 1000).toFixed(0)} s ===`);
for (const r of R.ROLES) console.log(R.ROLE_NAME[r].padEnd(15), rows[r].join(' | '));
console.log('Score moyen'.padEnd(15), tables.map(n => score[n]).join(' | '));
