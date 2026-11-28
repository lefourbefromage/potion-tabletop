// Tutoriel : préparation de la fausse partie, sans toucher aux règles.
// L'état du moteur est du JSON pur : on crée une vraie partie (createGame), puis on range les cartes
// (mains, marché, dessus des pioches, tableau) en les échangeant avec les pioches, pour que chaque étape soit possible.
// Aucune carte n'est créée ni perdue : le nombre de cartes de chaque sorte reste celui des règles.
// Les adversaires jouent des coups imposés (coupScripte) pendant le script ; ensuite, l'IA v2 normale.
import {
  AI_PROFILES, DEF_FOR, activeSeat, applyAction, createBot, createGame,
  type Action, type BonusKind, type Bot, type Card, type Command, type Fam, type GameState, type Need, type RoleId, type SortKind,
} from '@potion/rules';

export const MOI = 0;
export const MORGANE = 1;
export const BALTHAZAR = 2;
export const YSOLDE = 3;
/** 4 joueurs : 1 seul rôle chacun à la pleine lune */
export const NOMS = ['Novice', 'Morgane', 'Balthazar', 'Ysolde'];
export const ADVERSAIRES = [MORGANE, BALTHAZAR, YSOLDE];
/** rôle tiré à la pleine lune pour le joueur */
export const MES_ROLES: RoleId[] = ['voleur'];

/** recettes des deux commandes du script */
export const RECETTE_1: Need = { H: 2, O: 1, M: 0, L: 0 }; // Rare, posée au 1er tour
export const RECETTE_2: Need = { H: 0, O: 1, M: 1, L: 0 }; // Simple, posée au 2e tour
const need = (H: number, O: number, M: number, L: number): Need => ({ H, O, M, L });
/**
 * Tableau du 1er tour : seule la Rare (2 Herbes + 1 Occulte) est faisable avec la main (2 Herbes, Occulte, 2 Minéraux).
 * Ensuite arrivent la Simple (Occulte + Minéral) à la fin du 1er tour, puis 3 Herbes à la fin du tour de table :
 * au 2e tour (main : 2 Minéraux + l'Occulte acheté), seule la Simple est faisable.
 */
const TABLEAU_1: Need[] = [need(0, 3, 0, 0), RECETTE_1, need(4, 0, 0, 0), need(1, 3, 0, 0), need(2, 2, 1, 0)];
const ARRIVEES: Need[] = [RECETTE_2, need(3, 0, 0, 0)];

type Voulu = { t: 'ing'; f: Fam } | { t: 'sort'; k: SortKind } | { t: 'bonus'; k: BonusKind };
const ing = (f: Fam): Voulu => ({ t: 'ing', f });
const sort = (k: SortKind): Voulu => ({ t: 'sort', k });

const meme = (c: Card, v: Voulu) => c.t === v.t && (c.t === 'ing' ? c.f === (v as { f: Fam }).f : (c as { k: string }).k === (v as { k: string }).k);
const memeRecette = (a: Need, b: Need) => a.H === b.H && a.O === b.O && a.M === b.M && a.L === b.L;

/** Retire de la pioche (Ingrédients ou Sorts) une carte de la sorte voulue, prise sous le paquet. */
function tirer(G: GameState, v: Voulu): Card {
  const pile: Card[] = v.t === 'sort' ? G.sorts : G.items;
  const i = pile.findIndex(c => meme(c, v));
  if (i < 0) throw new Error(`Tutoriel : plus de carte ${JSON.stringify(v)} dans la pioche.`);
  return pile.splice(i, 1)[0];
}
/** Remet une carte sous sa pioche. */
function rendre(G: GameState, c: Card) {
  if (c.t === 'sort') G.sorts.unshift(c); else G.items.unshift(c);
}

/** Remplace la main d'un joueur par les cartes voulues (sa main repart sous les pioches). */
export function remplacerMain(G: GameState, seat: number, voulus: Voulu[]) {
  const p = G.players[seat];
  p.hand.splice(0).forEach(c => rendre(G, c));
  p.hand = voulus.map(v => tirer(G, v));
}

/** Met les cartes voulues chez le commerçant, à gauche (les cartes remplacées repartent sous la pioche). */
export function mettreAuMarche(G: GameState, voulus: Voulu[]) {
  voulus.forEach((v, i) => {
    if (meme(G.merchant[i], v)) return;
    const j = G.merchant.findIndex((c, k) => k > i && meme(c, v));
    if (j >= 0) { [G.merchant[i], G.merchant[j]] = [G.merchant[j], G.merchant[i]]; return; }
    rendre(G, G.merchant[i]);
    G.merchant[i] = tirer(G, v);
  });
}

/** Les prochaines cartes piochées seront celles-ci, dans cet ordre. */
function empiler(G: GameState, voulus: Voulu[]) {
  const cartes = voulus.map(v => tirer(G, v));
  for (const c of cartes.reverse()) (c.t === 'sort' ? G.sorts : G.items).push(c);
}

/** Met la commande de cette recette à cette place du tableau (échangée avec ce qui s'y trouvait). */
export function mettreCommande(G: GameState, recette: Need, place: number) {
  const b = G.board.findIndex(e => e.kind === 'cmd' && memeRecette(e.cmd.need, recette));
  if (b === place) return;
  if (b >= 0) { [G.board[b], G.board[place]] = [G.board[place], G.board[b]]; return; }
  const d = G.cmdDeck.findIndex(c => memeRecette(c.need, recette));
  if (d < 0) throw new Error('Tutoriel : commande introuvable.');
  const old = G.board[place];
  const cmd = G.cmdDeck.splice(d, 1)[0];
  G.board[place] = { kind: 'cmd', cmd };
  if (old?.kind === 'cmd') G.cmdDeck.splice(d, 0, old.cmd);
}

/** Les prochaines commandes à arriver au tableau seront celles-ci, dans cet ordre. */
function empilerCommandes(G: GameState, recettes: Need[]) {
  const cmds = recettes.map(r => {
    const i = G.cmdDeck.findIndex(c => memeRecette(c.need, r));
    if (i < 0) throw new Error('Tutoriel : commande introuvable dans la pioche.');
    return G.cmdDeck.splice(i, 1)[0];
  });
  G.cmdDeck.push(...cmds.reverse());
}

/** La commande de cette recette au tableau (place et carte). */
export function commandeAuTableau(G: GameState, recette: Need): { place: number; cmd: Command } | null {
  const place = G.board.findIndex(e => e.kind === 'cmd' && memeRecette(e.cmd.need, recette));
  const e = G.board[place];
  return e?.kind === 'cmd' ? { place, cmd: e.cmd } : null;
}

/** Début du tutoriel : 4 joueurs, le joueur commence, tout est rangé pour le premier tour. */
export function creerTutoriel(): GameState {
  const players = NOMS.map((name, i) => (i === MOI ? { name, keepStartBonus: true } : { name }));
  // première graine où le joueur commence (le premier joueur est tiré au hasard par le moteur)
  let G = createGame(players, 1);
  for (let seed = 2; G.first !== MOI; seed++) G = createGame(players, seed);
  G = structuredClone(G);
  // objets (Génie, Chaudron, Bourse…) sous la pioche Ingrédients : le script ne pioche que des ingrédients
  G.items = [...G.items.filter(c => c.t !== 'ing'), ...G.items.filter(c => c.t === 'ing')];
  remplacerMain(G, MOI, [ing('H'), ing('O'), ing('M'), sort('gobelin')]);
  remplacerMain(G, MORGANE, [ing('H'), ing('M'), ing('O'), sort('parchemin')]);
  remplacerMain(G, BALTHAZAR, [ing('H'), ing('H'), ing('M'), sort('stagiaire')]);
  remplacerMain(G, YSOLDE, [ing('O'), ing('M'), ing('H'), sort('fouille')]);
  // ce que le joueur pioche au 1er tour : une Herbe (la 2e de la recette), un Minéral, et un Allume-feu
  empiler(G, [ing('H'), ing('M')]);
  empiler(G, [sort('parefeu')]);
  TABLEAU_1.forEach((r, i) => mettreCommande(G, r, i));
  empilerCommandes(G, ARRIVEES);
  // pas d'objet chez le commerçant pendant le script (rien à expliquer en plus)
  mettreAuMarche(G, G.merchant.map(c => (c.t === 'ing' ? ing(c.f) : ing('H'))));
  return G;
}

/** Début du 2e tour du joueur : un Occulte à acheter chez le commerçant, la commande Simple au tableau. */
export function preparerTour2(G0: GameState): GameState {
  const G = structuredClone(G0);
  mettreAuMarche(G, [ing('O')]);
  if (!commandeAuTableau(G, RECETTE_2)) mettreCommande(G, RECETTE_2, 1);
  return G;
}

/** Pleine lune : un Occulte chez le commerçant pour le Larcin du Voleur. */
export function preparerPleineLune(G0: GameState): GameState {
  const G = structuredClone(G0);
  if (G.merchant.length) mettreAuMarche(G, [ing('O')]);
  return G;
}

/** Coup imposé d'un adversaire pendant le script : il pioche et finit son tour ; il se défend s'il le peut. */
export function coupScripte(G: GameState): Action {
  const seat = activeSeat(G);
  const p = G.players[seat];
  const pr = G.prompts[0];
  if (pr) {
    switch (pr.kind) {
      case 'react': return { type: 'react', card: p.hand.find(c => c.t === 'sort' && c.k === DEF_FOR[pr.attack.k])?.id };
      case 'counter': return { type: 'counter' };
      case 'discard': return { type: 'discard', cards: p.hand.slice(0, pr.n).map(c => c.id) };
      case 'genie': return { type: 'genie', choice: 'prestige' };
      case 'larcin': return { type: 'larcin' };
      case 'keep': return { type: 'keep', card: pr.cards[0].id };
      case 'stagiaire': return { type: 'stagiaire', cards: pr.cards.slice(0, pr.keep).map(c => c.id) };
      case 'archimage': return { type: 'archimage', cast: false };
      case 'ghoul': return { type: 'ghoul', keep: true };
    }
  }
  if (G.step === 'main') return { type: 'draw' };
  if (G.step === 'market') return { type: 'endMarket' };
  return { type: 'endTurn' };
}

/** IA v2 des adversaires (graines fixes : le tutoriel se déroule toujours pareil). */
export function creerBots(): Map<number, Bot> {
  return new Map(ADVERSAIRES.map((seat, i) => [seat, createBot('v2', 1000 + seat, AI_PROFILES[i % AI_PROFILES.length])]));
}

/**
 * Saut jusqu'à la pleine lune, après le 2e tour du joueur : les adversaires finissent le tour de table (coups imposés,
 * la potion du joueur décocte tranquille), puis au 3e tour de table le joueur pioche (sa potion est validée au début
 * de son tour) et les adversaires jouent avec l'IA v2. Les rôles de la pleine lune sont tirés par le moteur ;
 * on choisit seulement l'état du hasard qui donne au joueur les rôles du script.
 */
export function sauterALaPleineLune(G0: GameState, bots: Map<number, Bot>): GameState {
  const pleine = G0.config.fullMoon;
  let G = G0;
  for (let n = 0; G.phase < pleine && n < 1000; n++) {
    const seat = activeSeat(G);
    const action = G.phase === pleine - 1 && seat !== MOI ? bots.get(seat)!.step(G).action : coupScripte(G);
    let next = applyAction(G, seat, action);
    if (next.phase === pleine) {
      // (1 rôle à 4 joueurs : le Voleur ; s'il y en avait plusieurs, ils contiendraient le Voleur)
      for (let r = 1; r < 100_000; r++) {
        const essai = applyAction({ ...G, rng: r }, seat, action);
        const roles = essai.players[MOI].roles;
        if (roles.length && MES_ROLES.every(x => roles.includes(x))) { next = essai; break; }
      }
    }
    G = next;
  }
  return preparerPleineLune(G);
}
