// Variantes testées par : node test-role.js Ingénieuse
// Format : [ 'libellé', C => { modifications de la config } ]
// 17/11 (IA v2, profils de même niveau, 2 500 parties) — avant : 57 / 41 / 34 / 29 % (insensible au Souffle glacé).
// Retenu : sans insensibilité → 50 / 30 / 25 / 20 % (mis en défaut : craftImmune = false).
// Autres mesures : sans bonus de fin 53 / 36 / 30 / 24 ; sans insensibilité + 1 pt par commande 54 / 35 / 29 / 25 ;
// 800 parties : 1 pt pour 3 commandes 56 / 39 / 31 / 29 ; sans bonus ni insensibilité 47 / 26 / 20 / 19 ; sans garder d'ingrédient 45 / 32 / 22 / 17.
module.exports = [
  ['Avec insensibilité (ancienne règle)', C => { C.craftImmune = true; }],
  ['Sans insensibilité, 1 pt par commande', C => { C.craftMode = 'flat'; }],
  ['Réutilise un chaudron vidé', C => { C.reuseCaulRoles = ['Ingénieuse']; }],
];
