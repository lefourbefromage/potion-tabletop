import { useSyncExternalStore } from 'react';
import './musique.css';

// Musique d'ambiance en boucle, sur tout le site. Le volume et l'état (lecture ou pause) sont retenus d'une visite à l'autre.
// L'état vit ici, hors des composants : le lecteur (bas de l'écran, sur ordinateur) et le bouton son de la barre du plateau
// (useMusique) pilotent la même musique.
const PISTE = '/audio/nocturnal-rite.mp3';
const CLE = 'potion.musique';
const VOLUME_PAR_DEFAUT = 0.05;

type Reglages = { volume: number; joue: boolean };
type Etat = Reglages & { erreur: boolean };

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

let etat: Etat = { ...lire(), erreur: false };
const abonnes = new Set<() => void>();
let audio: HTMLAudioElement | null = null;

function changer(m: Partial<Etat>) {
  const avant = etat;
  etat = { ...etat, ...m };
  try { localStorage.setItem(CLE, JSON.stringify({ volume: etat.volume, joue: etat.joue })); } catch { /* stockage indisponible : on ignore */ }
  if (audio) audio.volume = etat.volume;
  if (etat.joue !== avant.joue) appliquerLecture();
  abonnes.forEach(f => f());
}

/** Élément audio créé une seule fois, au premier usage. */
function lecteur(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(PISTE);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = etat.volume;
    audio.onerror = () => changer({ erreur: true });
  }
  return audio;
}

// Lecture ou pause. Le navigateur refuse le son sans geste de l'utilisateur :
// si la musique était en lecture à la visite précédente, on la relance au premier toucher sur la page.
function appliquerLecture() {
  const a = lecteur();
  if (!etat.joue) { a.pause(); return; }
  a.play().catch(() => {
    const reprendre = () => { if (etat.joue) a.play().catch(() => changer({ joue: false })); };
    document.addEventListener('pointerdown', reprendre, { once: true });
  });
}
if (etat.joue) appliquerLecture();

export function useMusique() {
  const e = useSyncExternalStore(f => { abonnes.add(f); return () => { abonnes.delete(f); }; }, () => etat);
  return {
    ...e,
    basculer: () => changer({ joue: !etat.joue }),
    regler: (volume: number) => changer({ volume }),
  };
}

/** Lecteur fixe en bas à droite (ordinateur ; sur écran tactile, seulement le bouton son de la barre du plateau). */
export function Musique() {
  const { joue, volume, erreur, basculer, regler } = useMusique();
  return (
    <div className="musique" role="group" aria-label="Musique d'ambiance">
      <button
        type="button"
        className="musique-bouton"
        onClick={basculer}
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
        value={volume}
        aria-label="Volume de la musique"
        onChange={e => regler(Number(e.target.value))}
      />
      {erreur && <span className="musique-erreur">musique introuvable</span>}
    </div>
  );
}
