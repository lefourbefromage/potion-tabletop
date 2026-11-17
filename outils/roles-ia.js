// Usage : node outils/roles-ia.js [parties] [tables, ex. 2,3,4,5] [versions, ex. 1,2]
// % de victoire de chaque rôle (règles actuelles, profils de test-role.js), pour l'IA v1 et/ou v2.
// Part équitable : 50 / 33 / 25 / 20 % à 2 / 3 / 4 / 5 joueurs.
const S = require('../engine.js');
const base = require('./profils.js');
const N = +process.argv[2] || 2000;
const tables = (process.argv[3] || '2,3,4,5').split(',').map(Number);
const versions = (process.argv[4] || '1,2').split(',').map(Number);
const AFF = { Crafteur: 'Ingénieur', Curieux: 'Collectionneur' };
for (const ai of versions) {
  const rows = {}; const score = {};
  for (const n of tables) {
    const ip = {}, w = {}; let sc = 0, bo = 0, np = 0;
    for (let s = 1; s <= N; s++) {
      const C = S.defaultConfig(); C.aiVersion = ai;
      const x = S.playGame(C, base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
      for (const p of x.players) { for (const r of p.roles) { ip[r] = (ip[r] || 0) + 1; w[r] = (w[r] || 0) + p.win; } sc += p.score; bo += p.bonus; np++; }
    }
    for (const r of S.ROLES) (rows[r] = rows[r] || []).push(ip[r] ? (100 * w[r] / ip[r]).toFixed(0).padStart(3) + ' %' : '  –  ');
    score[n] = `${(sc / np).toFixed(1)} (bonus ${(bo / np).toFixed(1)})`;
  }
  console.log(`\n=== IA v${ai} — ${N} parties par table — tables ${tables.join(' / ')} j ===`);
  for (const r of S.ROLES) console.log((AFF[r] || r).padEnd(15), rows[r].join(' | '));
  console.log('Score moyen'.padEnd(15), tables.map(n => score[n]).join(' | '));
}
