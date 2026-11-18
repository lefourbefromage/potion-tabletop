// Bots : une interface commune pour l'IA aléatoire et l'IA v2.
import { RuleError, activeSeat, applyAction } from '../engine';
import { randomStep } from '../random-player';
import type { Action, GameState } from '../types';
import { AI_PROFILES, createAiV2, xorshift, type AiProfile } from './v2';

export type BotKind = 'random' | 'v2';
export const BOT_NAME: Record<BotKind, string> = { random: 'IA aléatoire', v2: 'IA v2' };

export type BotStep = { seat: number; action: Action; state: GameState; fallback: boolean };
export type Bot = { kind: BotKind; profile?: AiProfile; step(G: GameState): BotStep; fallbacks: number; rejections: number; rejected: string[] };

export function createBot(kind: BotKind, seed: number, profile: AiProfile = AI_PROFILES[0]): Bot {
  const r = xorshift(seed);
  if (kind === 'random') {
    return { kind, fallbacks: 0, rejections: 0, rejected: [], step(G) { const s = randomStep(G, r); return { ...s, fallback: false }; } };
  }
  const ai = createAiV2(profile, seed);
  const bot: Bot = {
    kind, profile, fallbacks: 0, rejections: 0, rejected: [],
    step(G) {
      const seat = activeSeat(G);
      // l'IA propose ; si le moteur refuse (cas imprévu), elle écarte ce coup et repropose, puis on joue au hasard en dernier recours
      for (let t = 0; t < 6; t++) {
        const action = ai.decide(G, seat);
        try { return { seat, action, state: applyAction(G, seat, action), fallback: false }; } catch (e) {
          if (!(e instanceof RuleError)) throw e;
          ai.rejected(action); bot.rejections++; if (bot.rejected.length < 20) bot.rejected.push(`${action.type}: ${e.message}`);
        }
      }
      bot.fallbacks++;
      const s = randomStep(G, r);
      return { ...s, fallback: true };
    },
  };
  return bot;
}
