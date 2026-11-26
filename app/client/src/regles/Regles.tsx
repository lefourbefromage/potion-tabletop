// Page des règles (#/regles) : une suite d'écrans illustrés à feuilleter, fidèles à regles/regles.md.
// Les chiffres viennent du moteur (./donnees.ts), les textes des cartes de regles/cartes.json (via les images de cartes).
// La scène fait 1280 × 760 px et se met à l'échelle de la fenêtre, comme le plateau.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../plateau/Icon';
import { ECRANS } from './Ecrans';
import '../plateau/plateau.css';
import './regles.css';

const W = 1280, H = 760;

function useEchelle(ref: React.RefObject<HTMLDivElement | null>) {
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const f = () => setK(Math.min(el.clientWidth / W, el.clientHeight / H, 1.3));
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return k;
}

export function Regles() {
  const [i, setI] = useState(0);
  const zone = useRef<HTMLDivElement>(null);
  const k = useEchelle(zone);
  const n = ECRANS.length;
  const aller = useCallback((j: number) => setI(Math.max(0, Math.min(n - 1, j))), [n]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') aller(i + 1);
      else if (e.key === 'ArrowLeft') aller(i - 1);
      else if (e.key === 'Escape') location.hash = '';
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [i, aller]);

  const E = ECRANS[i];
  return (
    <div className="regles">
      <div className="rg-barre">
        <a className="rg-retour" href="#"><Icon k="undo" size={18} color="#E3C27E" />Accueil</a>
        <span className="rg-logo">Potion</span>
        <span className="rg-sur">Les règles</span>
      </div>

      <div className="rg-zone" ref={zone}>
        <div className="rg-cadre" style={{ width: W * k, height: H * k }}>
          <div className="rg-scene" style={{ transform: `scale(${k})` }} key={i}>
            <div className="rg-page">
              <div className="rg-tete">
                <span className="rg-num"><img src={`/img/lune/${(i % 8) + 1}.webp`} alt="" />{i + 1}</span>
                <div>
                  <h1>{E.titre}</h1>
                  <p>{E.sous}</p>
                </div>
              </div>
              <div className="rg-corps"><E.Corps /></div>
            </div>
          </div>
        </div>
      </div>

      <nav className="rg-nav" aria-label="Pages des règles">
        <button type="button" className="rg-fleche" onClick={() => aller(i - 1)} disabled={i === 0} aria-label="Page précédente">
          <span style={{ transform: 'scaleX(-1)' }}><Icon k="arrow" size={26} color="currentColor" sw={2.6} /></span>
        </button>
        <ol className="rg-points">
          {ECRANS.map((e, j) => (
            <li key={j}>
              <button type="button" className={j === i ? 'on' : ''} onClick={() => aller(j)} aria-label={e.titre} aria-current={j === i ? 'page' : undefined} title={e.titre}>
                <img src={`/img/lune/${(j % 8) + 1}.webp`} alt="" />
              </button>
            </li>
          ))}
        </ol>
        {i < n - 1 ? (
          <button type="button" className="rg-fleche" onClick={() => aller(i + 1)} aria-label="Page suivante">
            <Icon k="arrow" size={26} color="currentColor" sw={2.6} />
          </button>
        ) : (
          <a className="rg-fleche rg-fin" href="#">Jouer</a>
        )}
      </nav>
    </div>
  );
}
