// Simulation de parties entre IA et collecte des statistiques (sert au tableau de bord).
import { defaultConfig } from './data';
import { activeSeat, createGame } from './engine';
import { AI_PROFILES } from './ai/v2';
import { createBot } from './ai/bots';
import type { Config, GameState, Rarity, RoleId } from './types';

export type PlayerRecord = {
  seat: number;
  /** position dans l'ordre du tour (0 = premier joueur) */
  order: number;
  roles: RoleId[];
  profile: string;
  score: number;
  prestige: number;
  bonus: number;
  gold: number;
  done: number;
  rarities: Record<Rarity, number>;
  win: boolean;
  attacksMade: number;
  attacksTaken: number;
  /** or du joueur à la fin de chaque phase (8 valeurs) */
  goldByPhase: number[];
  /** prestige du joueur à la fin de chaque phase */
  prestigeByPhase: number[];
};
export type GameRecord = {
  n: number;
  seed: number;
  rulesVersion: string;
  players: PlayerRecord[];
  /** commandes visibles au tableau, en moyenne au début des tours */
  boardVisible: number;
  attacks: number;
  attacksBlocked: number;
  reflected: number;
  surchauffesPending: number;
  validationsByPhase: number[];
  actions: number;
};

export type SimOptions = { n: number; seed: number; config?: Config; profiles?: number[] };

const RARS: Rarity[] = ['Simple', 'Rare', 'Épique', 'Légendaire'];

export function simulateGame({ n, seed, config = defaultConfig(), profiles }: SimOptions): GameRecord {
  const prof = profiles ?? Array.from({ length: n }, (_, i) => (seed + i) % AI_PROFILES.length);
  const bots = prof.map((pi, i) => createBot('v2', (seed * 7919 + i * 104729) >>> 0, AI_PROFILES[pi]));
  let G: GameState = createGame(Array.from({ length: n }, (_, i) => ({ name: `J${i + 1}` })), seed, config);
  const rec = {
    attacksMade: Array(n).fill(0), attacksTaken: Array(n).fill(0),
    goldByPhase: Array.from({ length: n }, () => [] as number[]), prestigeByPhase: Array.from({ length: n }, () => [] as number[]),
    attacks: 0, blocked: 0, reflected: 0, pending: 0, validations: Array(config.phases).fill(0), boardSum: 0, boardN: 0, actions: 0,
  };
  let seen = 0, phase = G.phase, turn = -1;
  const snap = (g: GameState) => g.players.forEach((p, i) => { rec.goldByPhase[i].push(p.gold); rec.prestigeByPhase[i].push(p.prestige); });
  const harvest = (g: GameState) => {
    for (let k = seen; k < g.events.length; k++) {
      const e = g.events[k];
      if (e.type === 'attack') { const d = e.data as { attacker: number; target: number }; rec.attacks++; rec.attacksMade[d.attacker]++; rec.attacksTaken[d.target]++; }
      else if (e.type === 'blocked' && e.text.startsWith('L\'attaque')) rec.blocked++;
      else if (e.type === 'reflect') rec.reflected++;
      else if (e.type === 'validate') rec.validations[e.phase - 1]++;
      else if (e.type === 'effect' && e.text.startsWith('Surchauffe')) rec.pending++;
    }
    seen = g.events.length;
  };
  let guard = 0;
  while (G.step !== 'over') {
    if (G.turnNo !== turn) { turn = G.turnNo; rec.boardSum += G.board.filter(e => e.kind === 'cmd').length; rec.boardN++; }
    G = bots[activeSeat(G)].step(G).state;
    rec.actions++;
    harvest(G);
    if (G.phase !== phase) { snap(G); phase = G.phase; }
    // le journal d'événements grossit à chaque coup et coûte cher à copier : on ne garde que les attaques (lues par l'IA)
    if (G.events.length > 60) { G = { ...G, events: G.events.filter(e => e.type === 'attack') }; seen = G.events.length; }
    if (++guard > 6000) throw new Error('Partie sans fin');
  }
  snap(G);
  const res = G.result!;
  return {
    n, seed, rulesVersion: G.rulesVersion,
    players: G.players.map((p, i) => {
      const r = res[i];
      const rarities = Object.fromEntries(RARS.map(x => [x, p.done.filter(c => c.rarity === x).length])) as Record<Rarity, number>;
      return {
        seat: i, order: (i - G.first + n) % n, roles: p.roles, profile: AI_PROFILES[prof[i]].name,
        score: r.score, prestige: r.prestige, bonus: r.bonus, gold: p.gold, done: p.done.length, rarities, win: r.win,
        attacksMade: rec.attacksMade[i], attacksTaken: rec.attacksTaken[i],
        goldByPhase: rec.goldByPhase[i].slice(0, config.phases), prestigeByPhase: rec.prestigeByPhase[i].slice(0, config.phases),
      };
    }),
    boardVisible: rec.boardN ? rec.boardSum / rec.boardN : 0,
    attacks: rec.attacks, attacksBlocked: rec.blocked, reflected: rec.reflected, surchauffesPending: rec.pending,
    validationsByPhase: rec.validations, actions: rec.actions,
  };
}
