// Usage : node outils/empreinte.js
// Empreinte des résultats du moteur (config par défaut, seeds fixes).
// Sert à vérifier qu'un changement « sans effet sur le jeu » (refactor, mise en forme) ne change rien.
const S = require('../engine.js');
const crypto = require('crypto');
const prof = (name, r, a, o) => ({ name, reflexion: r, agressivite: a, objectif: o });
const base = [prof('Équilibré', .7, .5, .5), prof('Agressif', .7, .9, .3), prof('Prudent', .8, .15, .6), prof('Débutant', .3, .5, .3), prof('Stratège', .95, .4, .9)];
const h = crypto.createHash('sha1');
for (const n of [2, 3, 4, 5]) for (let s = 1; s <= 300; s++) {
  const x = S.playGame(S.defaultConfig(), base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
  h.update(JSON.stringify(x.players.map(p => [p.roles, p.score, p.gold, p.done, p.win])));
}
console.log(h.digest('hex'));
