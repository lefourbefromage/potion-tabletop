// Carte du design : 150 × 210 px à l'échelle 1, réduite ou agrandie selon `w`.
// Toutes les cartes sont les images finies de docs/da/<série>/rendu/ (version FR, copiées par outils/cartes-appli.py),
// texte et prix d'achat compris. La pastille de prix ne s'affiche que si le prix réel diffère du prix imprimé.
import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BONUS_NAME, FAM_NAME, ROLE_NAME, SORT_NAME, type BonusKind, type Card, type Command, type RoleId } from '@potion/rules';
import { Icon } from './Icon';
import { BONUS_TEXT, ROLE_TEXT, SORT_TEXT } from './texts';

export type CardFace =
  | Card
  | { t: 'hidden'; id?: string }
  | { t: 'cmd'; cmd: Command }
  | { t: 'role'; role: RoleId }
  | { t: 'roleBack' };

export type CardState = '' | 'sel' | 'glow' | 'compat' | 'target' | 'x' | 'dim';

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
  /** teinte posée sur l'illustration, sous les pastilles (ingrédient transmuté : couleur de sa nouvelle famille) */
  teinte?: string;
};

const IMG = '/img/cartes/';
/** image d'une carte Objet (copiée par outils/cartes-appli.py ; le Mimic attend son illustration) */
export const carteObjet = (k: BonusKind) => `${IMG}${k}.webp`;

/** Recette en toutes lettres, pour les lecteurs d'écran (l'image porte la recette en pictogrammes). */
const cmdAlt = (cmd: Command) => `Commande ${cmd.rarity} : ${(['H', 'O', 'M', 'L'] as const).filter(f => cmd.need[f]).map(f => `${cmd.need[f]} ${FAM_NAME[f]}`).join(', ')}`;

export function cardTitle(face: CardFace): string {
  switch (face.t) {
    case 'ing': return FAM_NAME[face.f];
    case 'bonus': return BONUS_NAME[face.k];
    case 'sort': return SORT_NAME[face.k];
    case 'cmd': return `Commande ${face.cmd.rarity}`;
    case 'role': return ROLE_NAME[face.role];
    default: return 'Carte cachée';
  }
}

/** Image de la face visible (null pour une carte face cachée). */
function faceSrc(face: CardFace): string | null {
  switch (face.t) {
    case 'cmd': return `${IMG}${face.cmd.id}.webp`;
    case 'ing': return `${IMG}ing-${face.f}.webp`;
    case 'bonus': return `${IMG}${face.k}.webp`;
    case 'role': return `${IMG}role-${face.role}.webp`;
    case 'sort': return `${IMG}sort-${face.k}.webp`;
    default: return null;
  }
}

/** Position de l'aperçu : à côté de la carte (à droite si la place le permet), à hauteur de la carte sans sortir de l'écran.
 *  Largeur 340 px d'écran, moins si la fenêtre est basse. */
function apercuPos(r: DOMRect): CSSProperties {
  const m = 14;
  const APERCU_W = Math.min(340, Math.round((window.innerHeight - 2 * m) / 1.4));
  const APERCU_H = Math.round(APERCU_W * 1.4);
  const left = r.right + m + APERCU_W <= window.innerWidth ? r.right + m : Math.max(m, r.left - m - APERCU_W);
  const top = Math.min(Math.max(m, r.top + r.height / 2 - APERCU_H / 2), window.innerHeight - APERCU_H - m);
  return { left, top, width: APERCU_W, height: APERCU_H };
}

export function Carte({ face, w = 150, price, state = '', onClick, title, className, style, children, teinte }: Props) {
  const k = w / 150;
  const ref = useRef<HTMLDivElement>(null);
  const [apercu, setApercu] = useState<CSSProperties | null>(null);
  const src = faceSrc(face);
  // loupe sur la partie basse (texte) des cartes affichées en petit
  const loupe = src && w < 200;
  const montrer = () => { if (ref.current) setApercu(apercuPos(ref.current.getBoundingClientRect())); };
  // Au doigt (pas de survol) : appui long sur la carte = aperçu en grand tant que le doigt reste posé ;
  // le toucher qui suit n'est alors pas compté comme un clic.
  const appui = useRef<{ x: number; y: number; minuteur: number; ouvert: boolean } | null>(null);
  const ignorerClic = useRef(false);
  const finAppui = () => {
    const a = appui.current;
    if (!a) return;
    clearTimeout(a.minuteur);
    appui.current = null;
    if (a.ouvert) {
      setApercu(null);
      ignorerClic.current = true;
      window.setTimeout(() => { ignorerClic.current = false; }, 400);
    }
  };
  const touch = src ? {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      finAppui();
      const a = { x: e.clientX, y: e.clientY, ouvert: false, minuteur: 0 };
      a.minuteur = window.setTimeout(() => { a.ouvert = true; montrer(); }, 350);
      appui.current = a;
    },
    onPointerMove: (e: PointerEvent) => {
      const a = appui.current;
      if (a && !a.ouvert && Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) finAppui();
    },
    onPointerUp: finAppui,
    onPointerCancel: finAppui,
    onClickCapture: (e: MouseEvent) => { if (ignorerClic.current) { ignorerClic.current = false; e.stopPropagation(); e.preventDefault(); } },
  } : {};
  return (
    <div
      ref={ref}
      className={`carte st-${state || 'none'}${onClick ? ' clic' : ''}${className ? ' ' + className : ''}`}
      style={{ width: w, height: Math.round(w * 1.4), borderRadius: 9 * k, ...style }}
      onClick={onClick}
      {...touch}
      title={title ?? cardTitle(face)}
    >
      <div className="carte-in" style={{ transform: `scale(${k})` }}>
        <Face face={face} />
        {teinte && <span className="carte-teinte" style={{ background: teinte }} />}
        {price != null && (
          <span className="carte-prix"><img src="/img/piece.webp" alt="" /><b>{price}</b></span>
        )}
        {state === 'x' && <div className="carte-x"><span><Icon k="x" size={30} color="#F7F0DE" sw={3} /></span></div>}
        {state === 'sel' && <span className="carte-sel"><Icon k="check" size={18} color="#2E1F05" sw={3} /></span>}
      </div>
      {loupe && (
        <span className="carte-loupe" onMouseEnter={montrer} onMouseMove={montrer} onMouseLeave={() => setApercu(null)}>
          <span className="carte-loupe-ic"><Icon k="loupe" size={14} color="#2E1F05" sw={2.4} /></span>
        </span>
      )}
      {src && apercu && createPortal(<img className="carte-apercu" src={src} alt="" style={apercu} />, document.body)}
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
        </>
      );
    case 'bonus': return <img className="carte-img" src={carteObjet(face.k)} alt={`${BONUS_NAME[face.k]} : ${BONUS_TEXT[face.k]}`} />;
    case 'role': {
      const [power, bonus] = ROLE_TEXT[face.role];
      return <img className="carte-img" src={`${IMG}role-${face.role}.webp`} alt={`${ROLE_NAME[face.role]} : ${power} ${bonus}`} />;
    }
    case 'sort': {
      return <img className="carte-img" src={`${IMG}sort-${face.k}.webp`} alt={`${SORT_NAME[face.k]} : ${SORT_TEXT[face.k]}`} />;
    }
  }
}
