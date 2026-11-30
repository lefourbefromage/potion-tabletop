// Éléments communs aux animations d'attaque (AttaqueChaudron, AttaqueVol) : horloge, avatars, carte d'attaque,
// carte de défense (10 s pour cliquer), titre. Coordonnées de la scène 1440 × 900, classes sc-* (attaque-chaudron.css).
//
// Minutage : tout se compte depuis l'ouverture. La décision (défense ou non) arrive à un moment qu'on ne connaît pas
// d'avance : ce qui suit se compte depuis elle (D). Chaque élément animé porte data-t0 = l'instant où il apparaît,
// ce qui permet à la page de démonstration de figer n'importe quel instant (prop `at`).
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DEF_FOR, type AttackKind, type BonusCard, type BonusKind, type Card, type SortCard, type SortKind } from '@potion/rules';
import { Carte, type CardFace } from './Carte';
import { avatarSrc } from './texts';
import './attaque-chaudron.css';

export type ScOutcome = 'pending' | 'hit' | 'blocked' | 'nothing';

/** En ligne : le temps de réponse (défense ou contre) que tient le serveur. leftMs : temps restant à la réception du message
 *  (performance.now() = recu), null tant que la fenêtre ne s'est pas ouverte chez le joueur. onOuverte : signale au serveur
 *  que ma fenêtre vient de s'ouvrir (son décompte part de là). Sans fournisseur (partie locale, démo), l'écran compte seul. */
export type ReactionServeur = { leftMs: number | null; recu: number; onOuverte: () => void };
export const ReactionCtx = createContext<ReactionServeur | null>(null);
export type DuelAnswer = { card: Card; onAnswer: (card?: string) => void };

/** Minutage commun (ms). */
export const TC = {
  carte: 900,        // la carte d'attaque arrive
  flotte: 3400,      // fin du flottement : elle s'efface ou se range à gauche (A)
  attenteMin: 700,   // avec défense possible : délai minimal avant la suite
  delai: 10000,      // temps laissé à la cible pour se défendre
  sortie: 500,       // fondu de la fin
  contreMin: 700,    // contre possible : délai minimal entre la défense posée et la décision
  yeux: 2400,        // Distraction : l'écran d'yeux, avant la suite de l'attaque
  brulure: 1600,     // Distraction : la carte de défense brûle (depuis la décision), au-dessus des yeux qui s'effacent
};
/** Instant de la décision au plus tôt. */
export const minDecision = (defense: boolean) => TC.flotte + (defense ? TC.attenteMin : 0);

// avatars
export const AV = 158, AV_Y = 82, AV_GAP = 36;
export const AV_L = 720 - AV_GAP / 2 - AV, AV_R = 720 + AV_GAP / 2;

export const HIDDEN: CardFace = { t: 'hidden' };
export const sortFace = (k: SortKind): CardFace => ({ t: 'sort', k, id: 'sc-' + k } as SortCard);
/** V2.4 : les protections permanentes sont des objets */
export const objetFace = (k: BonusKind): CardFace => ({ t: 'bonus', k, id: 'sc-' + k } as BonusCard);

/**
 * Le contre (Distraction) : après une défense jouée, l'attaquant a 10 s pour la contrer. La carte de défense se pose
 * (sans son animation) ; contrée, l'écran se remplit d'yeux, la défense brûle et l'attaque continue comme si elle
 * n'avait pas été défendue ; sinon l'animation de la défense se joue.
 */
export type Contre = {
  /** l'attaquant a eu (ou a) à choisir de contrer */
  possible: boolean;
  /** la défense a été jouée */
  played: boolean;
  /** Distraction jouée */
  used: boolean;
  /** l'attaquant, c'est moi et je dois répondre : ma Distraction */
  answer?: DuelAnswer;
  attackerName: string;
};

/**
 * Horloge d'une animation : instant courant, décision D, comptes à rebours (défense, contre), fin.
 * `keys(D)` : instants où il faut redessiner (en plus des instants communs) ; `fin(D)` : début du fondu de la fin.
 * Avec un contre possible : Dd = la défense est posée, Dc = le contre est décidé, D = début de la suite
 * (après les yeux si Distraction est jouée).
 */
export function useDuelTimeline(o: {
  outcome: ScOutcome; defense: boolean; answer?: DuelAnswer; contre?: Contre;
  at?: number; decideAt?: number; defenseAt?: number;
  keys: (D: number | null) => number[]; fin: (D: number) => number; onDone: () => void;
}) {
  const { outcome, defense, answer, contre, at } = o;
  const frozen = at != null;
  const t0 = useRef(performance.now());
  const [, setTick] = useState(0);
  const now = () => performance.now() - t0.current;
  const clock = frozen ? at : now();
  const contrePhase = !!(contre?.possible && contre.played);

  // la défense posée (phase du contre)
  const [posee, setPosee] = useState<number | null>(null);
  const firstPose = () => Math.max(minDecision(true), now());
  useEffect(() => {
    if (frozen || !contrePhase || posee != null) return;
    setPosee(firstPose());
  }, [contrePhase, frozen]);
  const Dd = !contrePhase ? null : frozen ? (o.defenseAt ?? minDecision(true)) : posee;

  // la décision finale
  const [decided, setDecided] = useState<number | null>(null);
  useEffect(() => {
    if (frozen || outcome === 'pending' || decided != null) return;
    const min = contrePhase ? (posee ?? firstPose()) + TC.contreMin : minDecision(defense);
    setDecided(Math.max(min, now()));
  }, [outcome, frozen]);
  const Dc = frozen ? (outcome === 'pending' ? null : o.decideAt ?? minDecision(defense)) : decided;
  const used = !!contre?.used;
  const D = Dc == null ? null : Dc + (used ? TC.yeux : 0);
  const A = TC.flotte;
  const end = D != null ? o.fin(D) : null;

  const fini = useRef(false);
  const done = () => { if (!fini.current) { fini.current = true; o.onDone(); } };
  useEffect(() => {
    if (frozen) return;
    const keys = [TC.carte, A, A + 300, A + TC.attenteMin, ...o.keys(D)];
    if (Dd != null) keys.push(Dd, Dd + 600);
    if (Dc != null) keys.push(Dc, Dc + TC.brulure);
    if (end != null) keys.push(end);
    const ts = keys.filter(k => k > now()).map(k => setTimeout(() => setTick(x => x + 1), k - now() + 5));
    if (end != null) ts.push(setTimeout(done, Math.max(0, end + TC.sortie - now())));
    return () => ts.forEach(clearTimeout);
  }, [frozen, D, Dd]);

  // comptes à rebours : la défense (pour la cible), le contre (pour l'attaquant). En ligne, le temps vient du serveur
  // (srvLeft) ; tant qu'il n'est pas arrivé, l'écran compte depuis l'ouverture de la fenêtre.
  const srv = useContext(ReactionCtx);
  const srvLeft = !frozen && srv && srv.leftMs != null && outcome === 'pending'
    ? Math.max(0, Math.ceil((srv.leftMs - (performance.now() - srv.recu)) / 1000)) : null;
  const askAt = A + 300;
  const decompte = (from: number) => srvLeft ?? Math.max(0, Math.ceil((TC.delai - (clock - from)) / 1000));
  const left = answer && outcome === 'pending' && clock >= askAt ? decompte(askAt) : null;
  const contreAt = Dd != null ? Dd + 600 : Infinity;
  const contreLeft = contre?.answer && outcome === 'pending' && clock >= contreAt ? decompte(contreAt) : null;
  /** pour ceux qui attendent la réponse d'un autre : le temps qui lui reste (en ligne seulement) */
  const attente = !answer && !contre?.answer ? srvLeft : null;
  const ticking = !frozen && outcome === 'pending' && (!!answer || !!contre?.answer || srvLeft != null);
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setTick(x => x + 1), 250);
    return () => clearInterval(id);
  }, [ticking]);
  // ma fenêtre s'ouvre : le serveur lance son décompte
  useEffect(() => { if (!frozen && left != null) srv?.onOuverte(); }, [left != null, !!srv]);
  useEffect(() => { if (!frozen && contreLeft != null) srv?.onOuverte(); }, [contreLeft != null, !!srv]);
  // temps écoulé sans réponse : on passe. En ligne, c'est le serveur qui tranche à sa limite.
  useEffect(() => {
    if (!frozen && !srv && answer && outcome === 'pending' && left === 0) answer.onAnswer(undefined);
  }, [left === 0]);
  useEffect(() => {
    if (!frozen && !srv && contre?.answer && outcome === 'pending' && contreLeft === 0) contre.answer.onAnswer(undefined);
  }, [contreLeft === 0]);

  // page de démonstration : place toutes les animations à l'instant voulu
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!frozen || !root.current) return;
    requestAnimationFrame(() => root.current?.getAnimations({ subtree: true }).forEach(a => {
      if (!(a instanceof CSSAnimation) || !a.animationName.startsWith('sc-')) return;
      const el = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
      const start = +(el?.closest('[data-t0]')?.getAttribute('data-t0') ?? 0);
      a.pause(); a.currentTime = Math.max(0, at - start);
    }));
  });

  return { frozen, clock, D, A, Dd, Dc, askAt, contreAt, left, contreLeft, attente, end, done, root };
}

/** Texte d'attente pour ceux qui ne répondent pas : « … peut se défendre », « … peut contrer » ; en ligne, avec le temps qui reste (attente). */
export function titreAttente(o: {
  defense: boolean; outcome: ScOutcome; faces: boolean; clock: number; A: number; contreAt: number; contre?: Contre; targetName: string; attente?: number | null;
}) {
  if (o.outcome !== 'pending') return '';
  const t = o.attente != null ? ` (${o.attente}s)` : '';
  if (o.contre?.possible && o.contre.played) return !o.contre.answer && o.clock >= o.contreAt ? `${o.contre.attackerName} peut contrer…${t}` : '';
  return o.defense && !o.faces && o.clock >= o.A + TC.attenteMin ? `${o.targetName} peut se défendre…${t}` : '';
}

/** Les deux avatars (nom de chaque joueur dessous) et les épées. */
export function Avatars({ attacker, target, attackerName, targetName }: { attacker: number; target: number; attackerName?: string; targetName?: string }) {
  return (
    <>
      <div className="sc-avatar" style={{ left: AV_L, top: AV_Y, width: AV, height: AV }}><img src={avatarSrc(attacker)} alt="" /></div>
      <div className="sc-avatar" style={{ left: AV_R, top: AV_Y, width: AV, height: AV }}><img src={avatarSrc(target)} alt="" /></div>
      {attackerName && <div className="sc-nom" style={{ left: AV_L + AV / 2, top: AV_Y + AV - 16 }}>{attackerName}</div>}
      {targetName && <div className="sc-nom" style={{ left: AV_R + AV / 2, top: AV_Y + AV - 16 }}>{targetName}</div>}
      <img className="sc-epees" src="/img/duel/epees.webp" alt="" style={{ left: 720 - 66, top: AV_Y + 34, width: 132 }} />
    </>
  );
}

/** La carte d'attaque : arrive face cachée, se retourne, flotte, puis s'efface ou se range à gauche (défense possible). */
export function CarteAttaque({ k, clock, A, D, defense, blocked, eteint, fadeOnBlock }: {
  k: AttackKind; clock: number; A: number; D: number | null; defense: boolean; blocked: boolean; eteint: boolean;
  /** attaque bloquée : la carte s'efface aussi (Gobelin), au lieu de rester à gauche */
  fadeOnBlock?: boolean;
}) {
  const atLeft = defense && clock >= A;
  const fade = D != null && (!blocked || !!fadeOnBlock) && clock >= (defense ? D : A);
  return (
    <div className={'sc-sortie' + (fade ? ' sc-efface' : '') + (eteint ? ' sc-eteint' : '')} data-t0={fade ? (defense ? D! : A) : 0}>
      <div className={'sc-gauche-box' + (atLeft ? ' sc-gauche' : '')} data-t0={A}>
        <div className="sc-attaque" style={{ ['--t' as string]: `${TC.carte}ms` }} data-t0={0}>
          <div className="sc-flotte">
            <div className="sc-flip dos sc-retourne">
              <div className="sc-face"><Carte face={sortFace(k)} w={270} /></div>
              <div className="sc-face sc-verso"><Carte face={HIDDEN} w={270} /></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * La carte de défense : en bas pour la cible dès l'attente (10 s pour cliquer). Jouée, elle se pose (à droite par défaut) :
 * au moment de la décision, ou dès qu'elle est jouée si l'attaquant peut contrer (Dd). Contrée par Distraction, elle brûle.
 * Défense non jouée : elle redescend. Protection permanente (Flamme éternelle, Corneille à 3 yeux) : elle arrive et se pose
 * comme une défense jouée, sans rien à cliquer.
 */
export function CarteDefense({ k, faces: vuCible, defense, clock, askAt, D, Dd, Dc, outcome, used, eteint, answer, left, pose, perm, coupFourre }: {
  k: AttackKind; faces: boolean; defense: boolean; clock: number; askAt: number; D: number | null; Dd: number | null; Dc: number | null;
  outcome: ScOutcome; used: boolean; eteint: boolean; answer?: DuelAnswer; left: number | null;
  /** protection permanente de la cible, à la place de la défense de sa main */
  perm?: BonusKind;
  /** protection posée en coup fourré (V2.4) : la carte montrée, au lieu de la défense consommable */
  coupFourre?: BonusKind;
  /** où la carte va quand elle est jouée (décalage depuis sa place en bas, échelle, rotation) ; par défaut, à droite */
  pose?: { dx: number; dy: number; s: number; r: number };
}) {
  const faces = vuCible && !perm;
  const blocked = outcome === 'blocked' && D != null, hit = outcome === 'hit' && D != null;
  const poseAt = Dd ?? (blocked ? D : null);
  const posed = poseAt != null && clock >= poseAt;
  const burnAt = used && Dc != null ? Dc + TC.brulure : null;
  const show = defense && (faces ? clock >= askAt : posed);
  if (!show) return null;
  const drop = faces && hit && !used;
  return (
    <div className={'sc-def' + (faces ? ' sc-def-bas' : ' sc-def-arrive') + (posed ? ' sc-def-droite' : '') + (drop ? ' sc-def-tombe' : '') + (eteint ? ' sc-eteint' : '') + (burnAt != null && clock >= burnAt ? ' sc-def-dessus' : '')}
      data-t0={posed ? poseAt! : drop ? D! : askAt}
      style={pose ? { ['--def-dx' as string]: `${pose.dx}px`, ['--def-dy' as string]: `${pose.dy}px`, ['--def-s' as string]: pose.s, ['--def-r' as string]: `${pose.r}deg` } : undefined}>
      <div className={'sc-def-carte' + (left != null ? ' sc-def-clic' : '') + (burnAt != null && clock >= burnAt ? ' sc-def-brule' : '')}
        data-t0={burnAt ?? 0} onClick={left != null ? () => answer!.onAnswer(answer!.card.id) : undefined}>
        <Carte face={perm ? objetFace(perm) : coupFourre ? objetFace(coupFourre) : answer?.card ?? sortFace(DEF_FOR[k])} w={230} />
      </div>
      {left != null && (
        <>
          <button type="button" className="sc-ruban" onClick={() => answer!.onAnswer(answer!.card.id)}>Se défendre ({left}s)</button>
          <button type="button" className="sc-passer" onClick={() => answer!.onAnswer(undefined)}>Ne pas se défendre</button>
        </>
      )}
    </div>
  );
}

/**
 * Le contre, côté attaquant : sa Distraction montrée en entier (à gauche du ruban), avec ce qu'elle fait, 10 s pour cliquer.
 * Retour de partie (27/11) : sans la carte lisible, on ne comprenait pas pourquoi on pouvait répondre à la défense.
 */
export function CarteContre({ contre, left, targetName }: { contre?: Contre; left: number | null; targetName?: string }) {
  if (!contre?.answer || left == null) return null;
  const a = contre.answer;
  return (
    <div className="sc-def sc-def-bas sc-contre" data-t0={0}>
      <div className="sc-contre-texte">{targetName ? `${targetName} se défend.` : 'Votre attaque est défendue.'} Votre Distraction peut l'annuler :</div>
      <div className="sc-def-carte sc-def-clic sc-contre-carte" onClick={() => a.onAnswer(a.card.id)}><Carte face={a.card} w={230} /></div>
      <button type="button" className="sc-ruban" onClick={() => a.onAnswer(a.card.id)}>Contrer ({left}s)</button>
      <button type="button" className="sc-passer" onClick={() => a.onAnswer(undefined)}>Ne pas contrer</button>
    </div>
  );
}

// yeux de Distraction : x, y, largeur
const YEUX = [[40, 70, 120], [210, 40, 90], [420, 120, 70], [600, 50, 110], [860, 60, 80], [1040, 110, 120], [1250, 40, 100], [1330, 230, 80],
  [70, 300, 90], [250, 420, 70], [120, 560, 130], [330, 690, 90], [520, 610, 70], [940, 640, 90], [1120, 560, 120], [1290, 470, 90],
  [1210, 720, 110], [860, 760, 80], [600, 770, 100], [60, 770, 80], [470, 300, 60], [1000, 300, 60], [380, 520, 50], [1080, 440, 55],
  [760, 170, 60], [700, 690, 55]];

/** Distraction jouée : l'écran se remplit d'yeux, la carte Distraction au centre. */
export function Yeux({ clock, Dc, used }: { clock: number; Dc: number | null; used: boolean }) {
  if (!used || Dc == null || clock < Dc || clock >= Dc + TC.yeux) return null;
  return (
    <div className="sc-yeux" data-t0={Dc}>
      {YEUX.map((e, i) => {
        const ix = 38 + (i * 7) % 26;
        return (
          <span key={i} className="sc-oeil" style={{ left: e[0], top: e[1], width: e[2], height: Math.round(e[2] * 0.6), animationDelay: (0.04 * i).toFixed(2) + 's' }}>
            <svg className="sc-cligne" viewBox="0 0 100 60" width="100%" height="100%" aria-hidden="true" style={{ animationDelay: (0.5 + (i % 5) * 0.23).toFixed(2) + 's' }}>
              <path d="M4 30 Q50 -14 96 30 Q50 74 4 30 Z" fill="#F1E8D4" stroke="#0E1626" strokeWidth="5" />
              <circle cx={ix} cy="30" r="15" fill="#7B4BA6" stroke="#0E1626" strokeWidth="3" />
              <circle cx={ix} cy="30" r="7" fill="#0E1626" />
              <circle cx={ix + 5} cy="25" r="3" fill="#FFF" />
            </svg>
          </span>
        );
      })}
      <div className="sc-yeux-centre">
        <div style={{ filter: 'drop-shadow(0 0 40px rgba(227,194,126,0.9))' }}><Carte face={sortFace('distraction')} w={225} /></div>
        <span>Distraction !</span>
      </div>
    </div>
  );
}

/** Titre sous la scène, avec une ligne en dessous (ex. les cartes perdues ou volées). */
export function Titre({ title, sub }: { title: string; sub?: ReactNode }) {
  if (!title) return null;
  return (
    <div key={title} className="sc-titre" data-t0={0}>
      {title}
      {sub && <span className="sc-sous-titre">{sub}</span>}
    </div>
  );
}
