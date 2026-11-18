import { FAM_NAME, FAMS, cardName, cmdValue, type Card, type Command, type Config } from '@potion/rules';

const SHORT = { H: 'Herbe', O: 'Occulte', M: 'Minéral', L: 'Légendaire' } as const;

export function recipe(cmd: Command): string {
  return FAMS.filter(f => cmd.need[f] > 0).map(f => `${cmd.need[f]} ${SHORT[f]}`).join(' + ');
}
export function cmdLabel(C: Config, cmd: Command): string {
  return `${cmd.rarity} · ${recipe(cmd)} · ${cmdValue(C, cmd)} pts`;
}
export const FAM_LETTER = { H: 'H', O: 'O', M: 'M', L: 'L' } as const;

export function cardLabel(c: Card | { t: 'hidden' }): string {
  if (c.t === 'hidden') return '🂠';
  if (c.t === 'ing' && c.ghost) return `${FAM_NAME[c.f]} (Pierre)`;
  return cardName(c);
}
export function cardClass(c: Card | { t: 'hidden' }): string {
  if (c.t === 'hidden') return 'card hidden';
  if (c.t === 'ing') return `card ing fam-${c.f}`;
  return `card ${c.t}`;
}
