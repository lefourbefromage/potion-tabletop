// Variantes testées par : node test-role.js Radine [parties]   (nom interne : Radine, ex-Collectionneur)
// Format : [ 'libellé', C => { modifications de la config } ]
// Mesures 17/11 (IA v2, profils de même niveau), % de victoire à 2 / 3 / 4 / 5 joueurs :
//   Collectionneur, +1 pièce par objet du coffre (3 000)        : 53 / 36 / 28 / 20
//   Collectionneur, +1 pièce/tour (3 000)                        : 48 / 33 / 24 / 19
//   Radine (1 pt / 2 pièces), +2 pièces/tour — RETENU (3 000)     : 50 / 33 / 25 / 18
//   Radine, +1 pièce par objet du coffre (3 000)                  : 51 / 35 / 27 / 19
//   Radine, +1 pièce/tour (1 000)                                 : 46 / 31 / 21 / 16
//   Radine, coffre de 2 objets, +1/tour (1 000)                   : 46 / 30 / 22 / 17
module.exports = [
  ['Radine, +1 pièce/tour', C => { C.chestIncome = 1; C.chestIncomeMax = 1; }],
  ['Collectionneur (bonus coffre), +1 pièce/tour', C => { C.collScore = 'chest'; C.chestIncome = 1; C.chestIncomeMax = 1; }],
];
