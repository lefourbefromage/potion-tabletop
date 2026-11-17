// Variantes testées par : node test-role.js Ingénieur
// Format : [ 'libellé', C => { modifications de la config } ]
// Attention : avec les règles actuelles l'Ingénieur est déjà au-dessus de la part équitable (1 500 parties : 4 j 32 %, 5 j 27 %).
module.exports = [
  // Idée de Vincent (17/11) : refaire un craft dans un chaudron vidé dans le tour. Premier essai : trop fort (4 j 36 %, 5 j 32 %).
  ['Réutilise un chaudron vidé', C => { C.reuseCaulRoles = ['Crafteur']; }],
];
