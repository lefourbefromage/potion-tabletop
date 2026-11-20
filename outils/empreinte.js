// Usage : node outils/empreinte.js [parties par table]
// Empreinte des résultats du moteur du jeu (app/rules, IA v2, config par défaut, seeds fixes).
// Doit rester identique après un changement censé ne rien modifier au jeu (refactor, mise en forme, renommage).
// Règles du 20/11 (rôle « Voleur »), 100 parties par table : 4d0380f402330959844cdf1b1e071601a9fa9d57.
const R = require('./app-moteur.js');
const crypto = require('crypto');
const N = +process.argv[2] || 100;
const h = crypto.createHash('sha1');
for (const n of [2, 3, 4, 5]) for (let s = 1; s <= N; s++) {
  const g = R.simulateGame({ n, seed: (s * 7919 + n * 31) >>> 0, profiles: Array.from({ length: n }, (_, i) => i) });
  h.update(JSON.stringify(g.players.map(p => [p.roles, p.score, p.gold, p.done, p.win])));
}
console.log(`Moteur du jeu (${N} parties par table) : ${h.digest('hex')}`);
