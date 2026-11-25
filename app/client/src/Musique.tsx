import { useEffect, useRef, useState } from 'react';
import './musique.css';

// Musique d'ambiance en boucle, sur tout le site. Le volume et l'état (lecture ou pause) sont retenus d'une visite à l'autre.
const PISTE = '/audio/nocturnal-rite.mp3';
const CLE = 'potion.musique';
const VOLUME_PAR_DEFAUT = 0.05;

type Reglages = { volume: number; joue: boolean };

function lire(): Reglages {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Partial<Reglages> | null;
    return {
      volume: typeof r?.volume === 'number' ? Math.min(1, Math.max(0, r.volume)) : VOLUME_PAR_DEFAUT,
      joue: r?.joue === true,
    };
  } catch {
    return { volume: VOLUME_PAR_DEFAUT, joue: false };
  }
}

export function Musique() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [reglages, setReglages] = useState<Reglages>(lire);
  const [erreur, setErreur] = useState(false);

  // création unique de l'élément audio, en boucle
  useEffect(() => {
    const a = new Audio(PISTE);
    a.loop = true;
    a.preload = 'auto';
    a.volume = reglages.volume;
    a.onerror = () => setErreur(true);
    audio.current = a;
    return () => { a.pause(); audio.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // mise à jour du volume et sauvegarde
  useEffect(() => {
    if (audio.current) audio.current.volume = reglages.volume;
    try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch { /* stockage indisponible : on ignore */ }
  }, [reglages]);

  // lecture ou pause. Le navigateur refuse le son sans geste de l'utilisateur :
  // si la musique était en lecture à la visite précédente, on la relance au premier clic sur la page.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (!reglages.joue) { a.pause(); return; }
    a.play().catch(() => {
      const reprendre = () => { a.play().catch(() => setReglages(r => ({ ...r, joue: false }))); };
      document.addEventListener('pointerdown', reprendre, { once: true });
    });
  }, [reglages.joue]);

  const joue = reglages.joue;
  return (
    <div className="musique" role="group" aria-label="Musique d'ambiance">
      <button
        type="button"
        className="musique-bouton"
        onClick={() => setReglages(r => ({ ...r, joue: !r.joue }))}
        aria-label={joue ? 'Mettre la musique en pause' : 'Lancer la musique'}
        title={joue ? 'Pause' : 'Lecture'}
        disabled={erreur}
      >
        {joue ? '❚❚' : '▶'}
      </button>
      <span className="musique-note" aria-hidden="true">♪</span>
      <input
        type="range"
        className="musique-volume"
        min={0}
        max={1}
        step={0.01}
        value={reglages.volume}
        aria-label="Volume de la musique"
        onChange={e => setReglages(r => ({ ...r, volume: Number(e.target.value) }))}
      />
      {erreur && <span className="musique-erreur">musique introuvable</span>}
    </div>
  );
}
