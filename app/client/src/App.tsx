import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AI_PROFILES, RULES_VERSION, RuleError, activeSeat, applyAction, createBot, createGame, defaultConfig, randomStep, replay,
  type Action, type Bot, type GameLog, type GameState,
} from '@potion/rules';
import { GameScreen } from './Game';
import { SeatSelect, type SeatKind } from './seats';

type Session = { G: GameState; log: GameLog; seats: SeatKind[] };

function xorshift(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState(0);
  const [follow, setFollow] = useState(true);
  const [speed, setSpeed] = useState(300);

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
    const players = names.map(name => ({ name }));
    const G = createGame(players, seed, config);
    bots.current.clear();
    setSession({ G, log: { rulesVersion: RULES_VERSION, config, seed, players, actions: [] }, seats });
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

  function undo() {
    if (!session || !session.log.actions.length) return;
    // revient à la dernière action d'un joueur humain
    const actions = session.log.actions.slice();
    do actions.pop(); while (actions.length && session.seats[actions[actions.length - 1].seat] !== 'human');
    const log = { ...session.log, actions };
    setSession({ ...session, G: replay(log), log });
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
      setError(null);
    }).catch(e => setError(`Journal illisible : ${e.message}`));
  }

  // place à suivre : celle qui doit jouer (si c'est un humain)
  const active = session ? activeSeat(session.G) : 0;
  useEffect(() => {
    if (session && follow && session.seats[active] === 'human') setViewer(active);
  }, [session, follow, active]);

  // les IA jouent toutes seules
  useEffect(() => {
    if (!session || session.G.step === 'over' || session.seats[active] === 'human') return;
    const t = setTimeout(() => {
      const s = botFor(active, session.seats[active]).step(session.G);
      push(session, s.seat, s.action, s.state);
    }, speed);
    return () => clearTimeout(t);
  }, [session, active, speed]);

  if (!session) return <Setup onStart={start} onImport={importLog} error={error} />;

  return (
    <GameScreen
      G={session.G}
      viewer={viewer}
      seats={session.seats}
      follow={follow}
      error={error}
      speed={speed}
      onSpeed={setSpeed}
      onViewer={setViewer}
      onFollow={setFollow}
      onAction={a => dispatch(viewer, a)}
      onRandom={() => { const s = randomStep(session.G, botRng); dispatch(s.seat, s.action); }}
      onUndo={undo}
      onExport={exportLog}
      onQuit={() => { if (confirm('Quitter la partie ?')) setSession(null); }}
      onSeat={(seat, kind) => setSession({ ...session, seats: session.seats.map((k, i) => (i === seat ? kind : k)) })}
    />
  );
}

function Setup({ onStart, onImport, error }: { onStart: (n: string[], seed: number, seats: SeatKind[]) => void; onImport: (f: File) => void; error: string | null }) {
  const [n, setN] = useState(3);
  const [names, setNames] = useState(['Vincent', 'Lisa', 'Joueur 3', 'Joueur 4', 'Joueur 5']);
  const [seats, setSeats] = useState<SeatKind[]>(['human', 'v2:0', 'v2:1', 'v2:2', 'v2:4']);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  return (
    <div className="setup">
      <h1>Potion — prototype des règles ({RULES_VERSION})</h1>
      <p className="muted">Partie locale sur un seul écran, sans design. Le client utilise le même moteur que le futur serveur.</p>
      <label>Nombre de joueurs{' '}
        <select value={n} onChange={e => setN(+e.target.value)}>{[2, 3, 4, 5].map(k => <option key={k}>{k}</option>)}</select>
      </label>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="row">
          <input value={names[i]} onChange={e => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
          <SeatSelect value={seats[i]} onChange={k => setSeats(seats.map((x, j) => (j === i ? k : x)))} />
        </div>
      ))}
      <p className="muted small">IA aléatoire : joue n'importe quel coup autorisé. IA v2 : l'IA du simulateur ; le style change son goût pour les attaques et pour son bonus de rôle.</p>
      <label>Graine <input type="number" value={seed} onChange={e => setSeed(+e.target.value)} /></label>
      <div className="row">
        <button className="primary" onClick={() => onStart(names.slice(0, n), seed, seats.slice(0, n))}>Commencer</button>
        <label className="file">Rejouer un journal… <input type="file" accept=".json" onChange={e => e.target.files?.[0] && onImport(e.target.files[0])} /></label>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
