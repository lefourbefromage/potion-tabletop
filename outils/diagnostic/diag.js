// Usage : node outils/diagnostic/instrument.js puis node outils/diagnostic/diag.js
// Mesure les erreurs de l'IA (copie instrumentée du moteur, engine-instr.js, non versionnée).
const S = require('./engine-instr.js');
const prof = (name, r, a, o) => ({ name, reflexion: r, agressivite: a, objectif: o });
const base = [prof('Équilibré', .7, .5, .5), prof('Agressif', .7, .9, .3), prof('Prudent', .8, .15, .6), prof('Débutant', .3, .5, .3), prof('Stratège', .95, .4, .9)];
const N = 1500;
for (const n of [2, 4, 5]) {
  const T = {}; let wasted = 0, nw = 0, games = []; const pw = {}, pc = {};
  for (let s = 1; s <= N; s++) {
    const x = S.playGame(S.defaultConfig(), base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
    games.push(x);
    for (const [k, v] of Object.entries(x.stats)) if (typeof v === 'number') T[k] = (T[k] || 0) + v; else if (k === 'missByProf' || k === 'archiLostK') { T[k] = T[k] || {}; for (const [a, b] of Object.entries(v)) T[k][a] = (T[k][a] || 0) + b; }
    for (const p of x.players) { if (!p.roles.includes('Voleur')) { wasted += p.gold; nw++; } pw[p.profile] = (pw[p.profile] || 0) + p.win; pc[p.profile] = (pc[p.profile] || 0) + 1; }
  }
  const pct = (a, b) => (100 * a / b).toFixed(0) + '%';
  console.log(`\n=== ${n} joueurs (${N} parties) ===`);
  console.log('Archimage : sorts gratuits défaussés', pct(T.archiLost, T.archiFree), '| dont attaques rentables jetées', T.archiLostGood || 0, '| par type', JSON.stringify(T.archiLostK));
  console.log('Combo complet en main non posé (tour avec chaudron libre)', pct(T.missCombo, T.turnsFree), '| sur la commande qui sort', T.missExpiring, '| au dernier tour', T.missLast || 0, '| par profil', JSON.stringify(T.missByProf));
  console.log('Action principale tirée au hasard', pct(T.mainRandom, T.mainDec), '| dont décision inversée', pct(T.mainFlip, T.mainDec));
  console.log('Or perdu en fin de partie (hors Voleur) : moy', (wasted / nw).toFixed(1), 'pièces/joueur');
  console.log('Défausses forcées : Légendaires', (T.forcedL / N).toFixed(2), '/partie, sorts', (T.forcedSort / N).toFixed(2), '/partie');
  console.log('Potions perdues en fin de partie', (T.lostAtEnd / N).toFixed(2), '/partie');
  console.log('Goule : carte utile prise', pct(T.ghoulUseful || 0, T.ghoul || 1), 'alors qu\'une carte utile existait', pct(T.ghoulUsefulExist || 0, T.ghoul || 1));
  console.log('Défenses gaspillées sur attaque faible', pct(T.defWeak || 0, T.defUsed || 1));
  console.log('Victoires par profil :', Object.keys(pw).map(k => k + ' ' + pct(pw[k], pc[k])).join(', '));
}
