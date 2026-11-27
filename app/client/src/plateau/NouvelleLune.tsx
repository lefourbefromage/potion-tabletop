// Annonce du dernier tour (nouvelle lune) : la lune noire se lève dans la brume, le sablier de la décoction part en fumée.
// Rappelle ce qui change pendant ce tour de table : toute potion posée est validée tout de suite, le marché est fermé.
// « Ne plus montrer » est retenu dans le navigateur (localStorage). Démo : #anim/nouvelle-lune.
import { useMemo, useState, type CSSProperties } from 'react';
import './nouvelle-lune.css';

export const NL_CACHER = 'potion.cacherNouvelleLune';
const T_SORTIE = 600;

// tuile de brume : bruit fractal raccordable (stitchTiles), converti en voile bleuté transparent
function tuileBrume(fx: number, fy: number, graine: number, alpha: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='500'>`
    + `<filter id='f' x='0' y='0' width='100%' height='100%'>`
    + `<feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='4' seed='${graine}' stitchTiles='stitch'/>`
    + `<feColorMatrix values='0 0 0 0 .78  0 0 0 0 .82  0 0 0 0 .95  0 0 0 ${alpha} ${-alpha * .5}'/>`
    + `</filter><rect width='100%' height='100%' filter='url(#f)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const BRUMES = [tuileBrume(.0025, .009, 3, 2.2), tuileBrume(.0035, .012, 8, 2.4), tuileBrume(.004, .014, 15, 2.6)];

export function NouvelleLune({ phase, onClose }: { phase: number; onClose: (cacher: boolean) => void }) {
  const [cacher, setCacher] = useState(false);
  const [sortie, setSortie] = useState(false);
  const deco = useMemo(() => ({
    etoiles: Array.from({ length: 90 }, () => ({
      left: Math.random() * 100 + '%', top: Math.random() * 62 + '%',
      size: Math.random() < .2 ? 3 : 2, delay: (Math.random() * 3).toFixed(2) + 's',
    })),
    fumee: (n: number, d0: number) => Array.from({ length: n }, (_, i) => ({
      left: (i / (n - 1)) * 100 - 22 + '%',
      animationDelay: `${(d0 + Math.random() * .8).toFixed(2)}s, ${(Math.random() * -9).toFixed(2)}s`,
    })),
    poussiere: Array.from({ length: 26 }, () => {
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 120;
      return { x: Math.cos(a) * r + 'px', y: Math.sin(a) * r * .6 - 70 + 'px', delay: (3.3 + Math.random() * .4).toFixed(2) + 's' };
    }),
  }), []);
  const fumeeArriere = useMemo(() => deco.fumee(7, 0), [deco]);
  const fumeeAvant = useMemo(() => deco.fumee(5, .3), [deco]);

  const fermer = () => {
    if (sortie) return;
    setSortie(true);
    setTimeout(() => onClose(cacher), T_SORTIE);
  };

  return (
    <div className={'nl' + (sortie ? ' sortie' : '')} role="dialog" aria-modal="true" aria-labelledby="nl-titre">
      <div className="nl-voile" />
      <div className="nl-etoiles">
        {deco.etoiles.map((s, i) => <i key={i} style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay }} />)}
      </div>
      <div className="nl-fumee">{fumeeArriere.map((s, i) => <span key={i} style={s} />)}</div>
      <div className="nl-brume b1" style={{ backgroundImage: BRUMES[0] }} />
      <div className="nl-brume b2" style={{ backgroundImage: BRUMES[1] }} />

      <div className="nl-lune">
        <div className="nl-halo" />
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <radialGradient id="nl-disque" cx="38%" cy="34%" r="75%">
              <stop offset="0" stopColor="#2a3350" /><stop offset=".7" stopColor="#151b2e" /><stop offset="1" stopColor="#0b0f1c" />
            </radialGradient>
            <filter id="nl-lueur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
          </defs>
          {/* la lune noire n'est vue que par son liseré d'or */}
          <circle cx="100" cy="100" r="92" fill="none" stroke="#E3C27E" strokeWidth="5" filter="url(#nl-lueur)" opacity=".85" />
          <circle cx="100" cy="100" r="90" fill="url(#nl-disque)" />
          <circle cx="100" cy="100" r="90" fill="none" stroke="#E3C27E" strokeWidth="1.5" opacity=".9" />
          <g fill="#0a0e1a" opacity=".55">
            <circle cx="70" cy="80" r="14" /><circle cx="120" cy="64" r="8" /><circle cx="128" cy="118" r="18" />
            <circle cx="80" cy="134" r="9" /><circle cx="104" cy="96" r="5" />
          </g>
        </svg>
      </div>

      <div className="nl-textes">
        <div className="nl-surtitre nl-apparait" style={{ animationDelay: '1.3s' }}>Phase {phase} · Dernier tour</div>
        <h1 id="nl-titre" className="nl-apparait" style={{ animationDelay: '1.55s' }}>La nouvelle lune se lève</h1>

        <div className="nl-decoction">
          <svg className="nl-sablier" viewBox="0 0 84 120" aria-hidden="true">
            <g fill="none" stroke="#E3C27E" strokeWidth="4" strokeLinecap="round">
              <path d="M10 6h64M10 114h64" strokeWidth="6" />
              <path d="M18 8c0 30 22 36 22 52S18 82 18 112M66 8c0 30-22 36-22 52s22 22 22 52" />
            </g>
            <path d="M24 22h36c-3 16-14 22-18 30-4-8-15-14-18-30z" fill="#E3C27E" opacity=".75" />
            <path d="M22 108c4-14 14-18 20-22 6 4 16 8 20 22z" fill="#E3C27E" opacity=".75" />
            <g className="grain" fill="#E3C27E"><circle cx="42" cy="62" r="1.6" /><circle cx="42" cy="72" r="1.6" /><circle cx="42" cy="82" r="1.6" /></g>
          </svg>
          <div className="nl-poussiere">
            {deco.poussiere.map((p, i) => <b key={i} style={{ '--x': p.x, '--y': p.y, animationDelay: p.delay } as CSSProperties} />)}
          </div>
          <div className="nl-cle">Sa magie efface tout temps de décoction</div>
        </div>

        <div className="nl-points">
          <div className="nl-point nl-apparait" style={{ animationDelay: '4.3s' }}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#E3C27E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 20h28l-3 18a5 5 0 0 1-5 4H18a5 5 0 0 1-5-4z" /><path d="M8 20h32" /><path d="M24 4v6M16 7l3 5M32 7l-3 5" /></g></svg>
            <span>Toute potion posée est <b>validée tout de suite</b>.</span>
          </div>
          <div className="nl-point nl-apparait" style={{ animationDelay: '4.5s' }}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#E3C27E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 18l4-10h28l4 10" /><path d="M8 18v22h32V18" /><path d="M6 18h36" /><path d="M18 40V28h12v12" />
              <path d="M14 24l20 12" stroke="#C2412F" /></g></svg>
            <span>Le <b>commerçant</b> et le <b>magicien</b> sont fermés.</span>
          </div>
        </div>
      </div>

      <div className="nl-fumee avant">{fumeeAvant.map((s, i) => <span key={i} style={s} />)}</div>
      <div className="nl-brume b3" style={{ backgroundImage: BRUMES[2] }} />

      <div className="nl-pied nl-apparait" style={{ animationDelay: '5.2s' }}>
        <button type="button" className="bouton nl-continuer" onClick={fermer}>Continuer</button>
        <label className="nl-case"><input type="checkbox" checked={cacher} onChange={e => setCacher(e.target.checked)} /> Ne plus montrer</label>
      </div>
    </div>
  );
}
