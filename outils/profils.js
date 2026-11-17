// Profils de joueurs communs aux outils de mesure (test-role.js, outils/*-ia.js).
// Pour l'équilibrage, tous les joueurs ont le MÊME niveau (réflexion NIVEAU) : seuls les styles diffèrent
// (agressivité = goût pour les attaques, objectif = intérêt pour le bonus de rôle).
// Les niveaux (Débutant / Stratège) reviendront une fois les rôles calés : voir AVEC_NIVEAUX.
const NIVEAU = 0.9;
const prof = (name, r, a, o) => ({ name, reflexion: r, agressivite: a, objectif: o });
const MEME_NIVEAU = [prof('Équilibré', NIVEAU, .5, .5), prof('Agressif', NIVEAU, .9, .3), prof('Prudent', NIVEAU, .15, .6), prof('Opportuniste', NIVEAU, .5, .3), prof('Ambitieux', NIVEAU, .4, .9)];
// anciens profils, avec des niveaux différents (référence de l'empreinte v1)
const AVEC_NIVEAUX = [prof('Équilibré', .7, .5, .5), prof('Agressif', .7, .9, .3), prof('Prudent', .8, .15, .6), prof('Débutant', .3, .5, .3), prof('Stratège', .95, .4, .9)];
module.exports = MEME_NIVEAU;
module.exports.MEME_NIVEAU = MEME_NIVEAU;
module.exports.AVEC_NIVEAUX = AVEC_NIVEAUX;
module.exports.NIVEAU = NIVEAU;
