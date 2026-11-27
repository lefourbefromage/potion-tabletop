import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { App } from './App';
import { DemoAnim, DemoNouvelleLune } from './plateau/DemoAnim';
import { EnLigne } from './online/EnLigne';
import { EntreeEnLigne } from './online/EntreeEnLigne';
import { Musique } from './Musique';
import { Entree } from './Entree';
import { Tutoriel } from './tutoriel/Tutoriel';
import { Regles } from './regles/Regles';
import './style.css';

const SALON = '#/salon/';

// Adresse (#) : #anim… page de démonstration des animations ; #/en-ligne : entrée du jeu en ligne ; #/salon/<id> : jeu en ligne ;
// #/solo : partie locale (formulaire, plateau, statistiques) ; sinon la page d'entrée (jouer en ligne / seul, code d'invitation).
// La musique d'ambiance (Musique) reste sur toutes les pages.
function Racine() {
  const [h, setH] = useState(location.hash);
  useEffect(() => {
    const f = () => setH(location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  if (h === '#anim/nouvelle-lune') return <DemoNouvelleLune />;
  if (h.startsWith('#anim')) return <DemoAnim />;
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
    <Musique />
  </>,
);
