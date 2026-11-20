// Règles de Potion : une seule source, regles/regles.md.
//
//   node outils/regles.js              → régénère regles/donnees.json depuis les tableaux « donnees » de regles.md
//   node outils/regles.js --verifier   → vérifie que tout concorde (donnees.json à jour, cartes, simulateur, appli) ; code 1 si écart
//   node outils/regles.js --hook       → appelé par Claude Code après une modification (voir .claude/settings.json)
//
// Les chiffres du jeu vivent dans regles.md (tableaux précédés de <!-- donnees: nom -->). Le simulateur (engine.js)
// et l'appli (app/rules) lisent regles/donnees.json, généré ici : personne ne recopie les chiffres à la main.
// Les textes des cartes (regles/cartes.json) sont comparés à regles.md : mêmes noms, mêmes chiffres.
// Le sens du texte libre, lui, est comparé par Claude (skill .claude/skills/verif-cartes).
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const F_REGLES = path.join(RACINE, 'regles', 'regles.md');
const F_CARTES = path.join(RACINE, 'regles', 'cartes.json');
const F_DONNEES = path.join(RACINE, 'regles', 'donnees.json');

const FAM = ['H', 'O', 'M', 'L'];
const BONUS = ['ticket', 'chaudron', 'eau', 'pierre', 'bourse', 'genie']; // ordre de construction de la pioche
const RARETES = ['Simple', 'Rare', 'Épique', 'Légendaire'];
const SECTIONS = { ingredients: 'ingredients', objets: 'objets', sorts: 'sorts', roles: 'roles' };

const lire = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); // fins de ligne Windows ou Unix : même contenu
const sansAccents = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---------------------------------------------------------------- lecture de regles.md
function tableaux(md) {
  const t = {};
  const lignes = md.split(/\r?\n/);
  for (let i = 0; i < lignes.length; i++) {
    const m = lignes[i].match(/^<!--\s*donnees:\s*([\w-]+)\s*-->/);
    if (!m) continue;
    let j = i + 1;
    while (j < lignes.length && !lignes[j].trim().startsWith('|')) j++;
    const rows = [];
    for (; j < lignes.length && lignes[j].trim().startsWith('|'); j++) rows.push(lignes[j]);
    const cellules = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    const tete = cellules(rows[0]);
    t[m[1]] = rows.slice(2).map(l => { const c = cellules(l); return Object.fromEntries(tete.map((h, k) => [h, c[k] ?? ''])); });
  }
  return t;
}

function entier(v, ou) {
  if (!/^-?\d+$/.test(String(v).trim())) throw new Error(`${ou} : « ${v} » n'est pas un nombre entier`);
  return +v;
}

// titre FR d'une carte -> sa clé de code, d'après cartes.json
function indexTitres(cartes) {
  const idx = {};
  for (const s of Object.keys(SECTIONS)) for (const [k, c] of Object.entries(cartes[s] || {})) {
    if (k.startsWith('_')) continue;
    idx[s + ':' + sansAccents(c.fr.titre)] = { cle: c.cle, fichier: k };
  }
  return idx;
}

function genererDonnees(md, cartes) {
  const T = tableaux(md);
  for (const n of ['ingredients', 'taille', 'objets', 'sorts', 'roles', 'commandes', 'reglages'])
    if (!T[n]) throw new Error(`regles.md : tableau <!-- donnees: ${n} --> introuvable`);
  const idx = indexTitres(cartes);
  const cle = (s, nom, ou) => {
    const x = idx[s + ':' + sansAccents(nom)];
    if (!x) throw new Error(`${ou} : « ${nom} » ne correspond à aucun titre de carte de cartes.json (section ${s})`);
    return x.cle;
  };
  const v = md.match(/<!--\s*version:\s*([^|]+?)\s*\|\s*(\d{4}-\d{2}-\d{2})\s*-->/);
  if (!v) throw new Error('regles.md : ligne <!-- version: V… | AAAA-MM-JJ --> introuvable');

  const D = { _genere: 'Généré par node outils/regles.js depuis regles/regles.md. Ne pas modifier : changer regles.md puis relancer.', version: v[1], date: v[2] };
  // réglages
  const reg = {};
  for (const r of T.reglages) reg[r['Clé']] = entier(r['Valeur'], `Réglage ${r['Clé']}`);
  const roles = {};
  for (const [k, val] of Object.entries(reg)) {
    if (k.startsWith('roles.')) roles[k.slice(6)] = val;
    else if (k !== 'rolesFew' && k !== 'rolesMany') D[k] = val;
  }
  D.rolesPerPlayer = [0, 0, reg.rolesFew, reg.rolesFew, reg.rolesMany, reg.rolesMany];
  // pioche Items
  D.deck = {}; D.price = {}; D.value = {};
  const ing = {}, obj = {};
  for (const r of T.ingredients) ing[cle('ingredients', r['Ingrédient'], 'Tableau ingredients')] = r;
  for (const r of T.objets) obj[cle('objets', r['Carte'], 'Tableau objets')] = r;
  for (const f of FAM) {
    if (!ing[f]) throw new Error(`Tableau ingredients : famille ${f} absente`);
    D.deck[f] = entier(ing[f]['Exemplaires'], `Ingrédient ${f}`);
  }
  for (const k of BONUS) {
    if (!obj[k]) throw new Error(`Tableau objets : objet ${k} absent`);
    D.deck[k] = entier(obj[k]['Ex.'], `Objet ${k}`);
  }
  for (const f of FAM) D.price[f] = entier(ing[f]["Prix d'achat"], `Ingrédient ${f}`);
  for (const k of BONUS) D.price[k] = entier(obj[k]['Prix'], `Objet ${k}`);
  for (const f of FAM) D.value[f] = entier(ing[f]['Valeur en commande'], `Ingrédient ${f}`);
  // bonus de taille
  D.sizeBonus = [0, 0, 0, 0, 0, 0];
  for (const r of T.taille) D.sizeBonus[entier(r['Ingrédients dans la commande'], 'Bonus de taille')] = entier(r['Bonus de taille'], 'Bonus de taille');
  // sorts, dans l'ordre de cartes.json (l'ordre compte : il fixe la pioche pour une graine donnée)
  const srt = {};
  for (const r of T.sorts) srt[cle('sorts', r['Sort'], 'Tableau sorts')] = r;
  D.sorts = {};
  for (const [k, c] of Object.entries(cartes.sorts)) {
    if (k.startsWith('_')) continue;
    const r = srt[c.cle];
    if (!r) throw new Error(`Tableau sorts : ${c.fr.titre} absent`);
    D.sorts[c.cle] = [entier(r['Ex.'], `Sort ${c.cle}`), entier(r['Prix'], `Sort ${c.cle}`)];
  }
  // commandes
  D.commandes = T.commandes.map((r, i) => {
    if (!RARETES.includes(r['Rareté'])) throw new Error(`Commande ${i + 1} : rareté « ${r['Rareté']} » inconnue`);
    return {
      nom: r['Nom'], rarete: r['Rareté'],
      recette: { H: entier(r['Herbe'], `Commande ${i + 1}`), O: entier(r['Occulte'], `Commande ${i + 1}`), M: entier(r['Minéral'], `Commande ${i + 1}`), L: entier(r['Légendaire'], `Commande ${i + 1}`) },
      prestige: entier(r['Prestige'], `Commande ${i + 1}`),
    };
  });
  D.roles = roles;
  return D;
}

const prestige = (D, rec) => FAM.reduce((s, f) => s + rec[f] * D.value[f], 0) + (D.sizeBonus[FAM.reduce((s, f) => s + rec[f], 0)] || 0);

// ---------------------------------------------------------------- vérification
// chiffres d'un texte de carte ({pts:6}, {piece:1}, 3…), hors le 1 (souvent écrit « un » : trop de fausses alertes)
const chiffres = (txt) => new Set((String(txt).match(/\d+/g) || []).map(Number).filter(n => n !== 1));
const texteCarte = (c, langue) => {
  const t = c[langue] || {};
  return [].concat(t.effet || [], t.lune || [], t.pouvoir || [], t.fin || []).join(' ');
};

function verifier({ quiet } = {}) {
  const alertes = [];
  const A = (s) => alertes.push(s);
  let md, cartes, D;
  try { md = lire(F_REGLES); cartes = JSON.parse(lire(F_CARTES)); D = genererDonnees(md, cartes); }
  catch (e) { return [String(e.message || e)]; }
  const T = tableaux(md);

  // 1. donnees.json à jour
  const actuel = fs.existsSync(F_DONNEES) ? lire(F_DONNEES) : '';
  if (actuel !== JSON.stringify(D, null, 1) + '\n') A('regles/donnees.json n\'est pas à jour : lancer node outils/regles.js');

  // 2. cohérence interne de regles.md
  D.commandes.forEach((c, i) => {
    const p = prestige(D, c.recette);
    if (p !== c.prestige) A(`regles.md, commande ${i + 1} (${c.nom}) : prestige ${c.prestige} écrit, ${p} calculé`);
  });
  const nIng = FAM.reduce((s, f) => s + D.deck[f], 0), nObj = BONUS.reduce((s, k) => s + D.deck[k], 0);
  const nSorts = Object.values(D.sorts).reduce((s, x) => s + x[0], 0);
  const parRarete = RARETES.map(r => D.commandes.filter(c => c.rarete === r).length);
  const mat = md.split('## Matériel')[1]?.split('\n## ')[0] || '';
  const attendu = [`${nIng + nObj} cartes`, `${nIng} ingrédients`, `${nObj} objets`, `${nSorts} cartes`, `${D.commandes.length} cartes`,
    ...RARETES.map((r, i) => `${parRarete[i]} ${r === 'Épique' ? 'Épiques' : r === 'Légendaire' ? 'Légendaires' : r + 's'}`),
    ...FAM.map(f => `${D.deck[f]} `)];
  for (const a of attendu) if (!mat.includes(a)) A(`regles.md, Matériel : « ${a.trim()} » attendu d'après les tableaux de chiffres`);

  // 3. cartes : noms et chiffres
  const lignesRegle = {
    ingredients: (r) => r['Ingrédient'], objets: (r) => r['Carte'], sorts: (r) => r['Sort'], roles: (r) => r['Rôle'],
  };
  const texteRegle = {
    ingredients: () => '', objets: (r) => r['Effet'], sorts: (r) => r['Effet'] + ' ' + r['Pleine lune'], roles: (r) => r['Pouvoir'] + ' ' + r['Bonus de fin'],
  };
  const regleDe = {}; // clé -> texte de la règle
  for (const s of Object.keys(SECTIONS)) {
    const rows = T[s];
    const vus = new Set();
    for (const r of rows) {
      const nom = lignesRegle[s](r);
      const c = Object.entries(cartes[s] || {}).find(([k, x]) => !k.startsWith('_') && sansAccents(x.fr.titre) === sansAccents(nom));
      if (!c) { A(`${s} : « ${nom} » est dans regles.md mais n'a pas de carte dans cartes.json`); continue; }
      vus.add(c[0]);
      regleDe[c[1].cle] = texteRegle[s](r);
      const carte = c[1], fr = texteCarte(carte, 'fr'), en = texteCarte(carte, 'en');
      if (!fr) continue;
      const cf = chiffres(fr), ce = chiffres(en), cr = chiffres(regleDe[carte.cle]);
      const manque = (a, b) => [...a].filter(n => !b.has(n));
      if (manque(cf, ce).length || manque(ce, cf).length) A(`Carte ${carte.fr.titre} : chiffres différents entre FR (${[...cf]}) et EN (${[...ce]})`);
      // chiffres à icône : {piece:N} doit correspondre à « N pièce(s) » dans la règle, {pts:N} à « N point(s) » ou « +N »
      const tags = (txt, t) => (String(txt).match(new RegExp(`\\{${t}:(\\d+)\\}`, 'g')) || []).map(x => +x.match(/\d+/)[0]);
      const rr = regleDe[carte.cle];
      const piecesRegle = new Set((rr.match(/(\d+)\s*pièces?/g) || []).map(x => parseInt(x, 10)));
      const ptsRegle = new Set([...(rr.match(/(\d+)\s*points?/g) || []), ...(rr.match(/\+\s*(\d+)/g) || [])].map(x => +x.match(/\d+/)[0]));
      for (const n of tags(fr, 'piece')) if (!piecesRegle.has(n)) A(`Carte ${carte.fr.titre} : {piece:${n}} sur la carte, mais regles.md ne parle pas de ${n} pièce(s) (« ${rr} »)`);
      for (const n of tags(fr, 'pts')) if (!ptsRegle.has(n)) A(`Carte ${carte.fr.titre} : {pts:${n}} sur la carte, mais regles.md ne parle pas de ${n} point(s) (« ${rr} »)`);
      for (const t of ['piece', 'pts']) if (tags(fr, t).sort().join() !== tags(en, t).sort().join()) A(`Carte ${carte.fr.titre} : {${t}:…} différents entre FR (${tags(fr, t)}) et EN (${tags(en, t)})`);
      const hors = manque(cf, cr);
      if (hors.length) A(`Carte ${carte.fr.titre} : ${hors.join(', ')} sur la carte mais pas dans la règle (regles.md : « ${regleDe[carte.cle]} »)`);
    }
    for (const [k, x] of Object.entries(cartes[s] || {})) if (!k.startsWith('_') && !vus.has(k)) A(`${s} : la carte « ${x.fr.titre} » de cartes.json n'est pas dans regles.md`);
  }
  // réglages reliés à une carte : le chiffre doit être dans la règle et sur la carte
  const parCle = {};
  for (const s of Object.keys(SECTIONS)) for (const [k, c] of Object.entries(cartes[s] || {})) if (!k.startsWith('_')) parCle[c.cle] = c;
  for (const r of T.reglages) {
    const k = r['Carte'];
    if (!k) continue;
    const c = parCle[k];
    if (!c) { A(`Réglage ${r['Clé']} : carte « ${k} » inconnue (clé de cartes.json attendue)`); continue; }
    const n = String(r['Valeur']);
    const a = (txt) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(txt);
    if (!a(regleDe[k] || '')) A(`Réglage « ${r['Réglage']} » = ${n}, absent de la règle de ${c.fr.titre} dans regles.md`);
    if (!a(texteCarte(c, 'fr'))) A(`Réglage « ${r['Réglage']} » = ${n}, absent de la carte ${c.fr.titre} (FR)`);
    if (!a(texteCarte(c, 'en'))) A(`Réglage « ${r['Réglage']} » = ${n}, absent de la carte ${c.fr.titre} (EN)`);
  }

  // 4. le simulateur lit bien les chiffres (pas de copie restée dans engine.js)
  try {
    delete require.cache[require.resolve('../engine.js')];
    const S = require('../engine.js');
    const C = S.defaultConfig();
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const sortsSim = Object.fromEntries(Object.entries(C.sorts).map(([k, x]) => [k === 'chevalier' ? 'corneille' : k, x]));
    const deckSim = Object.fromEntries([...FAM, ...BONUS].map(k => [k, C.deck[k]]));
    const priceSim = Object.fromEntries([...FAM, ...BONUS].map(k => [k, C.price[k]]));
    const pairs = [['phases', C.phases], ['fullMoon', C.fullMoon], ['startGold', C.startGold], ['startItems', C.startHand],
      ['startSorts', C.startSorts], ['handLimit', C.handLimit], ['draw', C.draw], ['boardSize', C.boardSize], ['merchantItems', C.merchantItems],
      ['magicSorts', C.magicSorts], ['sellPrice', C.sellPrice], ['cmdGold', C.cmdGoldFixed], ['cmdGoldLeg', C.cmdGoldLeg], ['geniePts', C.geniePts]];
    for (const [k, x] of pairs) if (D[k] !== x) A(`engine.js : ${k} = ${x}, regles.md dit ${D[k]}`);
    if (!eq(deckSim, D.deck)) A('engine.js : composition de la pioche Items différente de regles.md');
    if (!eq(priceSim, D.price)) A('engine.js : prix différents de regles.md');
    if (!eq(C.value, D.value)) A('engine.js : valeurs des ingrédients différentes de regles.md');
    if (!eq(C.sizeBonus, D.sizeBonus)) A('engine.js : bonus de taille différent de regles.md');
    if (!eq(sortsSim, D.sorts)) A('engine.js : sorts (exemplaires, prix) différents de regles.md');
    const cmdSim = S.COMMANDES_EXPO.map(c => [c[0], c[1], c[2], c[3], c[4]]);
    if (!eq(cmdSim, D.commandes.map(c => [c.rarete, c.recette.H, c.recette.O, c.recette.M, c.recette.L]))) A('engine.js : commandes différentes de regles.md');
    const R = D.roles;
    const rolesSim = [['ingenieuseDiv', C.craftDiv], ['glaneuseExtraDraw', C.advExtraDraw], ['glaneuseEpicLeg', C.advEL], ['radineChest', C.collChest], ['radineIncome', C.chestIncome],
      ['radineDiv', C.radinDiv], ['archimagePerSort', C.archiPerSort], ['alchimisteDistinct', C.alchiDistinct], ['alchimisteAll', C.alchiAll],
      ['necroGhoul', C.ghoulN], ['necroJoker', C.necroJoker], ['necroOccThr', C.necroOccThr], ['necroOccPts', C.necroOccFixed]];
    for (const [k, x] of rolesSim) if (R[k] !== x) A(`engine.js : rôle ${k} = ${x}, regles.md dit ${R[k]}`);
  } catch (e) { A('engine.js : impossible de lire la config (' + e.message + ')'); }

  // 5. l'appli lit les fichiers de regles/ (pas de copie)
  const dataTs = lire(path.join(RACINE, 'app/rules/src/data.ts'));
  if (!/regles\/donnees\.json/.test(dataTs)) A('app/rules/src/data.ts ne lit pas regles/donnees.json');
  const textsTs = lire(path.join(RACINE, 'app/client/src/plateau/texts.ts'));
  if (!/regles\/cartes\.json/.test(textsTs)) A('app/client/src/plateau/texts.ts ne lit pas regles/cartes.json');

  if (!quiet) {
    if (alertes.length) { console.log(`Règles : ${alertes.length} écart(s)`); for (const a of alertes) console.log(' - ' + a); }
    else console.log(`Règles ${D.version} du ${D.date} : tout concorde (regles.md, donnees.json, cartes.json, engine.js, appli).`);
  }
  return alertes;
}

function ecrireDonnees() {
  const D = genererDonnees(lire(F_REGLES), JSON.parse(lire(F_CARTES)));
  const txt = JSON.stringify(D, null, 1) + '\n';
  const avant = fs.existsSync(F_DONNEES) ? lire(F_DONNEES) : '';
  if (avant !== txt) fs.writeFileSync(F_DONNEES, txt);
  return avant !== txt;
}

// ---------------------------------------------------------------- hook Claude Code
function hook() {
  let entree = '';
  try { entree = fs.readFileSync(0, 'utf8'); } catch (e) { /* pas d'entrée */ }
  let ev = {};
  try { ev = JSON.parse(entree || '{}'); } catch (e) { /* ignore */ }
  const f = String((ev.tool_input && (ev.tool_input.file_path || ev.tool_input.notebook_path)) || '').replace(/\\/g, '/').replace(/^\/([a-z])\//i, '$1:/');
  const sortie = (o) => { process.stdout.write(JSON.stringify(o)); process.exit(0); };
  const rel = path.relative(RACINE, f).replace(/\\/g, '/');
  if (ev.hook_event_name === 'PreToolUse') {
    if (rel === 'regles/donnees.json') sortie({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny',
      permissionDecisionReason: 'regles/donnees.json est généré : modifier regles/regles.md (tableaux « donnees »), le fichier se régénère tout seul.' } });
    process.exit(0);
  }
  if (rel !== 'regles/regles.md' && rel !== 'regles/cartes.json') {
    // modification d'un moteur ou d'un texte de règles hors de regles/ : rappel
    if (/^(engine\.js|app\/rules\/src\/|CLAUDE\.md|app\/README\.md)/.test(rel))
      sortie({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `Rappel : toute règle se décide dans regles/regles.md (la référence). Si ${rel} change une règle, mettre regles.md à jour en premier.` } });
    process.exit(0);
  }
  const msg = [];
  try { if (ecrireDonnees()) msg.push('regles/donnees.json régénéré.'); } catch (e) { msg.push('Impossible de régénérer donnees.json : ' + e.message); }
  const al = verifier({ quiet: true });
  msg.push(al.length ? `Vérification : ${al.length} écart(s) :\n- ${al.join('\n- ')}` : 'Vérification des chiffres : tout concorde.');
  try {
    const { reexporter } = require('./cartes.js');
    const r = reexporter({ quiet: true });
    if (r.length) msg.push('Cartes réexportées : ' + r.join(', ') + '.');
  } catch (e) { msg.push('Réexport des cartes impossible : ' + e.message); }
  msg.push('À faire maintenant (skill verif-cartes) : comparer le sens de chaque carte de regles/cartes.json avec regles/regles.md et signaler à Vincent tout texte qui ne semble pas dire la même chose.');
  sortie({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: msg.join('\n') } });
}

module.exports = { genererDonnees, verifier, ecrireDonnees, tableaux };

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a.includes('--hook')) hook();
  else if (a.includes('--verifier')) process.exit(verifier().length ? 1 : 0);
  else { const ch = ecrireDonnees(); console.log(ch ? 'regles/donnees.json régénéré' : 'regles/donnees.json déjà à jour'); process.exit(verifier().length ? 1 : 0); }
}
