// Variantes testées par : node test-role.js Alchimiste
// Format : [ 'libellé', C => { modifications de la config } ]
module.exports = [
  // Idée de Vincent (17/11) : l'Alchimiste peut refaire un craft dans un chaudron vidé dans le tour (Eau de lune, nouvelle lune).
  // Premier essai (1 500 parties) : 2 j 49 → 53 %, 3 j 31 → 35 %, 4 j 22 → 23 %, 5 j 19 → 20 %.
  ['Réutilise un chaudron vidé', C => { C.reuseCaulRoles = ['Alchimiste']; }],
];
