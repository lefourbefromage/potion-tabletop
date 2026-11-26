import { describe, expect, it } from 'vitest';
import { RuleError, activeSeat, randomStep, replay, type GameView } from '@potion/rules';
import { KICK_RATIO, RECONNECT_MS, Salon } from '../src/salon';
import type { ServerMsg } from '../src/protocol';

function xorshift(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const T0 = 1_000_000;

/** Salon avec des humains (noms donnés) et des IA ajoutées par le gérant. */
function salonAvec(humains: string[], ia = 0) {
  const s = new Salon('test0001', xorshift(42));
  const jetons = humains.map(n => s.join(n, null, T0).token);
  for (let i = 0; i < ia; i++) s.addAi(jetons[0]);
  return { s, jetons };
}

/** Vérifie qu'un message ne révèle que la vue du siège : mains, coffres, livres, rôles et invites des autres restent cachés. */
function verifieVue(s: Salon, msg: ServerMsg, siege: number | null) {
  const json = JSON.stringify(msg);
  if (msg.t !== 'partie') return;
  expect(json).not.toContain('"rng"');
  if (!msg.view) { expect(siege).toBeNull(); return; }
  const v: GameView = msg.view;
  expect('items' in v).toBe(false);
  expect('sorts' in v).toBe(false);
  expect('cmdDeck' in v).toBe(false);
  expect('rng' in v).toBe(false);
  if (v.step !== 'over') expect(v.seed).toBeNull();
  for (const p of v.players) {
    if (p.seat === siege) continue;
    expect(p.hand).toBeNull();
    expect(p.chest).toBeNull();
    expect(p.book).toBeNull();
    if (v.step !== 'over') expect(p.roles).toBeNull(); // les rôles sont révélés en fin de partie
  }
  for (const pr of v.prompts) if (pr.seat !== siege) expect('hidden' in pr && pr.hidden).toBe(true);
  // aucune carte cachée d'un autre joueur n'apparaît dans le message (le journal d'événements est à part : un vol
  // montre la carte volée à la victime et au voleur, c'est la règle du jeu)
  const sansJournal = JSON.stringify({ ...msg, view: { ...v, events: [] } });
  for (const p of s.G!.players) {
    if (p.seat === siege) continue;
    for (const c of [...p.hand, ...p.chest, ...p.book]) expect(sansJournal).not.toContain(`"id":"${c.id}"`);
  }
}

describe('salon : lancement', () => {
  it('ne lance pas une partie à 1 joueur, lance à 2 humains', () => {
    const { s, jetons } = salonAvec(['Vincent']);
    expect(() => s.start(jetons[0], T0)).toThrow(RuleError);
    const b = s.join('Lisa', null, T0);
    expect(b.seat).toBe(1);
    s.start(jetons[0], T0);
    expect(s.state).toBe('playing');
    expect(s.G!.players.length).toBe(2);
  });

  it('les sièges IA ajoutés par le gérant comptent dans la partie (humains + IA)', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa'], 2);
    s.start(jetons[0], T0);
    expect(s.G!.players.length).toBe(4);
    expect(s.publicSeats().map(p => p.kind)).toEqual(['human', 'human', 'ai', 'ai']);
  });

  it('seul le gérant peut lancer ou ajouter une IA', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa']);
    expect(() => s.start(jetons[1], T0)).toThrow(RuleError);
    expect(() => s.addAi(jetons[1])).toThrow(RuleError);
  });

  it('on ne rejoint pas une partie commencée, sauf avec son jeton', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa']);
    s.start(jetons[0], T0);
    expect(() => s.join('Paul', null, T0)).toThrow(RuleError);
    expect(s.join('Lisa', jetons[1], T0).seat).toBe(1);
  });
});

describe('partie : serveur autoritaire', () => {
  it('une action vient du jeton : on ne joue pas à la place d\'un autre', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa']);
    s.start(jetons[0], T0);
    const actif = activeSeat(s.G!);
    const autre = jetons[1 - actif];
    expect(() => s.act(autre, { type: 'draw' }, T0)).toThrow(RuleError);
    expect(() => s.act('jeton-inconnu', { type: 'draw' }, T0)).toThrow(RuleError);
  });

  it('chaque siège ne reçoit que sa vue, à chaque étape, jusqu\'à la fin ; le journal rejoué donne la même partie', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa', 'Paul'], 1);
    s.start(jetons[0], T0);
    const rnd = xorshift(7);
    let t = T0;
    s.say(jetons[1], 'Bonjour', t);
    let n = 0;
    while (s.state === 'playing' && n < 20000) {
      t += 1000;
      if (s.advance(t)) { n++; continue; }
      const seat = activeSeat(s.G!);
      const action = randomStep(s.G!, rnd).action;
      s.act(jetons[seat], action, t);
      n++;
      // les vues de chaque humain, et celle d'un spectateur
      jetons.forEach((_, i) => verifieVue(s, s.messageFor(i), i));
      verifieVue(s, s.messageFor(null), null);
    }
    expect(s.state).toBe('over');
    expect(n).toBeLessThan(20000);
    // fin de partie : chat effacé, journal complet et rejouable
    expect(s.chat).toEqual([]);
    expect(replay(s.log!)).toEqual(s.G);
    expect(s.log!.rulesVersion).toBeTruthy();
  });

  it('un spectateur ne reçoit jamais de vue de partie', () => {
    const { s, jetons } = salonAvec(['Vincent', 'Lisa']);
    s.start(jetons[0], T0);
    const m = s.messageFor(null);
    expect(m.t === 'partie' && m.view).toBeNull();
  });
});

describe('salon : expulsion et déconnexion', () => {
  it('kick : il faut plus de 80 % des autres humains', () => {
    expect(KICK_RATIO).toBe(0.8);
    const { s, jetons } = salonAvec(['A', 'B', 'C', 'D']);
    // D est visé : 3 électeurs, 2 voix = 67 % (non), 3 voix = 100 % (oui)
    expect(s.kick(jetons[0], 3, T0)).toBe(false);
    expect(s.kick(jetons[1], 3, T0)).toBe(false);
    expect(s.kick(jetons[2], 3, T0)).toBe(true);
    expect(s.seats.length).toBe(3);
  });

  it('en partie, un siège expulsé passe à l\'IA ; le jeton ne reprend plus la place', () => {
    const { s, jetons } = salonAvec(['A', 'B', 'C']);
    s.start(jetons[0], T0);
    expect(s.kick(jetons[0], 2, T0)).toBe(false);
    expect(s.kick(jetons[1], 2, T0)).toBe(true);
    expect(s.seats[2].kind).toBe('ai');
    expect(() => s.join('C', jetons[2], T0)).toThrow(RuleError);
  });

  it('déconnexion : la place reste 10 min, puis passe à l\'IA ; une reconnexion avant rend la place', () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    s.disconnect(jetons[1], T0);
    s.tick(T0 + RECONNECT_MS - 1000);
    expect(s.seats[1].kind).toBe('human');
    s.join('B', jetons[1], T0 + 60_000);
    s.disconnect(jetons[1], T0 + 120_000);
    s.tick(T0 + 120_000 + RECONNECT_MS);
    expect(s.seats[1].kind).toBe('ai');
  });

  it('en salon, un joueur qui part libère sa place', () => {
    const { s, jetons } = salonAvec(['A', 'B', 'C']);
    s.disconnect(jetons[1], T0);
    expect(s.seats.map(x => x.name)).toEqual(['A', 'C']);
  });
});

describe('chat', () => {
  it('texte libre, pas de message vide, limité à 300 caractères', () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    expect(() => s.say(jetons[0], '   ', T0)).toThrow(RuleError);
    s.say(jetons[0], 'x'.repeat(500), T0);
    const m = s.messageFor(0);
    expect(m.t === 'lobby' && m.chat[0].text.length).toBe(300);
  });
});

describe('après la partie', () => {
  it('retour au salon : mêmes places, nouvelle partie possible ; pas avant la fin', () => {
    const { s, jetons } = salonAvec(['A', 'B'], 1);
    expect(() => s.backToLobby(jetons[0])).toThrow(RuleError);
    s.start(jetons[0], T0);
    const rnd = xorshift(3);
    let t = T0;
    let n = 0;
    while (s.state === 'playing' && n++ < 20000) {
      t += 1000;
      if (s.advance(t)) continue;
      s.act(jetons[activeSeat(s.G!)], randomStep(s.G!, rnd).action, t);
    }
    expect(s.state).toBe('over');
    s.backToLobby(jetons[1]);
    expect(s.state).toBe('lobby');
    expect(s.G).toBeNull();
    expect(s.seats.map(x => x.kind)).toEqual(['human', 'human', 'ai']);
    s.start(jetons[0], t);
    expect(s.state).toBe('playing');
    expect(s.G!.players.length).toBe(3);
  });
});

describe('portrait', () => {
  it('choisi en entrant, modifiable ensuite ; un index hors liste revient au premier', () => {
    const s = new Salon('test0002', xorshift(5));
    const a = s.join('A', null, T0, 3).token;
    expect(s.publicSeats()[0].avatar).toBe(3);
    s.setAvatar(a, 7);
    expect(s.publicSeats()[0].avatar).toBe(7);
    s.setAvatar(a, 42);
    expect(s.publicSeats()[0].avatar).toBe(0);
    expect(() => s.setAvatar('inconnu', 1)).toThrow(RuleError);
  });
});
