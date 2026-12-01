// Page de démonstration des animations d'attaque (#anim, #anim/souffle, #anim/vol, #anim/gobelin ; #anim/nouvelle-lune : annonce du dernier tour) : rejoue l'animation
// sur un plateau vide, pour les régler une par une sans monter une partie. Curseur « instant » : fige l'animation.
// Vu par la cible : c'est vous qui cliquez (ou non) sur la défense ; vu par l'attaquant : c'est vous qui contrez.
import { useEffect, useState } from 'react';
import type { BonusKind, Card, Command, SortKind } from '@potion/rules';
import { AttaqueChaudron, T, finApres, type AttaqueChaudronKind } from './AttaqueChaudron';
import { AttaqueVol, TV } from './AttaqueVol';
import { AttaqueGobelin, finGobelin } from './AttaqueGobelin';
import { TC, minDecision, type Contre, type DuelAnswer, type ScOutcome } from './DuelCommun';
import { AnimGenie, TGe, type GenieChoix } from './AnimGenie';
import { AnimStagiaire, TSt } from './AnimStagiaire';
import { NouvelleLune } from './NouvelleLune';
import './plateau.css';

const W = 1440, H = 900;
const ing = (f: 'H' | 'O' | 'M' | 'L', i: number): Card => ({ t: 'ing', f, id: `demo-${f}${i}` } as Card);
const CMD: Command = { id: 'c7', rarity: 'Simple', need: { H: 1, O: 1, M: 0, L: 0 } };
type Kind = AttaqueChaudronKind | 'invisibilite' | 'gobelin' | 'genie' | 'stagiaire';
const sortCard = (k: string) => ({ t: 'sort', k, id: 'demo-' + k } as Card);
const DEFENSE: Record<Kind, Card> = { surchauffe: sortCard('souffle'), souffle: sortCard('parefeu'), invisibilite: sortCard('detection'), gobelin: sortCard('parchemin'), genie: sortCard('parchemin'), stagiaire: sortCard('parchemin') };
const DISTRACTION = sortCard('distraction');
type Scenario = 'sans' | 'refus' | 'defense' | 'contre' | 'contre-refus' | 'perm';
const NOMS: Record<Scenario, string> = {
  sans: 'sans défense possible', refus: 'défense possible, refusée', defense: 'défense jouée',
  contre: 'défense jouée, contrée (Distraction)', 'contre-refus': 'défense jouée, contre possible refusé',
  perm: 'protection permanente (Distraction ne la contre pas)',
};
// protection permanente de la cible (la Surchauffe n'en a pas)
const PERM: Partial<Record<Kind, BonusKind>> = { souffle: 'flamme', invisibilite: 'corneille', gobelin: 'mimic' };
const ATTAQUES: Record<Kind, string> = { surchauffe: 'Surchauffe', souffle: 'Souffle glacé', invisibilite: 'Invisibilité (vol)', gobelin: 'Gobelin', genie: 'Génie en bouteille', stagiaire: 'Assistant stagiaire' };
const ATTENTE = 2500;  // celui qu'on ne joue pas « réfléchit » ce temps-là
const ATTENTE_CONTRE = 2000;

/** #anim/nouvelle-lune : l'annonce du dernier tour sur le plateau vide (Rejouer pour la revoir). */
export function DemoNouvelleLune() {
  const [run, setRun] = useState(0);
  const [ouverte, setOuverte] = useState(true);
  const [msg, setMsg] = useState('');
  const [scale, setScale] = useState(() => Math.min(window.innerWidth / W, window.innerHeight / H));
  useEffect(() => {
    const f = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, []);
  return (
    <div className="scene">
      <div className="scene-cadre" style={{ width: W * scale, height: H * scale }}>
        <div className="planches" style={{ transform: `scale(${scale})` }}>
          {ouverte && <NouvelleLune key={run} phase={8} onClose={c => { setOuverte(false); setMsg(c ? 'fermée, « Ne plus montrer » coché (non enregistré ici)' : 'fermée'); }} />}
          <div style={{ position: 'absolute', left: 16, top: 16, zIndex: 100, display: 'flex', gap: 12, alignItems: 'center', background: 'rgba(14,19,32,.92)', padding: '8px 12px', borderRadius: 10, color: '#E3C27E' }}>
            <button type="button" className="btn clair" onClick={() => { setOuverte(true); setMsg(''); setRun(r => r + 1); }}>Rejouer</button>
            <small>{msg}</small>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DemoAnim() {
  const [run, setRun] = useState(0);
  const [k, setK] = useState<Kind>(() => (location.hash.includes('souffle') ? 'souffle' : location.hash.includes('vol') ? 'invisibilite' : location.hash.includes('gobelin') ? 'gobelin' : location.hash.includes('genie') ? 'genie' : location.hash.includes('stagiaire') ? 'stagiaire' : 'surchauffe'));
  const [cible, setCible] = useState(true);
  const [sc, setSc] = useState<Scenario>('sans');
  const [boucle, setBoucle] = useState(false);
  const [fini, setFini] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  // lecture : issue, défense jouée, Distraction jouée
  const [outcome, setOutcome] = useState<ScOutcome>('hit');
  const [defJouee, setDefJouee] = useState(false);
  const [contree, setContree] = useState(false);
  // Génie : choix fait en direct (vous cliquez), ou imposé pour le curseur
  const [geChoix, setGeChoix] = useState<GenieChoix>('pending');
  const [geFige, setGeFige] = useState<'wish' | 'prestige'>('wish');
  // Stagiaire : cartes gardées (vous choisissez si « vu par le lanceur », sinon le lanceur choisit tout seul)
  const [stKept, setStKept] = useState<number[] | null>(null);
  const [scale, setScale] = useState(() => Math.min(window.innerWidth / W, window.innerHeight / H));
  useEffect(() => {
    const f = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, []);

  const defense = sc !== 'sans';
  const isPerm = sc === 'perm' && !!PERM[k];
  const contrePossible = sc === 'contre' || sc === 'contre-refus';
  const finale: ScOutcome = sc === 'defense' || sc === 'contre-refus' || sc === 'perm' ? 'blocked' : 'hit';

  // la cible (ou l'attaquant) qu'on ne joue pas répond tout seul
  const contrer = (oui: boolean) => { if (oui) { setContree(true); setOutcome('hit'); } else setOutcome('blocked'); };
  const defendre = (oui: boolean) => {
    if (!oui) { setOutcome('hit'); return; }
    if (contrePossible) setDefJouee(true); else setOutcome('blocked');
  };
  useEffect(() => {
    if (!defense || isPerm || cible || at != null) return;
    const t = setTimeout(() => defendre(sc !== 'refus'), minDecision(true) + ATTENTE);
    return () => clearTimeout(t);
  }, [run, sc, cible, at != null]);
  useEffect(() => {
    if (!defJouee || !cible || at != null) return;
    const t = setTimeout(() => contrer(sc === 'contre'), ATTENTE_CONTRE);
    return () => clearTimeout(t);
  }, [defJouee, run]);
  useEffect(() => {
    if (k !== 'stagiaire' || cible || at != null) return;
    const t = setTimeout(() => setStKept([1, 3]), TSt.choixMin + ATTENTE);
    return () => clearTimeout(t);
  }, [run, k, cible, at != null]);
  useEffect(() => { if (fini && boucle) { const t = setTimeout(() => rejouer(), 1200); return () => clearTimeout(t); } }, [fini, boucle]);

  // l'issue repart de zéro à chaque lecture (avant le rendu, pour que l'animation ne voie jamais l'ancienne)
  const rejouer = (s2: Scenario = sc) => {
    // protection permanente : elle est là dès le début et bloque tout de suite
    setAt(null); setFini(false); setDefJouee(false); setContree(false); setGeChoix('pending'); setStKept(null);
    setOutcome(s2 === 'sans' ? 'hit' : s2 === 'perm' ? 'blocked' : 'pending'); setRun(r => r + 1);
  };

  // instant figé (curseur) : tout est calculé d'après le scénario
  const defenseAt = minDecision(true) + (isPerm ? 0 : ATTENTE);
  const decideAt = contrePossible ? defenseAt + TC.contreMin + ATTENTE_CONTRE : minDecision(defense) + (defense && !isPerm ? ATTENTE : 0);
  const frozen = at != null;
  const o: ScOutcome = frozen ? (defense && at < decideAt ? 'pending' : finale) : outcome;
  const played = frozen ? contrePossible && at >= defenseAt : defJouee;
  const used = frozen ? sc === 'contre' && at >= decideAt : contree;

  const answer: DuelAnswer | undefined = cible && defense && !isPerm && !frozen && outcome === 'pending' && !defJouee
    ? { card: DEFENSE[k], onAnswer: c => defendre(!!c) } : undefined;
  const contre: Contre = {
    possible: contrePossible, played, used, attackerName: 'Merlin',
    answer: !cible && contrePossible && defJouee && !frozen && outcome === 'pending' ? { card: DISTRACTION, onAnswer: c => contrer(!!c) } : undefined,
  };

  // Surchauffe passée : 1 ingrédient brûlé ; sinon tous les ingrédients restent dans le chaudron
  const brule = k === 'surchauffe' && o === 'hit';
  const burnt = brule ? [ing('O', 1)] : [];
  const back = brule ? [ing('H', 1), ing('M', 2)] : [ing('H', 1), ing('O', 1), ing('M', 2)];
  const volees = [ing('O', 1)];
  const finDe = k === 'gobelin' ? finGobelin(finale, 2) : k === 'invisibilite' ? (finale === 'hit' ? 11000 : TV.defFin) : finApres(finale, 2, k as AttaqueChaudronKind);
  const geDecide = TGe.choixMin + 1500;
  const stDecide = TSt.choixMin + 2000;
  const total = k === 'stagiaire' ? stDecide + TSt.fin + TSt.sortie : k === 'genie' ? geDecide + (geFige === 'wish' ? TGe.finVoeu : TGe.finFortune) + TGe.sortie
    : decideAt + (sc === 'contre' ? TC.yeux : 0) + finDe + T.sortie;
  const CMD_VOEU: Command = { id: 'c34', rarity: 'Légendaire', need: { H: 2, O: 1, M: 1, L: 1 } };

  const key = `${k}${run}${cible}${sc}${frozen}`;
  const common = {
    attacker: 0, target: 2, targetName: 'Ysolde', attackerName: 'Merlin', faces: cible, defense, outcome: o,
    answer, contre, onDone: () => setFini(true), at: at ?? undefined, decideAt, defenseAt, perm: isPerm ? PERM[k] : undefined,
  };

  return (
    <div className="scene">
      <div className="scene-cadre" style={{ width: W * scale, height: H * scale }}>
        <div className="planches" style={{ transform: `scale(${scale})` }}>
          {(!fini || frozen) && k === 'invisibilite' && <AttaqueVol key={key} {...common} handCount={6} stolen={volees} seed={run + 2} />}
          {(!fini || frozen) && k === 'gobelin' && <AttaqueGobelin key={key} {...common} n={2} />}
          {(!fini || frozen) && k === 'genie' && (
            <AnimGenie key={key + geFige} seat={0} name="Merlin" pts={8} cmd={CMD_VOEU} cmdPts={18}
              choix={frozen ? (at < geDecide ? 'pending' : geFige) : geChoix}
              onChoose={frozen ? undefined : c => setGeChoix(c)} onDone={() => setFini(true)} at={at ?? undefined} decideAt={geDecide} />
          )}
          {(!fini || frozen) && k === 'stagiaire' && (
            <AnimStagiaire key={key} seat={0} name="Merlin" keep={2}
              cards={cible ? [ing('O', 1), sortCard('distraction'), ing('H', 1), ing('O', 2)] : [null, null, null, null]}
              kept={frozen ? (at < stDecide ? null : [1, 3]) : stKept}
              onValidate={cible && !frozen ? idx => setStKept(idx) : undefined} lanceur={cible} onDone={() => setFini(true)} at={at ?? undefined} decideAt={stDecide} />
          )}
          {(!fini || frozen) && k !== 'invisibilite' && k !== 'gobelin' && k !== 'genie' && k !== 'stagiaire' && (
            <AttaqueChaudron key={key} {...common} k={k as AttaqueChaudronKind} cmd={CMD} burnt={burnt} back={cible ? back : back.map(() => null)} />
          )}
          <div style={{ position: 'absolute', left: 16, bottom: 16, zIndex: 100, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', maxWidth: 1400, background: 'rgba(14,19,32,.92)', padding: '8px 12px', borderRadius: 10, color: '#E3C27E' }}>
            <select value={k} onChange={e => { setK(e.target.value as Kind); rejouer(); }}>
              {(Object.keys(ATTAQUES) as Kind[]).map(x => <option key={x} value={x}>{ATTAQUES[x]}</option>)}
            </select>
            {k === 'stagiaire' ? <small>« vu par la cible » = vu par le lanceur (faces, vous choisissez)</small> : k === 'genie'
              ? <select value={geFige} onChange={e => setGeFige(e.target.value as 'wish' | 'prestige')} title="choix montré par le curseur (en lecture, vous cliquez)">
                  <option value="wish">curseur : Vœu (commande gratuite)</option><option value="prestige">curseur : Fortune (prestige)</option>
                </select>
              : <select value={sc} onChange={e => { setSc(e.target.value as Scenario); rejouer(e.target.value as Scenario); }}>
                  {(Object.keys(NOMS) as Scenario[]).filter(x => !x.startsWith('perm') || PERM[k]).map(x => <option key={x} value={x}>{NOMS[x]}</option>)}
                </select>}
            <button type="button" className="btn clair" onClick={() => rejouer()}>Rejouer</button>
            <label><input type="checkbox" checked={boucle} onChange={e => setBoucle(e.target.checked)} /> en boucle</label>
            <label><input type="checkbox" checked={cible} onChange={e => { setCible(e.target.checked); rejouer(); }} /> vu par la cible</label>
            <label>instant <input type="range" min={0} max={total} step={50} value={at ?? 0} onChange={e => setAt(+e.target.value)} style={{ width: 240, verticalAlign: 'middle' }} /> {frozen ? `${(at / 1000).toFixed(2)} s` : 'lecture'}</label>
            {defense && <small>{cible ? 'vu par la cible : vous cliquez (ou non) sur la défense' : contrePossible ? 'vu par l’attaquant : vous contrez (ou non) avec Distraction' : ''}</small>}
          </div>
        </div>
      </div>
    </div>
  );
}
