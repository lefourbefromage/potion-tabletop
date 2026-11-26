// Tutoriel (#/tutoriel) : une fausse partie sur le vrai plateau, guidée par des bulles.
// Le moteur et le plateau ne changent pas : l'état de départ est rangé par preparation.ts, les adversaires jouent des coups
// imposés, et pendant chaque étape seuls les éléments prévus sont cliquables (filtre des clics posé sur la fenêtre).
// À la fin : finir la partie librement contre les IA (IA v2), ou retour à l'accueil.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RuleError, activeSeat, applyAction, viewFor, type Action, type GameState } from '@potion/rules';
import { Plateau } from '../plateau/Plateau';
import { ETAPES, type Ctx, type Etape } from './etapes';
import { MOI, coupScripte, creerBots, creerTutoriel, sauterALaPleineLune } from './preparation';
import './tutoriel.css';

const AI = [false, true, true];
/** délai entre deux coups des adversaires */
const VITESSE = 650;

function accueil() { window.location.hash = ''; }

export function Tutoriel() {
  const [G, setG] = useState<GameState>(creerTutoriel);
  const [idx, setIdx] = useState(0);
  const [libre, setLibre] = useState(false);
  const [hold, setHold] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // nouveau plateau après le saut dans le temps (pas d'animations rejouées pour les tours sautés)
  const [epoque, setEpoque] = useState(0);
  // relecture régulière du plateau (sélection de cartes, fenêtres ouvertes) pour la bulle et les étapes
  const [tic, setTic] = useState(0);
  const bots = useMemo(creerBots, []);
  const etape: Etape | null = libre ? null : ETAPES[idx];

  useEffect(() => { const t = setInterval(() => setTic(x => x + 1), 200); return () => clearInterval(t); }, []);

  /** passe à l'étape i, en rangeant l'état si elle le demande */
  function allerA(i: number, g: GameState) {
    const e = ETAPES[i];
    setG(e?.entree ? e.entree(g) : g);
    setIdx(i);
    setError(null);
  }

  // étapes qui avancent toutes seules (adversaires qui jouent, fenêtre fermée…)
  useEffect(() => {
    if (etape?.fini?.({ G, hold })) allerA(idx + 1, G);
  }, [G, idx, hold, tic, libre]);

  // les adversaires jouent : coups imposés pendant le tutoriel, IA v2 ensuite
  useEffect(() => {
    if (hold || G.step === 'over' || activeSeat(G) === MOI) return;
    const t = setTimeout(() => {
      const seat = activeSeat(G);
      if (libre) { setG(bots.get(seat)!.step(G).state); return; }
      try { setG(applyAction(G, seat, coupScripte(G))); } catch (e) { if (!(e instanceof RuleError)) throw e; console.error(e); }
    }, VITESSE);
    return () => clearTimeout(t);
  }, [G, hold, libre]);

  /** coups du joueur : pendant le tutoriel, seuls ceux de l'étape sont acceptés */
  function jouer(actions: Action[]) {
    if (etape && !etape.accepte?.(actions, { G })) { setError('Suivez la bulle : ce n’est pas encore le moment.'); return; }
    let g = G;
    for (const a of actions) {
      try { g = applyAction(g, MOI, a); } catch (e) {
        if (!(e instanceof RuleError)) throw e;
        setG(g); setError(e.message); return;
      }
    }
    if (etape) allerA(idx + 1, g); else { setG(g); setError(null); }
  }

  function suivant() {
    if (!etape) return;
    if (etape.saut) { allerA(idx + 1, sauterALaPleineLune(G, bots)); setEpoque(x => x + 1); return; }
    allerA(idx + 1, G);
  }

  // filtre des clics : pendant une étape, seuls la bulle et les éléments permis répondent
  const etapeRef = useRef(etape); etapeRef.current = etape;
  const gRef = useRef(G); gRef.current = G;
  useEffect(() => {
    const filtre = (ev: Event) => {
      const e = etapeRef.current;
      const el = ev.target as Element | null;
      if (!e || !el || !(el instanceof Element)) return;
      if (el.closest('.tuto-bulle, .tuto-quitter')) return;
      if (e.permis?.(el, { G: gRef.current })) return;
      ev.stopPropagation(); ev.preventDefault();
    };
    window.addEventListener('click', filtre, true);
    window.addEventListener('dblclick', filtre, true);
    window.addEventListener('change', filtre, true);
    return () => {
      window.removeEventListener('click', filtre, true);
      window.removeEventListener('dblclick', filtre, true);
      window.removeEventListener('change', filtre, true);
    };
  }, []);

  const vue = useMemo(() => viewFor(G, MOI), [G]);

  return (
    <>
      <Plateau
        key={epoque}
        V={vue}
        viewer={MOI}
        ai={AI}
        error={error}
        onAction={a => jouer([a])}
        onActions={jouer}
        onHold={setHold}
        onLeave={accueil}
        quitLabel="Retour à l'accueil"
      />
      {etape && <Bulle etape={etape} ctx={{ G }} tic={tic} onSuivant={suivant} onLibre={() => { setLibre(true); setError(null); }} />}
      {etape && <div className="tuto-progres" aria-hidden="true"><span style={{ width: `${(100 * idx) / (ETAPES.length - 1)}%` }} /></div>}
      {!libre && <button type="button" className="tuto-quitter" onClick={accueil}>Quitter le tutoriel</button>}
    </>
  );
}

type Rect = { left: number; top: number; width: number; height: number };

/** Bulle qui montre un élément du plateau (anneau lumineux autour), ou au centre de l'écran. */
function Bulle({ etape, ctx, tic, onSuivant, onLibre }: { etape: Etape; ctx: Ctx; tic: number; onSuivant: () => void; onLibre: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cible, setCible] = useState<Rect | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; fleche: 'haut' | 'bas' | null; fx: number } | null>(null);

  useLayoutEffect(() => {
    const el = etape.cible?.(ctx) ?? null;
    const r = el?.getBoundingClientRect();
    const rect = r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    setCible(c => (same(c, rect) ? c : rect));
    const b = ref.current?.getBoundingClientRect();
    const bw = b?.width ?? 380, bh = b?.height ?? 160, m = 14, vw = window.innerWidth, vh = window.innerHeight;
    if (!rect) { setPos({ left: (vw - bw) / 2, top: etape.attente ? 70 : (vh - bh) / 2, fleche: null, fx: 0 }); return; }
    const place = { haut: rect.top - bh - 22, bas: rect.top + rect.height + 22 };
    let side: 'haut' | 'bas' = etape.cote ?? (place.haut > m ? 'haut' : 'bas');
    if (side === 'haut' && place.haut < m) side = 'bas';
    if (side === 'bas' && place.bas + bh > vh - m) side = 'haut';
    const top = Math.max(m, Math.min(vh - bh - m, place[side]));
    const cx = rect.left + rect.width / 2;
    const left = Math.max(m, Math.min(vw - bw - m, cx - bw / 2));
    setPos({ left, top, fleche: side === 'haut' ? 'bas' : 'haut', fx: Math.max(20, Math.min(bw - 20, cx - left)) });
  }, [etape, ctx.G, tic]);

  return (
    <>
      {cible && <div className="tuto-anneau" style={{ left: cible.left - 6, top: cible.top - 6, width: cible.width + 12, height: cible.height + 12 }} aria-hidden="true" />}
      <div ref={ref} className={'tuto-bulle' + (etape.attente ? ' attente' : '') + (pos?.fleche ? ' fleche-' + pos.fleche : '')}
        role="dialog" aria-live="polite" aria-label="Tutoriel"
        style={pos ? { left: pos.left, top: pos.top, ['--fx' as string]: `${pos.fx}px` } : { visibility: 'hidden' }}>
        <div className="tuto-texte">{etape.texte(ctx)}</div>
        {etape.suivant && <div className="tuto-btns"><button type="button" className="bouton" onClick={onSuivant}>{etape.suivant}</button></div>}
        {etape.conclusion && (
          <div className="tuto-btns">
            <button type="button" className="bouton" onClick={onLibre}>Finir la partie <small>librement, contre les IA</small></button>
            <button type="button" className="bouton" onClick={accueil}>Retour à l'accueil</button>
          </div>
        )}
      </div>
    </>
  );
}

const same = (a: Rect | null, b: Rect | null) =>
  a === b || (!!a && !!b && Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1);
