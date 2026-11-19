import { AI_PROFILES, BOT_NAME } from '@potion/rules';

/** Qui joue une place : un humain, l'IA aléatoire, ou l'IA v2 avec un style (index dans AI_PROFILES). */
export type SeatKind = 'human' | 'random' | `v2:${number}`;
export const seatLabel = (k: SeatKind) => (k === 'human' ? 'Humain' : k === 'random' ? BOT_NAME.random : `${BOT_NAME.v2} (${AI_PROFILES[+k.slice(3)].name})`);
const SEAT_KINDS: SeatKind[] = ['human', 'random', ...AI_PROFILES.map((_, i) => `v2:${i}` as SeatKind)];

export function SeatSelect({ value, onChange }: { value: SeatKind; onChange: (k: SeatKind) => void }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value as SeatKind)}>
      {SEAT_KINDS.map(k => <option key={k} value={k}>{seatLabel(k)}</option>)}
    </select>
  );
}

