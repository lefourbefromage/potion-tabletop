import { useEffect, useState } from 'react';
import './mobile.css';

// Téléphones et tablettes (écran tactile) : le jeu se joue en paysage, plein écran.
// - en portrait, un voile demande de tourner l'appareil (rien n'est utilisable dessous) ;
// - au premier toucher, on passe en plein écran et on verrouille le paysage là où le navigateur le permet (Android) ;
//   sur iPhone, pas de plein écran pour une page : le voile conseille « Sur l'écran d'accueil » (manifest, display fullscreen).
// Sur ordinateur (souris), ce composant ne fait rien.

const tactile = () => window.matchMedia('(pointer: coarse)').matches;
const portrait = () => window.matchMedia('(orientation: portrait)').matches;
const pleinEcranPossible = () => !!document.documentElement.requestFullscreen;
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installee = () => window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;

async function passerPleinEcran() {
  if (!pleinEcranPossible() || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await o.lock?.('landscape').catch(() => { /* verrouillage refusé : le voile portrait suffit */ });
  } catch { /* refusé par le navigateur */ }
}

export function Mobile() {
  const [estTactile] = useState(tactile);
  const [enPortrait, setEnPortrait] = useState(portrait);
  const [pleinEcran, setPleinEcran] = useState(() => !!document.fullscreenElement);

  useEffect(() => {
    if (!estTactile) return;
    const mq = window.matchMedia('(orientation: portrait)');
    const f = () => setEnPortrait(mq.matches);
    mq.addEventListener('change', f);
    const fs = () => setPleinEcran(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', fs);
    // plein écran au premier toucher (il faut un geste de l'utilisateur), puis à chaque toucher tant qu'on en est sorti
    const toucher = () => { if (!document.fullscreenElement && !installee()) void passerPleinEcran(); };
    window.addEventListener('pointerup', toucher, true);
    // appui long : pas de menu du navigateur (copier l'image, enregistrer…) ; l'aperçu des cartes s'en sert
    const menu = (e: Event) => { if ((e.target as HTMLElement | null)?.closest('input, textarea')) return; e.preventDefault(); };
    document.addEventListener('contextmenu', menu);
    document.documentElement.classList.add('tactile');
    return () => {
      mq.removeEventListener('change', f);
      document.removeEventListener('fullscreenchange', fs);
      window.removeEventListener('pointerup', toucher, true);
      document.removeEventListener('contextmenu', menu);
      document.documentElement.classList.remove('tactile');
    };
  }, [estTactile]);

  if (!estTactile || !enPortrait) return null;
  return (
    <div className="tourner" role="alertdialog" aria-label="Tournez votre téléphone">
      <div className="tourner-tel" aria-hidden="true"><span /></div>
      <h2>Tournez votre téléphone</h2>
      <p>Potion se joue à l'horizontale.</p>
      {ios() && !installee() && !pleinEcran && (
        <p className="tourner-astuce">Pour jouer en plein écran : bouton <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>.</p>
      )}
    </div>
  );
}
