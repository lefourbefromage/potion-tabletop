// Variantes testées par : node test-role.js Alchimiste
// Format : [ 'libellé', C => { modifications de la config } ]
//
// Règles retenues (17/11, IA v2, profils de même niveau, 2 500 parties) :
//   pouvoir = transmutation 1×/tour + réutilise dans le tour un chaudron vidé par une validation immédiate (C.alchiReuse) ;
//   bonus = 1 pt par difficulté différente validée, +2 si les 4 (max 6).
//   Avant (transmutation seule, +4 si les 4) : 48 / 30 / 25 / 19 %  →  après : 50 / 32 / 27 / 20 %.
//
// Mesures du 17/11 (2 / 3 / 4 / 5 joueurs ; bonus moyen ; % de parties avec les 4 difficultés) — base = anciennes règles :
//   Anciennes règles (1 pt/diff., +4)        48.0 / 29.5 / 24.8 / 18.7  bonus 4,3 à 4 j
//   Réutilise (+4 si les 4)                  51.0 / 33.5 / 28.0 / 20.9  (4 j à +3)
//   +8 si les 4 (sans réutilisation)         49.8 / 33.6 / 27.5 / 21.0  bonus 5,6 à 4 j
//   +6 si les 4                              49.1 / 31.6 / 26.3 / 19.7
//   2 pts / diff., +2 si les 4               50.9 / 33.2 / 28.8 / 21.8
//   2 pts / diff., +4 si les 4               51.2 / 35.3 / 30.2 / 23.2  (trop fort)
//   2 pts / diff. (sans bonus des 4)         49.4 / 31.3 / 27.5 / 20.7
//   Réutilise + 1 pt/diff., +2 si les 4      50.2 / 31.9 / 26.6 / 19.5  ← retenu
//   Réutilise + 1 pt/diff. (sans bonus)      49.2 / 30.7 / 25.3 / 18.6
//   Réutilise + 6 si les 4 (rien sinon)      48.0 / 31.0 / 24.2 / 17.3
//   Réutilise + 2 pts/diff., +2 si les 4     53.9 / 37.6 / 32.1 / 24.6  (trop fort)
const old = C => { C.alchiReuse = false; C.alchiAll = 4; };
module.exports = [
  ['Anciennes règles (sans réutil., +4)', old],
  ['Réutilise, +4 si les 4', C => { C.alchiAll = 4; }],
  ['+8 si les 4 (sans réutilisation)', C => { old(C); C.alchiAll = 8; }],
  ['Réutilise, 1 pt / diff. (sans +2)', C => { C.alchiAll = 0; }],
];
