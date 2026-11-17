// Variantes testées par : node test-role.js Nécromancien
// Format : [ 'libellé', C => { modifications de la config } ]
// Vincent (17/11, 2e retour) : la goule ramène au hasard un OBJET de la défausse (ingrédient ou carte bonus ; dessus de la pioche si la
// défausse est vide), Légendaires autorisés. Pouvoir « Occulte joker » : un Occulte peut remplacer n'importe quel ingrédient non Légendaire.
// Réglages : ghoulN (cartes par tour), ghoulAny (objet quelconque), ghoulDeck (pioche si défausse vide), ghoulNoL ('skip' | 'sell' | null),
//   necroJoker ('all' = illimité, n = au plus n remplacements par commande, 0 = sans).
// Bonus : necroOccFixed/necroOccThr (+X dès N Occultes demandés par ses commandes validées), necroOccCmd/necroOccMin,
//   necroOcc/necroOccDiv, necroBig, necroDoneDiv/necroDonePts, necroFixed/necroThr (+X dès N commandes).
// 1er tour (goule 2 ingrédients sans Légendaire) : +6 dès 6 Occultes = 53/33/24/20 ; 2 pts/cde 2+ Occ. = 52/33/23/20 ; +6 dès 6 cdes = 53/34/24/20.
// Choix de Vincent (17/11) : goule 1 objet (Lég. ok, pioche si défausse vide) + 1 Occulte joker par commande + 6 pts dès 6 Occultes validés.
const R = (C, n) => { C.ghoulNoL = null; C.ghoulAny = true; C.ghoulDeck = true; C.ghoulN = n; C.necroJoker = 0; C.necroOccFixed = 0; C.necroFixed = 0; C.necroOccCmd = 0; };
module.exports = [
  ['Ancienne règle (2 ingr., Lég. ok, sans bonus)', C => { R(C, 2); C.ghoulAny = false; C.ghoulDeck = false; }],
  ['Goule 1 objet, sans joker ni bonus', C => { R(C, 1); }],
  ['Goule 2 objets, sans joker ni bonus', C => { R(C, 2); }],
  ['Goule 1 + joker illimité', C => { R(C, 1); C.necroJoker = 'all'; }],
  ['Goule 1 + joker 1/commande', C => { R(C, 1); C.necroJoker = 1; }],
  ['Goule 2 + joker illimité', C => { R(C, 2); C.necroJoker = 'all'; }],
  ['Goule 2 + joker 1/commande', C => { R(C, 2); C.necroJoker = 1; }],
  ['Goule 1 + joker ill. + 6 dès 6 Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccFixed = 6; C.necroOccThr = 6; }],
  ['Goule 1 + joker 1 + 6 dès 6 Occ.', C => { R(C, 1); C.necroJoker = 1; C.necroOccFixed = 6; C.necroOccThr = 6; }],
  ['Goule 2 + joker 1 + 6 dès 6 Occ.', C => { R(C, 2); C.necroJoker = 1; C.necroOccFixed = 6; C.necroOccThr = 6; }],
  ['Goule 1 + joker ill. + 6 dès 6 cdes', C => { R(C, 1); C.necroJoker = 'all'; C.necroFixed = 6; C.necroThr = 6; }],
  ['Goule 1 + joker ill. + 2 pts/cde 2+ Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccCmd = 2; C.necroOccMin = 2; }],
  ['Goule 1 + joker ill. + 4 dès 6 Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccFixed = 4; C.necroOccThr = 6; }],
  ['Goule 1 + joker ill. + 6 dès 8 Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccFixed = 6; C.necroOccThr = 8; }],
  ['Goule 1 + joker ill. + 8 dès 8 Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccFixed = 8; C.necroOccThr = 8; }],
  ['Goule 1 + joker 1 + 4 dès 6 Occ.', C => { R(C, 1); C.necroJoker = 1; C.necroOccFixed = 4; C.necroOccThr = 6; }],
  ['Goule 1 + joker ill. + 1 pt/cde 2+ Occ.', C => { R(C, 1); C.necroJoker = 'all'; C.necroOccCmd = 1; C.necroOccMin = 2; }],
  ['Goule 1 + joker ill. + 4 dès 6 cdes', C => { R(C, 1); C.necroJoker = 'all'; C.necroFixed = 4; C.necroThr = 6; }],
];
