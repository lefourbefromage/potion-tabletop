// Usage : node outils/empreinte.js [1|2]
// Empreinte des résultats du moteur (config par défaut, seeds fixes), pour l'IA v1 et/ou v2.
// Sert à vérifier qu'un changement « sans effet sur le jeu » (refactor, mise en forme) ne change rien.
// Règles du 20/11 (Bourse ouverte aussi après le brassage, Chapardeuse sans duel aux dés) : v1 80790c032e710fa9816152c7e3d51b30d50c8721, v2 54b47da4d8e347cad042291cd6c1c3849ca4a668.
// (Règles du 18/11, anciens noms de rôles : v1 2368299e3fd89804afccedba2db29806ae11ade4, v2 7cda20e0580cd0d7b1f02024a7ad6fa89eeb56c0.)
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
