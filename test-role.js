// Usage : node test-role.js Archimage [parties]
// Mesure le % de victoire d'un rôle à 2, 3, 4 et 5 joueurs (part équitable : 50 / 33 / 25 / 20 %).
// Les variantes à tester se mettent dans variantes/<rôle>.js (un fichier par rôle → pas de conflit entre sessions).
const fs = require('fs'), path = require('path');
const S = require('./engine.js');
const base = require('./outils/profils.js'); // tous au même niveau (voir outils/profils.js)
const NOMS = { Ingénieur: 'Ingénieuse', Crafteur: 'Ingénieuse', Aventurier: 'Glaneuse', Chapardeuse: 'Voleur', Radin: 'Radine', Curieux: 'Radine', Collectionneur: 'Radine' }; // anciens noms acceptés
const arg = process.argv[2] || 'Archimage';
const role = NOMS[arg] || arg;
const N = +process.argv[3] || 2500;
function run(label, mod) {
  const res = [];
  for (const n of [2, 3, 4, 5]) {
    let ip = 0, w = 0;
    for (let s = 1; s <= N; s++) {
      const C = S.defaultConfig(); mod(C);
      const x = S.playGame(C, base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
      x.players.forEach(p => { if (p.roles.includes(role)) { ip++; w += p.win; } });
    }
    res.push((100 * w / ip).toFixed(0) + '%');
  }
  console.log(label.padEnd(40) + ' | ' + role + ' ' + res.join(' / '));
}
run('Règles actuelles', C => {});
const f = path.join(__dirname, 'variantes', role.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '.js');
if (fs.existsSync(f)) for (const [label, mod] of require(f)) run(label, mod);
