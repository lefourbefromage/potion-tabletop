// Usage : node outils/empreinte.js [1|2]
// Empreinte des résultats du moteur (config par défaut, seeds fixes), pour l'IA v1 et/ou v2.
// Sert à vérifier qu'un changement « sans effet sur le jeu » (refactor, mise en forme) ne change rien.
// Règles du 18/11 : v1 66cb78ab17fc959e23044fd2e3bb3e5aa5c0b8c0, v2 4e716c054c2ebbfdf607022b2b133c8f6c01af31.
const S = require('../engine.js');
const crypto = require('crypto');
const prof = (name, r, a, o) => ({ name, reflexion: r, agressivite: a, objectif: o });
const base = [prof('Équilibré', .7, .5, .5), prof('Agressif', .7, .9, .3), prof('Prudent', .8, .15, .6), prof('Débutant', .3, .5, .3), prof('Stratège', .95, .4, .9)];
for (const ai of (process.argv[2] ? [+process.argv[2]] : [1, 2])) {
  const h = crypto.createHash('sha1');
  for (const n of [2, 3, 4, 5]) for (let s = 1; s <= 300; s++) {
    const C = S.defaultConfig(); C.aiVersion = ai;
    const x = S.playGame(C, base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
    h.update(JSON.stringify(x.players.map(p => [p.roles, p.score, p.gold, p.done, p.win])));
  }
  console.log('IA v' + ai + ' : ' + h.digest('hex'));
}
