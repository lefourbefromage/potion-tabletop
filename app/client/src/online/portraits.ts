// Portraits des joueurs (les mêmes images que l'accueil local). L'index est celui que le serveur garde pour chaque place.
import { AVATARS } from '../plateau/texts';

export const PORTRAIT_COUNT = AVATARS.length;
export const portraitSrc = (i: number) => `/img/avatars/${AVATARS[((i % PORTRAIT_COUNT) + PORTRAIT_COUNT) % PORTRAIT_COUNT]}.webp`;
export const lirePortrait = (): number => {
  const n = Number(localStorage.getItem('potion.portrait') ?? 0);
  return Number.isInteger(n) && n >= 0 && n < PORTRAIT_COUNT ? n : 0;
};
