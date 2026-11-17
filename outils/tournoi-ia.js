// Usage : node outils/tournoi-ia.js [parties] [tables, ex. 2,3,4,5]
// Tournoi IA v2 contre IA v1 : une place jouée par la v2, les autres par la v1, mêmes seeds, rotation des places.
// Référence : les mêmes parties tout en v1 (chaque place y gagne en moyenne la part équitable 1/n).
const S = require('../engine.js');
const base = require('./profils.js');
const N = +process.argv[2] || 1000;
const tables = (process.argv[3] || '2,3,4,5').split(',').map(Number);
const seed = (s, n) => (s * 7919 + n * 31) >>> 0;
const pct = x => (100 * x).toFixed(1).padStart(5) + ' %';
for (const n of tables) {
  const prof = base.slice(0, n);
  const w1 = Array(n).fill(0), w2 = Array(n).fill(0), sc1 = Array(n).fill(0), sc2 = Array(n).fill(0);
  for (let s = 1; s <= N; s++) {
    const C = S.defaultConfig();
    const ref = S.playGame(C, prof.map(p => ({ ...p, ai: 1 })), seed(s, n), false);
    ref.players.forEach((p, i) => { w1[i] += p.win; sc1[i] += p.score; });
    for (let j = 0; j < n; j++) {
      const x = S.playGame(C, prof.map((p, i) => ({ ...p, ai: i === j ? 2 : 1 })), seed(s, n), false);
      w2[j] += x.players[j].win; sc2[j] += x.players[j].score;
    }
  }
  console.log(`\n=== ${n} joueurs — ${N} parties par place (part équitable ${pct(1 / n)}) ===`);
  console.log('Profil      | v1 (tous v1) | v2 seule à la table | score v1 → v2');
  prof.forEach((p, i) => console.log(`${p.name.padEnd(11)} | ${pct(w1[i] / N)}      | ${pct(w2[i] / N)}             | ${(sc1[i] / N).toFixed(1)} → ${(sc2[i] / N).toFixed(1)}`));
  console.log(`Moyenne     | ${pct(w1.reduce((a, b) => a + b) / N / n)}      | ${pct(w2.reduce((a, b) => a + b) / N / n)}`);
}
