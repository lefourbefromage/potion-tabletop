// Variantes testées par : node test-role.js Collectionneur [parties]
// Format : [ 'libellé', C => { modifications de la config } ]
// Mesures 17/11 (IA v2, profils de même niveau), % de victoire à 2 / 3 / 4 / 5 joueurs :
//   ancien défaut (+1 pièce par objet du coffre, 3 000 parties) : 53 / 36 / 28 / 20
//   revenu plafonné à 1 pièce/tour (RETENU, 3 000)               : 48 / 33 / 24 / 19
//   revenu plafonné à 2/tour (3 000)                              : 52 / 35 / 28 / 20
//   coffre de 2 objets (1 000)                                    : 47 / 31 / 28 / 19
//   sans revenu (1 000)                                           : 44 / 30 / 25 / 19
//   bonus plafonné à 10 / à 8 (1 000)                             : 52/36/28/21 · 50/36/28/21 (sans effet, et ajoute une règle)
module.exports = [
  ['Ancien revenu : +1 pièce par objet', C => { C.chestIncomeMax = null; }],
  ['Revenu plafonné à 2/tour', C => { C.chestIncomeMax = 2; }],
  ['Coffre de 2 objets', C => { C.collChest = 2; }],
];
