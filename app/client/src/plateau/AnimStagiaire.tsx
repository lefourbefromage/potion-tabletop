// Animation de l'Assistant stagiaire (storyboard de Vincent, 25/11), vue par tous les joueurs :
// 1. la carte arrive du bas avec l'avatar du lanceur et se retourne au centre ;
// 2. les cartes tirées arrivent face cachée en rangée, « Gardez 2 cartes » ;
// 3. pour le lanceur seulement, elles se retournent : il clique sur celles qu'il garde (lueur), puis « Valider » ;
//    les autres joueurs voient les dos et « … choisit ses cartes » ;
// 4. les cartes gardées montent vers l'avatar du lanceur, les autres repartent sous la pioche.
// `AnimStagiaire` est la scène seule (aussi utilisée par la page de démonstration) ; `Stagiaire` la branche sur la
// partie (journal, invite, IA en attente). Coordonnées de la scène 1440 × 900.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Action, Card, GameView, SortCard } from '@potion/rules';
import { Carte, type CardFace } from './Carte';
import { AV, AV_Y, HIDDEN } from './DuelCommun';
import { avatarSrc } from './texts';
import { useTour, type Signale } from './sequence';
import './attaque-chaudron.css';

/** Minutage (ms). */
export const TSt = {
  carte: 300,        // la carte du Stagiaire arrive
  tirage: 2300,      // les cartes tirées arrivent (une toutes les `tiragePas`)
  tiragePas: 130,
  retourne: 3000,    // le lanceur les voit de face
  choixMin: 3500,    // décision au plus tôt
  // après la décision (C)
  part: 0, partDuree: 800, titre: 700, fin: 2200,
  sortie: 500,
};
const STAGIAIRE = { t: 'sort', k: 'stagiaire', id: 'anim-stagiaire' } as SortCard;
const CW = 140, CH = Math.round(CW * 1.4), GAP = 34, ROW_TOP = 380;
const ROT = [-5, 3, -3, 4, -2];

type Props = {
  seat: number;
  name: string;
  /** cartes tirées : faces pour le lanceur, null pour les autres (dos) */
  cards: (Card | null)[];
  keep: number;
  /** décision prise : les indices des cartes gardées (pour les autres, un choix d'affichage) */
  kept: number[] | null;
  /** le lanceur, c'est moi : je choisis et je valide */
  onValidate?: (idx: number[]) => void;
  /** vu par le lanceur (« Gardez … » au lieu de « … garde … ») ; par défaut, s'il peut valider */
  lanceur?: boolean;
  onDone: () => void;
  /** page de démonstration : fige l'animation à cet instant, avec la décision à `decideAt` */
  at?: number;
  decideAt?: number;
};

export function AnimStagiaire(p: Props) {
  const { seat, name, cards, keep, kept, onValidate, at } = p;
  const lanceur = p.lanceur ?? !!onValidate;
  const frozen = at != null;
  const t0 = useRef(performance.now());
  const [, setTick] = useState(0);
  const now = () => performance.now() - t0.current;
  const clock = frozen ? at : now();
  const [decided, setDecided] = useState<number | null>(null);
  useEffect(() => {
    if (frozen || !kept || decided != null) return;
    setDecided(Math.max(TSt.choixMin, now()));
  }, [!!kept, frozen]);
  const C = frozen ? (kept ? p.decideAt ?? TSt.choixMin : null) : decided;
  const end = C == null ? null : C + TSt.fin;
  const [sel, setSel] = useState<number[]>([]);

  const fini = useRef(false);
  const done = () => { if (!fini.current) { fini.current = true; p.onDone(); } };
  useEffect(() => {
    if (frozen) return;
    const keys = [TSt.carte, TSt.tirage, TSt.retourne, TSt.choixMin];
    if (C != null) keys.push(C, C + TSt.titre, end!);
    const ts = keys.filter(k => k > now()).map(k => setTimeout(() => setTick(x => x + 1), k - now() + 5));
    if (end != null) ts.push(setTimeout(done, Math.max(0, end + TSt.sortie - now())));
    return () => ts.forEach(clearTimeout);
  }, [frozen, C]);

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

  const n = cards.length;
  const rowW = n * CW + (n - 1) * GAP;
  const tirage = clock >= TSt.tirage;
  const choosing = !!onValidate && !kept && clock >= TSt.choixMin;
  const toggle = (i: number) => setSel(s => s.includes(i) ? s.filter(x => x !== i) : s.length >= keep ? [...s.slice(1), i] : [...s, i]);
  const shownSel = kept ?? sel;
  const departs = C != null && clock >= C;
  const cartesTxt = `${keep} carte${keep > 1 ? 's' : ''}`;
  const title = departs && clock >= C! + TSt.titre ? `${kept!.length} carte${kept!.length > 1 ? 's' : ''} gardée${kept!.length > 1 ? 's' : ''}`
    : tirage ? (lanceur ? `Gardez ${cartesTxt}` : `${name} garde ${cartesTxt}…`) : '';
  const dest = { x: 720, y: AV_Y + AV / 2 };

  return (
    <div ref={root} className={'sc' + (end != null && clock >= end ? ' sc-fin' : '')} data-t0={0}>
      <div className="sc-avatar" style={{ left: 720 - AV / 2, top: AV_Y, width: AV, height: AV }}><img src={avatarSrc(seat)} alt="" /></div>

      {/* 1. la carte du Stagiaire : arrive du bas, se retourne, flotte ; s'efface quand les cartes sont tirées */}
      <div className={'sc-sortie' + (tirage ? ' sc-efface' : '')} data-t0={tirage ? TSt.tirage : 0}>
        <div className="sc-attaque" style={{ ['--t' as string]: `${TSt.carte}ms` }} data-t0={0}>
          <div className="sc-flotte">
            <div className="sc-flip dos sc-retourne">
              <div className="sc-face"><Carte face={STAGIAIRE} w={270} /></div>
              <div className="sc-face sc-verso"><Carte face={HIDDEN} w={270} /></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2-4. les cartes tirées */}
      {tirage && cards.map((c, i) => {
        const left = 720 - rowW / 2 + i * (CW + GAP);
        const garde = departs && kept!.includes(i);
        const face: CardFace = c ?? HIDDEN;
        const style: CSSProperties & Record<string, string | number> = {
          left, top: ROW_TOP, width: CW, height: CH, '--r': `${ROT[i % ROT.length]}deg`, '--t': `${i * TSt.tiragePas}ms`,
          '--dx': `${dest.x - (left + CW / 2)}px`, '--dy': `${dest.y - (ROW_TOP + CH / 2)}px`,
        };
        const cls = 'sc-st-carte' + (departs ? (garde ? ' sc-st-garde' : ' sc-st-rend') : '') + (shownSel.includes(i) && !departs ? ' choisie' : '') + (choosing ? ' clic' : '');
        return (
          <div key={i} className={cls} style={style} data-t0={departs ? C! : TSt.tirage} onClick={choosing ? () => toggle(i) : undefined}>
            <div className="sc-st-pose" data-t0={TSt.tirage}>
              <div className={'sc-flip dos' + (c ? ' sc-st-retourne' : '')} style={{ ['--t' as string]: `${TSt.retourne - TSt.tirage + i * 100}ms` }}>
                <div className="sc-face"><Carte face={face} w={CW} /></div>
                <div className="sc-face sc-verso"><Carte face={HIDDEN} w={CW} /></div>
              </div>
            </div>
          </div>
        );
      })}

      {title && <div key={title} className="sc-titre sc-st-titre" data-t0={0}>{title}</div>}
      {onValidate && !kept && clock >= TSt.choixMin && (
        <button type="button" className="sc-banderole sc-st-valider clic" disabled={sel.length !== keep}
          onClick={() => onValidate(sel)}>Valider {sel.length}/{keep}</button>
      )}

      {kept && !frozen && <div className="sc-passe" onClick={done} title="Cliquer pour passer" />}
    </div>
  );
}

/**
 * Branche l'animation sur la partie : jouée quand un joueur envoie son Assistant stagiaire (journal), vue par tous ;
 * le lanceur choisit dans l'animation (ses cartes viennent de son invite). Les IA attendent pendant l'animation,
 * sauf quand elles doivent choisir.
 */
export function Stagiaire({ V, viewer, act, signale, tour }: {
  V: GameView; viewer: number; act: (a: Action) => void; signale?: Signale; tour?: number | null;
}) {
  const evs = V.events;
  const [queue, setQueue] = useState<number[]>([]);
  const seen = useRef(evs.length);
  const step = (i: number) => (evs[i]?.type === 'stagiaire' ? (evs[i].data as { step?: string; n?: number; keep?: number } | undefined) : undefined);
  const cast = (i: number) => step(i)?.step === 'cast' && (step(i)!.n ?? 0) > 0;
  useEffect(() => { seen.current = evs.length; setQueue([]); }, [viewer]);
  useEffect(() => {
    if (evs.length < seen.current) { seen.current = evs.length; setQueue([]); return; } // annulation
    const add: number[] = [];
    for (let i = seen.current; i < evs.length; i++) if (cast(i)) add.push(i);
    seen.current = evs.length;
    if (add.length) setQueue(q => [...q, ...add]);
  }, [evs.length]);

  const pr = V.prompts[0];
  const mine = pr?.kind === 'stagiaire' && pr.seat === viewer ? pr : null;
  let cur: number | undefined = queue[0];
  if (cur == null && mine) for (let i = evs.length - 1; i >= 0; i--) if (cast(i)) { cur = i; break; }

  // les cartes du lanceur (gardées en mémoire : l'invite disparaît après son choix) et son choix
  const cartes = useRef<{ cur?: number; cards: Card[]; choix: number[] | null }>({ cards: [], choix: null });
  if (cur != null && cartes.current.cur !== cur) cartes.current = { cur, cards: [], choix: null };
  if (mine && !cartes.current.cards.length) cartes.current.cards = mine.cards;

  const ev = cur != null ? evs[cur] : null;
  const seat = ev?.seat ?? 0;
  const d = cur != null ? step(cur) : undefined;
  const nCards = d?.n ?? 0, keep = d?.keep ?? 0;
  let keptN: number | null = null;
  if (cur != null) for (let i = cur + 1; i < evs.length; i++) {
    const s = step(i);
    if (s?.step === 'kept' && evs[i].seat === seat) { keptN = s.n ?? keep; break; }
  }
  const pendingAnswer = keptN == null && V.prompts.length > 0;
  const joue = useTour('stagiaire', signale, tour, cur, pendingAnswer);

  if (cur == null || !ev || !joue) return null;
  const known = cartes.current.cards;
  const faces: (Card | null)[] = known.length ? known : Array.from({ length: nCards }, () => null);
  // cartes gardées : le choix du lanceur ; vu par les autres, un choix d'affichage (ils ne voient que des dos)
  const kept = keptN == null ? null : cartes.current.choix ?? Array.from({ length: Math.min(keptN, faces.length) }, (_, i) => (cur! + i) % faces.length);
  return (
    <AnimStagiaire key={cur} seat={seat} name={V.players[seat].name} cards={faces} keep={keep} kept={kept}
      onValidate={mine ? idx => { cartes.current.choix = idx; act({ type: 'stagiaire', cards: idx.map(i => known[i].id) }); } : undefined}
      onDone={() => setQueue(q => q.slice(1))} />
  );
}
