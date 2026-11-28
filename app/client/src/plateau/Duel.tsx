// Duel : animation d'une attaque, d'après le composant « Duel » de la maquette Claude Design
// (planches « Lancer une attaque », « Attaque reçue · vue du défenseur », « Contre avec Distraction »).
// Joué pour chaque attaque qui touche le joueur affiché (lancée par lui ou contre lui) :
// carte d'attaque → défense qui se colle → Distraction (écran d'yeux) → protection arrachée → frappe → résultat.
// La séquence se lit dans le journal (événements attack / blocked / defense / counter / effect) ;
// quand la cible (ou l'attaquant, pour le contre) doit répondre, c'est ici qu'il répond.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { BONUS_NAME, DEF_FOR, PERM_FOR, SORT_NAME, type Action, type AttackKind, type BonusCard, type BonusKind, type Card, type Command, type GameView, type SortCard, type SortKind } from '@potion/rules';
import { Carte } from './Carte';
import { Icon } from './Icon';
import { AttaqueChaudron, type AttaqueChaudronKind, type ScOutcome } from './AttaqueChaudron';
import { AttaqueVol } from './AttaqueVol';
import { AttaqueGobelin } from './AttaqueGobelin';
import type { Contre } from './DuelCommun';
import { avatarSrc } from './texts';
import { useTour, type Signale } from './sequence';
import './duel.css';

type AttackData = { attacker: number; target: number; k: AttackKind; cmd?: Command };
type SurchauffeData = { burnt: Card[]; back: number };
type Prompt = GameView['prompts'][number] | null;
type Step = 'att' | 'def' | 'dis' | 'retire' | 'frappe' | 'touche' | 'protege';

const FOLLOW = ['blocked', 'defense', 'counter', 'effect', 'stolen', 'returned'];
const MS: Record<Step, number> = { att: 1700, def: 1500, dis: 1900, retire: 1000, frappe: 1000, touche: 3200, protege: 3200 };

// yeux de Distraction : x, y, largeur (maquette)
const EYES = [[40, 70, 120], [210, 40, 90], [420, 120, 70], [600, 50, 110], [860, 60, 80], [1040, 110, 120], [1250, 40, 100], [1330, 230, 80],
  [70, 300, 90], [250, 420, 70], [120, 560, 130], [330, 690, 90], [520, 610, 70], [940, 640, 90], [1120, 560, 120], [1290, 470, 90],
  [1210, 720, 110], [860, 760, 80], [600, 770, 100], [60, 770, 80], [470, 300, 60], [1000, 300, 60], [380, 520, 50], [1080, 440, 55],
  [760, 170, 60], [700, 690, 55]];

/** carte de la main qui pare cette attaque : la protection (coup fourré, V2.4) d'abord, sinon la défense consommable */
export const defenseEnMain = (hand: Card[], k: AttackKind) =>
  hand.find(c => c.t === 'bonus' && c.k === PERM_FOR[k]) ?? hand.find(c => c.t === 'sort' && c.k === DEF_FOR[k]);
const sortFace = (k: SortKind): SortCard => ({ t: 'sort', k, id: 'duel-' + k } as SortCard);
/** carte qui protège : une défense (sort) ou, V2.4, une protection permanente (objet) */
const protFace = (k: SortKind | BonusKind): Card => (k in BONUS_NAME ? { t: 'bonus', k, id: 'duel-' + k } as BonusCard : sortFace(k as SortKind));
const protNom = (k: SortKind | BonusKind) => (k in BONUS_NAME ? BONUS_NAME[k as BonusKind] : SORT_NAME[k as SortKind]);

type Props = {
  V: GameView;
  viewer: number;
  prompt: Prompt;
  act: (a: Action) => void;
  /** vrai pendant qu'une séquence se joue (les IA attendent) */
  /** file commune des animations (Plateau) : une seule à la fois */
  signale?: Signale;
  tour?: number | null;
  /** vol (Invisibilité) en cours d'animation : le plateau montre encore les mains d'avant le vol jusqu'à la fin */
  onVol?: (vol: VolAffiche | null) => void;
};

/** cartes volées pendant l'animation : null = face inconnue du joueur affiché */
export type VolAffiche = { attacker: number; target: number; cards: (Card | null)[] };

export function Duel({ V, viewer, prompt, act, signale, tour, onVol }: Props) {
  const evs = V.events;
  const [queue, setQueue] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [sel, setSel] = useState(false);
  const [hov, setHov] = useState(false);
  const [mouse, setMouse] = useState<[number, number]>([960, 470]);
  const seen = useRef(evs.length);

  // nouvelles attaques qui concernent le joueur affiché
  useEffect(() => { seen.current = evs.length; setQueue([]); setPos(0); }, [viewer]);
  useEffect(() => {
    if (evs.length < seen.current) { seen.current = evs.length; setQueue([]); setPos(0); return; } // annulation
    const add: number[] = [];
    for (let i = seen.current; i < evs.length; i++) {
      const e = evs[i];
      if (e.type !== 'attack' || !e.data) continue;
      const d = e.data as AttackData;
      if (d.attacker === viewer || d.target === viewer) add.push(i);
    }
    seen.current = evs.length;
    if (add.length) setQueue(q => [...q, ...add]);
  }, [evs.length]);

  // une réponse attendue de moi sans séquence en cours (changement de place, rechargement) : on reprend la dernière attaque
  const mine = prompt && (prompt.kind === 'react' || prompt.kind === 'counter') ? prompt : null;
  let cur: number | undefined = queue[0];
  if (cur == null && mine) for (let i = evs.length - 1; i >= 0; i--) if (evs[i].type === 'attack') { cur = i; break; }

  // événements de l'épisode
  const ep = cur != null ? evs[cur] : null;
  const d = ep?.data as AttackData | undefined;
  const after: typeof evs = [];
  if (cur != null) for (let i = cur + 1; i < evs.length && FOLLOW.includes(evs[i].type); i++) after.push(evs[i]);
  const perm = after.find(e => e.type === 'blocked' && (e.data as { perm?: BonusKind })?.perm);
  const defense = after.find(e => e.type === 'defense');
  const counter = after.find(e => e.type === 'counter');
  const cancelled = after.some(e => e.type === 'blocked' && !(e.data as { perm?: BonusKind })?.perm);
  const effects = after.filter(e => e.type === 'effect');
  const done = cancelled || effects.length > 0;

  const steps: Step[] = ['att'];
  const protK: SortKind | BonusKind | undefined = ((perm?.data as { perm?: BonusKind })?.perm) ?? ((defense?.data as { k?: SortKind })?.k);
  if (protK) steps.push('def');
  if (counter) steps.push('dis', 'retire');
  if (done) steps.push(cancelled && !counter ? 'protege' : 'frappe', ...(cancelled && !counter ? [] : ['touche' as Step]));
  const step = steps[Math.min(pos, steps.length - 1)];
  const last = pos >= steps.length - 1;
  const final = step === 'touche' || step === 'protege';

  // Attaques sur un chaudron (Surchauffe, Souffle glacé) : animation dédiée (storyboards du 25/11), sans défense ou avec
  // la défense de la cible (ou sa protection permanente : Flamme éternelle) et le contre de l'attaquant (Distraction, contre une défense consommable seulement).
  const scData = effects[0]?.data as SurchauffeData | undefined;
  // la cible a-t-elle eu à choisir sa défense ? (vu pendant la partie, ou défense jouée)
  const askedDef = useRef(new Set<number>());
  const onCauldron = (d?.k === 'surchauffe' || d?.k === 'souffle') && !!d.cmd;
  const isVol = d?.k === 'invisibilite', isGob = d?.k === 'gobelin';
  if (cur != null && (onCauldron || isVol || isGob) && !done && V.prompts[0]?.seat === d!.target) askedDef.current.add(cur);
  const permK = (perm?.data as { perm?: BonusKind } | undefined)?.perm;
  // coup fourré (V2.4) : la protection posée depuis la main pare l'attaque (montrer elle, pas la défense consommable)
  const coupFourre = (defense?.data as { perm?: BonusKind } | undefined)?.perm;
  const scDefense = cur != null && (askedDef.current.has(cur) || !!defense || !!permK);
  // le contre : l'attaquant a-t-il eu à choisir de contrer la défense ? (Distraction)
  const askedCounter = useRef(new Set<number>());
  if (cur != null && (defense || permK) && !done && V.prompts[0]?.seat === d!.attacker) askedCounter.current.add(cur);
  const distraction = mine?.kind === 'counter' ? (V.players[viewer].hand ?? []).find(c => c.t === 'sort' && c.k === 'distraction') : undefined;
  const contre: Contre | undefined = cur == null || !d ? undefined : {
    possible: askedCounter.current.has(cur) || !!counter, played: !!defense || !!permK, used: !!counter,
    answer: distraction ? { card: distraction, onAnswer: card => act({ type: 'counter', card }) } : undefined,
    attackerName: V.players[d.attacker].name,
  };
  const scOutcome: ScOutcome = cancelled ? 'blocked'
    : d?.k === 'souffle' ? (effects.length ? 'hit' : 'pending')
    : scData?.burnt?.length ? 'hit' : effects.length ? 'nothing' : 'pending';
  // Invisibilité : vol (storyboard du 25/11), même conditions
  const volOutcome: ScOutcome = cancelled ? 'blocked' : effects.length ? ((effects[0].data as { n?: number } | undefined)?.n ? 'hit' : 'nothing') : 'pending';
  const vol = isVol;
  const gob = isGob;
  const surchauffe = onCauldron;

  // les IA attendent la fin de la séquence, sauf quand quelqu'un doit répondre à l'attaque
  // (la vue masque le type des invites des autres : une invite pendant une attaque pas finie, c'est une réponse attendue)
  const pendingAnswer = !done && V.prompts.length > 0;
  const joue = useTour('duel', signale, tour, cur, pendingAnswer);

  const close = () => { setQueue(q => q.slice(1)); setPos(0); setSel(false); setHov(false); };
  useEffect(() => { setPos(0); setSel(false); setHov(false); }, [cur]);
  useEffect(() => {
    if (cur == null || !joue || surchauffe || vol || gob) return;
    if (!last) { const t = setTimeout(() => setPos(p => p + 1), MS[step]); return () => clearTimeout(t); }
    if (final) { const t = setTimeout(close, MS[step]); return () => clearTimeout(t); }
  }, [cur, joue, pos, steps.length, last, final, step, surchauffe, vol, gob]);

  // Invisibilité : les mains ne changent à l'écran qu'à la fin de l'animation (y compris pendant qu'elle attend son tour)
  const volCards = vol && volOutcome === 'hit' && cur != null
    ? (() => {
      const n = (effects[0]?.data as { n?: number } | undefined)?.n ?? 0;
      const cards = (after.find(e => e.type === 'stolen')?.data as { cards: Card[] } | undefined)?.cards;
      return Array.from({ length: n }, (_, i) => cards?.[i] ?? null);
    })()
    : null;
  const volKey = volCards && d ? `${cur}:${volCards.map(c => c?.id ?? '?').join(',')}` : '';
  useEffect(() => { onVol?.(volCards && d ? { attacker: d.attacker, target: d.target, cards: volCards } : null); }, [volKey]);
  useEffect(() => () => onVol?.(null), []);

  if (cur == null || !d || !joue) return null;

  if (gob) {
    // pièces volées : dans le journal (public)
    const n = (effects[0]?.data as { n?: number } | undefined)?.n ?? 0;
    const defCard = mine?.kind === 'react' ? defenseEnMain(V.players[viewer].hand ?? [], d.k) : undefined;
    return (
      <AttaqueGobelin key={cur} perm={permK} coupFourre={coupFourre} attacker={d.attacker} target={d.target} n={n}
        faces={d.target === viewer} defense={scDefense} outcome={volOutcome} targetName={V.players[d.target].name} attackerName={V.players[d.attacker].name}
        answer={defCard ? { card: defCard, onAnswer: card => act({ type: 'react', card }) } : undefined} contre={contre} onDone={close} />
    );
  }

  if (vol) {
    // cartes volées : faces pour le voleur et la cible (événement privé), dos sinon ; main de la cible avant le vol
    const n = (effects[0]?.data as { n?: number } | undefined)?.n ?? 0;
    const cards = (after.find(e => e.type === 'stolen')?.data as { cards: Card[] } | undefined)?.cards;
    const stolen = Array.from({ length: n }, (_, i) => cards?.[i] ?? null);
    const handCount = V.players[d.target].handCount + (volOutcome === 'hit' ? n : 0);
    const defCard = mine?.kind === 'react' ? defenseEnMain(V.players[viewer].hand ?? [], d.k) : undefined;
    return (
      <AttaqueVol key={cur} perm={permK} coupFourre={coupFourre} attacker={d.attacker} target={d.target} handCount={handCount} stolen={stolen} seed={cur}
        faces={d.target === viewer} defense={scDefense} outcome={volOutcome} targetName={V.players[d.target].name} attackerName={V.players[d.attacker].name}
        answer={defCard ? { card: defCard, onAnswer: card => act({ type: 'react', card }) } : undefined} contre={contre} onDone={close} />
    );
  }

  if (surchauffe) {
    // ingrédients dans le chaudron : pour une Surchauffe passée, ceux brûlés et repris (la cible voit les faces des
    // repris, par un événement privé) ; sinon ceux du chaudron visé (faces pour la cible, dos pour l'attaquant)
    const kind = d.k as AttaqueChaudronKind;
    const returned = after.find(e => e.type === 'returned')?.data as { cards: Card[] } | undefined;
    const slots = V.players[d.target].cauldrons.find(c => c.cmd?.id === d.cmd!.id)?.slots ?? [];
    const back = scOutcome === 'hit' && kind === 'surchauffe'
      ? Array.from({ length: scData?.back ?? 0 }, (_, i) => returned?.cards[i] ?? null)
      : slots.map(c => (c.t === 'hidden' ? null : c as Card));
    const defCard = mine?.kind === 'react' ? defenseEnMain(V.players[viewer].hand ?? [], d.k) : undefined;
    return (
      <AttaqueChaudron key={cur} perm={permK} coupFourre={coupFourre} k={kind} attacker={d.attacker} target={d.target} cmd={d.cmd} burnt={scData?.burnt ?? []} back={back}
        faces={d.target === viewer} defense={scDefense} outcome={scOutcome} targetName={V.players[d.target].name} attackerName={V.players[d.attacker].name}
        answer={defCard ? { card: defCard, onAnswer: card => act({ type: 'react', card }) } : undefined} contre={contre} onDone={close} />
    );
  }

  const P = V.players;
  const iAtt = d.attacker === viewer, iTgt = d.target === viewer;
  const S = SORT_NAME[d.k];
  const onCau = !!d.cmd;
  const A = iAtt ? 'Vous' : P[d.attacker].name;
  const T = P[d.target].name;
  const tgtLong = onCau ? (iTgt ? 'votre chaudron' : `le chaudron de ${T}`) : (iTgt ? 'vous' : T);
  const protName = protK ? protNom(protK) : '';

  // qui doit répondre maintenant
  const answering = last && !done && mine;
  const reactNow = answering && mine!.kind === 'react' && step === 'att';
  const counterNow = answering && mine!.kind === 'counter';
  const hand = P[viewer].hand ?? [];
  const trayCard = reactNow ? defenseEnMain(hand, d.k) : counterNow ? hand.find(c => c.t === 'sort' && c.k === 'distraction') : undefined;
  const asked = V.prompts[0]?.seat;
  const waiting = last && !done && !mine && asked != null
    ? (asked === d.target ? `${P[asked].name} choisit de se défendre ou non…` : asked === d.attacker ? `${P[asked].name} peut contrer avec Distraction…` : '') : '';

  const TITLE: Record<Step, string> = {
    att: iAtt ? `Vous lancez ${S} sur ${tgtLong}` : `${A} lance ${S} sur ${tgtLong}`,
    def: perm ? (iTgt ? `Vous êtes protégé par ${protName}` : `${T} est protégé par ${protName}`)
      : (iTgt ? `Vous vous défendez avec ${protName}` : `${T} se défend avec ${protName}`),
    dis: iAtt ? 'Vous jouez Distraction !' : `${A} contre avec Distraction !`,
    retire: 'La protection est arrachée',
    frappe: `${S} frappe !`,
    touche: `${S} passe`,
    protege: 'L’attaque est bloquée',
  };
  let who = 'Attaque', whoCol = '#C9C3B2';
  if (reactNow || counterNow) { who = 'À vous d’agir'; whoCol = '#E3C27E'; }
  else if (step === 'def') who = 'Défense';
  else if (step === 'dis' || step === 'retire' || step === 'frappe') who = 'Contre';
  else if (final) who = 'Résultat';

  const resultTxt = step === 'touche'
    ? after.filter(e => e.type === 'effect' || e.type === 'stolen').map(e => e.text).join(' ')
    : onCau ? 'Le chaudron est sauvé.' : 'L’attaque ne fait rien.';

  // visée à la souris (défense → carte d'attaque ; Distraction → protection)
  const aiming = sel && (reactNow || counterNow);
  const move = (e: MouseEvent<HTMLDivElement>) => {
    if (!aiming) return;
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width / 1440 || 1;
    setMouse([(e.clientX - r.left) / k, (e.clientY - r.top) / k]);
  };
  const O = [720, 652];
  let B = mouse;
  if (aiming && hov) B = reactNow ? [412, 400] : [515, 304];
  const C = [(O[0] + B[0]) / 2 + 40, Math.min(O[1], B[1]) - 90];
  const aimD = `M${O[0]} ${O[1]} Q${C[0].toFixed(0)} ${C[1].toFixed(0)} ${B[0].toFixed(0)} ${B[1].toFixed(0)}`;
  const ang = Math.atan2(B[1] - C[1], B[0] - C[0]), hs = 28, hw = 0.6;
  const aimHead = `M${(B[0] - hs * Math.cos(ang - hw)).toFixed(1)} ${(B[1] - hs * Math.sin(ang - hw)).toFixed(1)} L${B[0].toFixed(1)} ${B[1].toFixed(1)} L${(B[0] - hs * Math.cos(ang + hw)).toFixed(1)} ${(B[1] - hs * Math.sin(ang + hw)).toFixed(1)}`;
  const mid = [0.25 * O[0] + 0.5 * C[0] + 0.25 * B[0], 0.25 * O[1] + 0.5 * C[1] + 0.25 * B[1]];
  const aimCol = reactNow ? '#5FC3E8' : '#E3C27E';

  const answer = (card?: string) => {
    setSel(false); setHov(false);
    if (reactNow) act({ type: 'react', card });
    else if (counterNow) act({ type: 'counter', card });
  };

  const showProt = !!protK && (step === 'def' || step === 'dis' || step === 'retire' || step === 'protege' || counterNow);
  const attAim = aiming && reactNow, protAim = aiming && counterNow;

  return (
    <div className={'duel' + (aiming ? ' vise' : '')} onMouseMove={move} role="dialog" aria-label="Attaque" aria-live="polite">
      <div className="duel-tete">
        <span className="duel-qui" style={{ color: whoCol }}>{who}</span>
        <h2>{TITLE[step]}</h2>
        {(reactNow || counterNow) && <button type="button" className="duel-btn" onClick={() => answer()}>Ne rien faire</button>}
        {waiting && <span className="duel-attente">{waiting}</span>}
      </div>

      {/* carte d'attaque */}
      <div className={'duel-att ' + (step === 'frappe' ? 'duel-lunge' : 'duel-entree')}>
        <div className={'duel-cadre' + (attAim ? (hov ? ' vise-on' : ' vise-def duel-pulse') : '')}
          onMouseEnter={() => attAim && setHov(true)} onMouseLeave={() => attAim && setHov(false)}
          onClick={attAim ? () => answer(trayCard?.id) : undefined}>
          <Carte face={sortFace(d.k)} w={225} state={attAim && hov ? 'glow' : ''} />
        </div>
        <span className="duel-nom">{iAtt ? 'Vous' : P[d.attacker].name}</span>
      </div>

      {/* cible : le chaudron (sa commande) ou le joueur */}
      <div className={'duel-tgt' + (step === 'frappe' ? ' duel-choc' : '')}>
        <div className="duel-cadre">
          {d.cmd ? <Carte face={{ t: 'cmd', cmd: d.cmd }} w={225} state={step === 'touche' ? '' : 'target'} />
            : <div className="duel-avatar"><img src={avatarSrc(d.target)} alt="" /></div>}
          {step === 'frappe' && <span className="duel-flash" />}
          {step === 'touche' && <Impact k={d.k} />}
        </div>
        <span className="duel-nom">{iTgt ? (onCau ? 'Votre chaudron' : 'Vous') : (onCau ? `Chaudron de ${T}` : T)}</span>
      </div>

      {/* protection collée sur l'attaque */}
      {showProt && (
        <div className={'duel-prot ' + (step === 'retire' ? 'duel-arrache' : step === 'def' ? 'duel-colle' : '')}
          onMouseEnter={() => protAim && setHov(true)} onMouseLeave={() => protAim && setHov(false)}
          onClick={protAim ? () => answer(trayCard?.id) : undefined}>
          <div className={'duel-cadre' + (protAim ? (hov ? ' vise-on or' : ' vise-def or') : '')}>
            <Carte face={protFace(protK!)} w={75} state={step === 'retire' ? 'x' : ''} />
          </div>
          <span className="duel-bouclier"><Icon k={perm ? 'dp' : 'dc'} size={16} color="#0E1626" sw={2.4} /></span>
        </div>
      )}

      {/* flèches */}
      <svg className="duel-fleches" viewBox="0 0 1440 900" width="1440" height="900" aria-hidden="true">
        <path d="M540 400 Q720 300 900 400" fill="none" stroke="#14080A" strokeWidth="13" strokeDasharray="22 14" opacity="0.35" />
        <path d="M540 400 Q720 300 900 400" fill="none" stroke="#E0483A" strokeWidth="9" strokeDasharray="22 14" className={step === 'frappe' ? 'duel-boost' : 'duel-fl'} />
        <path d="M872 372 L900 400 L862 412" fill="none" stroke="#E0483A" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        {aiming && <>
          <path d={aimD} fill="none" stroke={aimCol} strokeWidth="9" strokeDasharray="22 14" className="duel-fl" />
          <path d={aimHead} fill="none" stroke={aimCol} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </>}
      </svg>
      <span className="duel-symbole duel-bat"><Icon k="att" size={28} color="#FFF4E0" sw={2.4} /></span>
      {aiming && <span className="duel-symbole-vise" style={{ left: mid[0] - 21, top: mid[1] - 21, background: aimCol }}><Icon k={reactNow ? 'dc' : 'ut'} size={22} color="#0E1626" sw={2.4} /></span>}

      {/* Distraction : l'écran se remplit d'yeux */}
      {step === 'dis' && (
        <div className="duel-yeux">
          {EYES.map((e, i) => {
            const ix = 38 + (i * 7) % 26;
            return (
              <span key={i} className="duel-oeil" style={{ left: e[0], top: e[1], width: e[2], height: Math.round(e[2] * 0.6), animationDelay: (0.04 * i).toFixed(2) + 's' }}>
                <svg className="duel-cligne" viewBox="0 0 100 60" width="100%" height="100%" aria-hidden="true" style={{ animationDelay: (0.5 + (i % 5) * 0.23).toFixed(2) + 's' }}>
                  <path d="M4 30 Q50 -14 96 30 Q50 74 4 30 Z" fill="#F1E8D4" stroke="#0E1626" strokeWidth="5" />
                  <circle cx={ix} cy="30" r="15" fill="#7B4BA6" stroke="#0E1626" strokeWidth="3" />
                  <circle cx={ix} cy="30" r="7" fill="#0E1626" />
                  <circle cx={ix + 5} cy="25" r="3" fill="#FFF" />
                </svg>
              </span>
            );
          })}
          <div className="duel-centre">
            <div style={{ filter: 'drop-shadow(0 0 40px rgba(227,194,126,0.9))' }}><Carte face={sortFace('distraction')} w={225} /></div>
            <span>Distraction !</span>
          </div>
        </div>
      )}

      {/* résultat */}
      {final && (
        <div className="duel-resultat duel-entree">
          <p style={{ color: step === 'touche' ? '#F0927E' : '#9ED6EA' }}>{resultTxt}</p>
          <button type="button" className="duel-btn" onClick={close}>Continuer</button>
        </div>
      )}

      {/* carte utilisable pour répondre */}
      {(reactNow || counterNow) && trayCard && (
        <div className="duel-plateau-main">
          <span style={{ color: reactNow ? '#9ED6EA' : '#E3C27E' }}>{reactNow ? 'Votre défense' : 'Votre contre'}</span>
          <div className={'duel-tray' + (sel ? ' choisi' : reactNow ? ' duel-pulse' : ' duel-pulse-or')} onClick={() => { setSel(!sel); setHov(false); }}>
            <Carte face={trayCard} w={126} state={sel ? 'sel' : 'glow'} />
          </div>
          <small>{reactNow
            ? (sel ? 'La flèche suit la souris : cliquez sur la carte d’attaque' : `Cliquez sur ${SORT_NAME[(trayCard as SortCard).k]}, puis sur la carte d’attaque`)
            : (sel ? `La flèche suit la souris : cliquez sur ${protName}` : `Cliquez sur Distraction, puis sur ${protName}`)}</small>
        </div>
      )}
    </div>
  );
}

/** Ce qui arrive à la cible, posé sur sa carte. */
function Impact({ k }: { k: AttackKind }) {
  if (k === 'surchauffe') return <img className="duel-impact duel-flamme" src="/img/flamme.webp" alt="Ingrédient détruit" />;
  if (k === 'souffle') return <span className="duel-impact duel-flamme duel-givre"><Icon k="snow" size={110} color="#9ED6EA" sw={2} /></span>;
  if (k === 'gobelin') return <img className="duel-impact duel-flamme duel-pieces" src="/img/piece.webp" alt="Or volé" />;
  return <span className="duel-impact duel-flamme duel-vol"><Carte face={{ t: 'hidden' }} w={90} /></span>;
}
