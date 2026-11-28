// Popup du début de tour : piocher (la forêt, à gauche) ou aller au marché (le village, à droite).
// Image : docs/da/plateau/carrefour (OpenArt, Nano Banana Pro). Au centre, le tableau des commandes en petit (survol = zoom).
// Les deux boutons sont toujours visibles ; survoler une moitié assombrit l'autre et met son bouton en avant.
// Cliquer n'importe où sur la moitié lance l'action.
// Côté village, deux panneaux montrent le Marché (commerçant) et le Magicien, pour juger s'ils valent le détour.
import { useState } from 'react';
import type { BoardEntry, Card, ViewPlayer } from '@potion/rules';
import { Carte } from './Carte';
import { Icon } from './Icon';

type Props = {
  board: BoardEntry[];
  players: ViewPlayer[];
  drawLabel: string;
  marketOpen: boolean;
  /** 0 or : le marché n'est pas proposé (confort de l'appli, pas une règle) */
  noGold?: boolean;
  merchant: Card[];
  magician: Card[];
  /** prix réel pour ce joueur, ou null s'il est celui imprimé sur la carte */
  priceBadge: (c: Card) => number | null;
  onDraw: () => void;
  onMarket: () => void;
  onClose: () => void;
};

const ROT = [-3, 2, -2, 3, -1];

export function Carrefour({ board, players, drawLabel, marketOpen, noGold, merchant, magician, priceBadge, onDraw, onMarket, onClose }: Props) {
  const [side, setSide] = useState<'' | 'foret' | 'village'>('');
  const canGo = marketOpen && !noGold;
  return (
    <div className={'carrefour' + (side ? ' ' + side : '')} role="dialog" aria-label="Début du tour : piocher ou aller au marché">
      <img className="carrefour-img" src="/img/carrefour.webp" alt="" />
      <button type="button" className="carrefour-moitie gauche" onMouseEnter={() => setSide('foret')} onMouseLeave={() => setSide('')} onClick={onDraw} aria-label={`Piocher : ${drawLabel}`} />
      <button type="button" className="carrefour-moitie droite" disabled={!canGo} onMouseEnter={() => canGo && setSide('village')} onMouseLeave={() => setSide('')} onClick={onMarket} aria-label="Aller au marché" />

      <div className="carrefour-commandes">
        <h3>Commandes</h3>
        <div className="carrefour-cartes">
          {board.map((e, i) => {
            const cmd = e.kind === 'cmd' ? e.cmd : e.kind === 'reserved' ? players[e.seat].cauldrons.find(c => c.cmd?.id === e.cmdId)?.cmd : undefined;
            // petite inclinaison alternée, comme les commandes du plateau (la rotation est sur le conteneur, le zoom sur la carte)
            return (
              <div key={i} className="carrefour-penche" style={{ transform: `rotate(${ROT[i % ROT.length]}deg)` }}>
                {cmd
                  ? <Carte face={{ t: 'cmd', cmd }} w={74} className="carrefour-zoom" state={e.kind === 'reserved' ? 'dim' : ''} />
                  : <div className="carrefour-place" />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="carrefour-etals" onMouseEnter={() => canGo && setSide('village')} onMouseLeave={() => setSide('')}>
        {marketOpen ? <>
          <div className="carrefour-marche">
            <h3>Marché</h3>
            <div className="carrefour-grille">
              {merchant.map(c => <Carte key={c.id} face={c} w={48} price={priceBadge(c)} className="carrefour-zoom" />)}
            </div>
          </div>
          <div className="carrefour-marche magicien">
            <h3>Magicien</h3>
            <div className="carrefour-grille">
              {magician.map(c => <Carte key={c.id} face={c} w={48} price={priceBadge(c)} className="carrefour-zoom" />)}
            </div>
          </div>
        </> : <div className="carrefour-marche"><h3>Marché</h3><p className="carrefour-ferme">Fermé à la nouvelle lune</p></div>}
      </div>

      <div className="carrefour-ctas">
        <button type="button" className={'bouton' + (side === 'foret' ? ' visible' : '')} onMouseEnter={() => setSide('foret')} onClick={onDraw}>
          Piocher <small>{drawLabel}</small>
        </button>
        <button type="button" className={'bouton' + (side === 'village' ? ' visible' : '')} disabled={!canGo} onMouseEnter={() => canGo && setSide('village')} onClick={onMarket}>
          Aller au marché <small>{!marketOpen ? 'fermé à la nouvelle lune' : noGold ? 'vous n’avez pas d’or' : 'commerçant et magicien'}</small>
        </button>
      </div>

      <button type="button" className="carrefour-fermer" onClick={onClose} title="Voir le plateau (« Piocher ou marché » le rouvre)" aria-label="Fermer et voir le plateau">
        <Icon k="x" size={16} color="#F1E8D4" sw={2.6} />
      </button>
    </div>
  );
}
