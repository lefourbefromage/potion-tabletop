// Usage : node outils/reglage-ia.js '<json aiTune>' [parties] [tables]
// Comme le tournoi, mais résume en une ligne : % de victoire moyen de la place v2 (réglages aiTune) contre des v1.
const S = require('../engine.js');
const base = require('./profils.js');
const tune = JSON.parse(process.argv[2] || '{}');
const N = +process.argv[3] || 400;
const tables = (process.argv[4] || '4,5').split(',').map(Number);
const out = [];
for (const n of tables) {
  const prof = base.slice(0, n); let w = 0, sc = 0;
  for (let s = 1; s <= N; s++) for (let j = 0; j < n; j++) {
    const C = S.defaultConfig(); C.aiTune = tune;
    const x = S.playGame(C, prof.map((p, i) => ({ ...p, ai: i === j ? 2 : 1 })), (s * 7919 + n * 31) >>> 0, false);
    w += x.players[j].win; sc += x.players[j].score;
  }
  out.push(`${n} j : ${(100 * w / N / n).toFixed(1)} % (part ${(100 / n).toFixed(0)}), score ${(sc / N / n).toFixed(1)}`);
}
console.log(JSON.stringify(tune).padEnd(40), '|', out.join(' | '));
