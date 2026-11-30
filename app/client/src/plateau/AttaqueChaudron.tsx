// Animations des attaques sur un chaudron (storyboards de Vincent, 25/11), jouées dans le Duel :
// Surchauffe (défense : Souffle glacé) et Souffle glacé (défense : Allume-feu). Déroulé de la Surchauffe :
// 1. les deux avatars et les épées ; dessous, la potion en préparation avec ses ingrédients dans le chaudron ;
// 2. la carte d'attaque arrive par dessous face cachée, se retourne, flotte, puis
//    – sans défense possible : s'efface ;
//    – si la cible a sa défense : se range à gauche, le chaudron brûle déjà, et la cible a 10 s pour cliquer ;
// L'attaque passe :
// 3. le chaudron prend feu (grosse flamme, fumée) ;
// 4. un ingrédient au hasard sort un peu du chaudron, noircit et brûle ;
// 5. le feu s'arrête, les ingrédients restants vont un par un sous le profil de la cible en se retournant.
// La cible se défend :
// 3'. sa carte va à droite et le souffle glacé éteint le feu (« Attaque contrée ! ») ;
// 4'. le feu revient à la normale, les deux cartes s'éteignent (« Aucun effet »).
// Souffle glacé : même déroulé, mais le chaudron gèle (« Décoction retardée d'un tour ! ») ; si la cible se défend avec
// l'Allume-feu, un jet de feu fait fondre la glace.
// Puis tout s'efface. Horloge, avatars, cartes d'attaque et de défense : DuelCommun.tsx.
import { type CSSProperties } from 'react';
import { FAM_NAME, type BonusKind, type Card, type Command } from '@potion/rules';
import { Carte, type CardFace } from './Carte';
import { AV, AV_R, AV_Y, Avatars, CarteAttaque, CarteContre, CarteDefense, Yeux, titreAttente, HIDDEN, TC, Titre, useDuelTimeline, type Contre, type DuelAnswer, type ScOutcome } from './DuelCommun';

export type { ScOutcome } from './DuelCommun';
export type AttaqueChaudronKind = 'surchauffe' | 'souffle';

/** Minutage propre aux chaudrons (ms, depuis la décision D). */
export const T = {
  ...TC,
  // l'attaque passe
  feu: 300, brule: 1300, finFeu: 3000, vol: 3200, volPas: 450, volDuree: 750,
  gelTitre: 1100, gelFin: 3400,   // Souffle glacé : le chaudron gèle, puis le titre
  // la cible se défend
  defFeu: 500, givre: 700, defFinFeu: 1800, contree: 1900, aucun: 3200, defFin: 4700,
};

/** Début du fondu de la fin, depuis la décision. */
export function finApres(outcome: ScOutcome, nBack: number, k: AttaqueChaudronKind = 'surchauffe') {
  if (outcome === 'hit' && k === 'souffle') return T.gelFin;
  if (outcome === 'hit') return T.vol + Math.max(0, nBack - 1) * T.volPas + T.volDuree + 300;
  if (outcome === 'blocked') return T.defFin;
  return 1500;
}

// mise en page
const CAU = { x: 520, y: 300, w: 400, h: 331 };          // chaudron (images de 720 × 596)
const CW = 100, CH = Math.round(CW * 1.4);                // ingrédients dans le chaudron
const MOUTH_X = CAU.x + CAU.w * 0.4875;                   // centre de l'ouverture (21,7 %–75,8 % de l'image)
const SPREAD = 38, TILT = 6;                              // éventail serré : les cartes restent dans l'ouverture
const CARD_BOTTOM = CAU.y + 128;                          // bas des cartes (caché par le devant du chaudron)
const DEST = { x: AV_R + AV / 2, y: AV_Y + AV + 40 };      // sous le profil de la cible

type Props = {
  k: AttaqueChaudronKind;
  attacker: number;
  target: number;
  cmd?: Command;
  /** ingrédients brûlés (publics) */
  burnt: Card[];
  /** ingrédients restants : faces connues de la cible seulement, sinon dos */
  back: (Card | null)[];
  /** vu par la cible : elle voit ses ingrédients ; l'attaquant voit des dos, et l'ingrédient brûlé se retourne en sortant */
  faces: boolean;
  /** la cible a de quoi se défendre */
  defense: boolean;
  /** la cible a une protection permanente (Flamme éternelle, Corneille à 3 yeux) : elle se pose comme une défense */
  perm?: BonusKind;
  /** protection posée en coup fourré (V2.4) : c'est elle qui pare, à la place de la défense consommable */
  coupFourre?: BonusKind;
  outcome: ScOutcome;
  /** la cible, c'est moi et je dois répondre : ma carte de défense */
  answer?: DuelAnswer;
  /** nom de la cible, pour « … peut se défendre » vu de l'attaquant */
  targetName: string;
  /** nom de l'attaquant, sous son avatar */
  attackerName?: string;
  /** contre possible de l'attaquant (Distraction) après la défense */
  contre?: Contre;
  onDone: () => void;
  /** page de démonstration : fige l'animation à cet instant (ms), avec la décision à `decideAt` */
  at?: number;
  decideAt?: number;
  /** démonstration : instant où la défense est posée (phase du contre) */
  defenseAt?: number;
};

export function AttaqueChaudron(p: Props) {
  const { k, attacker, target, cmd, burnt, back, faces, defense, outcome, answer, targetName } = p;
  const gel = k === 'souffle';
  const { frozen, clock, D, A, Dd, Dc, askAt, contreAt, left, contreLeft, attente, end, done, root } = useDuelTimeline({
    outcome, defense, answer, contre: p.contre, at: p.at, decideAt: p.decideAt, defenseAt: p.defenseAt, onDone: p.onDone,
    fin: d => d + finApres(outcome, back.length, k),
    keys: d => d == null ? [] : (outcome === 'hit' ? (gel ? [0, T.feu, T.gelTitre] : [0, T.feu, T.brule, T.finFeu, T.vol])
      : outcome === 'blocked' ? [0, T.defFeu, T.givre, T.defFinFeu, T.contree, T.aucun] : [0]).map(x => d + x),
  });

  // phases
  const hit = outcome === 'hit' && D != null, blocked = outcome === 'blocked' && D != null;
  const burnHit = hit && !gel;                                    // Surchauffe qui passe : brûlure et ingrédients repris
  // l'élément de l'attaque (feu ou glace) : s'il y a une défense possible, dès que la carte d'attaque se range à gauche
  // (le chaudron brûle ou gèle pendant l'attente) ; sinon au début de l'effet. Il s'arrête à la fin du feu (Surchauffe
  // passée), quand la défense l'éteint ou le fait fondre, et reste jusqu'au bout pour le gel qui passe.
  const feuStart = defense ? A : D != null ? D + T.feu : Infinity;
  const elemOff = hit ? (gel ? Infinity : D! + T.finFeu) : blocked ? D! + T.defFinFeu : D != null ? D : Infinity;
  const elemOn = clock >= feuStart && clock < elemOff;
  const feuOn = elemOn && !gel, gelOn = elemOn && gel;
  const eteint = blocked && clock >= D! + T.aucun;               // les deux cartes s'éteignent
  // ingrédients perdus, annoncés dès qu'ils brûlent
  const perdus = burnt.map(c => (c.t === 'ing' ? FAM_NAME[c.f] : '')).filter(Boolean);
  const perduTxt = perdus.length > 1 ? 'Cartes perdues' : 'Carte perdue';
  const title = burnHit && clock >= D! + T.brule ? perduTxt
    : hit && gel && clock >= D! + T.gelTitre ? 'Décoction retardée d’un tour !'
    : blocked && clock >= D! + T.aucun ? 'Aucun effet'
    : blocked && clock >= D! + T.contree ? 'Attaque contrée !'
    : outcome === 'nothing' && D != null ? 'Aucun effet'
    : titreAttente({ defense, outcome, faces, clock, A, contreAt, contre: p.contre, targetName, attente });

  // ingrédients dans le chaudron : ceux qui brûlent au milieu de l'éventail
  type Slot = { face: CardFace; burnt: boolean };
  const slots: Slot[] = back.map(c => ({ face: c ?? HIDDEN, burnt: false }));
  slots.splice(Math.floor(slots.length / 2), 0, ...burnt.map(c => ({ face: c as CardFace, burnt: true })));
  const n = slots.length;
  const spread = Math.min(SPREAD, 80 / Math.max(1, n - 1));
  let vol = 0;

  return (
    <div ref={root} className={'sc' + (end != null && clock >= end ? ' sc-fin' : '')} data-t0={0}>
      <Avatars attacker={attacker} target={target} attackerName={p.attackerName ?? p.contre?.attackerName} targetName={targetName} />

      {/* chaudron : arrière, ingrédients, avant (calme, en feu ou gelé) */}
      <div className={'sc-chaudron' + (feuOn ? ' sc-en-feu' : '') + (gelOn ? ' sc-en-gel' : '')} style={{ left: CAU.x, top: CAU.y, width: CAU.w, height: CAU.h }}>
        <img className="sc-calque sc-calme" src="/img/duel/chaudron-arriere.webp" alt="" />
        <img className="sc-calque sc-feu sc-vacille" src="/img/duel/feu-arriere.webp" alt="" data-t0={feuStart} />
        <img className="sc-calque sc-gele" src="/img/duel/gele-arriere.webp" alt="" data-t0={feuStart} />
      </div>

      {slots.map((s, i) => {
        const d = i - (n - 1) / 2;
        const left = MOUTH_X - CW / 2 + d * spread;
        const top = CARD_BOTTOM - CH + Math.abs(d) * 6;
        const style: CSSProperties & Record<string, string | number> = { left, top, width: CW, height: CH, zIndex: s.burnt ? 3 : 2, '--r': `${d * TILT}deg` };
        let cls = 'sc-carte', start = 0;
        if (burnHit && s.burnt && clock >= D! + T.brule) { cls += ' sc-brule'; start = D! + T.brule; style['--t'] = '0ms'; }
        if (burnHit && !s.burnt) {
          const j = vol++;
          if (clock >= D! + T.vol) {
            cls += ' sc-vole'; start = D! + T.vol;
            style['--t'] = `${j * T.volPas}ms`;
            style['--dx'] = `${DEST.x - (left + CW / 2)}px`;
            style['--dy'] = `${DEST.y - (top + CH / 2)}px`;
          }
        }
        const hidden = s.face.t === 'hidden' || (s.burnt && !faces);
        return (
          <div key={i} className={cls} style={style} data-t0={start}>
            <div className="sc-brulure">
              <div className={'sc-flip' + (hidden ? ' dos' : '') + (s.burnt && hidden ? ' sc-montre' : '') + (!s.burnt && !hidden ? ' sc-cache' : '')}>
                <div className="sc-face"><Carte face={s.face} w={CW} /></div>
                <div className="sc-face sc-verso"><Carte face={HIDDEN} w={CW} /></div>
              </div>
            </div>
          </div>
        );
      })}

      <div className={'sc-chaudron sc-devant' + (feuOn ? ' sc-en-feu' : '') + (gelOn ? ' sc-en-gel' : '')} style={{ left: CAU.x, top: CAU.y, width: CAU.w, height: CAU.h }}>
        <img className="sc-calque sc-calme" src="/img/duel/chaudron-avant.webp" alt="" />
        <img className="sc-calque sc-feu sc-vacille" src="/img/duel/feu-avant.webp" alt="" data-t0={feuStart} />
        <img className="sc-calque sc-gele" src="/img/duel/gele-avant.webp" alt="" data-t0={feuStart} />
        {cmd && <div className="sc-commande"><Carte face={{ t: 'cmd', cmd }} w={84} /></div>}
      </div>

      {/* fumée au-dessus de l'ouverture */}
      {feuOn && (
        <div className="sc-fumee" style={{ left: 720, top: CAU.y + 70 }} data-t0={feuStart}>
          {[-70, 40, -20, 80, -90, 10, 60, -45].map((x, i) => (
            <span key={i} style={{ left: x, animationDelay: `${150 + i * 160}ms`, width: 70 + (i % 3) * 22, height: 70 + (i % 3) * 22 }} />
          ))}
        </div>
      )}

      {/* défense, depuis la carte de droite : le souffle glacé éteint le feu (Surchauffe), le jet de feu fait fondre la glace (Souffle glacé) */}
      {blocked && clock >= D! + T.givre && <img className={'sc-givre' + (gel ? ' sc-jet-feu' : '')} src={gel ? '/img/duel/jet-feu.webp' : '/img/duel/souffle.webp'} alt="" data-t0={D! + T.givre} />}

      <CarteAttaque k={k} clock={clock} A={A} D={D} defense={defense} blocked={blocked} eteint={eteint} />
      <CarteDefense k={k} faces={faces} defense={defense} clock={clock} askAt={askAt} D={D} Dd={Dd} Dc={Dc} used={!!p.contre?.used} outcome={outcome} eteint={eteint} answer={answer} left={left} perm={p.perm} coupFourre={p.coupFourre} />
      <CarteContre contre={p.contre} left={contreLeft} targetName={targetName} />
      <Yeux clock={clock} Dc={Dc} used={!!p.contre?.used} />
      <Titre title={title} sub={title === perduTxt ? perdus.join(' et ') : undefined} />

      {/* passer l'animation (sauf pendant qu'on doit répondre) */}
      {outcome !== 'pending' && !frozen && <div className="sc-passe" onClick={done} title="Cliquer pour passer" />}
    </div>
  );
}
