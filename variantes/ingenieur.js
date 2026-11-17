// Variantes testées par : node test-role.js Ingénieur
// Format : [ 'libellé', C => { modifications de la config } ]
module.exports = [
  // Idée de Vincent (17/11) : l'Ingénieur peut poser 2 potions dans le même tour.
  // Premier essai (1 500 parties) : trop fort, 4 j 29 → 38 %, 5 j 24 → 31 %.
  ['Pose 2 potions par tour', C => { C.posesRoles = ['Crafteur']; }],
];
