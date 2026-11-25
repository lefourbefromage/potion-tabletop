// Flèche d'attaque : part de la carte du sort et suit la souris jusqu'au clic sur la cible.
// Dessinée dans le repère de la scène (1440 × 900) : la position de la souris est ramenée à l'échelle de la scène.
import { useEffect, useState, type RefObject } from 'react';

export function FlecheAttaque({ from, stage, scale }: {
  /** point de départ, en coordonnées de la scène */
  from: { x: number; y: number };
  /** élément de la scène (mis à l'échelle), pour convertir la position de la souris */
  stage: RefObject<HTMLElement | null>;
  scale: number;
}) {
  const [to, setTo] = useState<{ x: number; y: number } | null>(null);
  const [onTarget, setOnTarget] = useState(false);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = stage.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setTo({ x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale });
      // au-dessus d'une cible (adversaire ou chaudron visable) : la flèche se verrouille
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      setOnTarget(!!hit?.closest('.cible'));
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [stage, scale]);

  if (!to) return null;
  const dx = to.x - from.x, dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return null;

  // courbe en arc : point de contrôle décalé perpendiculairement, vers le haut
  const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
  const bend = Math.min(160, dist * 0.3);
  let nx = -dy / dist, ny = dx / dist;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const cx = mx + nx * bend, cy = my + ny * bend;
  // pointe orientée selon la tangente au bout de la courbe
  const ang = Math.atan2(to.y - cy, to.x - cx) * 180 / Math.PI;
  // la courbe s'arrête à la base de la pointe
  const HEAD = 30;
  const tl = Math.hypot(to.x - cx, to.y - cy) || 1;
  const ex = to.x - (to.x - cx) / tl * HEAD * 0.7, ey = to.y - (to.y - cy) / tl * HEAD * 0.7;
  const d = `M ${from.x} ${from.y} Q ${cx} ${cy} ${ex} ${ey}`;

  return (
    <svg className={'fleche-attaque' + (onTarget ? ' verrou' : '')} viewBox="0 0 1440 900" width={1440} height={900} aria-hidden="true">
      <defs>
        <filter id="fleche-lueur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <circle className="fleche-source" cx={from.x} cy={from.y} r={14} />
      <path className="fleche-halo" d={d} filter="url(#fleche-lueur)" />
      <path className="fleche-corps" d={d} />
      <path className="fleche-pointilles" d={d} />
      <g transform={`translate(${to.x} ${to.y}) rotate(${ang})`}>
        <path className="fleche-pointe" d={`M 0 0 L ${-HEAD} ${-HEAD * 0.62} L ${-HEAD * 0.72} 0 L ${-HEAD} ${HEAD * 0.62} Z`} />
      </g>
      {onTarget && (
        <g transform={`translate(${to.x} ${to.y})`}>
          {/* la rotation se fait sur ce groupe intérieur, autour de son propre centre */}
          <g className="fleche-viseur">
            <circle r={26} />
            <path d="M -36 0 H -18 M 18 0 H 36 M 0 -36 V -18 M 0 18 V 36" />
          </g>
        </g>
      )}
    </svg>
  );
}
