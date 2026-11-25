import { createRoot } from 'react-dom/client';
import { App } from './App';
import { DemoAnim } from './plateau/DemoAnim';
import { Musique } from './Musique';
import './style.css';

// #anim/… : page de démonstration des animations d'attaque. La musique d'ambiance reste sur toutes les pages.
createRoot(document.getElementById('root')!).render(
  <>
    {location.hash.startsWith('#anim') ? <DemoAnim /> : <App />}
    <Musique />
  </>,
);
