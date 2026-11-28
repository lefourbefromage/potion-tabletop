// Moteur de règles Potion (V2.1) — état pur, actions validées, journal rejouable.
// Toute action passe par applyAction(state, seat, action) qui renvoie un NOUVEL état (l'ancien n'est jamais modifié)
// ou lève une RuleError avec un message lisible par le joueur.
import {
  ATTACKS, COMMANDES, DEF_FOR, FAMS, FAM_NAME, BONUS_NAME, PERM_FOR, PERMANENT, PHASE_NAME, RARITY_ORDER, ROLES, ROLE_NAME,
  RULES_VERSION, SORT_NAME, defaultConfig,
} from './data';
import type {
  Action, AttackCtx, AttackKind, BoardEntry, BonusCard, Card, Cauldron, CastParams, Command, Config, Fam, GameLog, GameState,
  IngCard, Player, PlayerResult, PlayerSetup, Prompt, RoleId, SortCard, Visibility,
} from './types';

export class RuleError extends Error {}
const fail = (msg: string): never => { throw new RuleError(msg); };

// ---------- utilitaires ----------
function rand(G: GameState): number {
  let s = G.rng >>> 0 || 1;
  s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
  G.rng = s;
  return s / 4294967296;
}
const randInt = (G: GameState, n: number) => Math.floor(rand(G) * n);
function shuffle<T>(G: GameState, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(G, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const cmdSize = (cmd: Command) => cmd.need.H + cmd.need.O + cmd.need.M + cmd.need.L;
export const cmdValue = (C: Config, cmd: Command) =>
  FAMS.reduce((s, f) => s + cmd.need[f] * C.value[f], 0) + (C.sizeBonus[cmdSize(cmd)] || 0);
export const hasRole = (p: Player, r: RoleId) => p.roles.includes(r);
export const isFullMoon = (G: Pick<GameState, "phase" | "config">) => G.phase === G.config.fullMoon;
export const isLastPhase = (G: Pick<GameState, "phase" | "config">) => G.phase === G.config.phases;
export const shopsOpen = (G: Pick<GameState, "phase" | "config">) => !isLastPhase(G);
export const cardName = (c: Card) => c.t === 'ing' ? FAM_NAME[c.f] : c.t === 'bonus' ? BONUS_NAME[c.k] : SORT_NAME[c.k];
export const cardPrice = (C: Config, c: Card) => c.t === 'ing' ? C.price[c.f] : c.t === 'bonus' ? C.price[c.k] : C.sorts[c.k][1];
/** V2.4 : la Pierre philosophale, posée ou encore en main */
/** objet qui se pose devant soi (V2.4 : les protections ; la Pierre à usage unique ne se pose pas) */
export const isPermanent = (C: Config, k: string) => (PERMANENT as string[]).includes(k) && !(k === 'pierre' && C.pierreUnique);
export const hasPierre = (p: Player) => p.perms.some(c => c.k === 'pierre') || p.hand.some(c => c.t === 'bonus' && c.k === 'pierre');
const P = (G: GameState, seat: number) => G.players[seat] ?? fail('Joueur inconnu.');
const nm = (G: GameState, seat: number) => G.players[seat].name;

function ev(G: GameState, text: string, type = 'info', vis: Visibility = 'all', seat?: number, data?: unknown) {
  G.events.push({ phase: G.phase, text, type, vis, seat, data });
}

function newCauldron(): Cauldron {
  return { state: 'empty', cmd: null, slots: [], asFam: {}, delay: 0, usedThisTurn: false, emptiedThisTurn: false, pendingFresh: false };
}
function resetCauldron(c: Cauldron) {
  c.state = 'empty'; c.cmd = null; c.slots = []; c.asFam = {}; c.delay = 0; c.pendingFresh = false; delete c.eau;
}

// ---------- pioches ----------
function drawItem(G: GameState): Card | null {
  if (!G.items.length && G.discard.length) {
    G.items = shuffle(G, G.discard.splice(0));
    ev(G, 'La pioche Ingrédients est vide : la défausse est mélangée pour la refaire.', 'reshuffle');
  }
  return G.items.pop() ?? null;
}
function drawSort(G: GameState): SortCard | null {
  if (!G.sorts.length && G.sortDiscard.length) {
    G.sorts = shuffle(G, G.sortDiscard.splice(0));
    ev(G, 'La pile des sorts est vide : la défausse des sorts est mélangée pour la refaire.', 'reshuffle');
  }
  return G.sorts.pop() ?? null;
}
/** Les sorts vont dans leur propre défausse, le reste dans la défausse des Ingrédients. */
function toDiscard(G: GameState, c: Card) {
  if (c.t === 'sort') G.sortDiscard.push(c);
  else G.discard.push(c);
}
function takeFromHand(p: Player, id: string): Card {
  const i = p.hand.findIndex(c => c.id === id);
  if (i < 0) fail('Cette carte n\'est pas dans votre main.');
  return p.hand.splice(i, 1)[0];
}

/** Obtenir une carte (pioche, achat, larcin, goule, Fouille, Troc…) : applique les effets immédiats des bonus. */
function gainCard(G: GameState, p: Player, c: Card) {
  if (c.t === 'bonus' && c.k === 'chaudron' && p.cauldrons.length < 2) {
    G.removed.cards.push(c); p.cauldrons.push(newCauldron());
    ev(G, `${p.name} gagne un 2e chaudron.`, 'chaudron');
    return;
  }
  if (c.t === 'bonus' && c.k === 'genie') {
    G.removed.cards.push(c);
    G.prompts.unshift({ kind: 'genie', seat: p.seat });
    ev(G, `${p.name} trouve le Génie en bouteille !`, 'genie', 'all', p.seat, { step: 'found' });
    return;
  }
  p.hand.push(c);
}

/** Chaudron ou Génie gardé en main depuis la donne de départ (`keepStartBonus`) : son effet s'applique quand le joueur l'active. */
function useBonus(G: GameState, p: Player, id: string) {
  const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.');
  if (!(c.t === 'bonus' && (c.k === 'chaudron' || c.k === 'genie'))) fail('Seuls le Chaudron et le Génie s\'activent ainsi.');
  if (c.t === 'bonus' && c.k === 'chaudron' && p.cauldrons.length >= 2) fail('Vous avez déjà 2 chaudrons.');
  takeFromHand(p, id);
  gainCard(G, p, c);
}

/** V2.4 : poser devant soi un objet permanent (Pierre philosophale, protection). Pendant son tour, à tout moment ; ce n'est pas le sort du tour. */
function pose(G: GameState, p: Player, id: string) {
  const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.');
  if (!(c.t === 'bonus' && isPermanent(G.config, c.k))) fail('Seuls les objets permanents se posent devant vous.');
  takeFromHand(p, id);
  p.perms.push(c as BonusCard);
  ev(G, `${p.name} pose ${cardName(c)} devant lui.`, 'perm', 'all', p.seat, { k: (c as BonusCard).k });
}

/** Bourse de composants (cartes du 19/11) : gardée en main, ouverte quand on veut pendant son tour. Défaussée, elle fait piocher 4 cartes Ingrédients. */
function openBourse(G: GameState, p: Player, id: string) {
  const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.');
  if (!(c.t === 'bonus' && c.k === 'bourse')) fail('Ce n\'est pas une Bourse de composants.');
  takeFromHand(p, id); toDiscard(G, c);
  ev(G, `${p.name} ouvre une Bourse de composants : 4 cartes Ingrédients.`, 'bourse', 'all', p.seat);
  for (let i = 0; i < 4; i++) { const x = drawItem(G); if (!x) break; gainCard(G, p, x); }
}

/** Archimage (V2.3) : peut-il inscrire ce sort dans son livre ? (un seul exemplaire de chaque sort) */
export function bookCheck(G: GameState, p: Player, c: Card): string | null {
  if (!hasRole(p, 'archimage') || !G.config.roles.archimageBookPts) return 'Seul l\'Archimage a un grimoire.';
  if (c.t !== 'sort') return 'Le grimoire ne contient que des sorts.';
  if (p.book.some(b => b.t === 'sort' && b.k === c.k)) return 'Ce sort est déjà inscrit dans votre grimoire.';
  return null;
}

/** Archimage (V2.3) : pendant son tour, inscrit un sort de sa main dans son livre. Un sort inscrit y reste. */
function bookStore(G: GameState, p: Player, id: string) {
  const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.');
  const err = bookCheck(G, p, c); if (err) fail(err);
  p.book.push(takeFromHand(p, id));
  ev(G, `${p.name} inscrit un sort dans son grimoire.`, 'archimage');
}

/** Radine (V2.3) : pendant son tour, range ou reprend autant d'Ingrédients qu'elle veut. */
function chestMove(G: GameState, p: Player, id: string, dir: 'store' | 'take') {
  if (!hasRole(p, 'radine')) fail('Seule la Radine a un coffre.');
  if (dir === 'store') {
    if (p.chest.length >= G.config.roles.radineChest) fail(`Le coffre contient au plus ${G.config.roles.radineChest} Ingrédients.`);
    const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.');
    if (c.t === 'sort') fail('Le coffre ne contient que des Ingrédients (pas de sorts).');
    p.chest.push(takeFromHand(p, id));
    ev(G, `${p.name} range un Ingrédient dans son coffre.`, 'radine');
  } else {
    const i = p.chest.findIndex(x => x.id === id);
    if (i < 0) fail('Cette carte n\'est pas dans votre coffre.');
    p.hand.push(p.chest.splice(i, 1)[0]);
    ev(G, `${p.name} reprend un Ingrédient de son coffre.`, 'radine');
    G.chestMoved = true;
  }
}

// ---------- tableau des commandes ----------
function fillBoard(G: GameState) {
  G.board = G.board.filter(e => e.kind !== 'free');
  while (G.board.length < G.config.boardSize && G.cmdDeck.length) G.board.unshift({ kind: 'cmd', cmd: G.cmdDeck.pop()! });
}
/** V2.3.1, fin du tour : chaque place laissée vide par une commande prise reçoit une nouvelle commande, à gauche. */
function replaceTaken(G: GameState) {
  if (!G.config.boardRefillEndTurn || G.config.reservePlaces) return;
  const n = G.board.filter(e => e.kind === 'free').length;
  if (!n) return;
  G.board = G.board.filter(e => e.kind !== 'free');
  for (let k = 0; k < n && G.cmdDeck.length; k++) G.board.unshift({ kind: 'cmd', cmd: G.cmdDeck.pop()! });
}
function reservedIndex(G: GameState, cmdId: string) { return G.board.findIndex(e => e.kind === 'reserved' && e.cmdId === cmdId); }
/** La commande d'une potion en attente revient au tableau : à sa place réservée, sinon à gauche (le tableau peut alors dépasser 5 commandes jusqu'à la fin du tour de table). */
function returnToBoard(G: GameState, cmd: Command) {
  const i = reservedIndex(G, cmd.id);
  if (i >= 0) G.board[i] = { kind: 'cmd', cmd };
  else if (G.config.instantBoard) G.board.unshift({ kind: 'cmd', cmd });
  else G.cmdDeck.unshift(cmd);
}

// ---------- validation ----------
function validate(G: GameState, p: Player, cau: Cauldron | null, cmd: Command, how?: string) {
  const C = G.config;
  const v = cmdValue(C, cmd);
  const gold = C.cmdGold + (cmd.need.L > 0 ? C.cmdGoldLeg : 0);
  p.prestige += v; p.gold += gold; p.done.push(cmd);
  ev(G, `${p.name} valide une commande ${cmd.rarity} : +${v} prestige, +${gold} pièces${how ? ` (${how})` : ''}.`, 'validate', 'all', p.seat, { cmd: cmd.id });
  if (!cau) return;
  const ri = reservedIndex(G, cmd.id);
  if (ri >= 0) G.board[ri] = { kind: 'free' };
  const real = cau.slots.slice();
  resetCauldron(cau);
  if (hasRole(p, 'ingenieuse') && G.config.roles.ingenieuseRandom && real.length) {
    const k = real.splice(randInt(G, real.length), 1)[0];
    p.hand.push(k); ev(G, `${p.name} reprend un ingrédient de la potion au hasard (${FAM_NAME[k.f]}).`, 'keep');
    real.forEach(s => toDiscard(G, s));
    return;
  }
  if (hasRole(p, 'ingenieuse')) {
    const cands = real.filter(s => s.f !== 'L');
    for (const s of real) if (!cands.includes(s)) toDiscard(G, s);
    if (cands.length && new Set(cands.map(s => s.f)).size > 1) { G.prompts.unshift({ kind: 'keep', seat: p.seat, cards: cands }); return; }
    if (cands.length) { p.hand.push(cands[0]); ev(G, `${p.name} garde un ingrédient de la potion.`, 'keep'); cands.slice(1).forEach(s => toDiscard(G, s)); }
    return;
  }
  real.forEach(s => toDiscard(G, s));
}

/** Eau de lune : validation ; le chaudron ne resert qu'au tour suivant, sauf pour l'Alchimiste (Feu vif, V2.5 : une relance après chaque Eau de lune). */
function eauValidate(G: GameState, p: Player, cau: Cauldron) {
  const cmd = cau.cmd!;
  if (hasRole(p, 'alchimiste')) cau.usedThisTurn = false;
  else cau.emptiedThisTurn = true;
  validate(G, p, cau, cmd, 'Eau de lune');
}

function onPosed(G: GameState, p: Player, cau: Cauldron, eau: boolean) {
  const cmd = cau.cmd!;
  // V2.5 : à la nouvelle lune, le chaudron resert dès que la potion est validée (on enchaîne les commandes)
  if (isLastPhase(G)) { cau.usedThisTurn = false; validate(G, p, cau, cmd, 'nouvelle lune'); return; }
  if (eau) {
    const ei = p.hand.findIndex(c => c.t === 'bonus' && c.k === 'eau');
    toDiscard(G, p.hand.splice(ei, 1)[0]);
    // V2.3.2 : validée à la fin du tour ; l'Alchimiste (Feu vif) valide tout de suite
    if (G.config.eauEndTurn && !hasRole(p, 'alchimiste')) {
      cau.state = 'decoct'; cau.delay = 0; cau.eau = true;
      ev(G, `L'Eau de lune validera la potion de ${p.name} à la fin de son tour.`, 'eau', 'all', p.seat);
      return;
    }
    eauValidate(G, p, cau);
    return;
  }
  cau.state = 'decoct'; cau.delay = 0;
}

// ---------- création ----------
export function createGame(players: PlayerSetup[], seed: number, config: Config = defaultConfig()): GameState {
  if (players.length < 2 || players.length > 5) fail('Potion se joue de 2 à 5 joueurs.');
  const C = config;
  const G: GameState = {
    rulesVersion: RULES_VERSION, config: C, seed, rng: (seed >>> 0) || 1, phase: 1, first: 0, turnInRound: 0, current: 0,
    turnNo: 0, step: 'main', spellUsed: false, transmuteUsed: false, chestMoved: false, alchiReuseLeft: 0, prompts: [],
    items: [], sorts: [], discard: [], sortDiscard: [], cmdDeck: [], board: [], merchant: [], magician: [],
    removed: { cards: [], commands: [] }, players: [], events: [], result: null, idSeq: 0,
  };
  let n = 0;
  for (const f of FAMS) for (let i = 0; i < C.deck[f]; i++) G.items.push({ id: `i${++n}`, t: 'ing', f });
  for (const k of ['ticket', 'chaudron', 'eau', 'pierre', 'bourse', 'genie', 'corneille', 'flamme', 'mimic'] as const)
    for (let i = 0; i < C.deck[k]; i++) G.items.push({ id: `i${++n}`, t: 'bonus', k });
  n = 0;
  for (const k of Object.keys(C.sorts) as (keyof Config['sorts'])[])
    for (let i = 0; i < C.sorts[k][0]; i++) G.sorts.push({ id: `s${++n}`, t: 'sort', k });
  G.cmdDeck = COMMANDES.map(([rarity, H, O, M, L], i) => ({ id: `c${i + 1}`, rarity, need: { H, O, M, L } }));
  shuffle(G, G.items); shuffle(G, G.sorts); shuffle(G, G.cmdDeck);
  G.players = players.map((pl, seat) => ({
    seat, name: pl.name || `Joueur ${seat + 1}`, hand: [], chest: [], book: [], gold: C.startGold, cauldrons: [newCauldron()],
    perms: [], done: [], prestige: 0, roles: [],
  }));
  fillBoard(G);
  refreshMarket(G);
  ev(G, `Nouvelle partie (${RULES_VERSION}), ${players.length} joueurs.`, 'start');
  for (const p of G.players) {
    // appli : un humain garde son Chaudron ou son Génie de départ en main, pour voir d'où il vient et l'activer lui-même
    const keep = (c: Card) => !!players[p.seat].keepStartBonus && c.t === 'bonus' && (c.k === 'chaudron' || c.k === 'genie');
    for (let i = 0; i < C.startItems; i++) { const c = drawItem(G); if (c) { if (keep(c)) p.hand.push(c); else gainCard(G, p, c); } }
    for (let i = 0; i < C.startSorts; i++) { const s = drawSort(G); if (s) p.hand.push(s); }
  }
  G.first = randInt(G, G.players.length);
  G.current = G.first;
  ev(G, `${nm(G, G.first)} commence. Phase 1 : ${PHASE_NAME[1]}.`, 'phase');
  beginTurn(G);
  return G;
}

/** Après le tour de chaque joueur, les étals sont complétés (6 objets chez le commerçant, 3 sorts chez le magicien). */
function topUpMarket(G: GameState) {
  if (!G.config.marketTopUp || !shopsOpen(G)) return;
  while (G.merchant.length < G.config.merchantItems) { const c = drawItem(G); if (!c) break; G.merchant.push(c); }
  while (G.magician.length < G.config.magicSorts) { const c = drawSort(G); if (!c) break; G.magician.push(c); }
}

function refreshMarket(G: GameState) {
  for (const c of G.merchant) toDiscard(G, c);
  for (const c of G.magician) toDiscard(G, c);
  G.merchant = []; G.magician = [];
  for (let i = 0; i < G.config.merchantItems; i++) { const c = drawItem(G); if (c) G.merchant.push(c); }
  for (let i = 0; i < G.config.magicSorts; i++) { const c = drawSort(G); if (c) G.magician.push(c); }
}

// ---------- déroulement du tour ----------
function beginTurn(G: GameState) {
  const p = G.players[G.current];
  const R = G.config.roles;
  G.turnNo++;
  G.step = 'main'; G.spellUsed = false; G.transmuteUsed = false; G.chestMoved = false;
  G.alchiReuseLeft = hasRole(p, 'alchimiste') ? 1 : 0;
  for (const c of p.cauldrons) { c.usedThisTurn = false; c.emptiedThisTurn = false; c.pendingFresh = false; }
  ev(G, `Tour de ${p.name}.`, 'turn', 'all', p.seat);
  if (p.chest.length) {
    // Intérêts : +1 pièce par Ingrédient au coffre (le coffre reste devant elle)
    const inc = R.radineIncome * p.chest.length;
    p.gold += inc;
    ev(G, `Intérêts du coffre de ${p.name} : +${inc} pièce(s).`, 'radine');
  }
  // 1. validation des potions qui ont décocté
  for (const cau of p.cauldrons) {
    if (cau.state !== 'decoct') continue;
    if (cau.delay > 0) { cau.delay--; ev(G, `La potion de ${p.name} est encore gelée (Souffle glacé).`, 'delay'); continue; }
    validate(G, p, cau, cau.cmd!);
  }
  // pouvoirs de début de tour
  if (hasRole(p, 'archimage')) {
    const s = drawSort(G);
    if (s) { G.prompts.push({ kind: 'archimage', seat: p.seat, card: s }); ev(G, `Sort gratuit de l'Archimage : ${SORT_NAME[s.k]}.`, 'archimage', [p.seat]); }
  }
  if (hasRole(p, 'necromancien')) {
    for (let k = 0; k < R.necroGhoul; k++) {
      let c: Card | null = null;
      const pick = Math.min(R.necroGhoulPick, G.discard.length);
      if (pick > 1) {
        const options: Card[] = [];
        for (let i = 0; i < pick; i++) options.push(G.discard.splice(randInt(G, G.discard.length), 1)[0]);
        G.prompts.push({ kind: 'ghoul', seat: p.seat, card: options[0], options });
        ev(G, `La goule de ${p.name} ramène ${pick} cartes au choix.`, 'ghoul');
        continue;
      }
      if (G.discard.length) c = G.discard.splice(randInt(G, G.discard.length), 1)[0];
      else c = G.items.pop() ?? null;
      if (!c) break;
      G.prompts.push({ kind: 'ghoul', seat: p.seat, card: c });
      ev(G, `La goule de ${p.name} ramène une carte.`, 'ghoul');
    }
  }
  if (hasRole(p, 'voleur') && shopsOpen(G) && G.merchant.some(c => !(c.t === 'ing' && c.f === 'L'))) G.prompts.push({ kind: 'larcin', seat: p.seat });
}

function endTurn(G: GameState, p: Player) {
  // V2.3.2 : les potions posées avec l'Eau de lune sont validées (avant la limite de main : un ingrédient peut revenir en main)
  for (const cau of p.cauldrons) if (cau.eau && cau.state === 'decoct') eauValidate(G, p, cau);
  const excess = p.hand.length - G.config.handLimit;
  if (excess > 0) { G.prompts.unshift({ kind: 'discard', seat: p.seat, n: excess }); return; }
  finishTurn(G);
}

function finishTurn(G: GameState) {
  const p = G.players[G.current];
  for (const cau of p.cauldrons) {
    if (cau.state === 'pending' && !cau.pendingFresh) {
      returnToBoard(G, cau.cmd!);
      ev(G, `La commande en attente de ${p.name} retourne au tableau.`, 'pendingBack');
      resetCauldron(cau);
    }
  }
  replaceTaken(G);
  G.turnInRound++;
  if (G.turnInRound >= G.players.length) { endRound(G); return; }
  topUpMarket(G);
  G.current = (G.current + 1) % G.players.length;
  beginTurn(G);
}

function endRound(G: GameState) {
  // la commande visible la plus à droite (la plus ancienne) sort ; les places libérées par des validations se remplissent
  for (let i = G.board.length - 1; i >= 0; i--) {
    const e = G.board[i];
    if (e.kind === 'cmd') {
      G.board.splice(i, 1);
      if (G.config.instantBoard) { G.cmdDeck.unshift(e.cmd); ev(G, `La commande ${e.cmd.rarity} la plus ancienne retourne sous la pile des commandes.`, 'expire'); }
      else { G.removed.commands.push(e.cmd); ev(G, `La commande ${e.cmd.rarity} la plus ancienne quitte le tableau.`, 'expire'); }
      break;
    }
  }
  fillBoard(G);
  refreshMarket(G);
  G.phase++;
  if (G.phase > G.config.phases) { endGame(G); return; }
  ev(G, `Phase ${G.phase} : ${PHASE_NAME[G.phase]}.`, 'phase');
  if (G.phase === G.config.fullMoon) dealRoles(G);
  if (isLastPhase(G)) ev(G, 'Nouvelle lune : le commerçant et le magicien sont fermés, toute potion posée est validée tout de suite.', 'phase');
  G.turnInRound = 0;
  G.current = G.first;
  beginTurn(G);
}

function dealRoles(G: GameState) {
  const roles = shuffle(G, ROLES.slice());
  const k = G.config.rolesPerPlayer[G.players.length] ?? 1;
  if (k <= 0) return; // 0 = partie sans rôles (mesures)
  G.players.forEach((p, j) => {
    p.roles = roles.slice(j * k, j * k + k);
    ev(G, `Votre rôle secret : ${p.roles.map(r => ROLE_NAME[r]).join(' + ')}.`, 'role', [p.seat]);
  });
  ev(G, 'Pleine lune ! Chaque joueur reçoit un rôle secret.', 'roles');
}

// ---------- décompte ----------
export function roleBonus(C: Config, p: Player): number {
  const R = C.roles;
  let b = 0;
  if (hasRole(p, 'ingenieuse')) b += R.ingenieusePts * p.done.filter(c => RARITY_ORDER.indexOf(c.rarity) < R.ingenieuseUpTo).length;
  if (hasRole(p, 'glaneuse')) b += R.glaneuseEpicLeg * p.done.filter(c => c.rarity === 'Épique' || c.rarity === 'Légendaire').length;
  if (hasRole(p, 'radine')) b += Math.floor(p.gold / R.radineDiv);
  if (hasRole(p, 'voleur')) b += R.voleurHandPts * p.hand.length;
  if (hasRole(p, 'archimage')) {
    b += R.archimageFixed + R.archimagePerSort * new Set(p.hand.filter(c => c.t === 'sort').map(c => (c as SortCard).k)).size;
    b += R.archimageBookPts * p.book.length;
  }
  if (hasRole(p, 'alchimiste')) { const d = new Set(p.done.map(c => c.rarity)).size; b += d * R.alchimisteDistinct + (d >= 4 ? R.alchimisteAll : 0); }
  if (hasRole(p, 'necromancien')) b += R.necroOccPer * p.done.reduce((s, c) => s + c.need.O, 0);
  return b;
}

function endGame(G: GameState) {
  G.phase = G.config.phases;
  const res: PlayerResult[] = G.players.map(p => {
    const bonus = roleBonus(G.config, p);
    return { seat: p.seat, name: p.name, roles: p.roles, prestige: p.prestige, bonus, score: p.prestige + bonus, done: p.done.length, gold: p.gold, win: false };
  });
  const top = Math.max(...res.map(r => r.score));
  let w = res.filter(r => r.score === top);
  if (w.length > 1) { const m = Math.max(...w.map(r => r.done)); w = w.filter(r => r.done === m); }
  if (w.length > 1) { const m = Math.max(...w.map(r => r.gold)); w = w.filter(r => r.gold === m); }
  if (w.length > 1) { w = [w[randInt(G, w.length)]]; ev(G, 'Égalité parfaite : duel de pouces !', 'tie'); }
  w[0].win = true;
  G.result = res;
  G.step = 'over';
  G.prompts = [];
  for (const r of res) ev(G, `${r.name} (${r.roles.map(x => ROLE_NAME[x]).join(' + ')}) : ${r.prestige} prestige + ${r.bonus} bonus = ${r.score}.`, 'score');
  ev(G, `${w[0].name} gagne la partie !`, 'end');
}

// ---------- sorts ----------
function castSpell(G: GameState, p: Player, card: SortCard, params: CastParams, free: boolean) {
  const k = card.k;
  const remove = () => { const i = p.hand.indexOf(card); if (i >= 0) p.hand.splice(i, 1); toDiscard(G, card); if (!free) G.spellUsed = true; };
  if ((ATTACKS as string[]).includes(k)) {
    const ak = k as AttackKind;
    const t = params.target;
    if (t == null || t === p.seat || !G.players[t]) fail('Choisissez un adversaire à viser.');
    const tgt = G.players[t!];
    let cauldron: number | null = null;
    if (ak === 'souffle' || ak === 'surchauffe') {
      const exposed = tgt.cauldrons.map((c, i) => c.state === 'decoct' ? i : -1).filter(i => i >= 0);
      if (!exposed.length) fail(tgt.cauldrons.some(c => c.state === 'pending')
        ? `${tgt.name} n'a aucune potion en décoction : sa commande est en attente après une Surchauffe, son chaudron est vide.`
        : `${tgt.name} n'a aucune potion en décoction.`);
      cauldron = params.cauldron ?? (exposed.length === 1 ? exposed[0] : fail('Choisissez le chaudron visé.'));
      if (!exposed.includes(cauldron!)) fail('Ce chaudron n\'a pas de potion en décoction.');
    }
    remove();
    ev(G, `${p.name} lance ${SORT_NAME[ak]} sur ${tgt.name}${free ? ' (sort gratuit de l\'Archimage)' : ''}.`, 'attack', 'all', p.seat, { attacker: p.seat, target: tgt.seat, k: ak, cmd: cauldron != null ? tgt.cauldrons[cauldron].cmd : undefined });
    startAttack(G, { attacker: p.seat, target: tgt.seat, k: ak, cauldron });
    return;
  }
  if (k === 'parefeu' || k === 'parchemin' || k === 'detection') fail('Cette défense se joue en réaction, quand l\'attaque correspondante vous vise.');
  if (k === 'distraction') fail('Distraction se joue en contre, quand une défense annule votre attaque.');
  if (k === 'stagiaire') {
    remove();
    const cards: Card[] = [];
    for (let i = 0; i < 4; i++) { const c = drawItem(G); if (c) cards.push(c); }
    const keep = Math.min(2, cards.length);
    // données pour l'animation : nombre de cartes tirées et à garder (les cartes ne sont montrées qu'au lanceur, par l'invite)
    ev(G, `${p.name} envoie son Assistant stagiaire.`, 'stagiaire', 'all', p.seat, { step: 'cast', n: cards.length, keep });
    if (cards.length) G.prompts.unshift({ kind: 'stagiaire', seat: p.seat, cards, keep });
    return;
  }
  if (k === 'troc') {
    if (!shopsOpen(G)) fail('Le commerçant est fermé à la nouvelle lune.');
    const take = G.merchant.find(c => c.id === params.take) ?? fail('Choisissez un objet chez le commerçant.');
    const give = params.give ?? [];
    if (new Set(give).size !== give.length || give.includes(card.id)) fail('Cartes données invalides.');
    const price = cardPrice(G.config, take);
    if (give.length < price) fail(`Il faut donner ${price} carte(s) pour cet objet.`);
    give.forEach(id => { if (!p.hand.some(c => c.id === id)) fail('Cette carte n\'est pas dans votre main.'); });
    remove();
    for (const id of give) toDiscard(G, takeFromHand(p, id));
    G.merchant.splice(G.merchant.indexOf(take), 1);
    gainCard(G, p, take);
    ev(G, `${p.name} troque ${give.length} carte(s) contre ${cardName(take)}.`, 'troc', 'all', p.seat);
    return;
  }
  if (k === 'fouille') {
    const pick = params.pick ?? [];
    if (pick.length !== 1) fail('Choisissez 1 carte dans la défausse.');
    const cards = pick.map(id => G.discard.find(c => c.id === id) ?? fail('Cette carte n\'est pas dans la défausse.'));
    remove();
    for (const c of cards) { G.discard.splice(G.discard.indexOf(c), 1); gainCard(G, p, c); }
    ev(G, `${p.name} fouille la défausse : ${cards.map(cardName).join(', ')}.`, 'fouille', 'all', p.seat);
    return;
  }
  fail('Sort inconnu.');
}

function startAttack(G: GameState, ctx: AttackCtx) {
  const att = G.players[ctx.attacker], tgt = G.players[ctx.target];
  const perm = PERM_FOR[ctx.k];
  const ignore = G.config.roles.voleurIgnoresPerm && hasRole(att, 'voleur');
  // V2.4 : une protection posée annule l'attaque, et Distraction ne la contre pas
  if (perm && tgt.perms.some(c => c.k === perm) && !ignore) {
    ctx.perm = true;
    ev(G, `${tgt.name} est protégé par ${BONUS_NAME[perm]}.`, 'blocked', 'all', undefined, { perm });
    blocked(G, ctx);
    return;
  }
  // réaction : défense consommable, ou coup fourré avec la protection gardée en main (V2.4)
  if (tgt.hand.some(c => (c.t === 'sort' && c.k === DEF_FOR[ctx.k]) || (!ignore && c.t === 'bonus' && c.k === perm))) { G.prompts.unshift({ kind: 'react', seat: tgt.seat, attack: ctx }); return; }
  applyEffect(G, att, tgt, ctx.k, ctx.cauldron);
}
function askCounter(G: GameState, ctx: AttackCtx) {
  const att = G.players[ctx.attacker];
  if (att.hand.some(c => c.t === 'sort' && c.k === 'distraction')) { G.prompts.unshift({ kind: 'counter', seat: att.seat, attack: ctx }); return; }
  blocked(G, ctx);
}
function blocked(G: GameState, ctx: AttackCtx) {
  ev(G, `L'attaque de ${G.players[ctx.attacker].name} est annulée.`, 'blocked');
}

function applyEffect(G: GameState, att: Player, tgt: Player, k: AttackKind, cauldron: number | null) {
  const pickCau = () => {
    if (cauldron != null && tgt.cauldrons[cauldron]?.state === 'decoct') return tgt.cauldrons[cauldron];
    return tgt.cauldrons.filter(c => c.state === 'decoct').sort((a, b) => b.slots.length - a.slots.length)[0];
  };
  if (k === 'souffle') {
    const cau = pickCau();
    if (!cau) { ev(G, `Le Souffle glacé ne trouve aucune potion chez ${tgt.name}.`, 'effect'); return; }
    cau.delay += 1;
    ev(G, `La décoction de ${tgt.name} est retardée d'un tour.`, 'effect');
  } else if (k === 'surchauffe') {
    const cau = pickCau();
    if (!cau) { ev(G, `La Surchauffe ne trouve aucune potion chez ${tgt.name}.`, 'effect'); return; }
    const burnt: string[] = [];
    const burntCards: Card[] = [];
    for (let i = 0; i < 1 && cau.slots.length; i++) { const s = cau.slots.splice(randInt(G, cau.slots.length), 1)[0]; burnt.push(FAM_NAME[s.f]); burntCards.push({ ...s }); toDiscard(G, s); }
    const back = cau.slots.slice();
    tgt.hand.push(...back);
    cau.slots = []; cau.asFam = {}; cau.delay = 0; cau.state = 'pending'; cau.pendingFresh = true;
    // données pour l'animation : les ingrédients brûlés sont publics, ceux repris en main ne sont montrés qu'à la cible
    ev(G, `Surchauffe : ${tgt.name} perd ${burnt.join(' et ')}, reprend ${back.length} ingrédient(s) en main. La commande attend un tour.`, 'effect', 'all', undefined, { burnt: burntCards, back: back.length });
    if (back.length) ev(G, `Ingrédients repris : ${back.map(cardName).join(', ')}.`, 'returned', [tgt.seat], undefined, { cards: back.map(c => ({ ...c })) });
  } else if (k === 'invisibilite') {
    const stolen: Card[] = [];
    for (let i = 0; i < 1 && tgt.hand.length; i++) { const c = tgt.hand.splice(randInt(G, tgt.hand.length), 1)[0]; att.hand.push(c); stolen.push(c); }
    // données pour l'animation : le nombre est public, les cartes ne sont montrées qu'au voleur et à la cible
    ev(G, `${att.name} vole ${stolen.length} carte(s) à ${tgt.name}.`, 'effect', 'all', undefined, { n: stolen.length });
    if (stolen.length) ev(G, `Cartes volées : ${stolen.map(cardName).join(', ')}.`, 'stolen', [att.seat, tgt.seat], undefined, { cards: stolen.map(c => ({ ...c })) });
  } else {
    const g = Math.min(tgt.gold, 2);
    tgt.gold -= g; att.gold += g;
    ev(G, `Gobelin : ${att.name} vole ${g} pièce(s) à ${tgt.name}.`, 'effect', 'all', undefined, { n: g });
  }
}

// ---------- brassage ----------
function brew(G: GameState, p: Player, a: Extract<Action, { type: 'brew' }>) {
  const cau = p.cauldrons[a.cauldron] ?? fail('Chaudron inconnu.');
  const pendingMode = cau.state === 'pending';
  let cmd: Command; let entryIdx = -1; let reuse = false;
  // 1 potion par chaudron et par tour ; un chaudron vidé par l'Eau de lune ne resert pas (sauf Alchimiste : Feu vif) ; après Vider, ou à la nouvelle lune (voir onPosed), il resert
  if (cau.state === 'empty' && cau.emptiedThisTurn) {
    if (G.alchiReuseLeft > 0) reuse = true; else fail('Ce chaudron a été vidé ce tour-ci : il resservira au prochain tour.');
  } else if (cau.usedThisTurn) fail('Vous avez déjà posé une potion dans ce chaudron ce tour-ci.');
  if (pendingMode) cmd = cau.cmd!;
  else {
    if (cau.state !== 'empty') fail('Ce chaudron est occupé.');
    entryIdx = a.entry ?? fail('Choisissez une commande du tableau.');
    const e = G.board[entryIdx];
    if (!e || e.kind !== 'cmd') fail('Cette place du tableau n\'a pas de commande.');
    cmd = (e as { cmd: Command }).cmd;
  }
  if (new Set(a.cards).size !== a.cards.length) fail('Carte en double.');
  const cards = a.cards.map(id => { const c = p.hand.find(x => x.id === id) ?? fail('Cette carte n\'est pas dans votre main.'); if (c.t !== 'ing') fail('Seuls les ingrédients vont dans le chaudron.'); return c as IngCard; });
  const asFam: Record<string, Fam> = {};
  if (a.transmute) {
    if (G.transmuteUsed) fail('Une seule transmutation par tour.');
    if (!(hasRole(p, 'alchimiste') || hasPierre(p))) fail('Il faut la Pierre philosophale (ou être Alchimiste) pour transmuter.');
    if (!a.cards.includes(a.transmute.card)) fail('La carte transmutée doit faire partie de la potion.');
    // l'Alchimiste transmute par son pouvoir ; sinon c'est la Pierre (à usage unique : Légendaire compris)
    const canL = hasRole(p, 'alchimiste') ? !!G.config.roles.alchiToL : G.config.pierreUnique;
    if (a.transmute.to === 'L' && !canL) fail(G.config.pierreUnique ? 'Votre transmutation ne fait pas de Légendaire.' : "Seul l'Alchimiste transmute en Légendaire.");
    asFam[a.transmute.card] = a.transmute.to;
  }
  if (a.eau && !p.hand.some(c => c.t === 'bonus' && c.k === 'eau')) fail('Vous n\'avez pas d\'Eau de lune.');
  // correspondance avec la recette
  const size = cmdSize(cmd);
  if (cards.length !== size) fail(`Cette commande demande ${size} ingrédients.`);
  const cnt: Record<Fam, number> = { H: 0, O: 0, M: 0, L: 0 };
  for (const c of cards) cnt[asFam[c.id] ?? c.f]++;
  const def: Record<Fam, number> = { H: 0, O: 0, M: 0, L: 0 };
  for (const f of FAMS) def[f] = Math.max(0, cmd.need[f] - cnt[f]);
  if (hasRole(p, 'necromancien') && G.config.roles.necroJoker) {
    let spare = Math.max(0, cnt.O - cmd.need.O);
    let j = Math.min(G.config.roles.necroJoker, spare);
    for (const f of ['H', 'M'] as Fam[]) while (j > 0 && def[f] > 0) { def[f]--; j--; spare--; }
  }
  const missing = FAMS.reduce((s, f) => s + def[f], 0);
  if (missing) fail('Ces ingrédients ne correspondent pas à la recette.');
  // la Pierre en main se pose d'office quand elle sert (la poser est libre à tout moment du tour)
  if (a.transmute && !hasRole(p, 'alchimiste')) {
    if (G.config.pierreUnique) {
      const pi = p.hand.find(c => c.t === 'bonus' && c.k === 'pierre')!;
      toDiscard(G, takeFromHand(p, pi.id));
      ev(G, `${p.name} utilise sa Pierre philosophale (défaussée).`, 'pierre', 'all', p.seat);
    } else if (!p.perms.some(c => c.k === 'pierre')) pose(G, p, p.hand.find(c => c.t === 'bonus' && c.k === 'pierre')!.id);
  }
  // pose
  if (!pendingMode) {
    if (G.config.reservePlaces) G.board[entryIdx] = { kind: 'reserved', cmdId: cmd.id, seat: p.seat };
    else if (G.config.boardRefillEndTurn) G.board[entryIdx] = { kind: 'free' }; // remplacée à la fin du tour (replaceTaken)
    else { G.board.splice(entryIdx, 1); if (G.config.instantBoard) fillBoard(G); }
    cau.cmd = cmd;
  }
  for (const c of cards) cau.slots.push(takeFromHand(p, c.id) as IngCard);
  cau.asFam = asFam;
  // V2.5 : l'Alchimiste transmute une fois par commande ; la Pierre, une fois par tour
  if (a.transmute && !hasRole(p, 'alchimiste')) G.transmuteUsed = true;
  if (reuse) G.alchiReuseLeft--;
  cau.usedThisTurn = true; cau.emptiedThisTurn = false; cau.pendingFresh = false;
  ev(G, `${p.name} pose une potion pour une commande ${cmd.rarity} (${cmdValue(G.config, cmd)} prestige)${pendingMode ? ', après la Surchauffe' : ''}.`, 'brew', 'all', p.seat, { cmd: cmd.id, cauldron: a.cauldron });
  ev(G, `Ingrédients posés : ${cards.map(c => FAM_NAME[asFam[c.id] ?? c.f]).join(', ')}.`, 'brewCards', [p.seat]);
  onPosed(G, p, cau, !!a.eau && !isLastPhase(G));
}

function emptyCauldron(G: GameState, p: Player, idx: number) {
  const cau = p.cauldrons[idx] ?? fail('Chaudron inconnu.');
  if (cau.state === 'empty') fail('Ce chaudron est déjà vide.');
  const cmd = cau.cmd!;
  for (const s of cau.slots) toDiscard(G, s);
  if (cau.state === 'pending') { returnToBoard(G, cmd); ev(G, `${p.name} renonce à sa commande en attente : elle retourne au tableau.`, 'empty'); }
  else {
    const ri = reservedIndex(G, cmd.id);
    if (ri >= 0) G.board[ri] = { kind: 'free' };
    G.cmdDeck.unshift(cmd);
    ev(G, `${p.name} vide son chaudron : la commande retourne sous la pile.`, 'empty');
  }
  // vider ne compte pas comme la potion du tour : le chaudron resert aussitôt (retours de partie, 27/11) ;
  // une potion posée ce tour-ci puis vidée garde usedThisTurn
  resetCauldron(cau);
}

// ---------- action principale ----------
function drawAction(G: GameState, p: Player) {
  const n = G.config.draw + (hasRole(p, 'glaneuse') ? G.config.roles.glaneuseExtraDraw : 0);
  for (let i = 0; i < n; i++) { const c = drawItem(G); if (c) gainCard(G, p, c); }
  const ns = hasRole(p, 'glaneuse') ? G.config.roles.glaneuseDrawSorts : 1;
  for (let i = 0; i < ns; i++) { const s = drawSort(G); if (s) p.hand.push(s); }
  ev(G, `${p.name} pioche ${n} Ingrédients${ns ? ` et ${ns} sort${ns > 1 ? 's' : ''}` : ''}.`, 'draw', 'all', p.seat);
  G.step = 'free';
}

/** Prix payé au marché : la Radine (Marchandage, V2.3) paie moins cher, jamais moins de 1 pièce. */
export function buyPrice(C: Config, roles: readonly RoleId[] | null | undefined, base: number) {
  const d = roles?.includes('radine') ? C.roles.radineDiscount : 0;
  return d ? Math.max(1, base - d) : base;
}

function buy(G: GameState, p: Player, id: string, ticket?: boolean) {
  const mi = G.merchant.findIndex(c => c.id === id);
  if (mi >= 0) {
    const c = G.merchant[mi];
    const cost = buyPrice(G.config, p.roles, cardPrice(G.config, c));
    if (p.gold < cost) fail('Pas assez d\'or.');
    p.gold -= cost; G.merchant.splice(mi, 1);
    // données pour l'animation des pièces : prix payé et étal
    ev(G, `${p.name} achète ${cardName(c)} (${cost} or).`, 'buy', 'all', p.seat, { cost, where: 'merchant' });
    gainCard(G, p, c);
    return;
  }
  const si = G.magician.findIndex(c => c.id === id);
  if (si < 0) fail('Cette carte n\'est pas au marché.');
  const c = G.magician[si];
  let cost = buyPrice(G.config, p.roles, G.config.sorts[c.k][1]);
  if (ticket) {
    const t = p.hand.find(x => x.t === 'bonus' && x.k === 'ticket') ?? fail('Vous n\'avez pas de Ticket promo.');
    toDiscard(G, takeFromHand(p, t.id)); cost = 0;
  }
  if (p.gold < cost) fail('Pas assez d\'or.');
  p.gold -= cost; G.magician.splice(si, 1); p.hand.push(c);
  ev(G, `${p.name} achète ${SORT_NAME[c.k]} chez le magicien (${ticket ? 'Ticket promo' : cost + ' or'}).`, 'buy', 'all', p.seat, { cost, where: 'magician' });
}

// ---------- point d'entrée ----------
export function applyAction(state: GameState, seat: number, action: Action): GameState {
  const G = structuredClone(state);
  act(G, seat, action);
  return G;
}

function act(G: GameState, seat: number, a: Action) {
  if (G.step === 'over') fail('La partie est terminée.');
  const p = P(G, seat);
  if (G.prompts.length) {
    const pr = G.prompts[0];
    if (pr.seat !== seat) fail(`On attend la réponse de ${nm(G, pr.seat)}.`);
    if (a.type !== pr.kind) fail('Répondez d\'abord à la question en cours.');
    G.prompts.shift();
    answer(G, p, pr, a);
    return;
  }
  if (seat !== G.current) fail(`C'est au tour de ${nm(G, G.current)}.`);
  if (a.type === 'openBourse') return openBourse(G, p, a.card);
  if (a.type === 'useBonus') return useBonus(G, p, a.card);
  if (a.type === 'pose') return pose(G, p, a.card);
  if (a.type === 'chest') return chestMove(G, p, a.card, a.dir);
  if (a.type === 'book') return bookStore(G, p, a.card);
  if (a.type === 'sell') {
    if (!hasRole(p, 'glaneuse')) fail('Seule la Glaneuse peut revendre.');
    const ids = [...new Set(a.cards)];
    if (!ids.length) fail('Aucune carte à revendre.');
    if (ids.some(id => !p.hand.some(c => c.id === id))) fail('Cette carte n\'est pas dans votre main.');
    const sold = ids.map(id => takeFromHand(p, id));
    const gain = sold.length * G.config.sellPrice;
    p.gold += gain; sold.forEach(c => toDiscard(G, c));
    const names = sold.map(cardName);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0];
    ev(G, `${p.name} revend ${list} (+${gain} or).`, 'sell', 'all', p.seat);
    return;
  }
  // Ticket promo : la carte ne le limite pas à l'action marché, il sert à tout moment de son tour, même après avoir pioché ; pendant l'action marché, il passe par l'achat normal
  if (a.type === 'buy' && a.ticket && G.step !== 'market') {
    if (!shopsOpen(G)) fail('Le magicien est fermé à la nouvelle lune.');
    if (!G.magician.some(c => c.id === a.card)) fail('Le Ticket promo ne sert qu\'à prendre un sort chez le magicien.');
    return buy(G, p, a.card, true);
  }
  switch (G.step) {
    case 'main':
      if (a.type === 'draw') return drawAction(G, p);
      if (a.type === 'market') { if (!shopsOpen(G)) fail('Les boutiques sont fermées à la nouvelle lune.'); G.step = 'market'; ev(G, `${p.name} va au marché.`, 'market', 'all', p.seat); return; }
      return fail('Choisissez d\'abord votre action : piocher ou aller au marché.');
    case 'market':
      if (a.type === 'buy') return buy(G, p, a.card, a.ticket);
      if (a.type === 'endMarket') { G.step = 'free'; return; }
      return fail('Terminez d\'abord vos achats.');
    case 'free':
      if (a.type === 'cast') {
        if (G.spellUsed) fail('Vous avez déjà joué votre sort ce tour-ci.');
        const c = p.hand.find(x => x.id === a.card) ?? fail('Cette carte n\'est pas dans votre main.');
        if (c.t !== 'sort') fail('Ce n\'est pas un sort.');
        return castSpell(G, p, c as SortCard, a, false);
      }
      if (a.type === 'brew') return brew(G, p, a);
      if (a.type === 'emptyCauldron') return emptyCauldron(G, p, a.cauldron);
      if (a.type === 'endTurn') return endTurn(G, p);
      return fail('Action impossible maintenant.');
  }
}

function answer(G: GameState, p: Player, pr: Prompt, a: Action) {
  switch (pr.kind) {
    case 'genie': {
      const x = a as Extract<Action, { type: 'genie' }>;
      // données pour l'animation : le choix, les points, la commande du vœu
      if (x.choice === 'prestige') { p.prestige += G.config.geniePts; ev(G, `${p.name} frotte la lampe (Fortune) : +${G.config.geniePts} prestige.`, 'genie', 'all', p.seat, { step: 'prestige', pts: G.config.geniePts }); return; }
      // Vœu (cartes du 19/11) : la 1re commande de la pioche des commandes est validée gratuitement
      if (!G.cmdDeck.length) { G.prompts.unshift(pr); fail('La pioche des commandes est vide : prenez les points.'); }
      const cmd = G.cmdDeck.pop()!;
      ev(G, `${p.name} fait un vœu : la première commande de la pioche lui revient.`, 'genie', 'all', p.seat, { step: 'wish', cmd, pts: cmdValue(G.config, cmd) });
      validate(G, p, null, cmd, 'Génie en bouteille (Vœu)');
      return;
    }
    case 'archimage': {
      const x = a as Extract<Action, { type: 'archimage' }>;
      if (!x.cast && x.book) {
        const err = bookCheck(G, p, pr.card); if (err) fail(err);
        p.book.push(pr.card); ev(G, `${p.name} inscrit son sort gratuit dans son grimoire.`, 'archimage', [p.seat]); return;
      }
      if (!x.cast) { toDiscard(G, pr.card); ev(G, `${p.name} laisse passer son sort gratuit.`, 'archimage', [p.seat]); return; }
      p.hand.push(pr.card);
      castSpell(G, p, pr.card, x, true);
      return;
    }
    case 'ghoul': {
      const x = a as Extract<Action, { type: 'ghoul' }>;
      if (pr.options) {
        const chosen = pr.options.find(c => c.id === x.pick) ?? pr.options[0];
        for (const c of pr.options) if (c !== chosen) G.discard.push(c);
        pr.card = chosen;
      }
      if (x.keep) { gainCard(G, p, pr.card); ev(G, `${p.name} garde ${cardName(pr.card)}.`, 'ghoul', [p.seat]); }
      else { p.gold += G.config.sellPrice; G.discard.push(pr.card); ev(G, `${p.name} revend la trouvaille de sa goule (+${G.config.sellPrice} or).`, 'ghoul'); }
      return;
    }
    case 'larcin': {
      const x = a as Extract<Action, { type: 'larcin' }>;
      if (!x.card) return;
      const i = G.merchant.findIndex(c => c.id === x.card);
      if (i < 0) fail('Cette carte n\'est pas chez le commerçant.');
      const c = G.merchant[i];
      if (c.t === 'ing' && c.f === 'L') fail('Le larcin ne prend jamais de Légendaire.');
      G.merchant.splice(i, 1);
      ev(G, `${p.name} vole ${cardName(c)} au marché.`, 'larcin');
      gainCard(G, p, c);
      return;
    }
    case 'keep': {
      const x = a as Extract<Action, { type: 'keep' }>;
      const c = pr.cards.find(s => s.id === x.card) ?? fail('Choisissez un des ingrédients proposés.');
      p.hand.push(c); pr.cards.filter(s => s !== c).forEach(s => toDiscard(G, s));
      ev(G, `${p.name} garde un ingrédient de la potion.`, 'keep');
      return;
    }
    case 'stagiaire': {
      const x = a as Extract<Action, { type: 'stagiaire' }>;
      if (x.cards.length !== pr.keep || new Set(x.cards).size !== x.cards.length) fail(`Gardez exactement ${pr.keep} carte(s).`);
      const kept = x.cards.map(id => pr.cards.find(c => c.id === id) ?? fail('Carte inconnue.'));
      for (const c of pr.cards) if (!kept.includes(c)) G.items.unshift(c);
      ev(G, `${p.name} garde ${kept.length} carte(s) de son stagiaire.`, 'stagiaire', 'all', p.seat, { step: 'kept', n: kept.length });
      for (const c of kept) gainCard(G, p, c);
      return;
    }
    case 'react': {
      const x = a as Extract<Action, { type: 'react' }>;
      const ctx = pr.attack;
      if (!x.card) { applyEffect(G, G.players[ctx.attacker], p, ctx.k, ctx.cauldron); return; }
      const c = p.hand.find(h => h.id === x.card) ?? fail('Cette carte n\'est pas dans votre main.');
      const perm = PERM_FOR[ctx.k];
      if (perm && c.t === 'bonus' && c.k === perm) {
        // coup fourré (V2.4) : la protection se pose, l'attaque est annulée sans contre possible
        p.perms.push(takeFromHand(p, c.id) as BonusCard);
        ctx.perm = true;
        ev(G, `Coup fourré : ${p.name} pose ${BONUS_NAME[perm]} devant lui.`, 'defense', 'all', p.seat, { k: perm, perm });
        blocked(G, ctx);
        return;
      }
      if (c.t !== 'sort' || c.k !== DEF_FOR[ctx.k]) fail(`Seul ${SORT_NAME[DEF_FOR[ctx.k]]}${perm ? ` ou ${BONUS_NAME[perm]}` : ''} annule cette attaque.`);
      toDiscard(G, takeFromHand(p, c.id));
      ctx.defense = (c as SortCard).k;
      ev(G, `${p.name} se défend avec ${SORT_NAME[ctx.defense]}.`, 'defense', 'all', p.seat, { k: ctx.defense });
      askCounter(G, ctx);
      return;
    }
    case 'counter': {
      const x = a as Extract<Action, { type: 'counter' }>;
      const ctx = pr.attack;
      if (!x.card) { blocked(G, ctx); return; }
      const c = p.hand.find(h => h.id === x.card) ?? fail('Cette carte n\'est pas dans votre main.');
      if (c.t !== 'sort' || c.k !== 'distraction') fail('Seule Distraction contre une défense.');
      toDiscard(G, takeFromHand(p, c.id));
      const tgt = G.players[ctx.target];
      ev(G, `${p.name} contre avec Distraction : l'attaque passe !`, 'counter');
      applyEffect(G, p, tgt, ctx.k, ctx.cauldron);
      return;
    }
    case 'discard': {
      const x = a as Extract<Action, { type: 'discard' }>;
      if (x.cards.length !== pr.n || new Set(x.cards).size !== x.cards.length) { G.prompts.unshift(pr); fail(`Défaussez exactement ${pr.n} carte(s).`); }
      for (const id of x.cards) toDiscard(G, takeFromHand(p, id));
      if (hasRole(p, 'glaneuse')) { p.gold += pr.n * G.config.sellPrice; ev(G, `${p.name} revend ses ${pr.n} carte(s) en trop (+${pr.n * G.config.sellPrice} or).`, 'discard'); }
      else ev(G, `${p.name} défausse ${pr.n} carte(s) (limite de main).`, 'discard');
      finishTurn(G);
      return;
    }
  }
}

// ---------- journal ----------
export function newLog(players: PlayerSetup[], seed: number, config: Config = defaultConfig()): GameLog {
  return { rulesVersion: RULES_VERSION, config, seed, players, actions: [] };
}
export function replay(log: GameLog): GameState {
  let G = createGame(log.players, log.seed, log.config);
  for (const la of log.actions) G = applyAction(G, la.seat, la.action);
  return G;
}

/** Joueur qui doit agir maintenant (réponse à une invite, sinon joueur actif). */
export function activeSeat(G: GameState): number { return G.prompts.length ? G.prompts[0].seat : G.current; }
