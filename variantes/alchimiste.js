// Variantes testées par : node test-role.js Alchimiste
// Format : [ 'libellé', C => { modifications de la config } ]
module.exports = [
  // Idée de Vincent (17/11) : l'Alchimiste peut poser 2 potions dans le même tour.
  // Premier essai (1 500 parties) : 4 j 24 → 25 %, 5 j 21 → 24 %.
  ['Pose 2 potions par tour', C => { C.posesRoles = ['Alchimiste']; }],
];
