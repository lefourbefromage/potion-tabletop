import { describe, expect, it } from 'vitest';
import {
  RuleError, activeSeat, applyAction, createGame, defaultConfig, randomStep, replay, shopsOpen, viewFor,
  type Action, type Command, type GameLog, type GameState,
} from '../src';

function xorshift(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const names = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `J${i + 1}` }));

/** Aucune carte ni commande ne doit apparaître, disparaître ou être en double. */
function checkConservation(G: GameState) {
  const C = defaultConfig();
  const ids: string[] = [];
  const add = (cs: { id: string }[]) => cs.forEach(c => ids.push(c.id));
  add(G.items); add(G.sorts); add(G.sortDiscard); add(G.discard); add(G.merchant); add(G.magician); add(G.removed.cards);
  for (const p of G.players) { add(p.hand); add(p.chest); add(p.book); add(p.perms); p.cauldrons.forEach(c => add(c.slots)); expect(p.gold).toBeGreaterThanOrEqual(0); }
  for (const pr of G.prompts) {
    if (pr.kind === 'archimage') add([pr.card]);
    if (pr.kind === 'ghoul') add(pr.options ?? [pr.card]);
    if (pr.kind === 'keep' || pr.kind === 'stagiaire') add(pr.cards);
  }
  const nItems = Object.values(C.deck).reduce((s, x) => s + x, 0);
  const nSorts = Object.values(C.sorts).reduce((s, x) => s + x[0], 0);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBe(nItems + nSorts);
  const cmds: string[] = [...G.cmdDeck.map(c => c.id), ...G.removed.commands.map(c => c.id)];
  for (const e of G.board) if (e.kind === 'cmd') cmds.push(e.cmd.id);
  for (const p of G.players) { cmds.push(...p.done.map(c => c.id)); p.cauldrons.forEach(c => { if (c.cmd) cmds.push(c.cmd.id); }); }
  expect(new Set(cmds).size).toBe(cmds.length);
  expect(cmds.length).toBe(35);
  // V2.3.1 : pas de place réservée ; une place libre (commande prise) n'existe que pendant le tour du joueur qui l'a prise.
  // Le tableau ne dépasse 5 que par des commandes en attente revenues au tableau.
  // V2.6 : une place libre reste vide jusqu'au début du tour suivant
  expect(G.board.every(e => e.kind === 'cmd' || e.kind === 'free')).toBe(true);
  expect(G.board.length).toBeLessThanOrEqual(C.boardSize + G.players.length * 2);
  if (G.cmdDeck.length && G.step !== 'over') expect(G.board.length).toBeGreaterThanOrEqual(C.boardSize);
}

function playRandom(n: number, seed: number) {
  const r = xorshift(seed * 7919 + 13);
  let G = createGame(names(n), seed);
  const log: GameLog = { rulesVersion: G.rulesVersion, config: G.config, seed, players: names(n), actions: [] };
  let guard = 0;
  while (G.step !== 'over') {
    const s = randomStep(G, r);
    log.actions.push({ seat: s.seat, action: s.action });
    G = s.state;
    checkConservation(G);
    if (++guard > 5000) throw new Error('Partie sans fin');
  }
  return { G, log };
}

const start = (n = 3, seed = 42) => createGame(names(n), seed);
const act = (G: GameState, a: Action, seat = activeSeat(G)) => applyAction(G, seat, a);
/** Répond au hasard aux invites en attente (Génie, goule, larcin…). */
function clearPrompts(G: GameState) { const r = xorshift(1); while (G.prompts.length && G.step !== 'over') G = randomStep(G, r).state; return G; }
function cardsFor(cmd: Command, prefix: string) {
  return (['H', 'O', 'M', 'L'] as const).flatMap(f => Array.from({ length: cmd.need[f] }, (_, i) => ({ id: `${prefix}${f}${i}`, t: 'ing' as const, f })));
}
function firstCmd(G: GameState) {
  const ei = G.board.findIndex(e => e.kind === 'cmd');
  return { ei, cmd: (G.board[ei] as { cmd: Command }).cmd };
}
function stripSorts(G: GameState, seat: number, k: string) {
  G.players[seat].hand = G.players[seat].hand.filter(c => !(c.t === 'sort' && c.k === k));
}

describe('parties aléatoires', () => {
  for (const n of [2, 3, 4, 5]) {
    it(`${n} joueurs : 25 parties jusqu'au bout, sans perte de carte`, () => {
      for (let s = 1; s <= 25; s++) {
        const { G } = playRandom(n, s * 100 + n);
        expect(G.phase).toBe(8);
        expect(G.result!.filter(r => r.win)).toHaveLength(1);
        for (const p of G.players) expect(p.roles).toHaveLength(n <= 3 ? 2 : 1);
      }
    }, 30_000); // 25 parties complètes : plus de 5 s à 4-5 joueurs (V2.6)
  }

  it('le journal rejoue exactement la partie', () => {
    for (let s = 1; s <= 10; s++) {
      const { G, log } = playRandom(3 + (s % 3), s);
      const R = replay(JSON.parse(JSON.stringify(log)));
      expect(R).toEqual(G);
    }
  });
});

describe('règles', () => {
  it('mise en place (V2.6) : 5 commandes, joueurs + 1 cartes chez le commerçant (5 au plus), 3 sorts, 4 pièces', () => {
    const G = start(4);
    expect(G.board).toHaveLength(5);
    expect(G.merchant).toHaveLength(5);
    const G2 = start(2);
    expect(G2.merchant).toHaveLength(3);
    expect(G.magician).toHaveLength(3);
    for (const p of G.players) { expect(p.gold).toBe(4); expect(p.hand.length).toBeGreaterThanOrEqual(3); }
  });

  it('marché (V2.6) : fermé au tour 4 et à la nouvelle lune, ouvert aux autres tours', () => {
    const G = start(3);
    expect(shopsOpen({ ...G, phase: 3 })).toBe(true);
    expect(shopsOpen({ ...G, phase: 4 })).toBe(false);
    expect(shopsOpen({ ...G, phase: 5 })).toBe(true);
    expect(shopsOpen({ ...G, phase: 8 })).toBe(false);
  });

  it('refuse une action hors de son tour', () => {
    const G = clearPrompts(start());
    const other = (G.current + 1) % 3;
    expect(() => applyAction(G, other, { type: 'draw' })).toThrow(RuleError);
  });

  it('piocher : 2 Ingrédients + 1 sort, puis on ne peut plus piocher', () => {
    let G = clearPrompts(start());
    const p = G.current, before = G.players[p].hand.length;
    G = clearPrompts(act(G, { type: 'draw' }));
    expect(G.players[p].hand.length).toBeGreaterThanOrEqual(before + 3);
    expect(() => act(G, { type: 'draw' }, p)).toThrow(RuleError);
  });

  it('un seul sort par tour', () => {
    let G = clearPrompts(start());
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'x1', t: 'sort', k: 'gobelin' }, { id: 'x2', t: 'sort', k: 'gobelin' });
    stripSorts(G, t, 'parchemin');
    G = clearPrompts(act(G, { type: 'cast', card: 'x1', target: t }));
    expect(() => act(G, { type: 'cast', card: 'x2', target: t })).toThrow(/déjà joué/);
  });

  it('marché (V2.2) : après le tour d\'un joueur, la boutique et le magicien sont complétés', () => {
    let G = clearPrompts(start());
    const a = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    // on vide une partie des étals comme si le joueur avait tout acheté
    G.discard.push(...G.merchant.splice(0, 4));
    G.sortDiscard.push(...G.magician.splice(0, 2));
    const keep = [...G.merchant, ...G.magician].map(c => c.id);
    G = clearPrompts(act(G, { type: 'endTurn' }));
    expect(G.current).not.toBe(a);
    // V2.6 : joueurs + 1 cartes chez le commerçant, 5 au plus
    expect(G.merchant.length).toBe(Math.min(G.config.merchantItems, G.players.length + G.config.merchantExtra));
    expect(G.magician.length).toBe(G.config.magicSorts);
    // les cartes restées sur les étals ne bougent pas
    const now = [...G.merchant, ...G.magician].map(c => c.id);
    for (const id of keep) expect(now).toContain(id);
  });


  it('défausse des sorts (V2.2) : un sort joué y va, elle refait la pile des sorts quand celle-ci est vide', () => {
    let G = clearPrompts(start());
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'x1', t: 'sort', k: 'gobelin' });
    stripSorts(G, t, 'parchemin');
    G = clearPrompts(act(G, { type: 'cast', card: 'x1', target: t }));
    expect(G.sortDiscard.map(c => c.id)).toContain('x1');
    expect(G.sorts.some(c => c.id === 'x1')).toBe(false);
    expect(viewFor(G, t).sortDiscard.map(c => c.id)).toContain('x1');
    // pile des sorts vide : la pioche suivante remélange la défausse des sorts
    G.sortDiscard.push(...G.sorts.splice(0));
    const nSorts = G.sortDiscard.length;
    G = clearPrompts(act(G, { type: 'endTurn' }));
    G = act(G, { type: 'draw' });
    expect(G.sortDiscard.length).toBe(0);
    expect(G.sorts.length).toBe(nSorts - 1);
    expect(G.events.some(e => e.type === 'reshuffle' && /sorts/.test(e.text))).toBe(true);
  });


  it('Gobelin + Parchemin : la cible réagit et l\'attaque est annulée', () => {
    let G = clearPrompts(start());
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'atk', t: 'sort', k: 'gobelin' });
    G.players[t].hand.push({ id: 'def', t: 'sort', k: 'parchemin' });
    stripSorts(G, a, 'distraction');
    const goldT = G.players[t].gold;
    G = act(G, { type: 'cast', card: 'atk', target: t });
    expect(G.prompts[0]).toMatchObject({ kind: 'react', seat: t });
    G = act(G, { type: 'react', card: 'def' }, t);
    expect(G.players[t].gold).toBe(goldT);
    expect(G.players[t].hand.some(c => c.id === 'def')).toBe(false);
  });

  it('Distraction contre la défense : l\'attaque passe', () => {
    let G = clearPrompts(start());
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'atk', t: 'sort', k: 'gobelin' }, { id: 'dis', t: 'sort', k: 'distraction' });
    G.players[t].hand.push({ id: 'def', t: 'sort', k: 'parchemin' });
    G.players[t].gold = 5;
    G = act(G, { type: 'cast', card: 'atk', target: t });
    G = act(G, { type: 'react', card: 'def' }, t);
    expect(G.prompts[0]).toMatchObject({ kind: 'counter', seat: a });
    G = act(G, { type: 'counter', card: 'dis' }, a);
    expect(G.players[t].gold).toBe(3);
  });

  it('brassage : la recette doit correspondre', () => {
    let G = clearPrompts(start());
    const p = G.players[G.current];
    G = clearPrompts(act(G, { type: 'draw' }));
    const { ei, cmd } = firstCmd(G);
    const wrong = cardsFor(cmd, 'w').map(c => ({ ...c, f: c.f === 'H' ? 'M' as const : 'H' as const }));
    G.players[p.seat].hand.push(...wrong);
    expect(() => act(G, { type: 'brew', cauldron: 0, entry: ei, cards: wrong.map(c => c.id) })).toThrow(/recette/);
  });

  it('Surchauffe : 1 ingrédient brûlé, le reste revient en main, la commande attend puis retourne au tableau', () => {
    let G = clearPrompts(start(3, 7));
    const t = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { ei, cmd } = firstCmd(G);
    const cards = cardsFor(cmd, 't');
    G.players[t].hand.push(...cards);
    G = act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id) });
    // la commande prise est remplacée tout de suite
    expect(G.board.some(e => e.kind === 'cmd' && e.cmd.id === cmd.id)).toBe(false);
    expect(G.board).toHaveLength(5);
    G = clearPrompts(act(G, { type: 'endTurn' }));
    // l'attaquant suivant lance une Surchauffe
    const a = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'sur', t: 'sort', k: 'surchauffe' });
    stripSorts(G, t, 'souffle');
    const handBefore = G.players[t].hand.length;
    G = clearPrompts(act(G, { type: 'cast', card: 'sur', target: t }));
    expect(G.players[t].cauldrons[0].state).toBe('pending');
    expect(G.players[t].hand.length).toBe(handBefore + cards.length - 1);
    // données de l'animation : l'ingrédient brûlé est public, ceux repris ne sont montrés qu'à la cible
    const eff = G.events.filter(e => e.type === 'effect').at(-1)!;
    expect((eff.data as { burnt: unknown[]; back: number }).burnt).toHaveLength(1);
    expect((eff.data as { back: number }).back).toBe(cards.length - 1);
    expect(viewFor(G, t).events.some(e => e.type === 'returned')).toBe(true);
    expect(viewFor(G, a).events.some(e => e.type === 'returned')).toBe(false);
    // on va jusqu'à la fin du tour suivant de t sans reposer : la commande revient à sa place
    let guard = 0;
    while (!(G.current === t && G.step === 'free') && guard++ < 50) {
      if (G.prompts.length) { G = clearPrompts(G); continue; }
      G = act(G, G.step === 'main' ? { type: 'draw' } : G.step === 'market' ? { type: 'endMarket' } : { type: 'endTurn' });
    }
    expect(G.players[t].cauldrons[0].state).toBe('pending');
    G = act(G, { type: 'endTurn' });
    if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[t].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    expect(G.board.some(e => e.kind === 'cmd' && e.cmd.id === cmd.id)).toBe(true);
    expect(G.players[t].cauldrons[0].state).toBe('empty');
  });

  it('nouvelle lune : boutiques fermées et validation immédiate', () => {
    let G = clearPrompts(start(2, 3));
    G.phase = 8;
    expect(() => act(G, { type: 'market' })).toThrow(/fermées/);
    const seat = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { ei, cmd } = firstCmd(G);
    const cards = cardsFor(cmd, 'n');
    G.players[seat].hand.push(...cards);
    const before = G.players[seat].prestige;
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id) }));
    expect(G.players[seat].prestige).toBeGreaterThan(before);
    expect(G.board).toHaveLength(5);
    // V2.5 : le chaudron resert aussitôt, on enchaîne les commandes
    const next = firstCmd(G);
    const more = cardsFor(next.cmd, 'm');
    G.players[seat].hand.push(...more);
    const mid = G.players[seat].prestige;
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: next.ei, cards: more.map(c => c.id) }));
    expect(G.players[seat].prestige).toBeGreaterThan(mid);
    expect(G.players[seat].done).toHaveLength(2);
  });

  it('nouvelle lune : après une Surchauffe au tour 7, on repose la potion (validée) puis on enchaîne d’autres commandes', () => {
    let G = clearPrompts(start(2, 3));
    G.phase = 8;
    const seat = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    // commande en attente après une Surchauffe reçue au tour précédent
    const old = G.cmdDeck.pop()!;
    Object.assign(G.players[seat].cauldrons[0], { state: 'pending', cmd: old, slots: [] });
    const back = cardsFor(old, 'p');
    G.players[seat].hand.push(...back);
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, cards: back.map(c => c.id) }));
    expect(G.players[seat].done.map(c => c.id)).toEqual([old.id]);
    expect(G.players[seat].cauldrons[0].state).toBe('empty');
    const { ei, cmd } = firstCmd(G);
    const cards = cardsFor(cmd, 'q');
    G.players[seat].hand.push(...cards);
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id) }));
    expect(G.players[seat].done).toHaveLength(2);
  });

  it('Alchimiste (V2.5) : une transmutation par commande, donc plusieurs dans le même tour', () => {
    let G = clearPrompts(start(2, 3));
    G.phase = 8;
    const seat = G.current;
    G.players[seat].roles = ['alchimiste'];
    G = clearPrompts(act(G, { type: 'draw' }));
    for (const k of ['a', 'b']) {
      const { ei, cmd } = firstCmd(G);
      const cards = cardsFor(cmd, 't' + k);
      // une carte de la mauvaise famille, jouée comme la bonne
      const i = cards.findIndex(c => c.f !== 'L');
      const want = cards[i].f;
      cards[i] = { ...cards[i], f: want === 'H' ? 'M' : 'H' };
      G.players[seat].hand.push(...cards);
      G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id), transmute: { card: cards[i].id, to: want } }));
    }
    expect(G.players[seat].done).toHaveLength(2);
  });

  it('Alchimiste (V2.5), Feu vif : une relance après chaque Eau de lune', () => {
    let G = clearPrompts(start(2, 3));
    const seat = G.current;
    G.players[seat].roles = ['alchimiste'];
    G = clearPrompts(act(G, { type: 'draw' }));
    for (const k of ['a', 'b', 'c']) {
      const { ei, cmd } = firstCmd(G);
      const cards = cardsFor(cmd, 'e' + k);
      G.players[seat].hand.push(...cards, { id: 'eau' + k, t: 'bonus', k: 'eau' } as never);
      G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id), eau: true }));
    }
    expect(G.players[seat].done).toHaveLength(3);
  });

  it('vider le chaudron : on peut relancer une commande dans le même tour, sauf si la potion vidée a été posée ce tour-ci', () => {
    let G = clearPrompts(start(2, 3));
    const seat = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    // une potion qui décocte depuis un tour précédent
    const old = G.cmdDeck.pop()!;
    Object.assign(G.players[seat].cauldrons[0], { state: 'decoct', cmd: old, slots: cardsFor(old, 'o') });
    G = act(G, { type: 'emptyCauldron', cauldron: 0 });
    expect(G.players[seat].cauldrons[0].state).toBe('empty');
    const { ei, cmd } = firstCmd(G);
    const cards = cardsFor(cmd, 'v');
    G.players[seat].hand.push(...cards);
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id) }));
    expect(G.players[seat].cauldrons[0].cmd?.id).toBe(cmd.id);
    // la potion posée ce tour-ci, vidée : le chaudron ne resert pas avant le tour suivant
    G = act(G, { type: 'emptyCauldron', cauldron: 0 });
    const next = firstCmd(G);
    const more = cardsFor(next.cmd, 'w');
    G.players[seat].hand.push(...more);
    expect(() => act(G, { type: 'brew', cauldron: 0, entry: next.ei, cards: more.map(c => c.id) })).toThrow(/déjà posé/);
  });

  it('tableau (V2.6) : la place de la commande prise reste vide jusqu’au tour suivant, puis une nouvelle arrive à gauche ; plus de glissement en fin de tour de table', () => {
    let G = clearPrompts(start(2, 11));
    const s0 = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { ei, cmd } = firstCmd(G);
    const nextTop = G.cmdDeck[G.cmdDeck.length - 1];
    const cards = cardsFor(cmd, 'b');
    G.players[s0].hand.push(...cards);
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id) }));
    expect(G.board).toHaveLength(5);
    expect(G.board[ei].kind).toBe('free');
    expect(G.cmdDeck[G.cmdDeck.length - 1].id).toBe(nextTop.id);
    G = act(G, { type: 'endTurn' });
    if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[G.prompts[0].seat].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    expect(G.board).toHaveLength(5);
    expect(G.board.every(e => e.kind === 'cmd')).toBe(true);
    expect((G.board[0] as { cmd: Command }).cmd.id).toBe(nextTop.id);
    const oldest = (G.board[4] as { cmd: Command }).cmd.id;
    for (let i = 0; i < 1; i++) {
      G = clearPrompts(G);
      if (G.step === 'main') G = clearPrompts(act(G, { type: 'draw' }));
      G = act(G, { type: 'endTurn' });
      if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[G.prompts[0].seat].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    }
    expect(G.phase).toBe(2);
    expect(G.board).toHaveLength(5);
    // V2.6 : pas de glissement, la plus ancienne reste au tableau
    expect(G.board.some(e => e.kind === 'cmd' && e.cmd.id === oldest)).toBe(true);
    expect(G.cmdDeck.some(c => c.id === oldest)).toBe(false);
  });

  it('Eau de lune (V2.3.2) : la potion est validée à la fin du tour, le chaudron est libre au tour suivant', () => {
    let G = clearPrompts(start(2, 13));
    const s0 = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { ei, cmd } = firstCmd(G);
    const cards = cardsFor(cmd, 'e');
    G.players[s0].hand.push(...cards, { t: 'bonus', k: 'eau', id: 'eau-test' } as never);
    const before = G.players[s0].prestige;
    G = clearPrompts(act(G, { type: 'brew', cauldron: 0, entry: ei, cards: cards.map(c => c.id), eau: true }));
    const cau = G.players[s0].cauldrons[0];
    expect(cau.state).toBe('decoct');
    expect(cau.eau).toBe(true);
    expect(G.players[s0].prestige).toBe(before);
    G = act(G, { type: 'endTurn' });
    if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[G.prompts[0].seat].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    expect(G.players[s0].prestige).toBeGreaterThan(before);
    expect(G.players[s0].done.some(c => c.id === cmd.id)).toBe(true);
    expect(G.players[s0].cauldrons[0].state).toBe('empty');
  });

  it('sorts : défausse à part, remélangée quand la pile est vide ; étals complétés après chaque joueur', () => {
    let G = clearPrompts(start(3, 12));
    const a = G.current;
    G = clearPrompts(act(G, { type: 'market' }));
    const sort = G.magician[0];
    G.players[a].gold = 20;
    G = clearPrompts(act(G, { type: 'buy', card: sort.id }));
    expect(G.magician).toHaveLength(2);
    G = act(G, { type: 'endMarket' });
    G = clearPrompts(act(G, { type: 'endTurn' }));
    if (G.prompts[0]?.kind === 'discard') G = clearPrompts(act(G, { type: 'discard', cards: G.players[a].hand.slice(0, G.prompts[0].n).map(c => c.id) }, a));
    expect(G.current).not.toBe(a);
    expect(G.magician).toHaveLength(3);
    // pile des sorts vide : la défausse des sorts est remélangée
    G.sortDiscard.push(...G.sorts.splice(0));
    const n = G.sortDiscard.length;
    G = clearPrompts(act(G, { type: 'draw' }));
    expect(G.sorts.length + 1).toBe(n);
    expect(G.sortDiscard).toHaveLength(0);
  });

  // ----- textes des cartes du 19/11 -----
  it('Bourse : reste en main quand on la pioche, s\'ouvre quand on veut (4 Ingrédients)', () => {
    let G = clearPrompts(start(2, 5));
    const s = G.current;
    G.items.push({ id: 'bo', t: 'bonus', k: 'bourse' });
    G = clearPrompts(act(G, { type: 'draw' }));
    expect(G.players[s].hand.some(c => c.id === 'bo')).toBe(true);
    const n = G.players[s].hand.length;
    G = act(G, { type: 'openBourse', card: 'bo' });
    expect(G.players[s].hand.some(c => c.id === 'bo')).toBe(false);
    expect(G.players[s].hand.length).toBe(n + 3);
  });

  it('Ticket promo : utilisable après avoir pioché, seulement chez le magicien, pas à la nouvelle lune', () => {
    let G = clearPrompts(start(2, 5));
    const s = G.current;
    G.items.push({ id: 'tk', t: 'bonus', k: 'ticket' });
    G = clearPrompts(act(G, { type: 'draw' }));
    expect(G.players[s].hand.some(c => c.id === 'tk')).toBe(true);
    expect(() => act(G, { type: 'buy', card: G.merchant[0].id, ticket: true })).toThrow(/magicien/);
    expect(() => act({ ...G, phase: 8 }, { type: 'buy', card: G.magician[0].id, ticket: true })).toThrow(/fermé/);
    const spell = G.magician[0].id, gold = G.players[s].gold;
    const ticketsBefore = G.players[s].hand.filter(c => c.t === 'bonus' && c.k === 'ticket').length;
    G = act(G, { type: 'buy', card: spell, ticket: true });
    expect(G.players[s].hand.some(c => c.id === spell)).toBe(true);
    // un Ticket promo est défaussé (pas forcément 'tk' : la pioche peut en contenir d'autres)
    const tickets = (h: { t: string; k?: string }[]) => h.filter(c => c.t === 'bonus' && c.k === 'ticket').length;
    expect(tickets(G.players[s].hand)).toBe(ticketsBefore - 1);
    expect(G.players[s].gold).toBe(gold);
    expect(() => act(G, { type: 'buy', card: G.magician[0].id })).toThrow();
  });

  it('Génie : le Vœu valide la première commande de la pioche', () => {
    let G = clearPrompts(start(2, 6));
    const s = G.current;
    const top = G.cmdDeck[G.cmdDeck.length - 1];
    G.prompts.unshift({ kind: 'genie', seat: s });
    G = act(G, { type: 'genie', choice: 'wish' }, s);
    expect(G.players[s].done.map(c => c.id)).toContain(top.id);
    expect(G.cmdDeck.some(c => c.id === top.id)).toBe(false);
  });

  it('Souffle glacé : retarde d\'un seul tour, même à la pleine lune', () => {
    let G = clearPrompts(start(3, 8));
    const a = G.current, t = (a + 1) % 3;
    G.phase = G.config.fullMoon;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { cmd } = firstCmd(G);
    G.players[t].cauldrons[0] = { ...G.players[t].cauldrons[0], state: 'decoct', cmd, delay: 0 };
    G.players[a].hand.push({ id: 'sg', t: 'sort', k: 'souffle' });
    stripSorts(G, t, 'parefeu'); G.players[t].perms = [];
    G = clearPrompts(act(G, { type: 'cast', card: 'sg', target: t, cauldron: 0 }));
    expect(G.players[t].cauldrons[0].delay).toBe(1);
  });

  it('Voleur : ses attaques sont arrêtées par les protections permanentes (V2.4 : Mimic contre le Gobelin)', () => {
    let G = clearPrompts(start(3, 9));
    const a = G.current, t = (a + 1) % 3;
    G.players[a].roles = ['voleur'];
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'gob', t: 'sort', k: 'gobelin' });
    stripSorts(G, a, 'distraction');
    G.players[t].perms = [{ id: 'cad', t: 'bonus', k: 'mimic' }];
    G.players[t].gold = 5;
    G = clearPrompts(act(G, { type: 'cast', card: 'gob', target: t }));
    expect(G.players[t].gold).toBe(5);
  });

  it('V2.4 : la Corneille ne protège plus du Gobelin', () => {
    let G = clearPrompts(start(3, 9));
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'gob', t: 'sort', k: 'gobelin' });
    stripSorts(G, a, 'distraction'); stripSorts(G, t, 'parchemin');
    G.players[t].perms = [{ id: 'cor', t: 'bonus', k: 'corneille' }];
    G.players[t].gold = 5;
    G = clearPrompts(act(G, { type: 'cast', card: 'gob', target: t }));
    expect(G.players[t].gold).toBe(3);
  });

  it('V2.4 : coup fourré — la protection gardée en main se pose en réaction, sans contre possible', () => {
    let G = clearPrompts(start(3, 9));
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'gob', t: 'sort', k: 'gobelin' }, { id: 'dis', t: 'sort', k: 'distraction' });
    stripSorts(G, t, 'parchemin');
    G.players[t].hand.push({ id: 'cad', t: 'bonus', k: 'mimic' });
    G.players[t].gold = 5;
    G = act(G, { type: 'cast', card: 'gob', target: t });
    expect(G.prompts[0]).toMatchObject({ kind: 'react', seat: t });
    G = act(G, { type: 'react', card: 'cad' }, t);
    expect(G.prompts.some(p => p.kind === 'counter')).toBe(false); // Distraction ne contre pas
    expect(G.players[t].gold).toBe(5);
    expect(G.players[t].perms.map(c => c.k)).toEqual(['mimic']);
    expect(G.players[a].hand.some(c => c.id === 'dis')).toBe(true);
  });

  it('V2.4 : Distraction ne contre pas une protection posée', () => {
    let G = clearPrompts(start(3, 9));
    const a = G.current, t = (a + 1) % 3;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'inv', t: 'sort', k: 'invisibilite' }, { id: 'dis', t: 'sort', k: 'distraction' });
    G.players[t].perms = [{ id: 'cor', t: 'bonus', k: 'corneille' }];
    const n = G.players[t].hand.length;
    G = act(G, { type: 'cast', card: 'inv', target: t });
    expect(G.prompts.length).toBe(0);
    expect(G.players[t].hand.length).toBe(n);
  });

  it('V2.4 : poser un objet permanent à tout moment du tour, sans prendre le sort du tour', () => {
    let G = clearPrompts(start(3, 9));
    const a = G.current;
    G.players[a].hand.push({ id: 'fl', t: 'bonus', k: 'flamme' }, { id: 'tk', t: 'bonus', k: 'ticket' });
    G = act(G, { type: 'pose', card: 'fl' }); // avant même l'action principale
    expect(G.players[a].perms.map(c => c.k)).toEqual(['flamme']);
    expect(G.players[a].hand.some(c => c.id === 'fl')).toBe(false);
    expect(G.spellUsed).toBe(false);
    expect(() => act(G, { type: 'pose', card: 'tk' })).toThrow(/permanents/);
  });

  it('V2.4 : pas d\'effet de pleine lune (Invisibilité vole 1 carte, Gobelin 2 pièces)', () => {
    let G = clearPrompts(start(3, 11));
    const a = G.current, t = (a + 1) % 3;
    G.phase = G.config.fullMoon;
    G = clearPrompts(act(G, { type: 'draw' }));
    G.players[a].hand.push({ id: 'inv', t: 'sort', k: 'invisibilite' });
    stripSorts(G, t, 'detection'); G.players[t].perms = [];
    const n = G.players[t].hand.length;
    G = clearPrompts(act(G, { type: 'cast', card: 'inv', target: t }));
    expect(G.players[t].hand.length).toBe(n - 1);
  });

  it('V2.4 : Pierre à usage unique — transmute en Légendaire puis part à la défausse', () => {
    let G = clearPrompts(start(2, 12));
    const s = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const cmd = { id: 'cx', rarity: 'Légendaire' as const, need: { H: 2, O: 1, M: 1, L: 1 } };
    G.board[0] = { kind: 'cmd', cmd };
    const ings = cardsFor(cmd, 'x');
    const iL = ings.findIndex(c => c.f === 'L');
    ings[iL] = { ...ings[iL], f: 'H' };
    G.players[s].hand = [{ id: 'pi', t: 'bonus', k: 'pierre' }, ...ings];
    expect(() => act(G, { type: 'pose', card: 'pi' })).toThrow(/permanents/);
    G = act(G, { type: 'brew', cauldron: 0, entry: 0, cards: ings.map(c => c.id), transmute: { card: ings[iL].id, to: 'L' } });
    expect(G.players[s].hand.some(c => c.id === 'pi')).toBe(false);
    expect(G.players[s].perms).toHaveLength(0);
    expect(G.discard.some(c => c.id === 'pi')).toBe(true);
  });

  it('essai V2.4 (pierreUnique: false) : la Pierre en main se pose d\'office quand elle sert à transmuter', () => {
    let G = clearPrompts(createGame(names(2), 12, { ...defaultConfig(), pierreUnique: false }));
    const s = G.current;
    G = clearPrompts(act(G, { type: 'draw' }));
    const { cmd, ei } = firstCmd(G);
    const p = G.players[s];
    const ings = cardsFor(cmd, 'x');
    const k0 = ings.findIndex(c => c.f !== 'L'); // la Pierre ne fait jamais de Légendaire
    const to = ings[k0].f;
    ings[k0] = { ...ings[k0], f: to === 'H' ? 'M' : 'H' };
    p.hand = [{ id: 'pi', t: 'bonus', k: 'pierre' }, ...ings];
    G = act(G, { type: 'brew', cauldron: 0, entry: ei, cards: ings.map(c => c.id), transmute: { card: ings[k0].id, to } });
    expect(G.players[s].perms.map(c => c.k)).toEqual(['pierre']);
    expect(G.players[s].cauldrons[0].state).toBe('decoct');
  });

  it('Glaneuse : revend plusieurs cartes d\'un coup (+1 or chacune), refuse tout si une carte manque', () => {
    let G = clearPrompts(start(2, 10));
    const s = G.current;
    G.players[s].roles = ['glaneuse'];
    G = clearPrompts(act(G, { type: 'draw' }));
    const hand = G.players[s].hand;
    const ids = hand.slice(0, 2).map(c => c.id);
    expect(() => act(G, { type: 'sell', cards: [ids[0], 'absente'] })).toThrow(/main/);
    const gold = G.players[s].gold, n = hand.length, disc = G.discard.length;
    G = act(G, { type: 'sell', cards: ids });
    expect(G.players[s].gold).toBe(gold + 2 * G.config.sellPrice);
    expect(G.players[s].hand).toHaveLength(n - 2);
    expect(G.discard.length).toBe(disc + 2);
  });

  it('Radine : autant d\'Ingrédients rangés ou repris que voulu, +1 pièce par Ingrédient au coffre au début du tour', () => {
    let G = clearPrompts(start(2, 10));
    const s = G.current;
    G.players[s].roles = ['radine'];
    G = clearPrompts(act(G, { type: 'draw' }));
    const items = G.players[s].hand.filter(c => c.t !== 'sort');
    G = act(G, { type: 'chest', card: items[0].id, dir: 'store' });
    G = act(G, { type: 'chest', card: items[1].id, dir: 'store' });
    expect(G.players[s].chest).toHaveLength(2);
    const sort = G.players[s].hand.find(c => c.t === 'sort');
    if (sort) expect(() => act(G, { type: 'chest', card: sort.id, dir: 'store' })).toThrow(/sorts/);
    let guard = 0;
    while (G.current === s && guard++ < 5) {
      G = act(G, { type: 'endTurn' });
      if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[G.prompts[0].seat].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    }
    // tour de l'adversaire, puis retour de la Radine : intérêts
    G = clearPrompts(G); G = clearPrompts(act(G, { type: 'draw' }));
    const gold = G.players[s].gold;
    G = act(G, { type: 'endTurn' });
    if (G.prompts[0]?.kind === 'discard') G = act(G, { type: 'discard', cards: G.players[G.prompts[0].seat].hand.slice(0, G.prompts[0].n).map(c => c.id) });
    expect(G.current).toBe(s);
    expect(G.players[s].gold).toBe(gold + 2);
    expect(G.players[s].chest).toHaveLength(2);
    G = clearPrompts(G);
    G = act(G, { type: 'chest', card: G.players[s].chest[0].id, dir: 'take' });
    G = act(G, { type: 'chest', card: G.players[s].chest[0].id, dir: 'take' });
    expect(G.players[s].chest).toHaveLength(0);
  });

  it('la vue d\'un joueur cache les mains, coffres et rôles des autres', () => {
    const r = xorshift(99);
    let G = createGame(names(4), 99);
    while (G.phase < 5 && G.step !== 'over') G = randomStep(G, r).state;
    const v = viewFor(G, 0);
    expect(v.players[0].hand).not.toBeNull();
    expect(v.players[1].hand).toBeNull();
    expect(v.players[1].roles).toBeNull();
    expect(v.players[0].roles).not.toBeNull();
    expect(v.seed).toBeNull();
    expect(JSON.stringify(v)).not.toContain('"rng"');
  });

  it('la vue ne trahit pas un rôle secret par les invites ni par le réemploi de l\'Alchimiste', () => {
    const G = structuredClone(start(3, 7));
    const cur = G.current, other = (cur + 1) % 3;
    G.alchiReuseLeft = 1; // tour d'un Alchimiste
    G.prompts = [{ kind: 'archimage', seat: cur, card: { id: 'sx', t: 'sort', k: 'troc' } }];
    const theirs = viewFor(G, other);
    expect(theirs.alchiReuseLeft).toBe(0);
    expect(theirs.prompts[0]).toEqual({ kind: 'hidden', seat: cur, hidden: true });
    expect(JSON.stringify(theirs.prompts)).not.toContain('archimage');
    const mine = viewFor(G, cur);
    expect(mine.alchiReuseLeft).toBe(1);
    expect(mine.prompts[0].kind).toBe('archimage');
  });

});

describe('appli : Chaudron gardé en main à la donne (keepStartBonus)', () => {
  it('reste en main, puis donne un 2e chaudron quand on l\'active', () => {
    // une graine où J1 reçoit un Chaudron dans sa donne
    let seed = 1, G: GameState | null = null;
    for (; seed < 5000; seed++) {
      const g = createGame([{ name: 'J1', keepStartBonus: true }, { name: 'J2' }], seed);
      if (g.players[0].hand.some(c => c.t === 'bonus' && c.k === 'chaudron')) { G = g; break; }
    }
    expect(G).not.toBeNull();
    const without = createGame([{ name: 'J1' }, { name: 'J2' }], seed);
    expect(without.players[0].cauldrons.length).toBe(2); // sans l'option : posé tout de suite, comme la règle
    expect(G!.players[0].cauldrons.length).toBe(1);
    checkConservation(G!);
    // jouer jusqu'au tour de J1 (étape libre), puis activer le Chaudron
    let g = G!;
    for (let i = 0; i < 400 && !(g.current === 0 && g.step === 'free' && !g.prompts.length); i++) {
      const s = activeSeat(g);
      if (s === 0 && g.current === 0 && g.step === 'main' && !g.prompts.length) { g = applyAction(g, 0, { type: 'draw' }); continue; }
      g = randomStep(g, xorshift(seed + i)).state;
    }
    const card = g.players[0].hand.find(c => c.t === 'bonus' && c.k === 'chaudron');
    expect(card).toBeDefined();
    if (card) {
      g = applyAction(g, 0, { type: 'useBonus', card: card.id });
      expect(g.players[0].cauldrons.length).toBe(2);
      expect(g.players[0].hand.some(c => c.id === card.id)).toBe(false);
      checkConservation(g);
    }
  });
});
