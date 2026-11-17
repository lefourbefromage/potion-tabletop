// Variantes testées par : node test-role.js Aventurier
// Format : [ 'libellé', C => { modifications de la config } ]
// 17/11, IA v2, profils de même niveau, 2 500 parties (2 / 3 / 4 / 5 j ; part équitable 50 / 33 / 25 / 20) :
//   sans bonus (ancien défaut)              47 / 30 / 19 / 17
//   +1 par Épique/Légendaire validée        50 / 34 / 23 / 20   ← retenu (défaut)
//   +3 dès 1 Épique/Légendaire validée      51 / 34 / 24 / 21
//   +4 dès 1 Épique/Légendaire validée      51 / 35 / 25 / 23
//   +2 par commande avec Légendaire (IA)    51 / 36 / 24 / 22
//   (600 parties) +2 par Épique/Légendaire  53 / 40 / 25 / 22 ; +6/+8 dès 2 : 52-54 / 40-42 / 26-29 / 22-23 → trop fort à 2-3 j
module.exports = [
  ['Sans bonus de fin (ancien défaut)', C => { C.advMode = 'none'; }],
  ['+3 dès 1 Épique/Légendaire', C => { C.advMode = 'epicLegThr'; C.advThr = 1; C.advEL = 3; }],
  ['+2 par commande avec Légendaire', C => { C.advMode = 'legDone'; C.advLegPts = 2; }],
];
