// Variantes testées par : node test-role.js Archimage
// Format : [ 'libellé', C => { modifications de la config } ]
// Défaut retenu le 18/11 : archiFixed = 0 (2 pts par sort différent en main, sans points fixes — choix de Vincent ; +2 fixes retenu le 17/11 puis abandonné).
// Mesures (IA v2, profils de même niveau, 2 500 parties) — % à 2 / 3 / 4 / 5 j :
//   ancien défaut (0 pt fixe)          49 / 32 / 24 / 17
//   +2 pts fixes (retenu)              51 / 35 / 26 / 20
//   +1 pt fixe                         50 / 34 / 25 / 18
//   sort non lancé vendu 1 pièce       51 / 34 / 24 / 18
//   sort non lancé gardé en main       52 / 33 / 24 / 19
//   vendu 1 pièce + 1 pt fixe          51 / 35 / 26 / 19
//   3 pts par sort différent           52 / 38 / 28 / 22  (trop fort à 3 j)
// Écartés (consignes de Vincent) : bonus fondés sur des actions (archiCastBonus, archiActBonus).
module.exports = [
  ['+2 pts fixes (défaut du 17/11)', C => { C.archiFixed = 2; }],
  ['Sort non lancé vendu 1 pièce, 0 pt fixe', C => { C.archiCastMode = 'sell'; C.archiFixed = 0; }],
  ['Vendu 1 pièce + 1 pt fixe', C => { C.archiCastMode = 'sell'; C.archiFixed = 1; }],
];
