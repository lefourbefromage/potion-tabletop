// Animation de l'Invisibilité (storyboard de Vincent, 25/11), jouée dans le Duel :
// 1. l'éventail de la main de la cible, face cachée ;
// 2. la carte d'attaque arrive, se retourne, flotte, puis s'efface (ou se range à gauche si la cible a une Détection) ;
// L'attaque passe :
// 3. le voleur (fantôme) apparaît et bouge un peu ; tirage au sort : les cartes se soulèvent de gauche à droite,
//    de moins en moins vite (roue de loterie), et s'arrêtent sur une carte ; le voleur la rejoint et la retourne ;
// 4. la carte va sous l'avatar de l'attaquant (« Carte volée ! »).
// La cible se défend (Détection des invisibles) :
// – pendant l'attente, le voleur flotte lentement au-dessus de la main ;
// – un rayon lumineux clignote puis éclaire le voleur, qui devient visible et fuit par le haut (« Aucun effet »).
// Horloge, avatars, cartes d'attaque et de défense : DuelCommun.tsx.
import { type CSSProperties } from 'react';
import { cardName, type BonusKind, type Card } from '@potion/rules';
import { Carte, type CardFace } from './Carte';
import { AV, AV_L, AV_Y, Avatars, CarteAttaque, CarteContre, CarteDefense, Yeux, titreAttente, HIDDEN, TC, Titre, useDuelTimeline, type Contre, type DuelAnswer, type ScOutcome } from './DuelCommun';

/** Minutage propre au vol (ms, depuis la décision D, sauf mention). */
export const TV = {
  ...TC,
  apparait: 0,       // le voleur apparaît (depuis D ; depuis A si défense possible)
  tirage: 900,       // début du tirage (400 si le voleur est déjà là)
  pas0: 70, pasK: 1.12, // tirage : premier écart entre deux cartes, puis × pasK à chaque carte
  rejoint: 300, retourne: 900, part: 1700, volDuree: 750, titre: 2300, finVol: 3800,
  // la cible se défend
  rayon: 600, eclaire: 1300, visible: 1400, fuit: 1900, aucun: 2700, defFin: 4300,
};

// mise en page : l'éventail de la main de la cible
const CW = 150, CH = 210, FAN_TOP = 410;
const DEST = { x: AV_L + AV / 2, y: AV_Y + AV + 40 };   // sous le profil de l'attaquant
const GHOST_W = 190, GHOST_H = Math.round(190 * 1.4);

/** Tirage : instants et carte soulevée, jusqu'à l'arrêt sur `stop` (au moins deux tours de roue). */
function roue(start: number, n: number, stop: number, skip: number[], tours: number) {
  const order: number[] = [];
  for (let t = 0; t < tours; t++) for (let i = 0; i < n; i++) if (!skip.includes(i)) order.push(i);
  for (let i = 0; i <= stop; i++) if (!skip.includes(i)) order.push(i);
  const steps: { t: number; i: number }[] = [];
  let t = start, gap = TV.pas0;
  for (const i of order) { steps.push({ t, i }); t += gap; gap *= TV.pasK; }
  return { steps, end: steps[steps.length - 1].t };
}

type Props = {
  attacker: number;
  target: number;
  /** nombre de cartes en main de la cible avant le vol */
  handCount: number;
  /** cartes volées : faces pour le voleur et la cible ; null = inconnues (dos) ; longueur = nombre volé */
  stolen: (Card | null)[];
  /** graine pour choisir les cartes tirées (affichage seulement : le moteur a déjà tiré) */
  seed: number;
  defense: boolean;
  /** la cible a une protection permanente (Flamme éternelle, Corneille à 3 yeux) : elle se pose comme une défense */
  perm?: BonusKind;
  /** protection posée en coup fourré (V2.4) : c'est elle qui pare, à la place de la défense consommable */
  coupFourre?: BonusKind;
  outcome: ScOutcome;
  /** vu par la cible (sa carte de défense en bas) */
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

/** Plan du vol (depuis D) : tirages successifs, un par carte volée. */
function planVol(D: number, n: number, nVol: number, seed: number, ghostThere: boolean) {
  const vols: { idx: number; steps: { t: number; i: number }[]; stop: number }[] = [];
  const pris: number[] = [];
  let start = D + (ghostThere ? 400 : TV.tirage);
  for (let v = 0; v < Math.min(nVol, n); v++) {
    const libres = Array.from({ length: n }, (_, i) => i).filter(i => !pris.includes(i));
    const idx = libres[(seed * 7 + v * 3) % libres.length];
    const r = roue(start, n, idx, pris, v === 0 ? 2 : 1);
    vols.push({ idx, steps: r.steps, stop: r.end });
    pris.push(idx);
    start = r.end + TV.part;               // le tirage suivant commence quand la carte part
  }
  const last = vols[vols.length - 1];
  return { vols, fin: last ? last.stop + TV.finVol : D + 1500 };
}

export function AttaqueVol(p: Props) {
  const { attacker, target, handCount, stolen, seed, defense, outcome, faces, answer, targetName } = p;
  const n = Math.max(1, Math.min(10, handCount));
  const planFor = (d: number) => planVol(d, n, outcome === 'hit' ? stolen.length : 0, seed, defense);
  const { frozen, clock, D, A, Dd, Dc, askAt, contreAt, left, contreLeft, attente, end, done, root } = useDuelTimeline({
    outcome, defense, answer, contre: p.contre, at: p.at, decideAt: p.decideAt, defenseAt: p.defenseAt, onDone: p.onDone,
    fin: d => outcome === 'hit' && stolen.length ? planFor(d).fin : outcome === 'blocked' ? d + TV.defFin : d + 1500,
    keys: d => {
      if (d == null) return defense ? [A] : [];
      if (outcome === 'blocked') return [0, TV.rayon, TV.eclaire, TV.visible, TV.fuit, TV.aucun].map(x => d + x);
      const keys = [d, d + TV.apparait];
      for (const v of planFor(d).vols) keys.push(...v.steps.map(s => s.t), v.stop + TV.rejoint, v.stop + TV.retourne, v.stop + TV.part, v.stop + TV.titre);
      return keys;
    },
  });

  const hit = outcome === 'hit' && D != null, blocked = outcome === 'blocked' && D != null;
  const plan = hit ? planFor(D!) : null;
  const eteint = blocked && clock >= D! + TV.aucun;

  // éventail
  const step = n > 1 ? Math.min(100, 620 / (n - 1)) : 0;
  const pos = (i: number) => {
    const d = i - (n - 1) / 2;
    return { x: 720 + d * step, top: FAN_TOP + d * d * 5, r: d * 5 };
  };

  // tirage en cours : la carte soulevée, et l'état de chaque carte volée
  let lifted = -1;
  let current: { idx: number; stop: number } | null = null;
  if (plan) for (const v of plan.vols) {
    for (const s of v.steps) if (clock >= s.t) { lifted = s.i; current = { idx: v.idx, stop: v.stop }; }
  }
  const volState = (i: number) => {
    const k = plan?.vols.findIndex(v => v.idx === i) ?? -1;
    if (k < 0 || !plan) return null;
    const v = plan.vols[k];
    return { k, stop: v.stop, flipped: clock >= v.stop + TV.retourne, gone: clock >= v.stop + TV.part };
  };

  // le voleur : où il est, s'il est visible
  const ghostFrom = defense ? A : D != null ? D + TV.apparait : Infinity;
  const showGhost = clock >= ghostFrom && !(D != null && outcome === 'nothing');
  let gx = 720 - GHOST_W / 2 - 40, gy = FAN_TOP - GHOST_H + 120;  // derrière la main, un peu à gauche
  if (current && clock >= current.stop + TV.rejoint) {
    const c = pos(current.idx);
    gx = c.x + CW / 2 - 50; gy = c.top - GHOST_H + 150;            // penché sur la carte tirée, juste à sa droite
  } else if (lifted >= 0) gx += 30;                                   // il bouge un peu pendant le tirage
  const ghostGone = plan ? clock >= plan.vols[plan.vols.length - 1].stop + TV.titre : false;
  const revealed = blocked && clock >= D! + TV.visible;
  const flee = blocked && clock >= D! + TV.fuit;

  // titre
  const noms = stolen.map(c => (c ? cardName(c) : '')).filter(Boolean);
  const voleTxt = stolen.length > 1 ? 'Cartes volées !' : 'Carte volée !';
  const firstTitle = plan?.vols[0] ? plan.vols[0].stop + TV.titre : Infinity;
  const title = hit && clock >= firstTitle ? voleTxt
    : blocked && clock >= D! + TV.aucun ? 'Aucun effet'
    : outcome === 'nothing' && D != null ? 'Aucun effet'
    : titreAttente({ defense, outcome, faces, clock, A, contreAt, contre: p.contre, targetName, attente });

  return (
    <div ref={root} className={'sc' + (end != null && clock >= end ? ' sc-fin' : '')} data-t0={0}>
      <Avatars attacker={attacker} target={target} attackerName={p.attackerName ?? p.contre?.attackerName} targetName={targetName} />

      {/* défense : le rayon de lumière (derrière les avatars et la main) */}
      {blocked && clock >= D! + TV.rayon && (
        <div className={'sc-rayon' + (clock >= D! + TV.eclaire ? ' fixe' : '')} data-t0={D! + TV.rayon} />
      )}

      {/* la main de la cible, face cachée */}
      {Array.from({ length: n }, (_, i) => {
        const c = pos(i);
        const v = volState(i);
        const up = lifted === i || (v && clock >= v.stop) ? -46 : 0;   // la carte tirée reste soulevée jusqu'à son départ
        const style: CSSProperties & Record<string, string | number> = {
          left: c.x - CW / 2, top: c.top, width: CW, height: CH, zIndex: v && clock >= v.stop ? 6 : 3,
          transform: `translateY(${up}px) rotate(${c.r}deg)`,
        };
        let cls = 'sc-main-carte';
        if (v?.gone) {
          cls += ' sc-vol-part';
          style['--dx'] = `${DEST.x - c.x}px`;
          style['--dy'] = `${DEST.y - (c.top + CH / 2)}px`;
          style['--r'] = `${c.r}deg`;
        }
        const face: CardFace = (v && stolen[v.k]) || HIDDEN;
        return (
          <div key={i} className={cls} style={style} data-t0={v?.gone ? v.stop + TV.part : 0}>
            <div className="sc-carte-3d">
              <div className={'sc-flip dos' + (v?.flipped && face.t !== 'hidden' ? ' sc-montre' : '')} data-t0={v ? v.stop + TV.retourne : 0}>
                <div className="sc-face"><Carte face={face} w={CW} /></div>
                <div className="sc-face sc-verso"><Carte face={HIDDEN} w={CW} /></div>
              </div>
            </div>
          </div>
        );
      })}

      {/* le voleur */}
      {showGhost && (
        <div className={'sc-voleur' + (ghostGone ? ' parti' : '') + (flee ? ' sc-fuit' : '')}
          style={{ left: gx, top: gy, width: GHOST_W, height: GHOST_H }} data-t0={flee ? D! + TV.fuit : ghostFrom}>
          <div className="sc-voleur-flotte">
            <img className={'sc-voleur-img' + (revealed ? ' cache' : '')} src="/img/duel/voleur-cache.webp" alt="" />
            <img className={'sc-voleur-img' + (revealed ? '' : ' cache')} src="/img/duel/voleur-visible.webp" alt="" />
          </div>
        </div>
      )}

      <CarteAttaque k="invisibilite" clock={clock} A={A} D={D} defense={defense} blocked={blocked} eteint={eteint} />
      <CarteDefense k="invisibilite" faces={faces} defense={defense} clock={clock} askAt={askAt} D={D} Dd={Dd} Dc={Dc} used={!!p.contre?.used} outcome={outcome} eteint={eteint} answer={answer} left={left} perm={p.perm} coupFourre={p.coupFourre} />
      <CarteContre contre={p.contre} left={contreLeft} targetName={targetName} />
      <Yeux clock={clock} Dc={Dc} used={!!p.contre?.used} />
      <Titre title={title} sub={title === voleTxt && noms.length ? noms.join(' et ') : undefined} />

      {outcome !== 'pending' && !frozen && <div className="sc-passe" onClick={done} title="Cliquer pour passer" />}
    </div>
  );
}
