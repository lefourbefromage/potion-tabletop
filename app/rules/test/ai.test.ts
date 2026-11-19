import { describe, expect, it } from 'vitest';
import { AI_PROFILES, activeSeat, createBot, createGame, type Bot, type GameState } from '../src';

function play(G: GameState, bots: Bot[]) {
  let guard = 0;
  while (G.step !== 'over') { G = bots[activeSeat(G)].step(G).state; if (++guard > 5000) throw new Error('Partie sans fin'); }
  return G;
}

describe('IA v2', () => {
  for (const n of [2, 3, 4, 5]) {
    it(`${n} joueurs : 15 parties complètes, aucun coup refusé par le moteur`, () => {
      for (let s = 1; s <= 15; s++) {
        const bots = Array.from({ length: n }, (_, i) => createBot('v2', s * 10 + i, AI_PROFILES[(s + i) % 5]));
        const G = play(createGame(Array.from({ length: n }, (_, i) => ({ name: `J${i}` })), s * 7 + n), bots);
        expect(G.result!.filter(r => r.win)).toHaveLength(1);
        for (const b of bots) { expect(b.rejected).toEqual([]); expect(b.fallbacks).toBe(0); }
      }
    }, 60000);
  }

  it('bat largement les IA aléatoires', () => {
    let wins = 0;
    const N = 40;
    for (let s = 1; s <= N; s++) {
      const bots = [createBot('v2', s, AI_PROFILES[s % 5]), createBot('random', s + 1), createBot('random', s + 2)];
      if (play(createGame([{ name: 'v2' }, { name: 'a' }, { name: 'b' }], s), bots).result![0].win) wins++;
    }
    expect(wins / N).toBeGreaterThan(0.6);
  }, 60000);
});
