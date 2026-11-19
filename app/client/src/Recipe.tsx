import { FAMS, FAM_NAME, cmdValue, type Command, type Config } from '@potion/rules';
import { recipe } from './format';

/** Recette en pastilles de couleur : une pastille par ingrédient (vert Herbe, violet Occulte, gris Minéral, or Légendaire). */
export function Recipe({ cmd }: { cmd: Command }) {
  return (
    <span className="recipe" title={recipe(cmd)}>
      {FAMS.flatMap(f => Array.from({ length: cmd.need[f] }, (_, i) => (
        <span key={f + i} className={`dot dot-${f}`} title={FAM_NAME[f]}>{f}</span>
      )))}
    </span>
  );
}

export function CmdCard({ C, cmd }: { C: Config; cmd: Command }) {
  return (
    <span className="cmd">
      <span className={`rarity rarity-${cmd.rarity === 'Épique' ? 'E' : cmd.rarity[0]}`}>{cmd.rarity}</span>
      <Recipe cmd={cmd} />
      <b>{cmdValue(C, cmd)} pts</b>
    </span>
  );
}
