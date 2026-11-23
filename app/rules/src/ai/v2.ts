// IA v2 de l'ancien simulateur (engine.js, supprimé le 20/11) portée sur le moteur de règles, seul moteur du jeu.
// Mêmes évaluations (en points de prestige attendus), même choix pondéré (softmax), mêmes lapsus « combo non vu ».
// Différences inévitables, liées au nouveau moteur :
//  - l'IA décide coup par coup (une action à la fois) ; une petite mémoire par tour garde ses décisions (sort, marché) ;
//  - elle ne lit que l'information publique des adversaires (nombre de cartes, or, chaudrons, protections) ;
//    les sorts achetés à la boutique ne sont pas suivis (le simulateur s'en servait un peu pour estimer les défenses) ;
//  - règles V2.1 : Surchauffe (commande en attente à reposer), tableau à places réservées, ordre libre (l'IA garde
//    l'ordre du simulateur : sort, puis brassage, puis fin de tour) ;
//  - pas de lapsus « oubli du pouvoir » (0,6 % des tours dans le simulateur).
//  - cartes du 19/11 : comme le simulateur, la Bourse s'ouvre quand les 4 cartes tiennent dans la main (ou au dernier tour),
//    la Radine reprend un Item du coffre s'il complète une commande, sinon range l'Item le moins utile ; Vœu contre la moyenne de la pioche.
// Bizarreries reprises telles quelles du simulateur (à traiter dans le chantier IA, pas ici) :
//  - les besoins d'une commande visée ne déduisent pas les cartes déjà en main (totalNeeds) ;
//  - la Glaneuse valorise encore la variété des familles en main (reste de son ancien objectif).
import { DEF_FOR, FAMS, PERM_FOR } from '../data';
import { bookCheck, buyPrice, swapPrice, swapsPerTurn, cmdSize, handLimitOf, salePrice, cmdValue, hasRole, isFullMoon, isLastPhase, shopsOpen } from '../engine';
import type { Action, AttackKind, Card, Command, Config, Fam, GameState, Need, Player, SortKind } from '../types';

export type AiProfile = { name: string; reflexion: number; agressivite: number; objectif: number };
const NIVEAU = 0.9;
const prof = (name: string, r: number, a: number, o: number): AiProfile => ({ name, reflexion: r, agressivite: a, objectif: o });
/** Profils de test (même niveau, seuls les styles diffèrent), utilisés aussi par outils/roles.js. */
export const AI_PROFILES: AiProfile[] = [
  prof('Équilibré', NIVEAU, 0.5, 0.5), prof('Agressif', NIVEAU, 0.9, 0.3), prof('Prudent', NIVEAU, 0.15, 0.6),
  prof('Opportuniste', NIVEAU, 0.5, 0.3), prof('Ambitieux', NIVEAU, 0.4, 0.9),
];

const TU = { coinStep: 0.3, coinCap: 0.7, tgt: 1.3, junk: 0.7, thrAtk: 1, compl: 1, drawMul: 1.2, keepL: 6 };
const OFFENSIVE: SortKind[] = ['souffle', 'surchauffe', 'invisibilite', 'gobelin'];
const DEFS: SortKind[] = ['parefeu', 'parchemin', 'detection', 'corneille', 'flamme'];
const PERMS: SortKind[] = ['corneille', 'flamme'];
const CONSUMABLE_DEFS: SortKind[] = ['parefeu', 'parchemin', 'detection'];
const ADV_BONUS = 4; // ancien bonus de la Glaneuse, encore utilisé par l'évaluation du simulateur

type Rnd = () => number;
export function xorshift(seed: number): Rnd { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (...xs: number[]) => xs.reduce((h, x) => Math.imul(h ^ (x + 0x9e3779b9), 0x85ebca6b) >>> 0, 2166136261);

type Mem = { turnNo: number; spellDone: boolean; marketNd: Need | null; noBrew: number[] };
type X = { G: GameState; C: Config; p: Player; pr: AiProfile; r: Rnd; seed: number; mem: Mem };

// ---------- outils ----------
const zero = (): Need => ({ H: 0, O: 0, M: 0, L: 0 });
const turnsLeft = (x: X) => x.C.phases - x.G.phase;
const shopTurnsAfter = (x: X) => Math.max(0, x.C.phases - 1 - x.G.phase);
const temp = (x: X) => 2 * Math.pow(1 - x.pr.reflexion, 1.3);
const lapseRate = (x: X) => 0.2 * Math.pow(1 - x.pr.reflexion, 1.2);
function pickSoft(x: X, vals: number[], r: Rnd = x.r): number {
  if (!vals.length) return -1;
  let bi = 0; for (let i = 1; i < vals.length; i++) if (vals[i] > vals[bi]) bi = i;
  const T = temp(x); if (T < 0.02 || vals.length === 1) return bi;
  const w = vals.map(v => Math.exp((v - vals[bi]) / T)); const tot = w.reduce((s, v) => s + v, 0);
  let rr = r() * tot; for (let i = 0; i < w.length; i++) { rr -= w[i]; if (rr <= 0) return i; }
  return bi;
}
const others = (x: X) => x.G.players.filter(q => q.seat !== x.p.seat);
const visibleCmds = (G: GameState) => G.board.flatMap((e, i) => (e.kind === 'cmd' ? [{ cmd: e.cmd, i }] : []));
function handCount(hand: Card[]): Need { const h = zero(); for (const c of hand) if (c.t === 'ing') h[c.f]++; return h; }
const sortsIn = (hand: Card[]) => hand.filter((c): c is Extract<Card, { t: 'sort' }> => c.t === 'sort');

function coinValue(x: X) {
  const v = Math.min(TU.coinCap, shopTurnsAfter(x) * TU.coinStep);
  if (hasRole(x.p, 'radine') && x.G.phase >= x.C.fullMoon) return Math.max(v, 1 / x.C.roles.radineDiv);
  return v;
}

// bonus de fin dépendant de la main ou de l'or (sert à ne pas saboter son bonus)
function roleBonus(x: X, hand: Card[], gold: number) {
  const p = x.p; let b = 0;
  if (!p.roles.length) return 0;
  if (hasRole(p, 'glaneuse')) b += ADV_BONUS * new Set(hand.filter(c => c.t === 'ing').map(c => (c as { f: Fam }).f)).size;
  if (hasRole(p, 'radine')) b += Math.floor(gold / x.C.roles.radineDiv);
  if (hasRole(p, 'voleur')) b += x.C.roles.voleurHandPts * hand.length;
  if (hasRole(p, 'archimage')) b += x.C.roles.archimagePerSort * new Set(sortsIn(hand).map(c => c.k)).size;
  return b;
}
function endWeight(x: X) {
  const tl = turnsLeft(x);
  return x.pr.objectif * (tl === 0 ? 1 : tl === 1 ? 0.75 : tl === 2 ? 0.4 : 0.15) + (tl === 0 ? 0.3 * x.pr.reflexion : 0);
}
const roleDelta = (x: X, c: Card) => x.p.roles.length ? (roleBonus(x, [...x.p.hand, c], x.p.gold) - roleBonus(x, x.p.hand, x.p.gold)) * endWeight(x) : 0;
const necroEnd = (x: X, done: Command[]) => x.C.roles.necroOccPer * done.reduce((s, c) => s + c.need.O, 0);

// ---------- commandes visées ----------
function occJoker(x: X, nd: Need, h: Need) {
  if (!x.C.roles.necroJoker || !hasRole(x.p, 'necromancien')) return 0;
  const spare = Math.max(0, h.O - nd.O), gap = Math.max(0, nd.H - h.H) + Math.max(0, nd.M - h.M);
  return Math.min(spare, gap, x.C.roles.necroJoker);
}
function scoreCmd(x: X, cmd: Command, avail: Need) {
  let miss = 0; for (const f of FAMS) miss += Math.max(0, cmd.need[f] - avail[f]);
  miss -= occJoker(x, cmd.need, avail);
  if (miss > (turnsLeft(x) + 1) * 1.5 + 0.5) return -1;
  let s = cmdValue(x.C, cmd) / (1 + miss * 0.9);
  if (hasRole(x.p, 'ingenieuse')) s *= 1 + x.pr.objectif * (cmdSize(cmd) <= 3 ? 0.6 : -0.2);
  if (hasRole(x.p, 'alchimiste')) s *= 1.05;
  return s;
}
/** Commande visée par chaque chaudron : la commande en attente, ou un choix pondéré (stable dans le tour) pour un chaudron libre. */
function targets(x: X): (Command | null)[] {
  const { G, p } = x;
  const stage = G.step === 'main' ? 0 : 1;
  const r = xorshift(hash(x.seed, G.turnNo, p.seat, stage));
  const avail = handCount(p.hand);
  const cmds = visibleCmds(G);
  const out: (Command | null)[] = p.cauldrons.map(c => (c.state === 'pending' ? c.cmd : null));
  p.cauldrons.forEach((cau, ci) => {
    if (cau.state !== 'empty') return;
    const opts: { cmd: Command; s: number }[] = [];
    cmds.forEach(({ cmd }, k) => {
      if (out.includes(cmd)) return;
      let s = scoreCmd(x, cmd, avail);
      const life = cmds.length - k; // tours avant de sortir
      let miss = 0; for (const f of FAMS) miss += Math.max(0, cmd.need[f] - avail[f]); miss -= occJoker(x, cmd.need, avail);
      if (s > 0 && x.pr.reflexion > 0.4 && miss > life * 1.5) s *= 0.3;
      if (s > 0) s *= Math.pow(1 - 0.05 * (G.players.length - 1), Math.max(0, miss - 1));
      if (s > 0) opts.push({ cmd, s });
    });
    if (opts.length) out[ci] = opts[pickSoft(x, opts.map(o => o.s), r)].cmd;
  });
  return out;
}
/** Besoins agrégés des commandes visées (comme le simulateur : sans déduire la main). */
function totalNeeds(x: X): Need {
  const nd = zero();
  for (const t of targets(x)) if (t) for (const f of FAMS) nd[f] += t.need[f];
  return nd;
}
function targetFor(x: X, f: Fam) { return targets(x).find(t => t && t.need[f] > 0) ?? null; }
function completerFor(x: X, f: Fam): Command | null {
  if (!x.p.cauldrons.some(c => c.state === 'empty')) return null;
  const h = handCount(x.p.hand); let best: Command | null = null;
  for (const { cmd } of visibleCmds(x.G)) {
    if (cmd.need[f] <= h[f]) continue;
    let miss = 0; for (const g of FAMS) miss += Math.max(0, cmd.need[g] - h[g]);
    if (miss === 1 && (!best || cmdValue(x.C, cmd) > cmdValue(x.C, best))) best = cmd;
  }
  return best;
}

// ---------- valeur des cartes ----------
function cardUse(x: X, c: Card, nd: Need): number {
  const { p, G, C } = x;
  if (c.t === 'ing') {
    let u = nd[c.f] > 0 ? 10 + C.value[c.f] : C.value[c.f] * 0.6;
    if (!(nd[c.f] > 0) && (c.f === 'L' || visibleCmds(G).some(({ cmd }) => cmd.need[c.f] > 0))) u += c.f === 'L' ? TU.keepL : 1;
    if (C.roles.necroJoker && c.f === 'O' && !(nd.O > 0) && (nd.H > 0 || nd.M > 0) && hasRole(p, 'necromancien')) u = Math.max(u, 8 + C.value.O);
    if (hasRole(p, 'glaneuse') && G.phase >= C.fullMoon) {
      const cnt = p.hand.filter(y => y.t === 'ing' && y.f === c.f).length;
      if (cnt <= 1) u += ADV_BONUS * (0.4 + x.pr.objectif);
    }
    return u;
  }
  if (c.t === 'bonus') return c.k === 'pierre' ? 14 : c.k === 'eau' ? 9 : 4;
  let u = OFFENSIVE.includes(c.k) ? 3 + 5 * x.pr.agressivite : 5;
  if (hasRole(p, 'archimage') && G.phase >= C.fullMoon) {
    const dup = p.hand.some(y => y !== c && y.t === 'sort' && y.k === c.k);
    if (!dup) u += C.roles.archimagePerSort * (1 + 3 * x.pr.objectif) + (turnsLeft(x) <= 1 ? 4 : 0);
  }
  return u;
}
function ingValue(x: X, f: Fam, nd: Need) {
  let t = nd[f] > 0 ? targetFor(x, f) : null;
  if (!t && TU.compl) t = completerFor(x, f);
  const v = t ? cmdValue(x.C, t) / cmdSize(t) * TU.tgt : x.C.value[f] * TU.junk * Math.min(1, turnsLeft(x) / 3);
  return v + roleDelta(x, { id: '?', t: 'ing', f });
}
function avgCmd(x: X) { const c = visibleCmds(x.G); return c.length ? c.reduce((s, { cmd }) => s + cmdValue(x.C, cmd), 0) / c.length : 8; }
function genieOptions(x: X) {
  let cmd: Command | null = null, cmdV = 0;
  for (const { cmd: c } of visibleCmds(x.G)) {
    const v = cmdValue(x.C, c) + (x.C.cmdGold + (c.need.L > 0 ? x.C.cmdGoldLeg : 0)) * coinValue(x) + (hasRole(x.p, 'ingenieuse') ? 1 : 0);
    if (v > cmdV) { cmdV = v; cmd = c; }
  }
  return { cmd, cmdV };
}
function bonusValue(x: X, k: string, nd: Need) {
  const miss = FAMS.reduce((s, f) => s + Math.max(0, nd[f]), 0);
  const tl = turnsLeft(x);
  if (k === 'bourse') return tl >= 1 || hasRole(x.p, 'alchimiste') ? 4 * drawItemValue(x, nd, true) * 0.9 : 0;
  if (k === 'eau') return tl <= 1 ? avgCmd(x) * 0.6 : avgCmd(x) * 0.25;
  if (k === 'pierre') return miss ? 3 : 1.5;
  if (k === 'chaudron') return x.p.cauldrons.length < 2 && tl >= 2 ? avgCmd(x) * 0.25 * Math.min(1, tl / 3) : 0;
  if (k === 'ticket') return 1;
  if (k === 'genie') return x.C.geniePts * 0.9; // Vœu : commande inconnue de la pioche
  return 0.5;
}
function drawItemValue(x: X, nd: Need, noBonus = false) {
  const tot = Object.values(x.C.deck).reduce((s, v) => s + v, 0);
  let v = 0;
  for (const f of FAMS) v += x.C.deck[f] / tot * ingValue(x, f, nd);
  if (!noBonus) for (const k of ['ticket', 'chaudron', 'eau', 'pierre', 'bourse'] as const) v += x.C.deck[k] / tot * bonusValue(x, k, nd) * 0.7;
  return v;
}
const estSorts = (q: Player) => q.hand.length * 0.3; // seule information publique : le nombre de cartes
function suspicion(x: X, q: Player) {
  if (x.G.phase < x.C.fullMoon) return { Radine: 0 };
  return { Radine: Math.max(0, Math.min(1, (q.hand.length - 5) / 3)) };
}
function leaderScoreBase(x: X, q: Player) {
  let v = q.prestige + q.gold * 0.5;
  for (const c of q.cauldrons) if (c.cmd) v += cmdValue(x.C, c.cmd) * (c.state === 'decoct' ? 0.8 : 0.4 * c.slots.length / cmdSize(c.cmd));
  return v;
}
const leaderScore = (x: X, q: Player) => leaderScoreBase(x, q) + suspicion(x, q).Radine * Math.min(x.C.roles.radineChest, q.hand.length) * 2.5 * x.pr.reflexion * 0.8;
function playedThisRound(G: GameState, seat: number) { const n = G.players.length; return (seat - G.first + n) % n < G.turnInRound; }
function attacksTaken(x: X) { return x.G.events.some(e => e.type === 'attack' && (e.data as { target?: number })?.target === x.p.seat); }

function attackValue(x: X, q: Player, k: AttackKind) {
  const { G, C } = x;
  const pl = isFullMoon(G), n = pl ? 2 : 1;
  let v = 0;
  if (k === 'souffle') {
    const cau = q.cauldrons.find(c => c.state === 'decoct'); if (!cau) return 0;
    const next = playedThisRound(G, q.seat) ? G.phase + 1 : G.phase;
    v = next + cau.delay + n > C.phases ? cmdValue(C, cau.cmd!) : 1.5;
  } else if (k === 'surchauffe') {
    const cau = q.cauldrons.filter(c => c.state === 'decoct').sort((a, b) => b.slots.length - a.slots.length)[0]; if (!cau) return 0;
    v = cmdValue(C, cau.cmd!) * (turnsLeft(x) <= 1 ? 0.8 : 0.45);
  } else if (k === 'gobelin') {
    const g = Math.min(q.gold, 2 * n); if (!g) return 0;
    v = g * Math.max(0.3, coinValue(x)) + g * 0.3;
  } else {
    if (q.hand.length < 1) return 0;
    v = 2.5 * n + suspicion(x, q).Radine * n * x.pr.reflexion;
  }
  const top = Math.max(1, ...others(x).map(o => leaderScore(x, o)));
  return v * (0.35 + 0.65 * Math.max(0, leaderScore(x, q)) / top);
}
function blockChance(x: X, q: Player, k: AttackKind) {
  const dis = x.p.hand.some(c => c.t === 'sort' && c.k === 'distraction');
  const perm = PERM_FOR[k];
  if (perm && q.perms.some(c => c.k === perm) && !(x.C.roles.voleurIgnoresPerm && hasRole(x.p, 'voleur'))) return dis ? 0.15 : 1;
  const tot = Object.values(x.C.sorts).reduce((s, v) => s + v[0], 0);
  const share = x.C.sorts[DEF_FOR[k]][0] / Math.max(1, tot) * 0.3;
  const pb = 1 - Math.pow(1 - share, q.hand.length);
  return dis ? pb * 0.3 : pb;
}
function sortValue(x: X, k: SortKind) {
  let v: number;
  const tl = turnsLeft(x);
  if (OFFENSIVE.includes(k)) v = Math.max(1, ...others(x).map(q => attackValue(x, q, k as AttackKind))) * 0.6 * (0.6 + 0.8 * x.pr.agressivite);
  else if (DEFS.includes(k)) {
    const opp = others(x);
    const threat = opp.reduce((s, q) => s + estSorts(q), 0) / Math.max(1, opp.length);
    v = (0.8 + threat * 0.8 + (attacksTaken(x) ? 0.8 : 0)) * (PERMS.includes(k) ? Math.max(1, tl) * 0.8 : 1);
  } else if (k === 'stagiaire') v = 2 * drawItemValue(x, totalNeeds(x)) * 0.8;
  else if (k === 'fouille') { const nd = totalNeeds(x); v = x.G.discard.some(c => c.t === 'ing' && nd[c.f] > 0) ? 2.5 : 0.8; }
  else if (k === 'distraction') v = 1.5;
  else v = 0.8;
  if (tl === 0) v *= 0.3;
  return v + roleDelta(x, { id: '?', t: 'sort', k });
}
function avgSortDraw(x: X) {
  let tot = 0, v = 0;
  for (const k of Object.keys(x.C.sorts) as SortKind[]) { tot += x.C.sorts[k][0]; v += x.C.sorts[k][0] * sortValue(x, k); }
  return tot ? v / tot : 0;
}

// ---------- décisions ----------
function mainDecision(x: X): Action {
  const { G, C, p } = x;
  if (!shopsOpen(G)) return { type: 'draw' };
  const nd = totalNeeds(x);
  const v = coinValue(x);
  let budget = p.gold + junkForSale(x, nd, v).reduce((s, c) => s + salePrice(C, c), 0), gainBuy = 0;
  const cands: { cost: number; val: number }[] = [];
  for (const c of G.merchant) cands.push(c.t === 'ing' ? { cost: buyPrice(C, p.roles, C.price[c.f]), val: ingValue(x, c.f, nd) } : c.t === 'bonus' ? { cost: buyPrice(C, p.roles, C.price[c.k]), val: bonusValue(x, c.k, nd) } : { cost: 99, val: 0 });
  for (const c of G.magician) cands.push({ cost: buyPrice(C, p.roles, C.sorts[c.k][1]), val: sortValue(x, c.k) });
  cands.map(o => ({ ...o, net: o.val - o.cost * v })).filter(o => o.net > 0).sort((a, b) => b.net - a.net)
    .forEach(o => { if (o.cost <= budget) { budget -= o.cost; gainBuy += o.net; } });
  const nItems = C.draw + (hasRole(p, 'glaneuse') ? C.roles.glaneuseExtraDraw : 0);
  const itemV = drawItemValue(x, nd);
  // Glanage (essai V2.3) : la Glaneuse prend les cartes du dessus de la défausse qui valent mieux qu'un Item pioché
  let glean = 0, gleanBonus = 0;
  if (hasRole(p, 'glaneuse') && C.roles.glaneuseGlean) {
    const max = Math.min(C.roles.glaneuseGlean, nItems, G.discard.length);
    for (let i = 0; i < max; i++) {
      const c = G.discard[G.discard.length - 1 - i];
      const v = c.t === 'ing' ? ingValue(x, c.f, nd) : c.t === 'bonus' ? bonusValue(x, c.k, nd) : 0;
      if (v <= itemV) break;
      glean++; gleanBonus += v - itemV;
    }
  }
  const sortDraw = hasRole(p, 'glaneuse') && C.roles.glaneuseNoSort ? 0 : avgSortDraw(x);
  const gainDraw = (nItems * itemV + gleanBonus + sortDraw) * TU.drawMul;
  const market = shopTurnsAfter(x) === 0 ? gainBuy > gainDraw : pickSoft(x, [gainDraw, gainBuy]) === 1;
  return market ? { type: 'market' } : glean ? { type: 'draw', glean } : { type: 'draw' };
}

/** Glaneuse, essai V2.3 (Brocante au prix d'achat) : Items de la main qui lui servent moins que ce qu'ils rapportent revendus. */
function junkForSale(x: X, nd: Need, cv: number): Card[] {
  if (!hasRole(x.p, 'glaneuse') || !x.C.roles.glaneuseSellAtPrice) return [];
  return x.p.hand.filter(c => c.t !== 'sort' && cardUse(x, c, nd) < salePrice(x.C, c) * cv).sort((a, b) => cardUse(x, a, nd) - cardUse(x, b, nd));
}

function buyDecision(x: X): Action {
  const { G, C, p } = x;
  const nd = x.mem.marketNd ?? (x.mem.marketNd = totalNeeds(x));
  const cv = coinValue(x);
  // essai V2.3 : la Glaneuse revend d'abord au prix d'achat les Items qui lui servent moins que leur prix
  const junk = junkForSale(x, nd, cv);
  if (junk.length) return { type: 'sell', card: junk[0].id };
  const ticket = p.hand.some(c => c.t === 'bonus' && c.k === 'ticket');
  const opts: { a: Action; s: number; f?: Fam }[] = [];
  for (const c of G.merchant) {
    if (c.t === 'sort') continue;
    const cost = buyPrice(C, p.roles, c.t === 'ing' ? C.price[c.f] : C.price[c.k]);
    if (p.gold < cost) continue;
    const s = (c.t === 'ing' ? ingValue(x, c.f, nd) : bonusValue(x, c.k, nd)) - cost * cv;
    if (s > 0.05) opts.push({ a: { type: 'buy', card: c.id }, s, f: c.t === 'ing' ? c.f : undefined });
  }
  for (const c of G.magician) {
    const cost = ticket ? 0 : buyPrice(C, p.roles, C.sorts[c.k][1]);
    if (p.gold < cost) continue;
    const s = sortValue(x, c.k) - cost * cv;
    if (s > 0.05) opts.push({ a: { type: 'buy', card: c.id, ticket: ticket || undefined }, s });
  }
  if (!opts.length) return { type: 'endMarket' };
  const o = opts[pickSoft(x, opts.map(y => y.s))];
  if (o.f) nd[o.f]--;
  return o.a;
}

// ---------- Archimage, essai V2.3 : livre de sorts ----------
const bookOn = (x: X) => hasRole(x.p, 'archimage') && !!x.C.roles.archimageBookPts;
/** sort dont l'Archimage n'a pas encore d'exemplaire dans son livre */
const newForBook = (x: X, c: Card) => bookOn(x) && c.t === 'sort' && !x.p.book.some(b => b.t === 'sort' && b.k === c.k);
/** une attaque « qui vaut beaucoup » : au moins 2 sorts inscrits, et jamais moins de 6 points */
const bookThreat = (x: X) => Math.max(6, 2 * (x.C.roles.archimageBookPts || 0));
/** meilleure valeur d'attaque de ce sort contre un adversaire (0 si ce n'est pas une attaque) */
function attackBest(x: X, c: Extract<Card, { t: 'sort' }>) {
  if (!OFFENSIVE.includes(c.k)) return 0;
  let best = 0;
  for (const q of others(x)) { const v = attackValue(x, q, c.k as AttackKind); if (v > 0) best = Math.max(best, v * (1 - blockChance(x, q, c.k as AttackKind))); }
  return best;
}

/** Choix d'un sort : attaque (sort, cible), défense permanente, puis utilitaires. free = sort gratuit de l'Archimage. */
function spellDecision(x: X, free?: Extract<Card, { t: 'sort' }>): Action | null {
  const { G, C, p } = x;
  const pl = isFullMoon(G);
  const tl = turnsLeft(x);
  // essai V2.3 : l'Archimage garde pour son livre les sorts qu'il n'y a pas encore inscrits (sauf attaque qui vaut beaucoup, plus bas)
  const sorts = free ? [free] : sortsIn(p.hand).filter(c => !newForBook(x, c) || OFFENSIVE.includes(c.k));
  if (!sorts.length) return null;
  const archiKeep = !free && hasRole(p, 'archimage') && C.roles.archimagePerSort > 0 && (tl === 0 || (tl === 1 && x.r() < x.pr.objectif));
  const wrap = (card: string, params: object): Action => (free ? { type: 'archimage', cast: true, ...params } : { type: 'cast', card, ...params }) as Action;
  // attaques
  const offs = sorts.filter(c => OFFENSIVE.includes(c.k));
  if (offs.length && !archiKeep) {
    const cands: { c: typeof offs[number]; q: Player; ev: number }[] = [];
    for (const c of offs) for (const q of others(x)) {
      const v = attackValue(x, q, c.k as AttackKind); if (v <= 0) continue;
      const e = v * (1 - blockChance(x, q, c.k as AttackKind));
      if (!free && newForBook(x, c) && e < bookThreat(x)) continue;
      cands.push({ c, q, ev: e });
    }
    if (cands.length) {
      let best = cands.reduce((a, b) => (b.ev > a.ev ? b : a));
      let go: boolean;
      if (free || tl === 0) go = best.ev > 0;
      else {
        const thr = 2.2 * (1.3 - x.pr.agressivite) * (pl ? 0.7 : 1) * TU.thrAtk;
        const i = pickSoft(x, [...cands.map(y => y.ev), thr]);
        go = i < cands.length && cands[i].ev > 0; if (go) best = cands[i];
      }
      if (go) {
        const k = best.c.k;
        let cauldron: number | undefined;
        if (k === 'souffle') cauldron = best.q.cauldrons.findIndex(c => c.state === 'decoct');
        if (k === 'surchauffe') { let bi = -1; best.q.cauldrons.forEach((c, i) => { if (c.state === 'decoct' && (bi < 0 || c.slots.length > best.q.cauldrons[bi].slots.length)) bi = i; }); cauldron = bi; }
        return wrap(best.c.id, { target: best.q.seat, cauldron });
      }
    }
  }
  if (archiKeep) return null;
  // défenses permanentes (les défenses consommables se gardent pour réagir)
  const perm = sorts.find(c => PERMS.includes(c.k));
  if (perm) return wrap(perm.id, {});
  // utilitaires
  const nd = totalNeeds(x);
  const fou = sorts.find(c => c.k === 'fouille');
  if (fou) {
    const want = G.discard.filter(c => c.t === 'ing' && nd[c.f] > 0).sort((a, b) => C.value[(b as { f: Fam }).f] - C.value[(a as { f: Fam }).f]);
    if (want.length) return wrap(fou.id, { pick: want.slice(0, pl ? 2 : 1).map(c => c.id) });
  }
  const sta = sorts.find(c => c.k === 'stagiaire');
  if (sta) return wrap(sta.id, {});
  const troc = sorts.find(c => c.k === 'troc');
  if (troc && shopsOpen(G)) {
    const target = G.merchant.find(c => c.t === 'ing' && nd[c.f] > 0);
    const junk = p.hand.filter(c => c.t === 'ing' && nd[c.f] <= 0 && !keepForMission(x, c));
    const rate = pl ? 2 : 1;
    if (target && junk.length * rate >= C.price[(target as { f: Fam }).f]) {
      const k = Math.ceil(C.price[(target as { f: Fam }).f] / rate);
      return wrap(troc.id, { take: target.id, give: junk.slice(0, k).map(c => c.id) });
    }
  }
  return null;
}
function keepForMission(x: X, c: Card) {
  if (x.G.phase >= x.C.fullMoon) {
    if (hasRole(x.p, 'radine')) return true;
    if (hasRole(x.p, 'glaneuse') && c.t === 'ing') return x.p.hand.filter(y => y.t === 'ing' && y.f === c.f).length === 1;
  }
  if (hasRole(x.p, 'archimage') && c.t === 'sort') return true;
  return c.t === 'bonus' && c.k === 'pierre';
}

/** Choisit les cartes de la main pour une recette (avec joker Occulte, transmutation ou Pierre). */
function pickCards(x: X, cmd: Command, mode: 'full' | 'pierre' | 'pierrePL', nd: Need) {
  const hand = x.p.hand.filter((c): c is Extract<Card, { t: 'ing' }> => c.t === 'ing');
  const used = new Set<string>();
  const take = (f: Fam) => { const c = hand.find(y => y.f === f && !used.has(y.id)); if (c) used.add(c.id); return c; };
  let transmute: { card: string; to: Fam } | undefined;
  if (mode === 'pierre') {
    const h = handCount(x.p.hand);
    const missF = FAMS.find(f => cmd.need[f] > h[f])!;
    const spare = hand.filter(c => h[c.f] > cmd.need[c.f]).sort((a, b) => cardUse(x, a, nd) - cardUse(x, b, nd))[0];
    used.add(spare.id); transmute = { card: spare.id, to: missF };
    for (const f of FAMS) for (let k = 0; k < (f === missF ? cmd.need[f] - 1 : cmd.need[f]); k++) take(f);
  } else {
    let ghost = mode === 'pierrePL' ? 1 : 0;
    for (const f of FAMS) for (let k = 0; k < cmd.need[f]; k++) {
      if (take(f)) continue;
      if (f !== 'L' && hasRole(x.p, 'necromancien')) {
        const extraO = hand.filter(y => y.f === 'O' && !used.has(y.id)).length - Math.max(0, cmd.need.O - hand.filter(y => y.f === 'O' && used.has(y.id)).length);
        if (extraO > 0 && take('O')) continue;
      }
      if (ghost > 0) { ghost--; continue; }
    }
  }
  return { cards: [...used], transmute, pierrePL: mode === 'pierrePL' || undefined };
}

function brewDecision(x: X): Action | null {
  const { G, C, p } = x;
  const nd = totalNeeds(x);
  const h = handCount(p.hand);
  const hasPierre = p.hand.some(c => c.t === 'bonus' && c.k === 'pierre');
  const hasEau = p.hand.some(c => c.t === 'bonus' && c.k === 'eau');
  for (let ci = 0; ci < p.cauldrons.length; ci++) {
    const cau = p.cauldrons[ci];
    if (x.mem.noBrew.includes(ci)) continue;
    if (cau.state === 'empty' && cau.emptiedThisTurn) { if (G.alchiReuseLeft <= 0) continue; } else if (cau.usedThisTurn) continue;
    if (cau.state === 'pending') {
      const cmd = cau.cmd!;
      let miss = 0; for (const f of FAMS) miss += Math.max(0, cmd.need[f] - h[f]);
      if (miss - occJoker(x, cmd.need, h) <= 0) return { type: 'brew', cauldron: ci, ...pickCards(x, cmd, 'full', nd) };
      continue;
    }
    if (cau.state !== 'empty') continue;
    const rb0 = roleBonus(x, p.hand, p.gold);
    const cands: { cmd: Command; i: number; s: number; mode: 'full' | 'pierre' | 'pierrePL' }[] = [];
    for (const { cmd, i } of visibleCmds(G)) {
      let miss = 0; let missF: Fam | null = null;
      for (const f of FAMS) { const d = Math.max(0, cmd.need[f] - h[f]); miss += d; if (d) missF = f; }
      let mode: 'full' | 'pierre' | 'pierrePL' | null = null;
      if (miss === 0 || occJoker(x, cmd.need, h) >= miss) mode = 'full';
      else if (miss === 1 && hasPierre && isFullMoon(G)) mode = 'pierrePL';
      else if (miss === 1 && (hasPierre || hasRole(p, 'alchimiste')) && !G.transmuteUsed && missF !== 'L' && p.hand.some(c => c.t === 'ing' && h[c.f] > cmd.need[c.f])) mode = 'pierre';
      if (!mode) continue;
      let s = cmdValue(C, cmd);
      if (hasRole(p, 'glaneuse') && (cmd.rarity === 'Épique' || cmd.rarity === 'Légendaire')) s += C.roles.glaneuseEpicLeg;
      if (hasRole(p, 'alchimiste') && !p.done.some(c => c.rarity === cmd.rarity)) { const d = new Set(p.done.map(c => c.rarity)).size; s += C.roles.alchimisteDistinct + (d === 3 ? C.roles.alchimisteAll : 0); }
      if (hasRole(p, 'necromancien')) s += necroEnd(x, [...p.done, cmd]) - necroEnd(x, p.done);
      if (rb0 > 0) {
        const cnt = zero(); const left = p.hand.filter(c => { if (c.t === 'ing' && cnt[c.f] < cmd.need[c.f]) { cnt[c.f]++; return false; } return true; });
        s -= (rb0 - roleBonus(x, left, p.gold)) * endWeight(x);
        if (s <= 0) continue;
      }
      if (hasRole(p, 'ingenieuse')) s += 3 * x.pr.objectif;
      cands.push({ cmd, i, s, mode });
    }
    if (!cands.length) continue;
    const vis = visibleCmds(G);
    const expiring = vis[vis.length - 1]?.cmd;
    const obvious = isLastPhase(G) || cands.some(c => c.cmd === expiring);
    let best = cands.reduce((a, b) => (b.s > a.s ? b : a));
    if (!obvious) {
      if (x.r() < lapseRate(x)) { x.mem.noBrew.push(ci); continue; } // lapsus « combo non vu »
      if (cands.length > 1) best = cands[pickSoft(x, cands.map(c => c.s))];
    }
    const v = cmdValue(C, best.cmd);
    const eau = hasEau && !isLastPhase(G) && ((isFullMoon(G) && v >= 8) || (v >= 12 && x.r() < x.pr.reflexion));
    return { type: 'brew', cauldron: ci, entry: best.i, ...pickCards(x, best.cmd, best.mode, nd), eau: eau || undefined };
  }
  return null;
}

/** Actions à tout moment du tour (cartes du 19/11) : ouvrir une Bourse, reprendre un Item du coffre de la Radine. */
function anytimeDecision(x: X): Action | null {
  const { G, C, p } = x;
  const bourse = p.hand.find(c => c.t === 'bonus' && c.k === 'bourse');
  if (bourse && (p.hand.length + 3 <= handLimitOf(C, p) || isLastPhase(G))) return { type: 'openBourse', card: bourse.id };
  // essai V2.3, Troc : la Glaneuse donne l'Item qui lui sert le moins contre un Item du commerçant qui lui sert nettement plus
  if (hasRole(p, 'glaneuse') && C.roles.glaneuseSwap && (G.swapUsed || 0) < swapsPerTurn(C) && shopsOpen(G)) {
    const nd = totalNeeds(x);
    let best: { give: string; take: string; gain: number } | null = null;
    for (const g of p.hand) {
      // elle ne donne qu'un ingrédient ordinaire (jamais un objet ni un Légendaire, qui valent bien plus que leur score d'usage)
      if (g.t !== 'ing' || g.f === 'L' || keepForMission(x, g)) continue;
      const ug = cardUse(x, g, nd), pg = swapPrice(C, g);
      for (const m of G.merchant) {
        if (m.t === 'sort' || swapPrice(C, m) > pg) continue;
        const um = cardUse(x, m, nd);
        const gain = um - ug;
        if (gain > 2 && (!best || gain > best.gain)) best = { give: g.id, take: m.id, gain };
      }
    }
    if (best) return { type: 'swap', give: best.give, take: best.take };
  }
  if (hasRole(p, 'radine') && p.chest.length && p.cauldrons.some(c => c.state === 'empty')) {
    const count = (extra: Card | null) => { const h: Need = { H: 0, O: 0, M: 0, L: 0 }; for (const c of p.hand) if (c.t === 'ing') h[c.f]++; if (extra && extra.t === 'ing') h[extra.f]++; return h; };
    const ready = (h: Need) => visibleCmds(G).some(({ cmd }) => FAMS.every(f => cmd.need[f] <= h[f]));
    if (!ready(count(null))) { const c = p.chest.find(y => y.t === 'ing' && ready(count(y))); if (c) return { type: 'chest', card: c.id, dir: 'take' }; }
  }
  return null;
}

function endTurnDecision(x: X): Action {
  const { G, C, p } = x;
  // essai V2.3 : l'Archimage inscrit dans son livre chaque sort de sa main qui n'y est pas encore,
  // sauf une défense consommable seule en main, gardée pour réagir (il n'inscrit que la 2e)
  if (bookOn(x)) {
    const sorts = sortsIn(p.hand);
    const keepDef = (c: typeof sorts[number]) => CONSUMABLE_DEFS.includes(c.k) && sorts.filter(y => y.k === c.k).length < 2;
    const pick = sorts.find(c => bookCheck(G, p, c) === null && !keepDef(c));
    if (pick) return { type: 'book', card: pick.id };
  }
  if (!hasRole(p, 'radine') || G.chestMoved || p.chest.length >= C.roles.radineChest) return { type: 'endTurn' };
  // la Radine range les Items les moins utiles (jamais un sort) jusqu'à remplir le coffre : +1 pièce par Item au coffre à chaque tour.
  // Elle ne range rien le tour où elle a repris un Item (sinon elle pourrait le reprendre et le ranger sans fin).
  const nd = totalNeeds(x);
  const items = p.hand.filter(c => c.t !== 'sort').sort((a, b) => cardUse(x, a, nd) - cardUse(x, b, nd));
  return items.length ? { type: 'chest', card: items[0].id, dir: 'store' } : { type: 'endTurn' };
}

function promptDecision(x: X): Action {
  const { G, C, p } = x;
  const pr = G.prompts[0];
  switch (pr.kind) {
    case 'genie': {
      // Vœu : 1re commande de la pioche (inconnue) contre Fortune ; la pioche est jugée sur sa valeur moyenne
      const deck = G.cmdDeck;
      if (!deck.length) return { type: 'genie', choice: 'prestige' };
      const ev = deck.reduce((s, cmd) => s + cmdValue(C, cmd) + (C.cmdGold + (cmd.need.L > 0 ? C.cmdGoldLeg : 0)) * coinValue(x) + (hasRole(p, 'ingenieuse') ? 1 : 0), 0) / deck.length;
      const gamble = ev * (0.5 + x.pr.agressivite) * (1 + (1 - x.pr.reflexion) * (x.r() - 0.5)) > C.geniePts;
      return { type: 'genie', choice: gamble ? 'wish' : 'prestige' };
    }
    case 'archimage': {
      // essai V2.3 : livre de sorts — le sort gratuit attaque dès qu'un adversaire est ciblable ; sans cible, il s'inscrit s'il est nouveau
      if (bookOn(x) && bookCheck(G, p, pr.card) === null && attackBest(x, pr.card) <= 0) return { type: 'archimage', cast: false, book: true };
      return spellDecision(x, pr.card) ?? { type: 'archimage', cast: false };
    }
    case 'ghoul': {
      const nd = totalNeeds(x); const c = pr.card; const u = cardUse(x, c, nd);
      if (c.t !== 'ing') return { type: 'ghoul', keep: (c.t === 'bonus' && (c.k === 'chaudron' || c.k === 'bourse' || c.k === 'genie')) || u >= 6 || p.hand.length < handLimitOf(C, p) - 1 };
      return { type: 'ghoul', keep: u >= 6 || (p.hand.length < handLimitOf(C, p) - 1 && u >= 2) };
    }
    case 'larcin': {
      const nd = totalNeeds(x); let best: Card | null = null, bv = -1;
      for (const c of G.merchant) {
        if (c.t === 'ing' && c.f === 'L') continue;
        const v = c.t === 'ing' ? ingValue(x, c.f, nd) : c.t === 'bonus' ? bonusValue(x, c.k, nd) : 0;
        if (v > bv) { bv = v; best = c; }
      }
      return { type: 'larcin', card: best?.id };
    }
    case 'keep': { const nd = totalNeeds(x); return { type: 'keep', card: pr.cards.slice().sort((a, b) => cardUse(x, b, nd) - cardUse(x, a, nd))[0].id }; }
    case 'stagiaire': { const nd = totalNeeds(x); return { type: 'stagiaire', cards: pr.cards.slice().sort((a, b) => cardUse(x, b, nd) - cardUse(x, a, nd)).slice(0, pr.keep).map(c => c.id) }; }
    case 'react': {
      const def = p.hand.find(c => c.t === 'sort' && c.k === DEF_FOR[pr.attack.k])!;
      let play = true;
      // seul l'Archimage hésite : le sort gardé peut lui rapporter ses points de fin
      if (hasRole(p, 'archimage')) {
        const att = G.players[pr.attack.attacker];
        const dup = p.hand.some(c => c !== def && c.t === 'sort' && c.k === (def as { k: SortKind }).k);
        const tl = turnsLeft(x), sure = tl === 0 ? 1 : tl === 1 ? 0.8 : tl === 2 ? 0.5 : 0.3;
        const ax = { ...x, p: att };
        play = attackValue(ax, p, pr.attack.k) >= (dup ? 0 : C.roles.archimagePerSort * sure);
      }
      return { type: 'react', card: play ? def.id : undefined };
    }
    case 'counter': {
      const dis = p.hand.find(c => c.t === 'sort' && c.k === 'distraction')!;
      const v = attackValue(x, G.players[pr.attack.target], pr.attack.k);
      return { type: 'counter', card: v < 2 ? undefined : dis.id };
    }
    case 'discard': {
      const nd = totalNeeds(x);
      const sorted = p.hand.slice().sort((a, b) => cardUse(x, a, nd) - cardUse(x, b, nd));
      return { type: 'discard', cards: sorted.slice(0, pr.n).map(c => c.id) };
    }
  }
}

/** Crée une IA v2 pour une place. Elle garde une petite mémoire par tour (sort décidé, achats en cours, lapsus). */
export function createAiV2(profile: AiProfile, seed: number) {
  const r = xorshift(seed);
  let mem: Mem = { turnNo: -1, spellDone: false, marketNd: null, noBrew: [] };
  return {
    profile,
    /** Action choisie pour cette place (qui doit être celle qui doit agir). */
    decide(G: GameState, seat: number): Action {
      if (mem.turnNo !== G.turnNo) mem = { turnNo: G.turnNo, spellDone: false, marketNd: null, noBrew: [] };
      const x: X = { G, C: G.config, p: G.players[seat], pr: profile, r, seed, mem };
      if (G.prompts.length) return promptDecision(x);
      if (G.step === 'main') return mainDecision(x);
      if (G.step === 'market') return buyDecision(x);
      if (!mem.spellDone && !G.spellUsed) { mem.spellDone = true; const a = spellDecision(x); if (a) return a; }
      return anytimeDecision(x) ?? brewDecision(x) ?? endTurnDecision(x);
    },
    /** à appeler si une action proposée a été refusée par le moteur : l'IA ne la repropose pas ce tour-ci */
    rejected(a: Action) {
      if (a.type === 'brew') mem.noBrew.push(a.cauldron);
      if (a.type === 'cast') mem.spellDone = true;
    },
  };
}
