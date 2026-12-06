import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AI_PROFILES, RULES_VERSION, RuleError, activeSeat, applyAction, createBot, createGame, defaultConfig, randomStep, replay, viewFor,
  type Action, type Bot, type GameLog, type GameState,
} from '@potion/rules';
import { Accueil } from './Accueil';
import { GameScreen } from './Game';
import { Plateau } from './plateau/Plateau';
import { StatsPage } from './Stats';
import { type SeatKind } from './seats';

type Session = { G: GameState; log: GameLog; seats: SeatKind[] };

function xorshift(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/** Entrée du jeu en ligne : pseudo, portrait, puis créer ou rejoindre une partie. */
function ouvrirEnLigne() {
  window.location.hash = '#/en-ligne';
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState(0);
  const [follow, setFollow] = useState(true);
  const [speed, setSpeed] = useState(300);
  // animation d'attaque en cours sur le plateau : les IA attendent qu'elle finisse
  const [hold, setHold] = useState(false);
  const [page, setPage] = useState<'play' | 'stats'>('play');
  // plateau dessiné (maquette Claude Design) ou ancienne vue texte, gardée pour déboguer les règles
  const [textView, setTextView] = useState(false);
  // suite d'un panier interrompue par une invite (le Génie acheté pose une question) : rejouée après la réponse
  const [queue, setQueue] = useState<{ seat: number; actions: Action[] } | null>(null);

  const botRng = useMemo(() => xorshift(Date.now()), []);
  // une instance de bot par place, recréée si on change le type de joueur
  const bots = useRef(new Map<number, { kind: SeatKind; bot: Bot }>());
  function botFor(seat: number, kind: SeatKind): Bot {
    const cur = bots.current.get(seat);
    if (cur && cur.kind === kind) return cur.bot;
    const seed = Math.floor(botRng() * 1e9);
    const bot = kind === 'random' ? createBot('random', seed) : createBot('v2', seed, AI_PROFILES[+kind.slice(3)]);
    bots.current.set(seat, { kind, bot });
    return bot;
  }

  function start(names: string[], seed: number, seats: SeatKind[]) {
    const config = defaultConfig();
    // les humains gardent un Chaudron ou un Génie de la donne de départ en main et l'activent eux-mêmes
    const players = names.map((name, i) => (seats[i] === 'human' ? { name, keepStartBonus: true } : { name }));
    const G = createGame(players, seed, config);
    bots.current.clear();
    setSession({ G, log: { rulesVersion: RULES_VERSION, config, seed, players, actions: [] }, seats });
    setViewer(Math.max(0, seats.indexOf('human')));
    setQueue(null);
    setError(null);
  }

  function push(s: Session, seat: number, action: Action, G: GameState) {
    const log = { ...s.log, actions: [...s.log.actions, { seat, action, at: Date.now() }], result: G.result };
    setSession({ ...s, G, log });
  }

  function dispatch(seat: number, action: Action) {
    if (!session) return;
    try { push(session, seat, action, applyAction(session.G, seat, action)); setError(null); } catch (e) {
      if (e instanceof RuleError) setError(e.message); else throw e;
    }
  }

  /** Plusieurs actions d'affilée (panier du marché) : on s'arrête à la première refusée. */
  function dispatchMany(seat: number, actions: Action[]) {
    if (!session) return;
    let s = session;
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      try {
        const G = applyAction(s.G, seat, action);
        s = { ...s, G, log: { ...s.log, actions: [...s.log.actions, { seat, action, at: Date.now() }], result: G.result } };
        if (G.prompts.length && i < actions.length - 1) {
          setSession(s);
          setQueue({ seat, actions: actions.slice(i + 1) });
          setError(null);
          return;
        }
      } catch (e) {
        if (!(e instanceof RuleError)) throw e;
        setSession(s);
        setError(e.message);
        return;
      }
    }
    setSession(s);
    setError(null);
  }

  function undo() {
    if (!session || !session.log.actions.length) return;
    // revient à la dernière action d'un joueur humain
    const actions = session.log.actions.slice();
    do actions.pop(); while (actions.length && session.seats[actions[actions.length - 1].seat] !== 'human');
    const log = { ...session.log, actions };
    setSession({ ...session, G: replay(log), log });
    setQueue(null);
    setError(null);
  }

  function exportLog() {
    if (!session) return;
    const blob = new Blob([JSON.stringify({ ...session.log, seats: session.seats }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `potion-${session.log.rulesVersion}-${session.log.seed}.json`;
    a.click();
  }

  function importLog(file: File) {
    file.text().then(txt => {
      const log = JSON.parse(txt) as GameLog;
      bots.current.clear();
      setSession({ G: replay(log), log, seats: log.players.map(() => 'human') });
      setViewer(0);
      setQueue(null);
      setError(null);
    }).catch(e => setError(`Journal illisible : ${e.message}`));
  }

  // place à suivre : celle qui doit jouer (si c'est un humain)
  const active = session ? activeSeat(session.G) : 0;
  useEffect(() => {
    if (session && follow && session.seats[active] === 'human') setViewer(active);
  }, [session, follow, active]);

  // reprise du panier une fois l'invite réglée (si c'est toujours au même joueur d'acheter)
  useEffect(() => {
    if (!session || !queue || session.G.prompts.length) return;
    const q = queue;
    setQueue(null);
    if (activeSeat(session.G) === q.seat && session.G.step === 'market') dispatchMany(q.seat, q.actions);
  }, [session, queue]);

  // les IA jouent toutes seules
  useEffect(() => {
    if (!session || hold || session.G.step === 'over' || session.seats[active] === 'human') return;
    const t = setTimeout(() => {
      const s = botFor(active, session.seats[active]).step(session.G);
      push(session, s.seat, s.action, s.state);
    }, speed);
    return () => clearTimeout(t);
  }, [session, active, speed, hold]);

  const vue = useMemo(() => (session ? viewFor(session.G, viewer) : null), [session, viewer]);

  // Statistiques (simulations entre IA), journaux (rejouer, exporter), vue texte : outils de Vincent et Lisa, seulement en développement (npm run dev), pas sur le site public
  if (import.meta.env.DEV && page === 'stats') return <StatsPage onBack={() => setPage('play')} />;
  if (!session) return <Accueil onStart={start} onImport={import.meta.env.DEV ? importLog : undefined} onStats={import.meta.env.DEV ? () => setPage('stats') : undefined} onEnLigne={ouvrirEnLigne} error={error} />;

  const common = {
    G: session.G,
    viewer,
    seats: session.seats,
    follow,
    error,
    speed,
    onSpeed: setSpeed,
    onViewer: setViewer,
    onFollow: setFollow,
    onAction: (a: Action) => dispatch(viewer, a),
    onRandom: () => { const s = randomStep(session.G, botRng); dispatch(s.seat, s.action); },
    onUndo: undo,
    onExport: exportLog,
    // partie terminée : retour direct à l'accueil ; en cours : on demande confirmation
    onQuit: () => { if (session.G.step === 'over' || confirm('Quitter la partie ?')) { setSession(null); setTextView(false); } },
    onSeat: (seat: number, kind: SeatKind) => setSession({ ...session, seats: session.seats.map((k, i) => (i === seat ? kind : k)) }),
  };

  if (import.meta.env.DEV && textView) {
    return (
      <>
        <button className="back-to-board" onClick={() => setTextView(false)}>Revenir au plateau</button>
        <GameScreen {...common} />
      </>
    );
  }
  return (
    <Plateau
      V={vue!}
      viewer={viewer}
      ai={session.seats.map(k => k !== 'human')}
      error={error}
      onAction={common.onAction}
      onActions={as => dispatchMany(viewer, as)}
      onHold={setHold}
      onLeave={common.onQuit}
      solo={{
        seats: session.seats, follow, speed, onViewer: setViewer, onFollow: setFollow, onSpeed: setSpeed,
        onRandom: common.onRandom, onUndo: undo, onExport: import.meta.env.DEV ? exportLog : undefined, onSeat: common.onSeat, onTextView: import.meta.env.DEV ? () => setTextView(true) : undefined,
      }}
    />
  );
}
