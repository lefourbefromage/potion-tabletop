// Charge le moteur de l'appli (app/rules, TypeScript) depuis Node, pour les outils de mesure.
//   const R = require('./app-moteur.js');   → createGame, simulateGame, defaultConfig, ROLES…
// Le moteur est compilé à la volée par esbuild (dépendance de l'appli : lancer d'abord `cd app && npm install`)
// dans outils/.cache/rules.cjs (ignoré par git), refait seulement si une source a changé.
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'app', 'rules', 'src');
const SORTIE = path.join(__dirname, '.cache', 'rules.cjs');

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? sources(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const recente = (fichiers) => Math.max(...fichiers.map(f => fs.statSync(f).mtimeMs));

const deps = [...sources(SRC), path.join(RACINE, 'regles', 'donnees.json')];
if (!fs.existsSync(SORTIE) || fs.statSync(SORTIE).mtimeMs < recente(deps)) {
  let esbuild;
  try { esbuild = require(path.join(RACINE, 'app', 'node_modules', 'esbuild')); }
  catch (e) { throw new Error('esbuild introuvable : lancer « cd app && npm install »'); }
  esbuild.buildSync({ entryPoints: [path.join(SRC, 'index.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: SORTIE, logLevel: 'error' });
}
module.exports = require(SORTIE);
