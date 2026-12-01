import { describe, expect, it } from 'vitest';
import { RuleError, activeSeat, randomStep, replay, type GameView } from '@potion/rules';
import { ANIM_MAX_MS, EMPTY_MS, IDLE_MS, KICK_RATIO, LOBBY_IDLE_MS, OUVERTURE_MAX_MS, REACTION_MS, RECONNECT_MS, STANDIN_MS, Salon } from '../src/salon';
import type { ServerMsg } from '../src/protocol';

function xorshift(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const T0 = 1_000_000;

/** Salon avec des humains (noms donnés) et des IA ajoutées par le gérant. */
function salonAvec(humains: string[], ia = 0) {
  const s = new Salon('test0001', xorshift(42), T0);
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

  it("les IA attendent la fin des animations d'un humain connecté, ANIM_MAX_MS au plus", () => {
    const { s, jetons } = salonAvec(['Vincent'], 1);
    s.start(jetons[0], T0);
    const rnd = xorshift(3);
    let t = T0;
    // on joue l'humain jusqu'au tour de l'IA
    while (activeSeat(s.G!) === 0) s.act(jetons[0], randomStep(s.G!, rnd).action, ++t);
    s.anim(jetons[0], true, t);
    expect(s.advance(t + 1000)).toBe(false);
    s.anim(jetons[0], true, t + 2000); // déjà en cours : l'heure de début ne change pas
    expect(s.advance(t + ANIM_MAX_MS - 1)).toBe(false);
    expect(s.advance(t + ANIM_MAX_MS)).toBe(true); // plateau bloqué : l'IA reprend quand même
    // animation finie, ou humain déconnecté : l'IA joue aussitôt
    while (activeSeat(s.G!) === 0) s.act(jetons[0], randomStep(s.G!, rnd).action, ++t);
    t += ANIM_MAX_MS;
    s.anim(jetons[0], true, t);
    s.anim(jetons[0], false, t + 10);
    expect(s.advance(t + 20)).toBe(true);
    while (activeSeat(s.G!) === 0) s.act(jetons[0], randomStep(s.G!, rnd).action, ++t);
    t += ANIM_MAX_MS;
    s.anim(jetons[0], true, t);
    s.disconnect(jetons[0], t + 10);
    expect(s.advance(t + 20)).toBe(true);
  });

  /** Deux humains jouent au hasard jusqu'à ce que l'un doive décider de se défendre. */
  function jusquALaDefense(graine: number) {
    for (let g = graine; g < graine + 50; g++) {
      const { s, jetons } = salonAvec(['Vincent', 'Lisa']);
      s.start(jetons[0], T0);
      const rnd = xorshift(g);
      let t = T0;
      while (s.state === 'playing' && t < T0 + 5000) {
        const pr = s.G!.prompts[0];
        if (pr?.kind === 'react') return { s, jetons, t, cible: pr.seat };
        const seat = pr ? pr.seat : activeSeat(s.G!);
        s.act(jetons[seat], randomStep(s.G!, rnd).action, ++t);
      }
    }
    throw new Error('aucune défense possible dans les parties essayées');
  }
  const tempsRestant = (s: Salon, siege: number, t: number) => {
    const m = s.messageFor(siege, t);
    return m.t === 'partie' ? m.reaction : undefined;
  };

  it("défense : le décompte part de l'ouverture de la fenêtre chez la cible ; tout le monde voit le temps restant", () => {
    const { s, jetons, t, cible } = jusquALaDefense(1);
    const n = s.log!.actions.length;
    s.tick(t);
    expect(tempsRestant(s, 1 - cible, t)).toEqual({ seat: cible, leftMs: null });
    // l'attaquant ne peut pas ouvrir la fenêtre de la cible
    s.reactionOuverte(jetons[1 - cible], t + 1000);
    expect(tempsRestant(s, cible, t + 1000)).toEqual({ seat: cible, leftMs: null });
    // l'animation arrive à la défense 4 s plus tard : 10 s à partir de là
    s.reactionOuverte(jetons[cible], t + 4000);
    s.reactionOuverte(jetons[cible], t + 6000); // déjà ouverte : rien ne change
    expect(tempsRestant(s, 1 - cible, t + 7000)).toEqual({ seat: cible, leftMs: REACTION_MS - 3000 });
    s.tick(t + 4000 + REACTION_MS - 1);
    expect(s.log!.actions.length).toBe(n);
    s.tick(t + 4000 + REACTION_MS);
    expect(s.log!.actions.at(-1)).toMatchObject({ seat: cible, action: { type: 'react' } });
    expect(s.G!.prompts[0]?.kind === 'react' && s.G!.prompts[0].seat === cible).toBe(false);
  });

  it("défense : fenêtre jamais signalée (ancien client), on la tient pour ouverte au bout de OUVERTURE_MAX_MS", () => {
    const { s, t } = jusquALaDefense(1);
    const n = s.log!.actions.length;
    s.tick(t);
    s.tick(t + OUVERTURE_MAX_MS + REACTION_MS - 1);
    expect(s.log!.actions.length).toBe(n);
    s.tick(t + OUVERTURE_MAX_MS + REACTION_MS);
    expect(s.log!.actions.length).toBe(n + 1);
  });

  it('défense : cible déconnectée, le décompte part de l\'apparition de l\'invite', () => {
    const { s, jetons, t, cible } = jusquALaDefense(1);
    const n = s.log!.actions.length;
    s.tick(t);
    s.disconnect(jetons[cible], t + 1);
    expect(tempsRestant(s, 1 - cible, t + 2000)).toEqual({ seat: cible, leftMs: REACTION_MS - 2000 });
    s.tick(t + REACTION_MS - 1);
    expect(s.log!.actions.length).toBe(n);
    s.tick(t + REACTION_MS);
    expect(s.log!.actions.length).toBe(n + 1);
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

  it("l'hôte ne peut pas être expulsé, ni en salon ni en partie", () => {
    const { s, jetons } = salonAvec(['A', 'B', 'C']);
    expect(() => s.kick(jetons[1], 0, T0)).toThrow(RuleError);
    s.start(jetons[0], T0);
    expect(() => s.kick(jetons[1], 0, T0)).toThrow(RuleError);
    expect(() => s.kick(jetons[2], 0, T0)).toThrow(RuleError);
    expect(s.seats[0].kind).toBe('human');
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

  it("déconnexion : l'IA joue à sa place après 1 min, le joueur reprend la main s'il revient avant 10 min", () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    const absent = s.G!.current;
    s.disconnect(jetons[absent], T0);
    s.tick(T0 + STANDIN_MS - 1000);
    expect(s.advance(T0 + STANDIN_MS - 1000)).toBe(false); // son tour attend encore
    s.tick(T0 + STANDIN_MS);
    expect(s.seats[absent].kind).toBe('human');
    const m = s.messageFor(1 - absent);
    expect(m.t === 'partie' && m.seats[absent].standIn).toBe(true);
    // il revient : c'est de nouveau à lui de jouer, l'IA ne joue plus
    s.join('B', jetons[absent], T0 + STANDIN_MS);
    const m2 = s.messageFor(absent);
    expect(m2.t === 'partie' && m2.seats[absent].standIn).toBe(false);
    expect(s.advance(T0 + STANDIN_MS)).toBe(false);
    // nouvelle coupure : l'IA joue pour lui au bout de 1 min
    const t1 = T0 + 5 * 60_000;
    s.disconnect(jetons[absent], t1);
    s.tick(t1 + STANDIN_MS);
    expect(s.advance(t1 + STANDIN_MS)).toBe(true);
    expect(s.log!.actions.at(-1)!.seat).toBe(absent);
  });

  it("déconnexion : après 10 min l'IA du relais garde définitivement le siège", () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    s.disconnect(jetons[1], T0);
    s.tick(T0 + STANDIN_MS);
    s.tick(T0 + RECONNECT_MS);
    expect(s.seats[1].kind).toBe('ai');
    expect(() => s.join('B', jetons[1], T0 + RECONNECT_MS)).toThrow(RuleError);
  });

  it('en salon, un joueur qui part libère sa place', () => {
    const { s, jetons } = salonAvec(['A', 'B', 'C']);
    s.disconnect(jetons[1], T0);
    expect(s.seats.map(x => x.name)).toEqual(['A', 'C']);
  });

  it("le gérant part : le premier humain qui reste devient gérant, même derrière des IA", () => {
    const { s, jetons } = salonAvec(['A'], 2);
    const b = s.join('B', null, T0);
    expect(b.seat).toBe(3);
    s.disconnect(jetons[0], T0);
    expect(s.seats.map(x => x.kind)).toEqual(['human', 'ai', 'ai']);
    expect(s.isHost(b.token)).toBe(true);
    s.addAi(b.token);
    s.start(b.token, T0);
    expect(s.state).toBe('playing');
  });

  it("le gérant choisit le style d'une IA ; deux IA n'ont pas le même style", () => {
    const { s, jetons } = salonAvec(['A', 'B'], 2);
    expect(s.publicSeats()[2].profile).toBe(0);
    expect(s.publicSeats()[3].profile).toBe(1);
    s.setAiProfile(jetons[0], 2, 3);
    expect(s.publicSeats()[2]).toMatchObject({ profile: 3, name: 'Opportuniste' });
    expect(() => s.setAiProfile(jetons[0], 3, 3)).toThrow(RuleError); // déjà pris
    expect(() => s.setAiProfile(jetons[1], 3, 2)).toThrow(RuleError); // pas le gérant
    expect(() => s.setAiProfile(jetons[0], 1, 2)).toThrow(RuleError); // place humaine
    expect(() => s.setAiProfile(jetons[0], 3, 99)).toThrow(RuleError);
    s.addAi(jetons[0]); // premier style libre
    expect(s.publicSeats()[4].profile).toBe(0);
    expect(s.publicSeats()[0].profile).toBeUndefined();
  });

  it("salon plein : un humain qui arrive prend la place de la dernière IA ; 5 humains, c'est plein", () => {
    const { s, jetons } = salonAvec(['A', 'B'], 3);
    expect(s.seats.map(x => x.kind)).toEqual(['human', 'human', 'ai', 'ai', 'ai']);
    const c = s.join('C', null, T0);
    expect(s.seats.map(x => x.kind)).toEqual(['human', 'human', 'ai', 'ai', 'human']);
    expect(s.seats[c.seat].name).toBe('C');
    expect(s.isHost(jetons[0])).toBe(true);
    s.join('D', null, T0);
    s.join('E', null, T0);
    expect(s.seats.every(x => x.kind === 'human')).toBe(true);
    expect(() => s.join('F', null, T0)).toThrow(RuleError);
  });

  it("salon sans humain (seulement des IA) : le prochain arrivé devient gérant", () => {
    const { s, jetons } = salonAvec(['A'], 1);
    s.disconnect(jetons[0], T0);
    expect(s.seats.map(x => x.kind)).toEqual(['ai']);
    const c = s.join('C', null, T0);
    expect(c.seat).toBe(0);
    expect(s.isHost(c.token)).toBe(true);
    s.start(c.token, T0);
    expect(s.state).toBe('playing');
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

describe('archive de la partie', () => {
  it('à la fin : durée, sièges (humain remplacé par l’IA compris), journal rejouable ; survit à la sauvegarde', () => {
    const { s, jetons } = salonAvec(['A', 'B'], 1);
    s.start(jetons[0], T0);
    expect(s.archive).toBeNull();
    s.disconnect(jetons[1], T0);
    const rnd = xorshift(9);
    let t = T0;
    let n = 0;
    while (s.state === 'playing' && n++ < 20000) {
      t += 1000;
      s.tick(t);
      if (s.advance(t)) continue;
      if (s.state !== 'playing') break;
      s.act(jetons[activeSeat(s.G!)], randomStep(s.G!, rnd).action, t);
    }
    expect(s.state).toBe('over');
    const a = Salon.restore(JSON.parse(JSON.stringify(s.snapshot()))).archive!;
    expect(a.id).toBe(`test0001-${T0}`);
    expect(a.startedAt).toBe(T0);
    expect(a.endedAt).toBe(t);
    expect(a.durationS).toBe(Math.round((t - T0) / 1000));
    expect(a.players).toBe(3);
    expect(a.humans).toBe(2);
    expect(a.seats).toEqual([
      { name: 'A', kind: 'human', endedAs: 'human' },
      { name: 'B', kind: 'human', endedAs: 'ai' },
      { name: s.seats[2].name, kind: 'ai', endedAs: 'ai' },
    ]);
    expect(replay(a.log).result).toEqual(a.log.result);
    s.backToLobby(jetons[0]);
    expect(s.archive).not.toBeNull(); // reste en attente tant que le serveur ne l'a pas écrite
    s.start(jetons[0], t);
    expect(s.startedAt).toBe(t);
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

describe('lien périmé', () => {
  /** joue la partie jusqu'au bout (coups au hasard) ; renvoie l'heure de fin */
  function finir(s: Salon, jetons: string[]) {
    const rnd = xorshift(5);
    let t = T0;
    let n = 0;
    while (s.state === 'playing' && n++ < 20000) {
      t += 1000;
      if (s.advance(t)) continue;
      s.act(jetons[activeSeat(s.G!)], randomStep(s.G!, rnd).action, t);
    }
    expect(s.state).toBe('over');
    return t;
  }

  it("partie terminée : un nouveau venu voit « lien plus valable » et ne peut pas entrer ; les joueurs, si", () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    const t = finir(s, jetons);
    expect(s.messageFor(null).t).toBe('ferme');
    expect(() => s.join('Intrus', null, t)).toThrow(RuleError);
    expect(s.messageFor(0).t).toBe('partie');
    expect(s.join('A', jetons[0], t).seat).toBe(0);
  });

  it("retour au salon après la partie : de nouveaux amis peuvent de nouveau entrer", () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    const t = finir(s, jetons);
    s.backToLobby(jetons[0]);
    expect(s.messageFor(null).t).toBe('lobby');
    expect(s.join('C', null, t).seat).toBe(2);
  });

  it('salon vide depuis 10 min : fermé pour de bon, même pour les anciens joueurs ; avant, rien ne change', () => {
    const { s, jetons } = salonAvec(['A', 'B'], 1);
    s.start(jetons[0], T0);
    s.disconnect(jetons[0], T0 + 1000);
    s.disconnect(jetons[1], T0 + 1000);
    s.tick(T0 + 1000);
    s.tick(T0 + 1000 + EMPTY_MS - 1);
    expect(s.closed).toBe(false);
    expect(s.nextExpiry()).toBe(T0 + 1000 + EMPTY_MS);
    s.tick(T0 + 1000 + EMPTY_MS);
    expect(s.closed).toBe(true);
    expect(s.G).toBeNull();
    expect(s.needsTick()).toBe(false);
    expect(s.messageFor(0).t).toBe('ferme');
    expect(() => s.join('A', jetons[0], T0 + EMPTY_MS * 2)).toThrow(RuleError);
    expect(() => s.join('Nouveau', null, T0 + EMPTY_MS * 2)).toThrow(RuleError);
  });

  it("un joueur qui revient avant 10 min garde le salon ouvert (rechargement de page)", () => {
    const { s, jetons } = salonAvec(['A']);
    s.disconnect(jetons[0], T0 + 1000);
    s.tick(T0 + 1000);
    s.join('A', null, T0 + 5000);
    s.tick(T0 + 1000 + EMPTY_MS);
    expect(s.closed).toBe(false);
    expect(s.emptySince).toBeNull();
  });

  it('partie en cours sans aucune activité des joueurs pendant 12 h : fermée, même avec quelqu\'un connecté', () => {
    const { s, jetons } = salonAvec(['A', 'B']);
    s.start(jetons[0], T0);
    s.touch(T0 + 1000);
    expect(s.nextExpiry()).toBe(T0 + 1000 + IDLE_MS);
    s.expire(T0 + 1000 + IDLE_MS - 1);
    expect(s.closed).toBe(false);
    s.expire(T0 + 1000 + IDLE_MS);
    expect(s.closed).toBe(true);
    expect(s.messageFor(0)).toMatchObject({ t: 'ferme', raison: 'expire' });
  });

  it("salon d'attente sans aucune action pendant 30 min : fermé, même avec quelqu'un dedans ; une action repousse", () => {
    const { s, jetons } = salonAvec(['A']);
    s.touch(T0 + 20 * 60_000);
    s.expire(T0 + LOBBY_IDLE_MS);
    expect(s.closed).toBe(false);
    expect(s.nextExpiry()).toBe(T0 + 20 * 60_000 + LOBBY_IDLE_MS);
    s.expire(T0 + 20 * 60_000 + LOBBY_IDLE_MS);
    expect(s.closed).toBe(true);
    expect(s.messageFor(0)).toMatchObject({ t: 'ferme', raison: 'expire' });
    void jetons;
  });

  it('fermeture sauvegardée ; une vieille sauvegarde (sans ces champs) repart de maintenant', () => {
    const { s } = salonAvec(['A']);
    s.expire(T0 + IDLE_MS);
    expect(Salon.restore(s.snapshot()).closed).toBe(true);
    const vieux = { ...s.snapshot(), closed: undefined, lastActivity: undefined, emptySince: undefined };
    const r = Salon.restore(vieux, undefined, T0 * 5);
    expect(r.closed).toBe(false);
    expect(r.lastActivity).toBe(T0 * 5);
  });
});
