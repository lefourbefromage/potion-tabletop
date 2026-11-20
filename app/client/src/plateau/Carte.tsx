// Carte du design : 150 × 210 px à l'échelle 1, réduite ou agrandie selon `w`.
// Les cartes illustrées sont des images complètes (les commandes portent déjà recette et prestige) ;
// les sorts n'ont pas encore d'illustration et sont dessinés dans un cadre parchemin.
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { BONUS_NAME, FAM_NAME, ROLE_NAME, SORT_NAME, type Card, type Command, type RoleId } from '@potion/rules';
import { Icon } from './Icon';
import { BONUS_TEXT, ROLE_TEXT, SORT_FAM, SORT_FAM_COLOR, SORT_FAM_LABEL, SORT_TEXT } from './texts';

export type CardFace =
  | Card
  | { t: 'hidden'; id?: string }
  | { t: 'cmd'; cmd: Command }
  | { t: 'role'; role: RoleId }
  | { t: 'roleBack' };

export type CardState = '' | 'sel' | 'glow' | 'target' | 'x' | 'dim';

type Props = {
  face: CardFace;
  w?: number;
  price?: number | null;
  state?: CardState;
  onClick?: (e: MouseEvent) => void;
  title?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

const IMG = '/img/cartes/';

/** Recette en toutes lettres, pour les lecteurs d'écran (l'image porte la recette en pictogrammes). */
const cmdAlt = (cmd: Command) => `Commande ${cmd.rarity} : ${(['H', 'O', 'M', 'L'] as const).filter(f => cmd.need[f]).map(f => `${cmd.need[f]} ${FAM_NAME[f]}`).join(', ')}`;

export function cardTitle(face: CardFace): string {
  switch (face.t) {
    case 'ing': return face.ghost ? `${FAM_NAME[face.f]} (Pierre)` : FAM_NAME[face.f];
    case 'bonus': return BONUS_NAME[face.k];
    case 'sort': return SORT_NAME[face.k];
    case 'cmd': return `Commande ${face.cmd.rarity}`;
    case 'role': return ROLE_NAME[face.role];
    default: return 'Carte cachée';
  }
}

export function Carte({ face, w = 150, price, state = '', onClick, title, className, style, children }: Props) {
  const k = w / 150;
  return (
    <div
      className={`carte st-${state || 'none'}${onClick ? ' clic' : ''}${className ? ' ' + className : ''}`}
      style={{ width: w, height: Math.round(w * 1.4), ...style }}
      onClick={onClick}
      title={title ?? cardTitle(face)}
    >
      <div className="carte-in" style={{ transform: `scale(${k})` }}>
        <Face face={face} />
        {price != null && (
          <span className="carte-prix"><img src="/img/piece.webp" alt="" /><b>{price}</b></span>
        )}
        {state === 'x' && <div className="carte-x"><span><Icon k="x" size={30} color="#F7F0DE" sw={3} /></span></div>}
        {state === 'sel' && <span className="carte-sel"><Icon k="check" size={18} color="#2E1F05" sw={3} /></span>}
      </div>
      {children}
    </div>
  );
}

function Face({ face }: { face: CardFace }) {
  switch (face.t) {
    case 'hidden': return <img className="carte-img" src={IMG + 'dos.webp'} alt="Carte face cachée" />;
    case 'roleBack': return <img className="carte-img" src={IMG + 'dos-role.webp'} alt="Rôle face cachée" />;
    case 'cmd': return <img className="carte-img" src={`${IMG}${face.cmd.id}.webp`} alt={cmdAlt(face.cmd)} />;
    case 'ing':
      return (
        <>
          <img className="carte-img" src={`${IMG}ing-${face.f}.webp`} alt={FAM_NAME[face.f]} />
          <span className="ruban bas">{FAM_NAME[face.f]}</span>
          {face.ghost && <span className="carte-ghost">Pierre</span>}
        </>
      );
    case 'bonus':
      return (
        <>
          <img className="carte-img" src={`${IMG}${face.k}.webp`} alt={BONUS_NAME[face.k]} />
          <span className="ruban milieu">{BONUS_NAME[face.k]}</span>
          <span className="boite">{BONUS_TEXT[face.k]}</span>
        </>
      );
    case 'role': {
      const [power, bonus] = ROLE_TEXT[face.role];
      return (
        <>
          <img className="carte-img" src={`${IMG}role-${face.role}.webp`} alt={ROLE_NAME[face.role]} />
          <span className="ruban milieu">{ROLE_NAME[face.role]}</span>
          <span className="boite">{power}<i>{bonus}</i></span>
        </>
      );
    }
    case 'sort': {
      const fam = SORT_FAM[face.k];
      const accent = SORT_FAM_COLOR[fam];
      const [txt, moon] = SORT_TEXT[face.k];
      return (
        <div className="sort-cadre">
          <div className="sort-in">
            <div className="sort-art">
              <span style={{ opacity: 0.75 }}><Icon k={fam} size={46} color={accent} sw={1.3} /></span>
              <span className="sort-pastille" style={{ borderColor: accent }}><Icon k={fam} size={13} color={accent} sw={2.2} /></span>
            </div>
            <div className="sort-texte">
              <div className="sort-nom">{SORT_NAME[face.k]}</div>
              <div className="sort-fam" style={{ color: accent }}>{SORT_FAM_LABEL[fam]}</div>
              <div className="sort-effet">{txt}</div>
              <div className="sort-lune"><Icon k="moon" size={9} color="#7A2E22" sw={2.2} /><span>{moon}</span></div>
            </div>
          </div>
        </div>
      );
    }
  }
}
