import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { App } from './App';
import { DemoAnim, DemoNouvelleLune } from './plateau/DemoAnim';
import { EnLigne } from './online/EnLigne';
import { EntreeEnLigne } from './online/EntreeEnLigne';
import { Musique } from './Musique';
import { Mobile } from './Mobile';
import { Entree } from './Entree';
import { Tutoriel } from './tutoriel/Tutoriel';
import { Regles } from './regles/Regles';
import './style.css';

const SALON = '#/salon/';

// Adresse (#) : #anim… page de démonstration des animations (développement seulement) ; #/en-ligne : entrée du jeu en ligne ; #/salon/<id> : jeu en ligne ;
// #/solo : partie locale (formulaire, plateau, statistiques) ; sinon la page d'entrée (jouer en ligne / seul, code d'invitation).
// Le lecteur de musique (Musique) reste sur toutes les pages, sauf sur écran tactile (il recouvrait le plateau) ; sur le plateau, bouton son dans la barre du haut.
function Racine() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const f = () => setH(location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  // pages de démonstration : seulement en développement (npm run dev), pas sur le site public
  if (import.meta.env.DEV && h === '#anim/nouvelle-lune') return <DemoNouvelleLune />;
  if (import.meta.env.DEV && h.startsWith('#anim')) return <DemoAnim />;
  if (h === '#/regles') return <Regles />;
  if (h === '#/en-ligne') return <EntreeEnLigne />;
  if (h === '#/tutoriel') return <Tutoriel />;
  if (h.startsWith(SALON)) return <EnLigne key={h} id={h.slice(SALON.length)} />;
  if (h.startsWith('#/solo')) return <App />;
  return <Entree />;
}

createRoot(document.getElementById('root')!).render(
  <>
    <Racine />
    {!window.matchMedia('(pointer: coarse)').matches && <Musique />}
    <Mobile />
  </>,
);
