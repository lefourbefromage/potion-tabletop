// Animation du Gobelin (storyboard de Vincent, 25/11), jouée dans le Duel :
// 1. la bourse de la cible ;
// 2. la carte d'attaque arrive, se retourne, flotte, puis s'efface (ou se range à gauche si la cible a un Parchemin) ;
// 3. l'attaque passe : les pièces volées vont une à une chez l'attaquant, puis « N pièces volées ! ».
// La cible se défend (Parchemin de protection) : sa carte se pose contre la bourse, un bouclier l'entoure, la main du
// gobelin arrive d'en haut à droite et rebondit dessus (« Vol bloqué ! »). Protégée par le Mimic (posé ou en coup fourré),
// pas de bouclier : la bourse se change en Mimic, qui mord la main au moment où elle arrive (Vincent, 28/11).
// Horloge, avatars, cartes d'attaque et de défense : DuelCommun.tsx.
import { type CSSProperties } from 'react';
import type { BonusKind } from '@potion/rules';
import { AV, AV_L, AV_Y, Avatars, CarteAttaque, CarteContre, CarteDefense, Yeux, titreAttente, TC, Titre, useDuelTimeline, type Contre, type DuelAnswer, type ScOutcome } from './DuelCommun';

/** Minutage propre au Gobelin (ms, depuis la décision D). */
export const TG = {
  ...TC,
  pieces: 400, piecePas: 260, pieceDuree: 800, titre: 300, finVol: 2200,
  bouclier: 600, main: 200, morph: 450, bloque: 1200, defFin: 3600,
};
/** Début du fondu de la fin, depuis la décision. */
export function finGobelin(outcome: ScOutcome, n: number) {
  if (outcome === 'hit' && n > 0) return TG.pieces + (n - 1) * TG.piecePas + TG.pieceDuree + TG.finVol;
  if (outcome === 'blocked') return TG.defFin;
  return 1500;
}

// mise en page
const BOURSE = { x: 720 - 115, y: 372, w: 230, h: 228 };
const MIMIC = { w: 270 };                                    // un peu plus grand que la bourse, posé au même sol
const SRC = { x: 720, y: BOURSE.y + 70 };                   // les pièces sortent du haut de la bourse
const DEST = { x: AV_L + AV / 2, y: AV_Y + AV / 2 };          // chez l'attaquant (son avatar)
// la carte de défense jouée se pose en petit contre le bouclier, en haut à gauche (maquette)
const POSE_DEF = { dx: 528 - 720, dy: 364 - (640 + 161), s: 0.5, r: -10 };

type Props = {
  attacker: number;
  target: number;
  /** pièces volées (0 si la cible n'avait rien) */
  n: number;
  defense: boolean;
  /** la cible a une protection permanente (Flamme éternelle, Corneille à 3 yeux) : elle se pose comme une défense */
  perm?: BonusKind;
  /** protection posée en coup fourré (V2.4) : c'est elle qui pare, à la place de la défense consommable */
  coupFourre?: BonusKind;
  outcome: ScOutcome;
  faces: boolean;
  answer?: DuelAnswer;
  targetName: string;
  /** nom de l'attaquant, sous son avatar */
  attackerName?: string;
  /** contre possible de l'attaquant (Distraction) après la défense */
  contre?: Contre;
  onDone: () => void;
  at?: number;
  decideAt?: number;
  /** démonstration : instant où la défense est posée (phase du contre) */
  defenseAt?: number;
};

export function AttaqueGobelin(p: Props) {
  const { attacker, target, n, defense, outcome, faces, answer, targetName } = p;
  const { frozen, clock, D, A, Dd, Dc, askAt, contreAt, left, contreLeft, attente, end, done, root } = useDuelTimeline({
    outcome, defense, answer, contre: p.contre, at: p.at, decideAt: p.decideAt, defenseAt: p.defenseAt, onDone: p.onDone,
    fin: d => d + finGobelin(outcome, n),
    keys: d => d == null ? [] : outcome === 'hit'
      ? [d, d + TG.pieces, d + TG.pieces + (n - 1) * TG.piecePas + TG.pieceDuree + TG.titre]
      : outcome === 'blocked' ? [d, d + TG.main, d + TG.morph, d + TG.bouclier, d + TG.bloque] : [d],
  });

  const hit = outcome === 'hit' && D != null && n > 0, blocked = outcome === 'blocked' && D != null;
  // le Mimic protège : la bourse se transforme (au lieu du bouclier)
  const mimic = blocked && (p.perm ?? p.coupFourre) === 'mimic';
  const morph = mimic && clock >= D! + TG.morph;
  const titreAt = hit ? D! + TG.pieces + (n - 1) * TG.piecePas + TG.pieceDuree + TG.titre : Infinity;
  const pieceTxt = n > 1 ? `${n} pièces volées !` : '1 pièce volée !';
  const title = hit && clock >= titreAt ? pieceTxt
    : blocked && clock >= D! + TG.bloque ? 'Vol bloqué !'
    : (outcome === 'nothing' || (outcome === 'hit' && n === 0)) && D != null ? 'Aucun effet'
    : titreAttente({ defense, outcome, faces, clock, A, contreAt, contre: p.contre, targetName, attente });

  return (
    <div ref={root} className={'sc' + (end != null && clock >= end ? ' sc-fin' : '')} data-t0={0}>
      <Avatars attacker={attacker} target={target} attackerName={p.attackerName ?? p.contre?.attackerName} targetName={targetName} />

      {/* la bourse (elle tremble pendant qu'on attend la défense) */}
      <img className={'sc-bourse' + (defense && outcome === 'pending' ? ' attente' : '') + (morph ? ' sc-bourse-morph' : '')} src="/img/duel/bourse.webp" alt=""
        style={{ left: BOURSE.x, top: BOURSE.y, width: BOURSE.w, height: BOURSE.h }} data-t0={morph ? D! + TG.morph : undefined} />

      {/* Mimic : la bourse se change en monstre, qui mord la main du gobelin */}
      {morph && (
        <img className="sc-mimic" src="/img/duel/mimic.webp" alt=""
          style={{ left: 720 - MIMIC.w / 2, top: BOURSE.y + BOURSE.h - MIMIC.w + 6, width: MIMIC.w }} data-t0={D! + TG.morph} />
      )}

      {/* les pièces volées, une à une, vers l'attaquant */}
      {hit && clock >= D! + TG.pieces && Array.from({ length: n }, (_, i) => {
        const style: CSSProperties & Record<string, string | number> = {
          left: SRC.x - 32 + (i % 2 ? 14 : -14), top: SRC.y - 28,
          animationDelay: `${i * TG.piecePas}ms`,
          '--dx': `${DEST.x - SRC.x}px`, '--dy': `${DEST.y - SRC.y}px`,
        };
        return <img key={i} className="sc-piece" src="/img/duel/piece.webp" alt="" style={style} data-t0={D! + TG.pieces} />;
      })}

      {/* défense : la main du gobelin arrive d'en haut à droite, rebondit contre le bouclier et s'efface */}
      {blocked && clock >= D! + TG.main && (
        <div className="sc-main-gob" data-t0={D! + TG.main}>
          <img src="/img/duel/main-gobelin.webp" alt="" onError={e => { e.currentTarget.style.display = 'none'; }} />
        </div>
      )}

      {/* défense : le bouclier autour de la bourse */}
      {blocked && !mimic && clock >= D! + TG.bouclier && (
        <img className="sc-bouclier" src="/img/duel/bouclier.webp" alt="" style={{ left: 720 - 280, top: BOURSE.y - 110, width: 560 }} data-t0={D! + TG.bouclier} />
      )}

      <CarteAttaque k="gobelin" clock={clock} A={A} D={D} defense={defense} blocked={blocked} eteint={false} fadeOnBlock />
      <CarteDefense k="gobelin" faces={faces} defense={defense} clock={clock} askAt={askAt} D={D} Dd={Dd} Dc={Dc} used={!!p.contre?.used} outcome={outcome} eteint={false} perm={p.perm} coupFourre={p.coupFourre}
        answer={answer} left={left} pose={POSE_DEF} />
      <CarteContre contre={p.contre} left={contreLeft} targetName={targetName} />
      <Yeux clock={clock} Dc={Dc} used={!!p.contre?.used} />
      <Titre title={title} />

      {outcome !== 'pending' && !frozen && <div className="sc-passe" onClick={done} title="Cliquer pour passer" />}
    </div>
  );
}
