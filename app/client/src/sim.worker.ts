// Tâche de fond : simule des parties entre IA v2 sans bloquer l'interface.
import { defaultConfig, simulateGame, type GameRecord } from '@potion/rules';

export type SimJob = { n: number; seed: number };
export type SimRequest = { jobs: SimJob[]; reservePlaces: boolean };
export type SimMessage = { type: 'records'; records: GameRecord[] } | { type: 'done' } | { type: 'error'; message: string };

self.onmessage = (e: MessageEvent<SimRequest>) => {
  const C = defaultConfig();
  C.reservePlaces = e.data.reservePlaces;
  let batch: GameRecord[] = [];
  try {
    for (const job of e.data.jobs) {
      batch.push(simulateGame({ ...job, config: C }));
      if (batch.length >= 10) { postMessage({ type: 'records', records: batch } satisfies SimMessage); batch = []; }
    }
    postMessage({ type: 'records', records: batch } satisfies SimMessage);
    postMessage({ type: 'done' } satisfies SimMessage);
  } catch (err) {
    postMessage({ type: 'error', message: (err as Error).message } satisfies SimMessage);
  }
};
