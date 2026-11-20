import { useMemo, useRef, useState } from 'react';
import { AI_PROFILES, ROLES, ROLE_NAME, RULES_VERSION, type GameRecord, type PlayerRecord, type RoleId } from '@potion/rules';
import type { SimJob, SimMessage, SimRequest } from './sim.worker';

// Une couleur fixe par rôle (palette catégorielle de référence, dans l'ordre des rôles).
const ROLE_COLOR: Record<RoleId, string> = {
  ingenieuse: '#2a78d6', glaneuse: '#eb6834', chapardeuse: '#1baf7a', radine: '#eda100',
  archimage: '#e87ba4', alchimiste: '#008300', necromancien: '#6250d6',
};
const S1 = '#2a78d6', S2 = '#eb6834';
const pct = (x: number) => `${Math.round(x * 100)} %`;
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1).replace('.', ',') : '—');
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);

type PlayersMode = '2' | '3' | '4' | '5' | 'mix';

export function StatsPage({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<PlayersMode>('4');
  const [count, setCount] = useState(1000);
  const [reserve, setReserve] = useState(true);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [running, setRunning] = useState<{ total: number; start: number } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<number | 'all'>('all');
  const workers = useRef<Worker[]>([]);

  function stop() { workers.current.forEach(w => w.terminate()); workers.current = []; setRunning(null); }

  function generate() {
    stop();
    const base = Math.floor(Math.random() * 1e9);
    const jobs: SimJob[] = Array.from({ length: count }, (_, i) => ({ n: mode === 'mix' ? 2 + (i % 4) : +mode, seed: (base + i) >>> 0 }));
    const k = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
    const start = performance.now();
    const acc: GameRecord[] = [];
    let done = 0;
    setRecords([]); setError(null); setFilter('all'); setRunning({ total: count, start });
    for (let w = 0; w < k; w++) {
      const worker = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<SimMessage>) => {
        const m = e.data;
        if (m.type === 'records') { acc.push(...m.records); setRecords(acc.slice()); setElapsed(performance.now() - start); }
        if (m.type === 'error') { setError(`Erreur de simulation : ${m.message}`); stop(); }
        if (m.type === 'done') { worker.terminate(); if (++done === k) { workers.current = []; setRunning(null); setElapsed(performance.now() - start); } }
      };
      worker.postMessage({ jobs: jobs.filter((_, i) => i % k === w), reservePlaces: reserve } satisfies SimRequest);
      workers.current.push(worker);
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ rulesVersion: RULES_VERSION, reservePlaces: reserve, records })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `potion-stats-${records.length}.json`; a.click();
  }

  const counts = useMemo(() => [...new Set(records.map(r => r.n))].sort(), [records]);
  const shown = useMemo(() => (filter === 'all' ? records : records.filter(r => r.n === filter)), [records, filter]);

  return (
    <div className="stats">
      <header>
        <strong>Statistiques — parties entre IA v2 ({RULES_VERSION})</strong>
        <span className="spacer" />
        <button onClick={onBack}>Retour</button>
      </header>

      <section className="panel controls">
        <label>Joueurs{' '}
          <select value={mode} onChange={e => setMode(e.target.value as PlayersMode)} disabled={!!running}>
            <option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option>
            <option value="mix">2 à 5 (réparties)</option>
          </select>
        </label>
        <label>Parties{' '}
          <select value={count} onChange={e => setCount(+e.target.value)} disabled={!!running}>
            {[100, 1000, 3000, 5000].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label title="Règle V2.1 : une commande prise garde sa place réservée. Décoché : règle V2 (tableau complété en fin de tour de table).">
          <input type="checkbox" checked={reserve} onChange={e => setReserve(e.target.checked)} disabled={!!running} /> tableau V2.1 (places réservées)
        </label>
        {!running && <button className="primary" onClick={generate}>Générer {count} parties</button>}
        {running && <button onClick={stop}>Arrêter</button>}
        {(running || records.length > 0) && (
          <span className="progress">
            <progress max={running?.total ?? records.length} value={records.length} /> {records.length}/{running?.total ?? records.length} · {f1(elapsed / 1000)} s
          </span>
        )}
        {records.length > 0 && !running && <button onClick={exportJson}>Exporter les résultats (JSON)</button>}
        <p className="muted small">Chaque place est jouée par l'IA v2, avec les 5 styles en rotation (Équilibré, Agressif, Prudent, Opportuniste, Ambitieux). Calcul dans le navigateur, sur plusieurs cœurs.</p>
      </section>
      {error && <div className="error">{error}</div>}

      {counts.length > 1 && (
        <div className="filters">
          Afficher :{' '}
          {(['all', ...counts] as const).map(c => (
            <button key={c} className={filter === c ? 'on' : ''} onClick={() => setFilter(c)}>{c === 'all' ? 'tous' : `${c} joueurs`}</button>
          ))}
        </div>
      )}

      {shown.length > 0 ? <Dashboard records={shown} all={records} byCount={counts.length > 1 && filter === 'all'} /> : !running && <p className="muted">Lancez une génération pour voir les statistiques.</p>}
    </div>
  );
}

function Dashboard({ records, all, byCount }: { records: GameRecord[]; all: GameRecord[]; byCount: boolean }) {
  const players = records.flatMap(r => r.players.map(p => ({ ...p, n: r.n })));
  const fair = avg(records.map(r => 1 / r.n));
  const roleRows = ROLES.map(role => {
    const ps = players.filter(p => p.roles.includes(role));
    return {
      role, count: ps.length, win: avg(ps.map(p => (p.win ? 1 : 0))),
      // part équitable propre aux parties où ce rôle apparaît (mélange de 2 à 5 joueurs)
      fair: avg(ps.map(p => 1 / p.n)),
      score: avg(ps.map(p => p.score)), prestige: avg(ps.map(p => p.prestige)), bonus: avg(ps.map(p => p.bonus)),
      gold: avg(ps.map(p => p.gold)), done: avg(ps.map(p => p.done)),
    };
  });
  const winners = players.filter(p => p.win), losers = players.filter(p => !p.win);
  const phases = records[0]?.players[0]?.goldByPhase.length ?? 8;
  const byPhase = (ps: typeof players, k: 'goldByPhase' | 'prestigeByPhase') => Array.from({ length: phases }, (_, i) => avg(ps.map(p => p[k][i])));
  const maxN = Math.max(...records.map(r => r.n));
  const orderRows = Array.from({ length: maxN }, (_, o) => {
    const ps = players.filter(p => p.order === o);
    return { label: `${o + 1}${o === 0 ? 'er' : 'e'} joueur`, value: avg(ps.map(p => (p.win ? 1 : 0))), fair: avg(ps.map(p => 1 / p.n)), count: ps.length };
  });
  const styleRows = AI_PROFILES.map(pr => {
    const ps = players.filter(p => p.profile === pr.name);
    return { label: pr.name, value: avg(ps.map(p => (p.win ? 1 : 0))), fair: avg(ps.map(p => 1 / p.n)), count: ps.length };
  });
  const rarRows = (['Simple', 'Rare', 'Épique', 'Légendaire'] as const).map(r => ({ label: r, value: avg(players.map(p => p.rarities[r])) }));
  const valByPhase = Array.from({ length: phases }, (_, i) => avg(records.map(r => r.validationsByPhase[i] / r.n)));
  const scores = players.map(p => p.score);
  const attacks = avg(records.map(r => r.attacks));

  return (
    <>
      <div className="kpis">
        <Kpi label="Parties" value={String(records.length)} />
        <Kpi label="Score moyen" value={f1(avg(scores))} sub={`dont ${f1(avg(players.map(p => p.bonus)))} de bonus`} />
        <Kpi label="Score du gagnant" value={f1(avg(winners.map(p => p.score)))} />
        <Kpi label="Or moyen en fin de partie" value={f1(avg(players.map(p => p.gold)))} sub={`gagnants ${f1(avg(winners.map(p => p.gold)))}`} />
        <Kpi label="Commandes validées / joueur" value={f1(avg(players.map(p => p.done)))} />
        <Kpi label="Commandes visibles au tableau" value={f1(avg(records.map(r => r.boardVisible)))} sub="en moyenne, au début des tours" />
        <Kpi label="Attaques / partie" value={f1(attacks)} sub={`${pct(avg(records.map(r => r.attacks ? r.attacksBlocked / r.attacks : 0)))} annulées`} />
        <Kpi label="Écart des scores" value={f1(avg(records.map(r => Math.max(...r.players.map(p => p.score)) - Math.min(...r.players.map(p => p.score)))))} sub="entre 1er et dernier" />
      </div>

      <div className="grid2">
        <Panel title="Victoires par rôle" note={`Trait pointillé : part équitable (${pct(fair)}). Vert : à ±3 points de la part équitable.`}>
          <HBars rows={roleRows.map(r => ({ label: ROLE_NAME[r.role], value: r.win, fair: r.fair, color: ROLE_COLOR[r.role], tip: `${ROLE_NAME[r.role]} : ${pct(r.win)} de victoires sur ${r.count} joueurs (part équitable ${pct(r.fair)})` }))} fmt={pct} max={Math.max(0.6, ...roleRows.map(r => r.win))} status />
        </Panel>
        <Panel title="Score moyen par rôle" note="Prestige des commandes + bonus de fin de rôle.">
          <Legend items={[['Prestige', S1], ['Bonus de rôle', S2]]} />
          <StackBars rows={roleRows.map(r => ({ label: ROLE_NAME[r.role], a: r.prestige, b: r.bonus }))} />
        </Panel>
      </div>

      {byCount && <Panel title="Victoires par rôle et nombre de joueurs" note="Part équitable : 50 / 33 / 25 / 20 %. Vert : à ±3 points.">
        <RoleByCount all={all} />
      </Panel>}

      <div className="grid2">
        <Panel title="Or moyen en fin de partie, par rôle" note="la Radine marque 1 point pour 2 pièces ; pour les autres, l'or restant est perdu.">
          <HBars rows={roleRows.map(r => ({ label: ROLE_NAME[r.role], value: r.gold, color: ROLE_COLOR[r.role], tip: `${ROLE_NAME[r.role]} : ${f1(r.gold)} pièces en fin de partie` }))} fmt={f1} max={Math.max(...roleRows.map(r => r.gold)) * 1.1} />
        </Panel>
        <Panel title="Or au fil des phases" note="Or moyen détenu à la fin de chaque phase.">
          <Legend items={[['Gagnants', S1], ['Autres joueurs', S2]]} />
          <Lines series={[{ name: 'Gagnants', color: S1, values: byPhase(winners, 'goldByPhase') }, { name: 'Autres joueurs', color: S2, values: byPhase(losers, 'goldByPhase') }]} />
        </Panel>
      </div>

      <div className="grid2">
        <Panel title="Prestige au fil des phases" note="Prestige moyen accumulé à la fin de chaque phase (sans les bonus de fin).">
          <Legend items={[['Gagnants', S1], ['Autres joueurs', S2]]} />
          <Lines series={[{ name: 'Gagnants', color: S1, values: byPhase(winners, 'prestigeByPhase') }, { name: 'Autres joueurs', color: S2, values: byPhase(losers, 'prestigeByPhase') }]} />
        </Panel>
        <Panel title="Commandes validées par phase" note="Validations par joueur et par phase.">
          <Columns values={valByPhase} labels={Array.from({ length: phases }, (_, i) => String(i + 1))} fmt={x => x.toFixed(2).replace('.', ',')} color={S1} xTitle="Phase" />
        </Panel>
      </div>

      <div className="grid3">
        <Panel title="Victoires selon l'ordre du tour">
          <HBars rows={orderRows.map(r => ({ label: r.label, value: r.value, fair: r.fair, color: S1, tip: `${r.label} : ${pct(r.value)} sur ${r.count}` }))} fmt={pct} max={0.7} status />
        </Panel>
        <Panel title="Victoires par style d'IA">
          <HBars rows={styleRows.map(r => ({ label: r.label, value: r.value, fair: r.fair, color: S1, tip: `${r.label} : ${pct(r.value)} sur ${r.count}` }))} fmt={pct} max={0.7} status />
        </Panel>
        <Panel title="Commandes validées par rareté" note="Moyenne par joueur et par partie.">
          <HBars rows={rarRows.map(r => ({ label: r.label, value: r.value, color: S1, tip: `${r.label} : ${f1(r.value)} par joueur` }))} fmt={x => x.toFixed(2).replace('.', ',')} max={Math.max(...rarRows.map(r => r.value)) * 1.15} />
        </Panel>
      </div>

      <Panel title="Distribution des scores" note="Nombre de joueurs par tranche de 5 points.">
        <Histogram values={scores} step={5} color={S1} />
      </Panel>

      <Panel title="Tableau par rôle">
        <table className="tbl">
          <thead><tr><th>Rôle</th><th>Joueurs</th><th>Victoires</th><th>Part équitable</th><th>Score</th><th>Prestige</th><th>Bonus</th><th>Or final</th><th>Commandes</th></tr></thead>
          <tbody>{roleRows.map(r => (
            <tr key={r.role}><td><span className="swatch" style={{ background: ROLE_COLOR[r.role] }} />{ROLE_NAME[r.role]}</td><td>{r.count}</td><td><b>{pct(r.win)}</b></td><td>{pct(r.fair)}</td><td>{f1(r.score)}</td><td>{f1(r.prestige)}</td><td>{f1(r.bonus)}</td><td>{f1(r.gold)}</td><td>{f1(r.done)}</td></tr>
          ))}</tbody>
        </table>
      </Panel>
    </>
  );
}

// ---------- éléments de graphique ----------
function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="kpi"><div className="kpi-label">{label}</div><div className="kpi-value">{value}</div>{sub && <div className="kpi-sub">{sub}</div>}</div>;
}
function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <section className="panel chart"><h2>{title}</h2>{note && <p className="muted small">{note}</p>}{children}</section>;
}
function Legend({ items }: { items: [string, string][] }) {
  return <div className="legend">{items.map(([n, c]) => <span key={n}><i style={{ background: c }} />{n}</span>)}</div>;
}
const near = (v: number, fair?: number) => fair != null && Math.abs(v - fair) <= 0.03;

function HBars({ rows, fmt, max, status }: { rows: { label: string; value: number; fair?: number; color: string; tip: string }[]; fmt: (x: number) => string; max: number; status?: boolean }) {
  return (
    <div className="hbars">
      {rows.map(r => (
        <div key={r.label} className="hbar" title={r.tip}>
          <span className="hbar-label">{r.label}</span>
          <span className="hbar-track">
            <span className="hbar-fill" style={{ width: `${Math.max(0, (r.value / max) * 100)}%`, background: r.color }} />
            {r.fair != null && <span className="hbar-fair" style={{ left: `${(r.fair / max) * 100}%` }} />}
          </span>
          <span className={'hbar-value' + (status && r.fair != null ? (near(r.value, r.fair) ? ' ok' : ' off') : '')}>
            {fmt(r.value)}{status && r.fair != null && (near(r.value, r.fair) ? ' ✓' : r.value > r.fair ? ' ▲' : ' ▼')}
          </span>
        </div>
      ))}
    </div>
  );
}

function StackBars({ rows }: { rows: { label: string; a: number; b: number }[] }) {
  const max = Math.max(...rows.map(r => r.a + r.b)) * 1.05;
  return (
    <div className="hbars">
      {rows.map(r => (
        <div key={r.label} className="hbar" title={`${r.label} : ${f1(r.a)} prestige + ${f1(r.b)} bonus = ${f1(r.a + r.b)}`}>
          <span className="hbar-label">{r.label}</span>
          <span className="hbar-track">
            <span className="hbar-fill seg" style={{ width: `${(r.a / max) * 100}%`, background: S1 }} />
            <span className="hbar-fill seg2" style={{ width: `${(r.b / max) * 100}%`, background: S2 }} />
          </span>
          <span className="hbar-value">{f1(r.a + r.b)}</span>
        </div>
      ))}
    </div>
  );
}

function RoleByCount({ all }: { all: GameRecord[] }) {
  const counts = [...new Set(all.map(r => r.n))].sort();
  const cell = (role: RoleId, n: number) => {
    const ps = all.filter(r => r.n === n).flatMap(r => r.players).filter((p: PlayerRecord) => p.roles.includes(role));
    return ps.length ? avg(ps.map(p => (p.win ? 1 : 0))) : NaN;
  };
  return (
    <table className="tbl">
      <thead><tr><th>Rôle</th>{counts.map(n => <th key={n}>{n} joueurs ({pct(1 / n)})</th>)}</tr></thead>
      <tbody>{ROLES.map(role => (
        <tr key={role}><td><span className="swatch" style={{ background: ROLE_COLOR[role] }} />{ROLE_NAME[role]}</td>
          {counts.map(n => { const v = cell(role, n); const ok = near(v, 1 / n); return <td key={n} className={ok ? 'ok' : 'off'}>{Number.isFinite(v) ? pct(v) : '—'} {Number.isFinite(v) && (ok ? '✓' : v > 1 / n ? '▲' : '▼')}</td>; })}
        </tr>
      ))}</tbody>
    </table>
  );
}

const W = 520, H = 200, PAD = { l: 36, r: 12, t: 10, b: 26 };
function niceMax(v: number) { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 2) / 2 * p; }

function Lines({ series }: { series: { name: string; color: string; values: number[] }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = series[0].values.length;
  const max = niceMax(Math.max(...series.flatMap(s => s.values)));
  const x = (i: number) => PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const ticks = [0, max / 2, max];
  return (
    <div className="svgwrap">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHover(null)}>
        {ticks.map(t => <g key={t}><line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" /><text x={PAD.l - 6} y={y(t) + 4} className="axis" textAnchor="end">{Math.round(t)}</text></g>)}
        {Array.from({ length: n }, (_, i) => <text key={i} x={x(i)} y={H - 8} className="axis" textAnchor="middle">{i + 1}</text>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="crosshair" />}
        {series.map(s => <polyline key={s.name} points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />)}
        {hover != null && series.map(s => <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />)}
        {Array.from({ length: n }, (_, i) => <rect key={i} x={x(i) - (W - PAD.l - PAD.r) / (2 * (n - 1))} y={PAD.t} width={(W - PAD.l - PAD.r) / (n - 1)} height={H - PAD.t - PAD.b} fill="transparent" onMouseEnter={() => setHover(i)} />)}
      </svg>
      {hover != null && <div className="tip">Phase {hover + 1} · {series.map(s => `${s.name} : ${f1(s.values[hover])}`).join(' · ')}</div>}
    </div>
  );
}

function Columns({ values, labels, fmt, color, xTitle }: { values: number[]; labels: string[]; fmt: (x: number) => string; color: string; xTitle?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...values));
  const n = values.length, bw = (W - PAD.l - PAD.r) / n;
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  return (
    <div className="svgwrap">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHover(null)}>
        {[0, max / 2, max].map(t => <g key={t}><line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="grid" /><text x={PAD.l - 6} y={y(t) + 4} className="axis" textAnchor="end">{fmt(t)}</text></g>)}
        {values.map((v, i) => (
          <g key={i} onMouseEnter={() => setHover(i)}>
            <rect x={PAD.l + i * bw} y={PAD.t} width={bw} height={H - PAD.t - PAD.b} fill="transparent" />
            <path d={colPath(PAD.l + i * bw + 2, y(v), bw - 4, H - PAD.b - y(v))} fill={color} opacity={hover == null || hover === i ? 1 : 0.55} />
            <text x={PAD.l + i * bw + bw / 2} y={H - 8} className="axis" textAnchor="middle">{labels[i]}</text>
          </g>
        ))}
      </svg>
      {hover != null && <div className="tip">{xTitle ? `${xTitle} ${labels[hover]}` : labels[hover]} : {fmt(values[hover])}</div>}
    </div>
  );
}
/** colonne ancrée sur l'axe, coins arrondis (4 px) côté donnée seulement */
function colPath(x: number, y: number, w: number, h: number) {
  if (h <= 0) return '';
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function Histogram({ values, step, color }: { values: number[]; step: number; color: string }) {
  const lo = Math.floor(Math.min(...values) / step) * step, hi = Math.floor(Math.max(...values) / step) * step;
  const bins: number[] = []; const labels: string[] = [];
  for (let b = lo; b <= hi; b += step) { bins.push(values.filter(v => v >= b && v < b + step).length); labels.push(String(b)); }
  return <Columns values={bins} labels={labels} fmt={x => String(Math.round(x))} color={color} xTitle="Score à partir de" />;
}
