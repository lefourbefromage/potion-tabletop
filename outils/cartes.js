// Réexporte les cartes dont le texte a changé dans regles/cartes.json, ou le prix dans regles.md (ou les commandes, si leur tableau a changé).
//
//   node outils/cartes.js          → seulement les cartes modifiées depuis le dernier export
//   node outils/cartes.js --tout   → toutes les cartes
//
// Chaque série garde l'empreinte des textes exportés dans docs/da/<série>/rendu/.empreintes.json (dossier ignoré par git).
// Les images sont produites par les scripts Python habituels (maquette-roles.py, assembler-cartes.py, cartes-commandes.py).
// Appelé aussi par le hook Claude Code après chaque modification de regles/ (voir outils/regles.js --hook) :
// dans ce cas, seules les séries déjà exportées une fois sont mises à jour.
// Les cartes refaites sont ensuite copiées dans l'appli par outils/cartes-appli.py (app/client/public/img/cartes/).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const RACINE = path.join(__dirname, '..');
const DA = path.join(RACINE, 'docs', 'da');
const hash = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);

// série -> commande à lancer pour une carte (null = la série se régénère en entier)
const SERIES = {
  roles: (k) => ['outils/maquette-roles.py', k],
  objets: (k) => ['outils/assembler-cartes.py', 'objets', k],
  sorts: (k) => ['outils/assembler-cartes.py', 'sorts', k],
  ingredients: (k) => ['outils/assembler-cartes.py', 'ingredients', k],
  commandes: null,
};

function python(args, quiet) {
  for (const exe of ['python', 'python3', 'py']) {
    const r = spawnSync(exe, args, { cwd: RACINE, encoding: 'utf8' });
    if (r.error && r.error.code === 'ENOENT') continue;
    if (!quiet && r.stdout) process.stdout.write(r.stdout);
    if (r.status !== 0) throw new Error(`${args.join(' ')} : ${(r.stderr || '').trim().split('\n').pop()}`);
    return r.stdout || '';
  }
  throw new Error('Python introuvable');
}

// empreintes actuelles : { série: { carte: hash } }
function empreintes() {
  const cartes = JSON.parse(fs.readFileSync(path.join(RACINE, 'regles', 'cartes.json'), 'utf8'));
  require('./regles.js').ecrireDonnees();
  const D = JSON.parse(fs.readFileSync(path.join(RACINE, 'regles', 'donnees.json'), 'utf8'));
  // prix d'achat imprimé sur la carte (Ingrédients, Objets, Sorts) : un changement de prix dans regles.md la réexporte
  const prix = (s, c) => s === 'sorts' ? (D.sorts[c.cle] || [])[1] : s === 'roles' ? undefined : D.price[c.cle];
  const out = {};
  for (const s of Object.keys(SERIES)) {
    if (s === 'commandes') continue;
    out[s] = {};
    for (const [k, c] of Object.entries(cartes[s] || {})) {
      if (k.startsWith('_')) continue;
      const p = prix(s, c);
      out[s][k] = hash(p === undefined ? { fr: c.fr, en: c.en } : { fr: c.fr, en: c.en, prix: p });
    }
  }
  out.commandes = { tout: hash({ c: D.commandes, v: D.value, t: D.sizeBonus }) };
  return out;
}

/** Réexporte ce qui a changé ; renvoie la liste des cartes refaites. */
function reexporter({ tout = false, quiet = false, seulementDejaExportees = quiet } = {}) {
  const now = empreintes();
  const refaites = [];
  for (const [s, cartes] of Object.entries(now)) {
    const f = path.join(DA, s, 'rendu', '.empreintes.json');
    const existe = fs.existsSync(f);
    if (!existe && seulementDejaExportees && !tout) continue; // série jamais exportée ici : on ne lance pas un export complet en douce
    const avant = existe ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
    const changees = Object.keys(cartes).filter(k => tout || avant[k] !== cartes[k]);
    if (!changees.length) continue;
    const fait = { ...avant };
    if (SERIES[s] === null) {
      python(['outils/cartes-commandes.py'], quiet);
      Object.assign(fait, cartes); refaites.push('35 commandes');
    } else {
      for (const k of changees) {
        try { python(SERIES[s](k), quiet); fait[k] = cartes[k]; refaites.push(`${s}/${k}`); }
        catch (e) { refaites.push(`${s}/${k} (ÉCHEC : ${e.message})`); }
      }
    }
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(fait, null, 1) + '\n');
  }
  // copie les cartes refaites dans l'appli (app/client/public/img/cartes/, .webp)
  if (refaites.length) {
    try { python(['outils/cartes-appli.py'], quiet); }
    catch (e) { refaites.push(`copie dans l'appli (ÉCHEC : ${e.message})`); }
  }
  return refaites;
}

module.exports = { reexporter, empreintes };

if (require.main === module) {
  const r = reexporter({ tout: process.argv.includes('--tout') });
  console.log(r.length ? 'Cartes réexportées : ' + r.join(', ') : 'Aucune carte à réexporter : tout est à jour.');
}
