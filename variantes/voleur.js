// Variantes testées par : node test-role.js Voleur
// Format : [ 'libellé', C => { modifications de la config } ]
// Mesures du 17/11 (IA v2, profils de même niveau, 3 000 parties, 2/3/4/5 j) :
//   Règles actuelles (+8 dès 8, duel 2) : 49,3 / 34,1 / 25,3 / 22,5  ← retenu, dans ±3 partout
//   +7 dès 8 : 48,3 / 32,8 / 23,6 / 21,8   +6 dès 8 : 47,0 / 31,4 / 23,6 / 20,7
//   +8 dès 9 : 50,3 / 35,4 / 26,1 / 23,7   +8 dès 10 : 47,8 / 33,8 / 27,1 / 23,2  (l'IA garde plus d'or)
//   duel contre le voisin : 49,3 / 34,6 / 23,8 / 22,5   voisin + vole 3 : 50,3 / 35,6 / 25,4 / 23,1
//   +6 dès 8, vole 3 : 47,7 / 33,5 / 24,9 / 22,9   +5 dès 8, vole 3 : 46,9 / 32,3 / 24,2 / 21,6
//   +7 dès 8, vole 3 : 48,8 / 35,0 / 25,1 / 24,1   +6 dès 6 : 46,5 / 32,6 / 24,2 / 21,3
module.exports = [
  ['Règles actuelles (décimales)', C => {}],
  ['+7 dès 8 pièces (repli si 5 j reste à +3)', C => { C.thiefFixed = 7; }],
];
