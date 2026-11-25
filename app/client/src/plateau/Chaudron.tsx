// Mon chaudron : l'image du chaudron découpée en deux (arrière = chaudron entier, avant = corps et bord avant
// sous l'ouverture). Les ingrédients sont debout DANS le chaudron (entre les deux calques), la recette est épinglée
// sur le devant, avec les bonus utilisés (Pierre philosophale qui remplace un ingrédient, Eau de lune).
// Images : app/client/public/img/chaudron/ (froid = éteint, feu = allumé), découpées par outils/decouper-chaudron.py.
//
// Lancement d'une commande (voir `Lancement`) : la commande s'efface du tableau (Plateau), s'épingle sur le chaudron,
// les ingrédients sautent de la main dans le chaudron, puis le feu s'allume (le chaudron tremble, bulles et fumée).
// Validée tout de suite (Eau de lune de l'Alchimiste, nouvelle lune) : même chose, puis le contenu s'envole.
// Potion validée plus tard (fin de décoction, Eau de lune à la fin du tour) : le contenu s'envole.
import type { CSSProperties, ReactNode } from 'react';
import type { Card, Command } from '@potion/rules';
import { Carte, type CardState } from './Carte';

/** Proportions de l'image (640 × 490) et repères de l'ouverture : x 18,4 %–80,1 %, bord avant à ~15 % de la hauteur. */
const RATIO = 490 / 640;
/** Hauteur de la zone du chaudron : les ingrédients dépassent au-dessus de l'image. */
export const CAU_BOX_H = 290;
export const cauHeight = (w: number) => Math.round(w * RATIO);

const ING_W = 84;
const CMD_W = 92;
const BONUS_W = 62;

/** Durées du lancement (ms). */
export const T_FONDU = 450;
const T_PIN_D = 330;
const T_PIN = 520;
const T_SAUT = 760;
const T_ECART = 170;
/** validée tout de suite : temps allumé, puis envol du contenu */
export const T_ALLUME = 1300;
export const T_ENVOL = 650;

export type Contenu = { cmd: Command | null; ings: Card[]; bonus: Card[] };

export type Lancement = {
  /** identifiant unique (relance les animations CSS) */
  key: number;
  cauldron: number;
  /** la commande vient d'arriver (sinon : on complète une commande en attente) */
  newCard: boolean;
  /** ingrédients qui sautent : position de départ dans la main (coin haut gauche, coordonnées du plateau) */
  from: Record<string, { x: number; y: number }>;
  /** bonus épinglés pendant ce lancement */
  newBonus: string[];
  /** validée tout de suite : le contenu vient du lancement (le chaudron est déjà vide) */
  instant?: Contenu;
  phase: 'run' | 'lit' | 'envol';
};

function debutSauts(l: Lancement) { return l.newCard ? T_PIN_D + T_PIN - 120 : 0; }
export function lancementDuree(l: Lancement) {
  const n = Object.keys(l.from).length;
  const pins = l.newCard || l.newBonus.length ? T_PIN_D + T_PIN + 150 : 0;
  return Math.max(pins, n ? debutSauts(l) + T_ECART * (n - 1) + T_SAUT + 60 : 0);
}

type Props = {
  left: number;
  top: number;
  /** largeur de l'image du chaudron */
  w: number;
  contenu: Contenu;
  lit: boolean;
  /** posée avec l'Eau de lune : pas de feu, une lueur de lune et des bulles pâles */
  lunaire?: boolean;
  cardState?: CardState;
  className?: string;
  title?: string;
  onClick?: () => void;
  launch?: Lancement | null;
  children?: ReactNode;
};

export function Chaudron({ left, top, w, contenu, lit, lunaire, cardState = '', className, title, onClick, launch, children }: Props) {
  const v = (o: Record<string, string | number>) => o as CSSProperties;
  const h = cauHeight(w);
  const imgTop = CAU_BOX_H - h - 4;
  const mouthX = w * 0.4925;
  const mouthY = imgTop + h * 0.15;
  const { cmd, ings, bonus } = contenu;
  const n = ings.length;
  // au-delà de 3 cartes, elles rétrécissent un peu et s'écartent moins (l'ouverture fait ~60 % de la largeur)
  const ingW = n >= 5 ? 68 : n === 4 ? 74 : ING_W;
  const spread = n > 1 ? Math.min(8, 18 / (n - 1)) : 0;
  const angle = n > 1 ? Math.min(13, 36 / (n - 1)) : 0;
  const run = launch?.phase === 'run';
  return (
    <div className={'mon-chaudron' + (lit ? ' allume' : '') + (lunaire ? ' lunaire' : '') + (launch?.phase === 'envol' ? ' envol' : '') + (className ? ' ' + className : '')}
      style={v({ left, top, width: w, height: CAU_BOX_H, '--t-envol': `${T_ENVOL}ms` })} onClick={onClick} title={title}>
      <div className="chaudron-bouge">
        <div className="chaudron-calque arriere" style={{ top: imgTop }}>
          <img src="/img/chaudron/froid-arriere.webp" alt="" />
          <img className="feu-calque" src="/img/chaudron/feu-arriere.webp" alt="" />
        </div>

        {/* ingrédients debout dans le chaudron, en éventail ; ceux qui arrivent sautent depuis la main
            (X linéaire sur .saut-x, Y en cloche sur .saut-y, la carte se redresse et rapetisse en tombant) */}
        {ings.map((g, k) => {
          const d = k - (n - 1) / 2;
          // éventail autour d'un pivot au fond du chaudron (.ingr-rot) : le bas des cartes reste dans l'ouverture
          const fx = mouthX - ingW / 2 + d * spread;
          const fy = mouthY - ingW * 1.07 + Math.abs(d) * 4;
          const r = d * angle;
          const from = run ? launch!.from[g.id] : undefined;
          const anim = from ? v({
            '--dx': `${from.x - left - fx}px`, '--dy': `${from.y - top - fy}px`, '--py': `${mouthY - 175 - fy}px`,
            '--r0': `${-r}deg`, '--s0': 120 / ingW, '--d': `${debutSauts(launch!) + Object.keys(launch!.from).indexOf(g.id) * T_ECART}ms`, '--t': `${T_SAUT}ms`,
          }) : undefined;
          return (
            <div key={g.id} className="ingr-dedans" style={{ left: fx, top: fy, zIndex: 2 }}>
              <div className={from ? 'saut-x' : undefined} style={anim}>
                <div className={from ? 'saut-y' : undefined} style={anim}>
                  <div className="ingr-rot" style={{ transform: `rotate(${r}deg)` }}>
                    <Carte face={g} w={ingW} className="zoom" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {(lit || lunaire) && (
          <div className="bulles" style={{ left: mouthX - 60, top: mouthY - 6 }} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map(i => <i key={i} />)}
          </div>
        )}

        <div className="chaudron-calque avant" style={{ top: imgTop }}>
          <img src="/img/chaudron/froid-avant.webp" alt="" />
          <img className="feu-calque" src="/img/chaudron/feu-avant.webp" alt="" />
        </div>

        {/* recette épinglée sur le devant, bonus épinglés à côté */}
        {cmd && (
          <div className="epingle" style={{ left: w * 0.40 - CMD_W / 2, top: imgTop + h * 0.2, transform: 'rotate(-5deg)' }}>
            <div className={run && launch!.newCard ? 'pique' : undefined} style={v({ '--d': `${T_PIN_D}ms`, '--t': `${T_PIN}ms` })}>
              <Carte face={{ t: 'cmd', cmd }} w={CMD_W} state={cardState} className="zoom" />
              <i className="punaise" />
            </div>
          </div>
        )}
        {bonus.map((b, k) => (
          <div key={b.id} className="epingle bonus" style={{ left: w * 0.62 + k * 16, top: imgTop + h * 0.1 + k * 26, transform: `rotate(${8 - k * 4}deg)` }}>
            <div className={run && launch!.newBonus.includes(b.id) ? 'pique' : undefined} style={v({ '--d': `${(launch?.newCard ? T_PIN_D : 0) + 150 + k * 120}ms`, '--t': `${T_PIN}ms` })}>
              <Carte face={b} w={BONUS_W} className="zoom" />
              <i className="punaise" />
            </div>
          </div>
        ))}

        {lit && (
          <div className="fumee" style={{ left: mouthX - 60, top: mouthY - 30 }} aria-hidden="true">
            {[0, 1, 2, 3].map(i => <i key={i} />)}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
