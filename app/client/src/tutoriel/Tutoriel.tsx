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

const AI = [false, true, true, true];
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
  // pendant le tutoriel, l'aperçu des cartes (loupe) passe au-dessus du voile
  useEffect(() => { document.body.classList.toggle('tuto-actif', !libre); return () => document.body.classList.remove('tuto-actif'); }, [libre]);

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
type Pos = { left: number; top: number; fleche: 'haut' | 'bas' | 'gauche' | 'droite' | null; f: number };

/** marge autour des éléments montrés (trou dans le voile) */
const MARGE = 12;
/** boutons et cartes : ils brillent eux-mêmes ; les zones ont un cadre lumineux */
const BRILLE = '.bouton, .carte, button';

/**
 * Bulle du tutoriel : le plateau est assombri, sauf les éléments montrés (trous dans le voile).
 * Boutons et cartes brillent (attribut data-tuto-glow, que React ne touche pas) ; les zones ont un cadre lumineux.
 */
function Bulle({ etape, ctx, tic, onSuivant, onLibre }: { etape: Etape; ctx: Ctx; tic: number; onSuivant: () => void; onLibre: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [trous, setTrous] = useState<Rect[]>([]);
  const [cadres, setCadres] = useState<Rect[]>([]);
  const [pos, setPos] = useState<Pos | null>(null);
  const brillent = useRef<Element[]>([]);

  useLayoutEffect(() => {
    const c = etape.cible?.(ctx) ?? null;
    const els = (Array.isArray(c) ? c : [c]).filter((e): e is Element => !!e && e.getBoundingClientRect().width > 0);
    // éléments qui brillent : on pose l'attribut sur les nouveaux, on l'enlève des anciens
    const glow = els.filter(e => e.matches(BRILLE));
    for (const e of brillent.current) if (!glow.includes(e)) e.removeAttribute('data-tuto-glow');
    for (const e of glow) e.setAttribute('data-tuto-glow', '');
    brillent.current = glow;
    // survol imposé (carrefour : la moitié du bon côté reste mise en avant)
    const sv = etape.survol?.();
    const cote = sv?.classList.contains('gauche') ? 'foret' : 'village';
    if (sv && !sv.closest('.carrefour')?.classList.contains(cote)) sv.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }));

    let rects = els.map(visible);
    let zones = els.filter(e => !glow.includes(e)).map(visible);
    // un seul cadre autour de l'ensemble (bloc de la pleine lune : texte + carte)
    if (etape.ensemble && rects.length) { rects = [englobe(rects)]; zones = rects; }
    setTrous(t => (sameAll(t, rects) ? t : rects));
    setCadres(t => (sameAll(t, zones) ? t : zones));

    const b = ref.current?.getBoundingClientRect();
    const bw = b?.width ?? 420, bh = b?.height ?? 180, m = 14, g = 24, vw = window.innerWidth, vh = window.innerHeight;
    if (!rects.length) { setPos({ left: (vw - bw) / 2, top: etape.attente ? 70 : (vh - bh) / 2, fleche: null, f: 0 }); return; }
    // rectangle qui englobe tout ce qui est montré
    const L = Math.min(...rects.map(r => r.left)) - MARGE, T = Math.min(...rects.map(r => r.top)) - MARGE;
    const R = Math.max(...rects.map(r => r.left + r.width)) + MARGE, B = Math.max(...rects.map(r => r.top + r.height)) + MARGE;
    const cx = (L + R) / 2, cy = (T + B) / 2;
    const clampX = (x: number) => Math.max(m, Math.min(vw - bw - m, x));
    const clampY = (y: number) => Math.max(m, Math.min(vh - bh - m, y));
    const essais: Pos[] = [];
    const haut = { left: clampX(cx - bw / 2), top: T - bh - g, fleche: 'bas' as const };
    const bas = { left: clampX(cx - bw / 2), top: B + g, fleche: 'haut' as const };
    const gauche = { left: L - bw - g, top: clampY(cy - bh / 2), fleche: 'droite' as const };
    const droite = { left: R + g, top: clampY(cy - bh / 2), fleche: 'gauche' as const };
    const ordre = etape.cote === 'bas' ? [bas, haut, droite, gauche] : etape.cote === 'cote' ? [droite, gauche, haut, bas] : [haut, bas, droite, gauche];
    for (const o of ordre) {
      const ok = o.top >= m && o.top + bh <= vh - m && o.left >= m && o.left + bw <= vw - m;
      const vertical = o.fleche === 'haut' || o.fleche === 'bas';
      if (ok) essais.push({ ...o, f: vertical ? Math.max(24, Math.min(bw - 24, cx - o.left)) : Math.max(24, Math.min(bh - 24, cy - o.top)) });
    }
    setPos(essais[0] ?? { left: clampX(cx - bw / 2), top: m, fleche: null, f: 0 });
  }, [etape, ctx.G, tic]);
  // en quittant le tutoriel, plus rien ne brille
  useEffect(() => () => { brillent.current.forEach(e => e.removeAttribute('data-tuto-glow')); brillent.current = []; }, []);

  const sombre = !etape.attente;
  return (
    <>
      {sombre && (
        <svg className="tuto-voile" aria-hidden="true">
          <defs>
            <mask id="tuto-trous">
              <rect width="100%" height="100%" fill="white" />
              {trous.map((r, i) => <rect key={i} x={r.left - MARGE} y={r.top - MARGE} width={r.width + 2 * MARGE} height={r.height + 2 * MARGE} rx={16} fill="black" />)}
            </mask>
          </defs>
          <rect width="100%" height="100%" mask="url(#tuto-trous)" />
        </svg>
      )}
      {cadres.map((r, i) => <div key={i} className="tuto-anneau" style={{ left: r.left - MARGE, top: r.top - MARGE, width: r.width + 2 * MARGE, height: r.height + 2 * MARGE }} aria-hidden="true" />)}
      <div ref={ref} className={'tuto-bulle' + (etape.attente ? ' attente' : '') + (pos?.fleche ? ' fleche-' + pos.fleche : '')}
        role="dialog" aria-live="polite" aria-label="Tutoriel"
        style={pos ? { left: pos.left, top: pos.top, ['--f' as string]: `${pos.f}px` } : { visibility: 'hidden' }}>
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

/**
 * Partie visible d'un élément : dans la main en éventail, une carte est en partie couverte par la suivante,
 * le trou du voile s'arrête donc au bord de la carte suivante (sinon elle serait éclairée aussi).
 */
function visible(e: Element): Rect {
  const r = e.getBoundingClientRect();
  const rect = { left: r.left, top: r.top, width: r.width, height: r.height };
  if (!e.closest('.main')) return rect;
  const cartes = [...document.querySelectorAll('.main .carte')];
  const suivante = cartes[cartes.indexOf(e) + 1]?.getBoundingClientRect();
  if (suivante && suivante.left < r.right) rect.width = Math.max(24, suivante.left - r.left - MARGE);
  return rect;
}

function englobe(rs: Rect[]): Rect {
  const left = Math.min(...rs.map(r => r.left)), top = Math.min(...rs.map(r => r.top));
  return { left, top, width: Math.max(...rs.map(r => r.left + r.width)) - left, height: Math.max(...rs.map(r => r.top + r.height)) - top };
}

const same = (a: Rect, b: Rect) =>
  Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;
const sameAll = (a: Rect[], b: Rect[]) => a.length === b.length && a.every((r, i) => same(r, b[i]));
