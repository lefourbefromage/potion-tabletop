// Fiole des potions validées, avec au survol la liste des commandes validées (infobulle au-dessus) :
// nom à gauche, couleur selon la rareté, points à droite, et tout en bas le total de prestige.
// Pour un adversaire dont les points sont masqués : les commandes sans leurs points ni le total.
import { useState, type ReactNode } from 'react';
import { COMMANDE_NOMS, cmdValue, type Command, type Config } from '@potion/rules';

export const RARETE_COULEUR: Record<string, string> = { Simple: '#D9D2BF', Rare: '#5FC3E8', 'Épique': '#B67BE8', 'Légendaire': '#F2C14E' };
const nomCommande = (cmd: Command) => COMMANDE_NOMS[+cmd.id.slice(1) - 1] ?? cmd.id;

export function FioleCommandes({ done, prestige, config, points, className, children, dessous, aligne }: {
  done: Command[];
  /** prestige total (commandes, Génie, grimoire…) */
  prestige: number;
  config: Config;
  /** montrer les points (les siens, ou ceux des adversaires si on les affiche) */
  points: boolean;
  className: string;
  children: ReactNode;
  /** infobulle sous la fiole (adversaires, en haut de l'écran) au lieu d'au-dessus */
  dessous?: boolean;
  /** joueur au bord de l'écran : l'infobulle part de la fiole vers l'intérieur (gauche → s'étend à droite) */
  aligne?: 'gauche' | 'droite';
}) {
  const [open, setOpen] = useState(false);
  const somme = done.reduce((s, c) => s + cmdValue(config, c), 0);
  return (
    // title vide : l'infobulle native du portrait (« nom · IA ») ne s'affiche pas par-dessus
    <span className={className} title="" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      {children}
      {open && (
        <span className={'fiole-infobulle' + (dessous ? ' dessous' : '') + (aligne ? ' ' + aligne : '')} role="tooltip">
          <span className="fiole-titre">Commandes validées</span>
          {done.length === 0 && <span className="fiole-vide">Aucune pour l'instant</span>}
          {done.map(c => (
            <span key={c.id} className="fiole-ligne">
              <span className="fiole-nom" style={{ color: RARETE_COULEUR[c.rarity] }}><i style={{ background: RARETE_COULEUR[c.rarity] }} />{nomCommande(c)}</span>
              {points && <span className="fiole-pts">{cmdValue(config, c)}</span>}
            </span>
          ))}
          {points && prestige !== somme && <span className="fiole-ligne autre"><span className="fiole-nom">Autres (Génie, rôles…)</span><span className="fiole-pts">{prestige - somme}</span></span>}
          {points && <span className="fiole-total"><span>Total</span><span>{prestige} pts</span></span>}
        </span>
      )}
    </span>
  );
}
