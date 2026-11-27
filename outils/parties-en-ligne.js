// Usage : node outils/parties-en-ligne.js [--depuis AAAA-MM-JJ] [--serveur URL]
// Télécharge les parties en ligne terminées (archives D1 du serveur, GET /api/parties), les range dans
// parties-en-ligne/<id>.json (ignoré par git ; déjà téléchargées = gardées), les rejoue avec le moteur pour
// vérifier le journal et compter les coups (points, or, cartes, sorts, attaques), puis affiche un résumé : nombre, durée, joueurs, gagnants, rôles. Écrit aussi le tableau de bord
// parties-en-ligne/tableau.html (modèle : outils/tableau-parties.html), à ouvrir dans le navigateur.
//
// Clé (la même que « wrangler secret put CLE_ADMIN ») : dans le fichier outils/.cle-admin (ignoré par git, une ligne),
// ou dans la variable d'environnement POTION_CLE_ADMIN, qui passe avant le fichier.
// Serveur : VITE_SERVEUR de app/client/.env.production, sauf --serveur (ex. http://127.0.0.1:8787 en local).
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('./app-moteur.js');

const RACINE = path.join(__dirname, '..');
const DOSSIER = path.join(RACINE, 'parties-en-ligne');

function option(nom) {
  const i = process.argv.indexOf(nom);
  return i > 0 ? process.argv[i + 1] : null;
}

function serveur() {
  const o = option('--serveur');
  if (o) return o.replace(/\/$/, '');
  const env = fs.readFileSync(path.join(RACINE, 'app', 'client', '.env.production'), 'utf8');
  const m = env.match(/^VITE_SERVEUR=(.+)$/m);
  if (!m) throw new Error('VITE_SERVEUR introuvable dans app/client/.env.production');
  return m[1].trim().replace(/\/$/, '');
}

function lireCle() {
  if (process.env.POTION_CLE_ADMIN) return process.env.POTION_CLE_ADMIN.trim();
  const f = path.join(__dirname, '.cle-admin');
  if (!fs.existsSync(f)) return null;
  // PowerShell écrit parfois un BOM en tête de fichier
  return fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim() || null;
}

async function telecharger(base, cle) {
  fs.mkdirSync(DOSSIER, { recursive: true });
  let depuis = 0, nouvelles = 0;
  for (;;) {
    const rep = await fetch(`${base}/api/parties?depuis=${depuis}&limite=100`, { headers: { Authorization: `Bearer ${cle}` } });
    if (rep.status === 401) throw new Error('Clé refusée : vérifier outils/.cle-admin (ou POTION_CLE_ADMIN).');
    if (rep.status === 404) throw new Error('Archives absentes sur ce serveur (base ARCHIVES ou secret CLE_ADMIN pas encore en place ?).');
    if (!rep.ok) throw new Error(`Serveur : ${rep.status} ${await rep.text()}`);
    const { parties } = await rep.json();
    for (const p of parties) {
      const f = path.join(DOSSIER, `${p.id}.json`);
      if (!fs.existsSync(f)) { fs.writeFileSync(f, JSON.stringify(p, null, 1)); nouvelles++; }
    }
    if (parties.length < 100) break;
    depuis = parties[parties.length - 1].endedAt;
  }
  return nouvelles;
}

const duree = s => `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
const date = ms => new Date(ms).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

async function main() {
  const cle = lireCle();
  if (cle) {
    const base = serveur();
    const n = await telecharger(base, cle);
    console.log(`${base} : ${n} nouvelle(s) partie(s) téléchargée(s) dans parties-en-ligne/`);
  } else {
    console.log('Pas de clé (outils/.cle-admin ou POTION_CLE_ADMIN) : pas de téléchargement, résumé des parties déjà dans parties-en-ligne/.');
  }

  const depuisTxt = option('--depuis');
  const depuis = depuisTxt ? new Date(depuisTxt).getTime() : 0;
  const parties = (fs.existsSync(DOSSIER) ? fs.readdirSync(DOSSIER) : [])
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8')))
    .filter(p => p.endedAt >= depuis)
    .sort((a, b) => a.startedAt - b.startedAt);
  if (!parties.length) { console.log('Aucune partie.'); return; }

  console.log('\nDate             Durée       Version  Joueurs           Gagnant(s)');
  const roles = {};
  const compactes = [];
  let total = 0, erreurs = 0;
  for (const p of parties) {
    let ok = true, jeu = null;
    try {
      jeu = analyser(p.log);
      ok = JSON.stringify(jeu.G.result) === JSON.stringify(p.log.result);
    } catch { ok = false; }
    if (!ok) erreurs++;
    compactes.push({
      debut: p.startedAt, duree: p.durationS, version: p.rulesVersion, n: p.players, humains: p.humans, ok,
      // pas de pseudo dans le tableau (Vincent, 27/11) : seulement humain ou IA, et le style de l'IA
      sieges: p.seats.map(s => ({ humain: s.kind === 'human', finiIA: s.kind === 'human' && s.endedAs === 'ai', ia: s.kind === 'ai' ? s.name : null })),
      res: (p.log.result || []).map(r => ({ seat: r.seat, roles: r.roles, score: r.score, win: r.win })),
      // chiffres de jeu par siège (même ordre que sieges), null si le journal ne se rejoue pas
      jeu: ok && jeu ? jeu.joueurs : null,
      tours: ok && jeu ? jeu.tours : null,
    });
    total += p.durationS;
    const joueurs = `${p.players} (${p.humans} humain${p.humans > 1 ? 's' : ''})`;
    // pas de pseudo affiché : humain ou IA (avec son style)
    const qui = s => s.kind === 'human' ? 'humain' : `IA ${s.name}`;
    const deco = p.seats.filter(s => s.kind === 'human' && s.endedAs === 'ai').length;
    const gagnants = (p.log.result || []).filter(r => r.win).map(r => qui(p.seats[r.seat]) + ' (' + r.roles.join(' + ') + ')').join(', ');
    console.log(`${date(p.startedAt).padEnd(17)}${duree(p.durationS).padEnd(12)}${p.rulesVersion.padEnd(9)}${joueurs.padEnd(18)}${gagnants}`
      + (deco ? `   [${deco} humain(s) fini(s) par l'IA]` : '') + (ok ? '' : '   ⚠ journal non rejouable'));
    for (const r of p.log.result || []) for (const role of r.roles) {
      const x = roles[role] || (roles[role] = { joue: 0, gagne: 0 });
      x.joue++; if (r.win) x.gagne++;
    }
  }
  console.log(`\n${parties.length} partie(s), durée moyenne ${duree(Math.round(total / parties.length))}`
    + (erreurs ? `, ${erreurs} journal(aux) non rejouable(s) (version des règles différente ?)` : ', tous les journaux rejoués à l\'identique'));
  console.log('\nRôle           Joué  Gagné');
  for (const r of R.ROLES) if (roles[r]) console.log(`${r.padEnd(15)}${String(roles[r].joue).padStart(4)}  ${String(roles[r].gagne).padStart(5)}`);
  console.log(`\nTableau de bord : ${path.relative(process.cwd(), tableau(compactes))}`);
}

/**
 * Rejoue une partie coup par coup et compte, pour chaque siège : points (prestige, bonus, total), commandes, or gagné,
 * or dépensé (achats au marché), or restant, cartes piochées, achetées, mises au chaudron, vendues, sorts lancés,
 * objets posés, attaques lancées et subies, attaques arrêtées (défense ou protection de la cible).
 */
function analyser(log) {
  let G = R.createGame(log.players, log.seed, log.config);
  const J = G.players.map(() => ({
    prestige: 0, bonus: 0, score: 0, commandes: 0, orGagne: 0, orDepense: 0, orFinal: 0,
    pioches: 0, achats: 0, auChaudron: 0, ventes: 0, sorts: 0, objets: 0, attaques: 0, subies: 0, arretees: 0,
  }));
  let vus = 0, derniere = null;
  for (const { seat, action: a } of log.actions) {
    const avant = G.players.map(p => p.gold);
    G = R.applyAction(G, seat, a);
    G.players.forEach((p, i) => {
      const d = p.gold - avant[i];
      if (d > 0) J[i].orGagne += d;
      else if (d < 0 && i === seat && a.type === 'buy') J[i].orDepense -= d;
    });
    const j = J[seat];
    if (a.type === 'draw') j.pioches++;
    else if (a.type === 'buy') j.achats++;
    else if (a.type === 'brew') j.auChaudron += a.cards.length;
    else if (a.type === 'sell') j.ventes += a.cards.length;
    else if (a.type === 'pose') j.objets++;
    else if (a.type === 'cast' || (a.type === 'archimage' && a.cast)) j.sorts++;
    for (let k = vus; k < G.events.length; k++) {
      const e = G.events[k];
      if (e.type === 'attack') { derniere = e.data; J[e.data.attacker].attaques++; J[e.data.target].subies++; }
      else if (e.type === 'blocked' && derniere) J[derniere.target].arretees++;
    }
    vus = G.events.length;
  }
  for (const r of G.result || []) Object.assign(J[r.seat], { prestige: r.prestige, bonus: r.bonus, score: r.score, commandes: r.done, orFinal: r.gold });
  return { G, joueurs: J, tours: G.turnNo };
}

/** Écrit parties-en-ligne/tableau.html : le modèle outils/tableau-parties.html avec les parties à la place de DONNEES. */
function tableau(parties) {
  const cartes = JSON.parse(fs.readFileSync(path.join(RACINE, 'regles', 'cartes.json'), 'utf8'));
  const noms = Object.fromEntries(R.ROLES.map(r => [r, (cartes.roles[r] && cartes.roles[r].fr.titre) || r]));
  const donnees = JSON.stringify({ genere: Date.now(), roles: noms, parties }).replace(/</g, '\\u003c');
  const modele = fs.readFileSync(path.join(__dirname, 'tableau-parties.html'), 'utf8');
  const ligne = modele.split('\n').findIndex(l => l.startsWith('const DONNEES = '));
  if (ligne < 0) throw new Error('Ligne DONNEES introuvable dans outils/tableau-parties.html');
  const lignes = modele.split('\n');
  lignes[ligne] = `const DONNEES = ${donnees};`;
  const sortie = path.join(DOSSIER, 'tableau.html');
  fs.mkdirSync(DOSSIER, { recursive: true });
  fs.writeFileSync(sortie, lignes.join('\n'));
  return sortie;
}

main().catch(e => { console.error(e.message || e); process.exit(1); });
