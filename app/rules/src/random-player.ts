// Joueur aléatoire : choisit une action légale au hasard (sert aux tests et à remplir des places pour essayer l'interface).
import { FAMS } from './data';
import { RuleError, activeSeat, applyAction, cmdSize, isPermanent, shopsOpen } from './engine';
import type { Action, Card, Command, Fam, GameState, IngCard, Player } from './types';

type Rnd = () => number;
const pick = <T>(r: Rnd, a: T[]): T => a[Math.floor(r() * a.length)];
function shuffled<T>(r: Rnd, a: T[]): T[] { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function subset<T>(r: Rnd, a: T[], n: number): T[] { return shuffled(r, a).slice(0, n); }

/** Cherche des cartes de la main qui remplissent exactement la recette (sans joker ni Pierre). */
function exactCards(p: Player, cmd: Command): string[] | null {
  const out: string[] = [];
  for (const f of FAMS) {
    const got = p.hand.filter((c): c is IngCard => c.t === 'ing' && c.f === f).slice(0, cmd.need[f]);
    if (got.length < cmd.need[f]) return null;
    out.push(...got.map(c => c.id));
  }
  return out;
}

function candidates(G: GameState, r: Rnd): Action[] {
  const seat = activeSeat(G);
  const p = G.players[seat];
  const others = G.players.filter(q => q.seat !== seat).map(q => q.seat);
  const castParams = () => {
    const target = pick(r, others);
    const t = G.players[target];
    const cau = t.cauldrons.findIndex(c => c.state === 'decoct');
    const give = subset(r, p.hand.map(c => c.id), 1 + Math.floor(r() * 4));
    return { target, cauldron: cau >= 0 ? cau : undefined, give, take: G.merchant.length ? pick(r, G.merchant).id : undefined, pick: G.discard.length ? [pick(r, G.discard).id] : [] };
  };
  const pr = G.prompts[0];
  if (pr) {
    switch (pr.kind) {
      case 'genie': return shuffled(r, [{ type: 'genie', choice: 'prestige' }, { type: 'genie', choice: 'wish' }]);
      case 'archimage': return [{ type: 'archimage', cast: true, ...castParams() }, { type: 'archimage', cast: false }];
      case 'ghoul': return [{ type: 'ghoul', keep: r() < 0.6 }];
      case 'larcin': return shuffled(r, [...G.merchant.map(c => ({ type: 'larcin', card: c.id } as Action)), { type: 'larcin' }]);
      case 'keep': return [{ type: 'keep', card: pick(r, pr.cards).id }];
      case 'stagiaire': return [{ type: 'stagiaire', cards: subset(r, pr.cards, pr.keep).map(c => c.id) }];
      case 'react': { const d = p.hand.filter(c => c.t === 'sort'); return [...(r() < 0.8 ? d.map(c => ({ type: 'react', card: c.id } as Action)) : []), { type: 'react' }]; }
      case 'counter': { const d = p.hand.filter(c => c.t === 'sort' && c.k === 'distraction'); return [...(r() < 0.7 ? d.map(c => ({ type: 'counter', card: c.id } as Action)) : []), { type: 'counter' }]; }
      case 'discard': return [{ type: 'discard', cards: subset(r, p.hand, pr.n).map(c => c.id) }];
    }
  }
  const acts: Action[] = [];
  if (p.roles.includes('glaneuse') && p.hand.length && r() < 0.1) acts.push({ type: 'sell', cards: [pick(r, p.hand).id] });
  { const b = p.hand.find(c => c.t === 'bonus' && c.k === 'bourse'); if (b && r() < 0.3) acts.push({ type: 'openBourse', card: b.id }); }
  for (const c of p.hand) if (c.t === 'bonus' && isPermanent(G.config, c.k) && r() < 0.5) acts.push({ type: 'pose', card: c.id });
  if (p.roles.includes('radine') && !G.chestMoved && r() < 0.3) {
    const items = p.hand.filter(c => c.t !== 'sort');
    if (p.chest.length && r() < 0.5) acts.push({ type: 'chest', card: pick(r, p.chest).id, dir: 'take' });
    else if (items.length) acts.push({ type: 'chest', card: pick(r, items).id, dir: 'store' });
  }
  if (G.step === 'main') {
    if (shopsOpen(G) && r() < 0.4) acts.push({ type: 'market' });
    acts.push({ type: 'draw' });
    return acts;
  }
  if (G.step === 'market') {
    const all: Card[] = [...G.merchant, ...G.magician];
    for (const c of shuffled(r, all)) acts.push({ type: 'buy', card: c.id, ticket: r() < 0.3 });
    acts.push({ type: 'endMarket' });
    return r() < 0.3 ? [{ type: 'endMarket' }] : acts;
  }
  // étape libre : brasser, lancer un sort, vider, finir
  p.cauldrons.forEach((cau, ci) => {
    if (cau.state === 'pending' && cau.cmd) { const cards = exactCards(p, cau.cmd); if (cards) acts.push({ type: 'brew', cauldron: ci, cards }); }
    if (cau.state !== 'empty') return;
    G.board.forEach((e, ei) => {
      if (e.kind !== 'cmd') return;
      const cards = exactCards(p, e.cmd);
      if (cards) acts.push({ type: 'brew', cauldron: ci, entry: ei, cards, eau: r() < 0.5 });
      // essai avec transmutation ou Pierre : une carte au hasard en plus
      const ings = p.hand.filter((c): c is IngCard => c.t === 'ing');
      if (ings.length >= cmdSize(e.cmd) - 1) {
        const pickIds = subset(r, ings, cmdSize(e.cmd)).map(c => c.id);
        const to: Fam = pick(r, ['H', 'O', 'M'] as Fam[]);
        if (pickIds.length) acts.push({ type: 'brew', cauldron: ci, entry: ei, cards: pickIds, transmute: { card: pickIds[0], to } });
      }
    });
  });
  if (!G.spellUsed) for (const c of shuffled(r, p.hand.filter(c => c.t === 'sort'))) acts.push({ type: 'cast', card: c.id, ...castParams() });
  if (r() < 0.03) p.cauldrons.forEach((c, i) => { if (c.state !== 'empty') acts.push({ type: 'emptyCauldron', cauldron: i }); });
  const brewFirst = shuffled(r, acts.filter(a => a.type === 'brew'));
  const rest = shuffled(r, acts.filter(a => a.type !== 'brew'));
  const end: Action = { type: 'endTurn' };
  return [...brewFirst, ...(r() < 0.5 ? rest : []), end, ...rest];
}

/** Joue une action au hasard pour le joueur qui doit agir. Renvoie l'action jouée et le nouvel état. */
export function randomStep(G: GameState, r: Rnd): { seat: number; action: Action; state: GameState } {
  const seat = activeSeat(G);
  for (const a of candidates(G, r)) {
    try { return { seat, action: a, state: applyAction(G, seat, a) }; } catch (e) { if (!(e instanceof RuleError)) throw e; }
  }
  throw new Error(`Aucune action légale trouvée (étape ${G.step}, invite ${G.prompts[0]?.kind ?? 'aucune'}).`);
}
