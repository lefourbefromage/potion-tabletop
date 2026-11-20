// Variantes testées par : node test-role.js Chapardeuse
// Format : [ 'libellé', C => { modifications de la config } ]
// Mesures du 17/11 (IA v2, profils de même niveau, 3 000 parties, 2/3/4/5 j ; part équitable 50/33/25/20) :
//   Règles actuelles (duel/larcin au dé, +8 dès 8) : 49,3 / 34,1 / 25,3 / 22,5   (+7 dès 8 : 48,3 / 32,8 / 23,6 / 21,8)
// Larcin sans dé (demande de Vincent) : chaque tour, un objet gratuit au marché (au choix) ou chez un joueur (au hasard).
//   Larcin + bonus actuel           : 72,0 / 58,5 / 46,5 / 40,0   (bien trop fort)
//   Larcin, sans bonus              : 57,2 / 36,6 / 29,2 / 21,8
//   Larcin sans Légendaire          : 56,3 / 36,8 / 27,3 / 20,0
//   Larcin, la victime choisit      : 57,9 / 37,6 / 30,0 / 22,0
//   Larcin en échange (rend un objet): 46,4 / 27,8 / 17,8 / 13,9   (trop faible)
//   Marché seul                     : 53,4 / 34,0 / 23,7 / 17,6
//   Marché seul sans Légendaire     : 52,5 / 33,0 / 24,6 / 18,8   ← RETENU (défaut depuis le 17/11)
//   Joueur seul                     : 53,8 / 35,6 / 27,4 / 20,8
//   Joueur seul sans Légendaire     : 51,6 / 32,5 / 24,9 / 18,7   ← dans ±3
// « Règles actuelles » = larcin au marché sans Légendaire, sans bonus de fin.
module.exports = [
  ['Larcin marché, Légendaire permis', C => { C.thiefNoLeg = false; }],
  ['Larcin marché ou joueur', C => { C.thiefLarcinPlayer = true; }],
  ['Ancien pouvoir (dés, +8 dès 8)', C => { C.thiefLarcin = false; C.thiefMarket = true; C.thiefBonus = true; }],
];
