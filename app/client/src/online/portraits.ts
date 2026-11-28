// Portraits des joueurs (les mêmes images que l'accueil local). L'index est celui que le serveur garde pour chaque place ;
// une place tenue par une IA montre le sorcier robotique.
import type { PublicSeat } from '../../../server/src/protocol';
import { AVATARS, portraitDuSiege, portraitSrc } from '../plateau/texts';

export { portraitSrc };
export const PORTRAIT_COUNT = AVATARS.length;
export const portraitPlace = (s: PublicSeat) => portraitDuSiege(s.seat, s.kind === 'ai', s.avatar);
export const lirePortrait = (): number => {
  const n = Number(localStorage.getItem('potion.portrait') ?? 0);
  return Number.isInteger(n) && n >= 0 && n < PORTRAIT_COUNT ? n : 0;
};
