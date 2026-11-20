// Usage : node outils/roles.js [parties] [tables, ex. 2,3,4,5] [variante JSON]
// % de victoire de chaque rôle et score moyen, avec le moteur du jeu (app/rules) et son IA v2.
// Profils : AI_PROFILES de app/rules/src/ai/v2.ts (même niveau, styles différents), un par place.
// Part équitable : 50 / 33 / 25 / 20 % à 2 / 3 / 4 / 5 joueurs.
//
// Tester une variante : passer les réglages modifiés en JSON (fusionnés dans la config par défaut), par ex.
//   node outils/roles.js 2000 4 '{"roles":{"radineIncome":2}}'
// Les noms des réglages sont ceux de Config (app/rules/src/types.ts) ; par défaut, ils viennent de regles/regles.md.
const R = require('./app-moteur.js');
const N = +process.argv[2] || 500;
const tables = (process.argv[3] || '2,3,4,5').split(',').map(Number);
const variante = process.argv[4] ? JSON.parse(process.argv[4]) : null;

function fusion(a, b) {
  for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === 'object' && !Array.isArray(v) ? fusion(a[k] || {}, v) : v;
  return a;
}
const config = () => variante ? fusion(R.defaultConfig(), variante) : R.defaultConfig();

const rows = {}, score = {};
const t0 = Date.now();
for (const n of tables) {
  const ip = {}, w = {}; let sc = 0, bo = 0, np = 0;
  for (let s = 1; s <= N; s++) {
    const g = R.simulateGame({ n, seed: (s * 7919 + n * 31) >>> 0, config: config(), profiles: Array.from({ length: n }, (_, i) => i) });
    for (const p of g.players) { for (const r of p.roles) { ip[r] = (ip[r] || 0) + 1; w[r] = (w[r] || 0) + (p.win ? 1 : 0); } sc += p.score; bo += p.bonus; np++; }
  }
  for (const r of R.ROLES) (rows[r] = rows[r] || []).push(ip[r] ? (100 * w[r] / ip[r]).toFixed(0).padStart(3) + ' %' : '  –  ');
  score[n] = `${(sc / np).toFixed(1)} (bonus ${(bo / np).toFixed(1)})`;
}
console.log(`\n=== ${variante ? 'Variante ' + JSON.stringify(variante) : 'Règles actuelles'} — ${N} parties par table — tables ${tables.join(' / ')} j — ${((Date.now() - t0) / 1000).toFixed(0)} s ===`);
for (const r of R.ROLES) console.log(R.ROLE_NAME[r].padEnd(15), rows[r].join(' | '));
console.log('Score moyen'.padEnd(15), tables.map(n => score[n]).join(' | '));
