// Vue d'un joueur : ce qu'il a le droit de voir. Le serveur n'enverra que ça au client.
// Public : or, commandes validées, chaudrons (nombre de cartes face cachée), défenses permanentes, nombre de cartes en main.
// Caché : mains et coffres des autres, rôles des autres (jusqu'à la fin), contenu des pioches, état du hasard.
import type { Card, GameEvent, GameState, Prompt, RoleId } from './types';

export type HiddenCard = { id: string; t: 'hidden' };
export type ViewCauldron = {
  state: 'empty' | 'decoct' | 'pending';
  cmd: GameState['players'][number]['cauldrons'][number]['cmd'];
  slots: (Card | HiddenCard)[];
  delay: number;
  usedThisTurn: boolean;
  emptiedThisTurn: boolean;
  /** V2.3.2 : posée avec l'Eau de lune, validée à la fin du tour (public : la carte est posée à côté) */
  eau?: boolean;
};
export type ViewPlayer = {
  seat: number;
  name: string;
  gold: number;
  handCount: number;
  hand: Card[] | null;
  chestCount: number;
  chest: Card[] | null;
  bookCount: number;
  book: Card[] | null;
  cauldrons: ViewCauldron[];
  perms: GameState['players'][number]['perms'];
  done: GameState['players'][number]['done'];
  prestige: number;
  roles: RoleId[] | null;
};
/** Invite d'un autre joueur : on sait seulement qui doit répondre (le type d'invite trahirait un rôle secret ou une défense en main). */
export type ViewPrompt = Prompt | { kind: 'hidden'; seat: number; hidden: true };

export type GameView = Omit<GameState, 'players' | 'items' | 'sorts' | 'cmdDeck' | 'rng' | 'seed' | 'events' | 'prompts'> & {
  viewer: number | null;
  seed: number | null;
  itemsCount: number;
  sortsCount: number;
  cmdDeckCount: number;
  players: ViewPlayer[];
  prompts: ViewPrompt[];
  events: GameEvent[];
};

const canSee = (e: GameEvent, viewer: number | null) => viewer == null || e.vis === 'all' || e.vis.includes(viewer);

/** viewer = null : vue complète (spectateur omniscient, analyse). */
export function viewFor(G: GameState, viewer: number | null): GameView {
  const over = G.step === 'over';
  const me = (seat: number) => viewer == null || viewer === seat;
  const { players, items, sorts, cmdDeck, rng, seed, events, prompts, ...rest } = G;
  const view = structuredClone(rest);
  // alchiReuseLeft vaut 1 au tour d'un Alchimiste : seul le joueur actif peut le voir
  if (!me(G.current)) view.alchiReuseLeft = 0;
  return {
    ...view,
    viewer,
    seed: over || viewer == null ? seed : null,
    itemsCount: items.length,
    sortsCount: sorts.length,
    cmdDeckCount: cmdDeck.length,
    players: players.map(p => ({
      seat: p.seat, name: p.name, gold: p.gold, prestige: p.prestige,
      handCount: p.hand.length, hand: me(p.seat) ? structuredClone(p.hand) : null,
      chestCount: p.chest.length, chest: me(p.seat) ? structuredClone(p.chest) : null,
      bookCount: p.book.length, book: me(p.seat) ? structuredClone(p.book) : null,
      cauldrons: p.cauldrons.map(c => ({
        state: c.state, cmd: structuredClone(c.cmd), delay: c.delay, usedThisTurn: c.usedThisTurn, emptiedThisTurn: c.emptiedThisTurn, eau: c.eau,
        slots: me(p.seat) ? structuredClone(c.slots) : c.slots.map(s => ({ id: s.id, t: 'hidden' as const })),
      })),
      perms: structuredClone(p.perms),
      done: structuredClone(p.done),
      roles: me(p.seat) || over ? [...p.roles] : null,
    })),
    prompts: prompts.map(pr => (me(pr.seat) ? structuredClone(pr) : { kind: 'hidden' as const, seat: pr.seat, hidden: true as const })),
    events: events.filter(e => canSee(e, viewer)),
  };
}
