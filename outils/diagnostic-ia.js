// Usage : node outils/diagnostic-ia.js [parties] [tables, ex. 2,4,5] [versions, ex. 1,2] [niveaux]
// (ajouter « niveaux » pour jouer avec les anciens profils Débutant / Stratège au lieu de profils de même niveau)
// Indicateurs de qualité de l'IA (compteurs natifs de G.stats), tables tout en v1 puis tout en v2.
const S = require('../engine.js');
const base = process.argv[5] === 'niveaux' ? require('./profils.js').AVEC_NIVEAUX : require('./profils.js');
const N = +process.argv[2] || 1500;
const tables = (process.argv[3] || '2,4,5').split(',').map(Number);
const versions = (process.argv[4] || '1,2').split(',').map(Number);
const pct = (a, b) => (b ? (100 * a / b).toFixed(0) : '–') + ' %';
const f2 = x => x.toFixed(2);
for (const n of tables) for (const ai of versions) {
  const T = {}, miss = {}, pw = {}, pc = {}, psc = {}; let score = 0, bonus = 0, np = 0;
  for (let s = 1; s <= N; s++) {
    const C = S.defaultConfig(); C.aiVersion = ai;
    const x = S.playGame(C, base.slice(0, n), (s * 7919 + n * 31) >>> 0, false);
    for (const [k, v] of Object.entries(x.stats)) if (typeof v === 'number') T[k] = (T[k] || 0) + v;
    for (const [k, v] of Object.entries(x.stats.missByProf || {})) miss[k] = (miss[k] || 0) + v;
    for (const p of x.players) { pw[p.profile] = (pw[p.profile] || 0) + p.win; pc[p.profile] = (pc[p.profile] || 0) + 1; psc[p.profile] = (psc[p.profile] || 0) + p.score; score += p.score; bonus += p.bonus; np++; }
  }
  console.log(`\n=== ${n} joueurs, IA v${ai} (${N} parties) ===`);
  console.log('Archimage : sorts gratuits perdus', pct(T.archiLost || 0, T.archiFree || 0), '| dont attaques utiles perdues', T.archiLostAtk || 0, `(${f2((T.archiLostAtk || 0) / N)} /partie)`);
  console.log('Combo complet en main, chaudron libre non utilisé', pct(T.missCombo || 0, T.turnsFree || 0), `(${T.missCombo || 0})`, '| dont attente volontaire', T.missComboWait || 0, '| sur la commande qui sort', T.missExpiring || 0, '| au dernier tour', T.missLast || 0);
  console.log('   par profil :', JSON.stringify(miss));
  console.log('Action principale contraire au meilleur calcul', pct(T.mainFlip || 0, T.mainDec || 0));
  console.log('Or perdu en fin de partie (hors Chapardeuse) :', f2((T.goldEnd || 0) / (T.goldN || 1)), 'pièces/joueur, dont', f2((T.goldShop || 0) / (T.goldN || 1)), 'déjà là après la dernière boutique (phase 7) ; le reste vient de la phase 8 (inévitable)');
  console.log('Défausses forcées :', f2((T.forced || 0) / N), 'cartes/partie, dont Légendaires', f2((T.forcedL || 0) / N), ', sorts', f2((T.forcedSort || 0) / N));
  console.log('Potions perdues en fin de partie', f2(T.lostAtEnd / N), '/partie | attaques', f2(T.attacks / N), '/partie, bloquées', pct(T.blocked, T.attacks));
  const lap = Object.keys(T).filter(k => k.startsWith('lapse_'));
  if (lap.length) console.log('Lapsus /partie :', lap.map(k => k.slice(6) + ' ' + f2(T[k] / N)).join(', '));
  console.log('Score moyen', (score / np).toFixed(1), '| bonus de rôle moyen', (bonus / np).toFixed(1));
  console.log('Victoires par profil :', Object.keys(pw).map(k => `${k} ${pct(pw[k], pc[k])} (score ${(psc[k] / pc[k]).toFixed(1)})`).join(', '));
}
