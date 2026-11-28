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
    if (hold || G.step === 'over' || activeSeat(G) === MOI || etape?.bloqueIA) return;
    const t = setTimeout(() => {
      const seat = activeSeat(G);
      if (libre) { setG(bots.get(seat)!.step(G).state); return; }
      try { setG(applyAction(G, seat, coupScripte(G))); } catch (e) { if (!(e instanceof RuleError)) throw e; console.error(e); }
    }, VITESSE);
    return () => clearTimeout(t);
  }, [G, hold, libre, idx]);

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
        robotsIA={false}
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
/** forme d'un élément montré : rectangle (avant rotation) autour de son centre, inclinaison, arrondi */
type Forme = Rect & { cx: number; cy: number; angle: number; rx: number; sorte: 'carte' | 'bouton' | 'zone'; img?: string };
type Pos = { left: number; top: number; fleche: 'haut' | 'bas' | 'gauche' | 'droite' | null; f: number };

/** marge autour des zones montrées (trou dans le voile et cadre) */
const MARGE = 12;

/**
 * Bulle du tutoriel : le plateau est assombri, sauf les éléments montrés (trous dans le voile).
 * Une carte est découpée pile à son bord (inclinaison comprise) et un halo brille autour, par-dessus le voile.
 * Un bouton en ruban est découpé à la forme de son image, avec la même lueur. Une zone a un cadre lumineux.
 */
function Bulle({ etape, ctx, tic, onSuivant, onLibre }: { etape: Etape; ctx: Ctx; tic: number; onSuivant: () => void; onLibre: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [formes, setFormes] = useState<Forme[]>([]);
  // formes dessinées dans l'ordre d'empilement : éléments montrés (trou) et, dans la main en éventail,
  // cartes non montrées posées par-dessus une carte montrée (elles restent dans l'ombre)
  const [calques, setCalques] = useState<Calque[]>([]);
  const [pos, setPos] = useState<Pos | null>(null);
  const brillent = useRef<Element[]>([]);

  useLayoutEffect(() => {
    const c = etape.cible?.(ctx) ?? null;
    const els = (Array.isArray(c) ? c : [c]).filter((e): e is Element => !!e && e.getBoundingClientRect().width > 0);
    // éléments montrés : seuls à réagir au survol (attribut data-tuto-cible).
    // On pose les attributs sur les nouveaux et on les enlève des anciens (React ne touche pas ces attributs).
    for (const e of brillent.current) if (!els.includes(e)) e.removeAttribute('data-tuto-cible');
    for (const e of els) e.setAttribute('data-tuto-cible', '');
    brillent.current = els;
    // survol imposé (carrefour : la moitié du bon côté reste mise en avant)
    const sv = etape.survol?.();
    const cote = sv?.classList.contains('gauche') ? 'foret' : 'village';
    if (sv && !sv.closest('.carrefour')?.classList.contains(cote)) sv.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body }));

    const boites = els.map(e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; });
    // un seul cadre autour de l'ensemble (bloc de la pleine lune : texte + carte)
    const fs = etape.ensemble && boites.length ? [zone(englobe(boites))] : els.map(forme);
    setFormes(t => (sameAll(t, fs) ? t : fs));
    const cs = etape.ensemble ? fs.map(f => ({ ...f, trou: true })) : empiler(els);
    setCalques(t => (sameAll(t, cs) && t.every((x, i) => x.trou === cs[i].trou) ? t : cs));

    const b = ref.current?.getBoundingClientRect();
    const bw = b?.width ?? 420, bh = b?.height ?? 180, m = 14, g = 24, vw = window.innerWidth, vh = window.innerHeight;
    // la bulle se place à côté de l'élément d'ancrage s'il y en a un (la commande), sinon de l'ensemble montré
    const a = etape.ancre?.(ctx)?.getBoundingClientRect();
    if (a && a.width > 0) boites.splice(0, boites.length, { left: a.left, top: a.top, width: a.width, height: a.height });
    if (!boites.length) { setPos({ left: (vw - bw) / 2, top: etape.attente ? 70 : (vh - bh) / 2, fleche: null, f: 0 }); return; }
    // rectangle qui englobe tout ce qui est montré
    const L = Math.min(...boites.map(r => r.left)) - MARGE, T = Math.min(...boites.map(r => r.top)) - MARGE;
    const R = Math.max(...boites.map(r => r.left + r.width)) + MARGE, B = Math.max(...boites.map(r => r.top + r.height)) + MARGE;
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
  // en quittant le tutoriel, le plateau réagit de nouveau partout
  useEffect(() => () => { brillent.current.forEach(e => e.removeAttribute('data-tuto-cible')); brillent.current = []; }, []);

  const sombre = !etape.attente && !etape.sansVoile;
  return (
    <>
      {sombre && (
        <svg className="tuto-voile" aria-hidden="true">
          <defs>
            {/* une image (ruban) passée en noir ou en blanc, en gardant sa transparence : elle marque le masque à sa forme */}
            <filter id="tuto-noir"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /></filter>
            <filter id="tuto-blanc"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" /></filter>
            {/* voile : percé aux éléments montrés, refermé sur les cartes posées par-dessus (dans l'ordre d'empilement) */}
            <mask id="tuto-trous">
              <rect width="100%" height="100%" fill="white" />
              {calques.map((f, i) => <Dessin key={i} f={f} couleur={f.trou ? 'noir' : 'blanc'} />)}
            </mask>
            {/* partie éclairée (sans les zones, qui ont leur cadre) : la lueur l'entoure */}
            <mask id="tuto-eclaire">
              <rect width="100%" height="100%" fill="black" />
              {calques.filter(f => f.sorte !== 'zone').map((f, i) => <Dessin key={i} f={f} couleur={f.trou ? 'blanc' : 'noir'} />)}
            </mask>
          </defs>
          <rect width="100%" height="100%" mask="url(#tuto-trous)" />
        </svg>
      )}
      {/* lueur par-dessus le voile, autour de toute la partie éclairée (une seule lueur pour les formes qui se touchent),
          dessinée par un filtre SVG : forme élargie et floutée, moins la forme elle-même */}
      {sombre && formes.some(f => f.sorte !== 'zone') && (
        <svg className="tuto-lueur" aria-hidden="true">
          <defs>
            <filter id="tuto-lueur-f" x="-20%" y="-20%" width="140%" height="140%">
              <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="large" />
              <feGaussianBlur in="large" stdDeviation="9" result="flou" />
              <feMerge result="halo"><feMergeNode in="flou" /><feMergeNode in="flou" /><feMergeNode in="large" /></feMerge>
              <feFlood floodColor="#F3CF84" />
              <feComposite in2="halo" operator="in" result="or" />
              <feComposite in="or" in2="SourceAlpha" operator="out" />
            </filter>
          </defs>
          <g filter="url(#tuto-lueur-f)">
            <rect width="100%" height="100%" mask="url(#tuto-eclaire)" />
          </g>
        </svg>
      )}
      {/* cadre des zones */}
      {formes.filter(f => f.sorte === 'zone').map((f, i) => (
        <div key={i} className="tuto-anneau" aria-hidden="true" style={{ left: f.left, top: f.top, width: f.width, height: f.height, borderRadius: f.rx }} />
      ))}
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

// cartes, pastilles (« Sous la pile à la fin du tour ») et panier : découpés à leur forme exacte, avec la lueur
const sorteDe = (e: Element): Forme['sorte'] => (e.matches('.carte, .pastille-place, .panier') ? 'carte' : e.matches('.bouton, button') ? 'bouton' : 'zone');

type Calque = Forme & { trou: boolean };

/** Forme dans un masque SVG, en noir ou en blanc : rectangle arrondi (incliné), ou image du bouton (ruban) à sa forme. */
function Dessin({ f, couleur }: { f: Forme; couleur: 'noir' | 'blanc' }) {
  if (f.img) return <image href={f.img} x={f.left} y={f.top} width={f.width} height={f.height} preserveAspectRatio="none" filter={`url(#tuto-${couleur})`} />;
  return <rect x={f.left} y={f.top} width={f.width} height={f.height} rx={f.rx} fill={couleur === 'noir' ? 'black' : 'white'} transform={f.angle ? `rotate(${f.angle} ${f.cx} ${f.cy})` : undefined} />;
}

/**
 * Formes dans l'ordre d'empilement : d'abord les éléments montrés hors de la main, puis les cartes de la main de bas
 * en haut (z-index de leur place dans l'éventail) ; une carte montrée perce le voile, une carte non montrée posée
 * au-dessus d'une carte montrée le referme (là où elle la couvre, et seulement là).
 */
function empiler(cibles: Element[]): Calque[] {
  const main = [...document.querySelectorAll('.main .carte')];
  const z = (c: Element) => Number(getComputedStyle(c.closest('.main-carte') ?? c).zIndex) || 0;
  const hors = cibles.filter(c => !main.includes(c)).map(c => ({ ...forme(c), trou: true }));
  const pile = main.map((c, i) => ({ c, i, z: z(c) })).sort((a, b) => a.z - b.z || a.i - b.i);
  const premiere = pile.findIndex(x => cibles.includes(x.c));
  if (premiere < 0) return hors;
  return [...hors, ...pile.slice(premiere).map(x => ({ ...forme(x.c), trou: cibles.includes(x.c) }))];
}

/** zone rectangulaire, agrandie de la marge */
function zone(r: Rect): Forme {
  return { left: r.left - MARGE, top: r.top - MARGE, width: r.width + 2 * MARGE, height: r.height + 2 * MARGE,
    cx: r.left + r.width / 2, cy: r.top + r.height / 2, angle: 0, rx: 16, sorte: 'zone' };
}

/**
 * Forme d'un élément à l'écran. Carte : sa taille, son arrondi et son inclinaison réels (rotations et échelle des parents
 * cumulées), centrée sur sa boîte à l'écran. Bouton : sa boîte (et son image de fond). Zone : sa boîte avec une marge.
 */
function forme(e: Element): Forme {
  const r = e.getBoundingClientRect();
  const sorte = sorteDe(e);
  if (sorte === 'zone') return zone(r);
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (sorte === 'bouton') {
    // bouton en ruban : sa forme est celle de son image de fond (étirée à la taille du bouton)
    const img = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(e).backgroundImage)?.[1];
    return { left: r.left, top: r.top, width: r.width, height: r.height, cx, cy, angle: 0, rx: 10, sorte, img };
  }
  let angle = 0, s = 1;
  for (let a: Element | null = e; a && a !== document.body; a = a.parentElement) {
    const t = getComputedStyle(a).transform;
    if (t && t !== 'none') { const m = new DOMMatrix(t); angle += (Math.atan2(m.b, m.a) * 180) / Math.PI; s *= Math.hypot(m.a, m.b); }
  }
  const he = e as HTMLElement;
  const w = he.offsetWidth * s, h = he.offsetHeight * s;
  return { left: cx - w / 2, top: cy - h / 2, width: w, height: h, cx, cy, angle, rx: (parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0) * s, sorte };
}

function englobe(rs: Rect[]): Rect {
  const left = Math.min(...rs.map(r => r.left)), top = Math.min(...rs.map(r => r.top));
  return { left, top, width: Math.max(...rs.map(r => r.left + r.width)) - left, height: Math.max(...rs.map(r => r.top + r.height)) - top };
}

const same = (a: Forme, b: Forme) =>
  Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1
  && Math.abs(a.angle - b.angle) < 0.2 && a.sorte === b.sorte;
const sameAll = (a: Forme[], b: Forme[]) => a.length === b.length && a.every((r, i) => same(r, b[i]));
