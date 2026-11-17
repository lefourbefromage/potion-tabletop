// Variantes testées par : node test-role.js Nécromancien
// Format : [ 'libellé', C => { modifications de la config } ]
// Note de Vincent (17/11) : la goule tire au hasard ; ramener un Légendaire gratuit est trop fort à son goût.
// ghoulNoL : 'skip' = la goule ignore les Légendaires (ils restent dans la défausse), 'sell' = un Légendaire ramené est revendu d'office (1 pièce).
// Bonus de fin (sur les commandes validées, visibles devant le joueur) :
//   necroOcc = pts par Occulte demandé par ses commandes validées ; necroOccCmd = pts par commande validée avec au moins 1 Occulte ;
//   necroBig = pts par commande Épique ou Légendaire ; necroDoneDiv/necroDonePts = pts par N commandes ; necroFixed si ≥ necroThr commandes.
// 17/11 : retenu en défaut → la goule ne ramène jamais de Légendaire, +6 pts dès 6 Occultes demandés par ses commandes validées.
// Avant (goule avec Légendaires, sans bonus) : 48 / 29 / 20 / 16. Les variantes ci-dessous sont écrites en absolu (elles fixent tout ce qu'elles testent).
const R0 = C => { C.ghoulNoL = null; C.necroOccFixed = 0; };
module.exports = [
  ['Ancienne règle (Lég. possible, sans bonus)', C => { R0(C); }],
  ['Goule sans Légendaire, sans bonus', C => { R0(C); C.ghoulNoL = 'skip'; }],
  ['Goule : Légendaire revendu, sans bonus', C => { R0(C); C.ghoulNoL = 'sell'; }],
  ['Sans Lég. + 1 pt / Occulte validé', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOcc = 1; }],
  ['Avec Lég. + 1 pt / Occulte validé', C => { R0(C); C.necroOcc = 1; }],
  ['Sans Lég. + 1 pt / commande avec Occulte', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccCmd = 1; }],
  ['Sans Lég. + 2 pts / commande Épique-Lég.', C => { R0(C); C.ghoulNoL = 'skip'; C.necroBig = 2; }],
  ['Sans Lég. + 1 pt / commande', C => { R0(C); C.ghoulNoL = 'skip'; C.necroDoneDiv = 1; }],
  ['Sans Lég. + 8 pts dès 6 commandes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroFixed = 8; C.necroThr = 6; }],
  ['Sans Lég. + 6 pts dès 5 commandes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroFixed = 6; C.necroThr = 5; }],
  ['Sans Lég., goule 3 + 1 pt / Occulte', C => { R0(C); C.ghoulNoL = 'skip'; C.ghoulN = 3; C.necroOcc = 1; }],
  ['Sans Lég. + 1 pt / 2 Occultes validés', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOcc = 1; C.necroOccDiv = 2; }],
  ['Sans Lég. + 2 pts / commande à 2+ Occultes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccCmd = 2; C.necroOccMin = 2; }],
  ['Sans Lég. + 3 pts / commande à 2+ Occultes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccCmd = 3; C.necroOccMin = 2; }],
  ['Sans Lég. + 4 pts dès 5 commandes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroFixed = 4; C.necroThr = 5; }],
  ['Sans Lég. + 6 pts dès 6 commandes', C => { R0(C); C.ghoulNoL = 'skip'; C.necroFixed = 6; C.necroThr = 6; }],
  ['Sans Lég. + 6 pts dès 6 Occultes validés', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccFixed = 6; C.necroOccThr = 6; }],
  ['Sans Lég. + 8 pts dès 8 Occultes validés', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccFixed = 8; C.necroOccThr = 8; }],
  ['Sans Lég. + 8 pts dès 6 Occultes validés', C => { R0(C); C.ghoulNoL = 'skip'; C.necroOccFixed = 8; C.necroOccThr = 6; }],
  ['Sans Lég. + 2 pts / cde 2+ Occ. (Lég. revendu)', C => { R0(C); C.ghoulNoL = 'sell'; C.necroOccCmd = 2; C.necroOccMin = 2; }],
];
