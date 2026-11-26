// Vignette d'un objet permanent posé devant un joueur (V2.4 : Pierre philosophale, Corneille à 3 yeux, Flamme éternelle, Mimic) :
// une petite image carrée ; au survol, la carte en grand à côté.
// Images : public/img/vignettes/<sort>.webp (sources docs/da/sorts/vignettes/, réduites par outils/decouper-attaques-chaudron.py).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BONUS_NAME, type BonusKind } from '@potion/rules';
import { BONUS_TEXT } from './texts';
import { carteObjet } from './Carte';

const APERCU_W = 300, M = 14;

export function VignettePerm({ k, size = 40 }: { k: BonusKind; size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [apercu, setApercu] = useState<CSSProperties | null>(null);
  const montrer = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(APERCU_W, Math.round((window.innerHeight - 2 * M) / 1.4)), h = Math.round(w * 1.4);
    const left = r.right + M + w <= window.innerWidth ? r.right + M : Math.max(M, r.left - M - w);
    const top = Math.min(Math.max(M, r.top + r.height / 2 - h / 2), window.innerHeight - h - M);
    setApercu({ left, top, width: w, height: h });
  };
  // tant que l'aperçu est ouvert, il se ferme dès que le pointeur quitte la vignette (même si la sortie n'est pas signalée)
  useEffect(() => {
    if (!apercu) return;
    const f = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) setApercu(null);
    };
    window.addEventListener('pointermove', f);
    window.addEventListener('scroll', () => setApercu(null), { once: true });
    return () => window.removeEventListener('pointermove', f);
  }, [!!apercu]);
  return (
    <span ref={ref} className="vignette-perm" style={{ width: size, height: size }}
      onMouseEnter={montrer} onMouseLeave={() => setApercu(null)} aria-label={`${BONUS_NAME[k]} : ${BONUS_TEXT[k]}`}>
      <img src={`/img/vignettes/${k}.webp`} alt="" />
      {apercu && createPortal(<img className="carte-apercu" src={carteObjet(k)} alt="" style={apercu} />, document.body)}
    </span>
  );
}

