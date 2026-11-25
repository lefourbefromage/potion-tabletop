// Animation du Génie en bouteille (storyboard de Vincent, 25/11) :
// 1. la carte arrive du bas avec l'avatar du joueur et se retourne au centre ;
// 2. la fumée apparaît autour de l'écran, le génie au centre ; à gauche et à droite, les deux choix ;
// 3a. Vœu : le génie et les choix s'effacent, la commande arrive du bas et se retourne au centre avec une lueur
//     selon sa rareté ; dessous, les points gagnés ;
// 3b. Fortune : le livre de prestige et les points.
// Puis tout s'efface. `AnimGenie` est la scène seule (aussi utilisée par la page de démonstration) ;
// `Genie` la branche sur la partie (journal, invite, IA en attente). Coordonnées de la scène 1440 × 900.
import { useEffect, useRef, useState } from 'react';
import type { Action, Command, GameView, BonusCard } from '@potion/rules';
import { Carte } from './Carte';
import { AV, HIDDEN } from './DuelCommun';
import { avatarSrc } from './texts';
import { CadreAnime } from './CadreAnime';
import './attaque-chaudron.css';

export type GenieChoix = 'pending' | 'prestige' | 'wish';

/** Minutage (ms). */
export const TGe = {
  carte: 300,        // la carte arrive
  genie: 2300,       // la fumée, le génie, les choix
  choixMin: 2900,    // décision au plus tôt
  // après la décision (C)
  arrive: 0, retourne: 650, gain: 1300, finVoeu: 4200,
  livre: 200, gainLivre: 500, finFortune: 2800,
  sortie: 500,
};
const LUEUR: Record<string, string> = { Simple: '#EDE6D2', Rare: '#5FC3E8', 'Épique': '#B67BE8', 'Légendaire': '#F2C14E' };
const GENIE_CARD = { t: 'bonus', k: 'genie', id: 'anim-genie' } as BonusCard;

type Props = {
  seat: number;
  /** prestige de la Fortune */
  pts: number;
  choix: GenieChoix;
  /** Vœu : la commande et ses points */
  cmd?: Command;
  cmdPts?: number;
  /** le joueur qui a trouvé le génie, c'est moi : les deux choix sont cliquables */
  onChoose?: (c: 'prestige' | 'wish') => void;
  /** nom du joueur, pour « … réfléchit » */
  name: string;
  onDone: () => void;
  /** page de démonstration : fige l'animation à cet instant, avec la décision à `decideAt` */
  at?: number;
  decideAt?: number;
};

export function AnimGenie(p: Props) {
  const { seat, pts, choix, cmd, cmdPts, onChoose, name, at } = p;
  const frozen = at != null;
  const t0 = useRef(performance.now());
  const [, setTick] = useState(0);
  const now = () => performance.now() - t0.current;
  const clock = frozen ? at : now();
  const [decided, setDecided] = useState<number | null>(null);
  useEffect(() => {
    if (frozen || choix === 'pending' || decided != null) return;
    setDecided(Math.max(TGe.choixMin, now()));
  }, [choix, frozen]);
  const C = frozen ? (choix === 'pending' ? null : p.decideAt ?? TGe.choixMin) : decided;
  const end = C == null ? null : C + (choix === 'wish' ? TGe.finVoeu : TGe.finFortune);

  const fini = useRef(false);
  const done = () => { if (!fini.current) { fini.current = true; p.onDone(); } };
  useEffect(() => {
    if (frozen) return;
    const keys = [TGe.carte, TGe.genie, TGe.genie + 300];
    if (C != null) keys.push(...(choix === 'wish' ? [0, TGe.retourne, TGe.gain] : [0, TGe.livre, TGe.gainLivre]).map(x => C + x), end!);
    const ts = keys.filter(k => k > now()).map(k => setTimeout(() => setTick(x => x + 1), k - now() + 5));
    if (end != null) ts.push(setTimeout(done, Math.max(0, end + TGe.sortie - now())));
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

  const genieOn = clock >= TGe.genie;
  const genieOut = C != null && clock >= C;
  const canClick = !!onChoose && choix === 'pending' && clock >= TGe.genie + 300;
  const voeu = choix === 'wish' && C != null;
  const fortune = choix === 'prestige' && C != null;

  return (
    <div ref={root} className={'sc' + (end != null && clock >= end ? ' sc-fin' : '')} data-t0={0}>
      {/* le joueur qui a trouvé le génie */}
      <div className={'sc-avatar' + (genieOn ? ' sc-ge-avatar-petit' : '')} style={{ left: 720 - AV / 2, top: 82, width: AV, height: AV }}>
        <img src={avatarSrc(seat)} alt="" />
      </div>

      {/* la fumée autour de l'écran */}
      {/* volutes animées en direct (WebGL, comme docs/da/animations/genie/cadre-anime.html) */}
      {genieOn && <div className="sc-ge-cadre" data-t0={TGe.genie}><CadreAnime src="/img/duel/cadre-genie.webp" style={{ width: '100%', height: '100%', display: 'block' }} /></div>}

      {/* 1. la carte du Génie : arrive du bas, se retourne, flotte ; s'efface quand le génie sort */}
      <div className={'sc-sortie' + (genieOn ? ' sc-efface' : '')} data-t0={genieOn ? TGe.genie : 0}>
        <div className="sc-attaque" style={{ ['--t' as string]: `${TGe.carte}ms` }} data-t0={0}>
          <div className="sc-flotte">
            <div className="sc-flip dos sc-retourne">
              <div className="sc-face"><Carte face={GENIE_CARD} w={270} /></div>
              <div className="sc-face sc-verso"><Carte face={HIDDEN} w={270} /></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. le génie et les deux choix */}
      {genieOn && (
        <div className={'sc-ge-scene' + (genieOut ? ' sc-efface' : '')} data-t0={genieOut ? C! : TGe.genie}>
          <img className="sc-ge-genie" src="/img/duel/genie.webp" alt="" />
          <button type="button" className={'sc-banderole gauche' + (canClick ? ' clic' : '')} disabled={!canClick} onClick={() => onChoose?.('wish')}>Commande gratuite</button>
          <button type="button" className={'sc-banderole droite' + (canClick ? ' clic' : '')} disabled={!canClick} onClick={() => onChoose?.('prestige')}>{pts} points de prestige</button>
          {choix === 'pending' && !onChoose && <span className="sc-ge-attente">{name} fait son choix…</span>}
        </div>
      )}

      {/* 3a. Vœu : la commande arrive du bas, se retourne avec une lueur selon sa rareté */}
      {voeu && cmd && clock >= C! && (
        <div className="sc-ge-commande" data-t0={C!} style={{ ['--lueur' as string]: LUEUR[cmd.rarity] ?? '#EDE6D2' }}>
          <div className="sc-ge-arrive">
            <div className="sc-flip dos sc-ge-retourne">
              <div className="sc-face"><Carte face={{ t: 'cmd', cmd }} w={270} /></div>
              <div className="sc-face sc-verso"><Carte face={HIDDEN} w={270} /></div>
            </div>
          </div>
        </div>
      )}
      {voeu && clock >= C! + TGe.gain && (
        <div className="sc-ge-gain" data-t0={C! + TGe.gain}><b>Commande gratuite !</b><span>+{cmdPts ?? 0} points de prestige !</span></div>
      )}

      {/* 3b. Fortune : le livre de prestige */}
      {fortune && clock >= C! + TGe.livre && <img className="sc-ge-livre" src="/img/duel/prestige.webp" alt="" data-t0={C! + TGe.livre} />}
      {fortune && clock >= C! + TGe.gainLivre && (
        <div className="sc-ge-gain" data-t0={C! + TGe.gainLivre}><b>+{pts} Prestige</b></div>
      )}

      {choix !== 'pending' && !frozen && <div className="sc-passe" onClick={done} title="Cliquer pour passer" />}
    </div>
  );
}

/**
 * Branche l'animation sur la partie : jouée quand un joueur trouve le Génie (événement du journal), vue par tous ;
 * le joueur concerné choisit dans l'animation. Les IA attendent pendant l'animation, sauf quand elles doivent choisir.
 */
export function Genie({ V, viewer, act, onHold, busy }: {
  V: GameView; viewer: number; act: (a: Action) => void; onHold?: (hold: boolean) => void;
  /** une autre animation se joue (Stagiaire qui a tiré le Génie) : on attend qu'elle finisse */
  busy?: boolean;
}) {
  const evs = V.events;
  const [queue, setQueue] = useState<number[]>([]);
  const seen = useRef(evs.length);
  const found = (i: number) => evs[i]?.type === 'genie' && (evs[i].data as { step?: string } | undefined)?.step === 'found';
  useEffect(() => { seen.current = evs.length; setQueue([]); }, [viewer]);
  useEffect(() => {
    if (evs.length < seen.current) { seen.current = evs.length; setQueue([]); return; } // annulation
    const add: number[] = [];
    for (let i = seen.current; i < evs.length; i++) if (found(i)) add.push(i);
    seen.current = evs.length;
    if (add.length) setQueue(q => [...q, ...add]);
  }, [evs.length]);

  // une invite du Génie pour moi sans animation en cours (rechargement, changement de place) : on reprend la dernière
  const mine = V.prompts[0]?.kind === 'genie' && V.prompts[0].seat === viewer;
  let cur: number | undefined = queue[0];
  if (cur == null && mine) for (let i = evs.length - 1; i >= 0; i--) if (found(i)) { cur = i; break; }

  const ev = cur != null ? evs[cur] : null;
  const seat = ev?.seat ?? 0;
  let choix: GenieChoix = 'pending', cmd: Command | undefined, cmdPts: number | undefined;
  if (cur != null) for (let i = cur + 1; i < evs.length; i++) {
    const d = evs[i].data as { step?: string; cmd?: Command; pts?: number } | undefined;
    if (evs[i].type === 'genie' && evs[i].seat === seat && (d?.step === 'prestige' || d?.step === 'wish')) {
      choix = d.step; cmd = d.cmd; cmdPts = d.pts; break;
    }
  }
  const pendingAnswer = choix === 'pending' && V.prompts.length > 0;
  const hold = cur != null && !pendingAnswer;
  useEffect(() => { onHold?.(hold); }, [hold]);
  useEffect(() => () => onHold?.(false), []);

  if (cur == null || !ev || busy) return null;
  return (
    <AnimGenie key={cur} seat={seat} name={V.players[seat].name} pts={V.config.geniePts} choix={choix} cmd={cmd} cmdPts={cmdPts}
      onChoose={mine ? c => act({ type: 'genie', choice: c }) : undefined} onDone={() => setQueue(q => q.slice(1))} />
  );
}
