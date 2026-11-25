import { createRoot } from 'react-dom/client';
import { App } from './App';
import { DemoAnim } from './plateau/DemoAnim';
import './style.css';

// #anim/… : page de démonstration des animations d'attaque
createRoot(document.getElementById('root')!).render(location.hash.startsWith('#anim') ? <DemoAnim /> : <App />);
