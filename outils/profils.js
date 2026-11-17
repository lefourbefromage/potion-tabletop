// Profils de joueurs communs aux outils de mesure (mêmes que test-role.js)
const prof = (name, r, a, o) => ({ name, reflexion: r, agressivite: a, objectif: o });
module.exports = [prof('Équilibré', .7, .5, .5), prof('Agressif', .7, .9, .3), prof('Prudent', .8, .15, .6), prof('Débutant', .3, .5, .3), prof('Stratège', .95, .4, .9)];
