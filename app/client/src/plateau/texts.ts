// Textes des cartes affichés par le client (le moteur ne connaît que les noms).
import type { BonusKind, RoleId, SortKind } from '@potion/rules';

/** Famille de sort : attaque, défense consommable, défense permanente, utilitaire. */
export type SortFam = 'att' | 'dc' | 'dp' | 'ut';

export const SORT_FAM: Record<SortKind, SortFam> = {
  souffle: 'att', surchauffe: 'att', invisibilite: 'att', gobelin: 'att',
  parefeu: 'dc', parchemin: 'dc', detection: 'dc',
  corneille: 'dp', flamme: 'dp',
  stagiaire: 'ut', troc: 'ut', distraction: 'ut', fouille: 'ut',
};

export const SORT_FAM_LABEL: Record<SortFam, string> = {
  att: 'Attaque', dc: 'Défense · réaction', dp: 'Défense permanente', ut: 'Utilitaire',
};

export const SORT_FAM_COLOR: Record<SortFam, string> = {
  att: '#B83A28', dc: '#2E86A6', dp: '#4B5BB8', ut: '#8A6D3B',
};

/** [effet normal, effet de pleine lune] — textes des cartes (docs/da/sorts/textes.json, branche da/cartes) */
export const SORT_TEXT: Record<SortKind, [string, string]> = {
  souffle: ['Attaque : retarde d’un tour la décoction d’un joueur. Ou réaction : annule une Surchauffe.', 'Pas d’effet de pleine lune.'],
  surchauffe: ['Attaque : détruit au hasard 1 ingrédient d’une potion en décoction. Les autres reviennent en main.', 'Détruit 2 ingrédients au lieu de 1.'],
  invisibilite: ['Attaque : volez 1 carte au hasard dans la main d’un joueur.', 'Volez 2 cartes au lieu de 1.'],
  gobelin: ['Attaque : volez 2 pièces à un joueur.', 'Volez 4 pièces au lieu de 2.'],
  parefeu: ['Réaction : annule un Souffle glacé qui vous vise.', 'Renvoie le Souffle glacé à l’attaquant.'],
  parchemin: ['Réaction : annule un Gobelin qui vous vise.', 'Renvoie le Gobelin à l’attaquant.'],
  detection: ['Réaction : annule une Invisibilité qui vous vise.', 'Renvoie l’Invisibilité à l’attaquant.'],
  corneille: ['Permanent : posez-la devant vous. Protège des Gobelins et des Invisibilités jusqu’à la fin de la partie.', 'Renvoie ces attaques à l’attaquant.'],
  flamme: ['Permanent : posez-la devant vous. Protège du Souffle glacé jusqu’à la fin de la partie.', 'Posée à la pleine lune : vos potions en décoction sont validées tout de suite.'],
  stagiaire: ['Piochez 4 cartes ingrédient, gardez-en 2 et remettez les autres sous la pioche.', 'Gardez-en 3 au lieu de 2.'],
  troc: ['Prenez 1 carte chez le commerçant en payant avec des cartes de votre main : chacune vaut 1 pièce.', 'Chaque carte vaut 2 pièces au lieu de 1.'],
  distraction: ['Contre : se joue quand une défense annule votre attaque. L’attaque passe quand même.', 'La cible perd aussi toutes ses protections permanentes.'],
  fouille: ['Prenez la carte de votre choix dans la défausse.', 'Prenez-en 2 au lieu de 1.'],
};

/** textes des cartes Objet (docs/da/objets/textes.json) */
export const BONUS_TEXT: Record<BonusKind, string> = {
  bourse: 'Peut être défaussée à tout moment pour piocher 4 cartes ingrédient.',
  ticket: 'Achetez gratuitement 1 sort chez le magicien, puis défaussez ce ticket.',
  chaudron: 'Ajoute un 2e chaudron permanent pour préparer 2 potions en même temps.',
  eau: 'Ingrédient optionnel : valide une potion dès que sa décoction est lancée. Pleine lune : récupère aléatoirement 1 ingrédient de la potion validée.',
  pierre: 'Transmutation : une fois par tour, utilisez 1 ingrédient comme un autre (sauf Légendaire). Pleine lune : validez une potion avec 1 ingrédient en moins.',
  genie: 'Carte unique à jouer immédiatement, puis retirée du jeu. Fortune : +8 prestige, ou Vœu : tirez la première commande de la pioche et validez-la gratuitement.',
};

/** [pouvoir, bonus de fin] — textes des cartes Rôle (docs/da/roles/textes.json) */
export const ROLE_TEXT: Record<RoleId, [string, string]> = {
  ingenieuse: ['Récupération : quand tu valides une commande, reprends en main 1 de ses ingrédients (sauf Légendaire).', '+1 pt pour 2 commandes validées.'],
  glaneuse: ['Grand panier : pioche 3 Items au lieu de 2. Brocante : à tout moment, revends des cartes de ta main, 1 pièce chacune.', '+1 pt par commande Épique ou Légendaire validée.'],
  chapardeuse: ['Larcin : chaque tour, en plus de ton action, prends gratuitement 1 carte du marché (sauf Légendaire).', 'Pas de bonus de fin : seules tes commandes comptent.'],
  radine: ['Coffre : jusqu’à 3 Items posés devant toi, intouchables. À ton tour, ranges-y 1 Item ou reprends-en 1. Intérêts : +1 pièce par Item au coffre, par tour.', '+1 pt pour 2 pièces.'],
  archimage: ['Chaque tour, pioche 1 sort bonus : lance-le aussitôt (en plus de ton sort du tour) ou défausse-le.', '+2 pts par sort différent dans ta main.'],
  alchimiste: ['Transmutation : 1 fois par tour, utilise 1 ingrédient comme un autre (pas comme Légendaire). Feu vif : un chaudron vidé par l’Eau de lune ou la nouvelle lune resert aussitôt.', '+1 pt par difficulté validée, +2 si les 4.'],
  necromancien: ['Goule : chaque tour, prends 1 carte au hasard dans la défausse. Garde-la ou revends-la 1 pièce. Joker : dans chaque commande, 1 Occulte peut remplacer 1 ingrédient (sauf Légendaire).', '+6 pts dès 6 Occultes dans tes commandes validées.'],
};

/** Couleurs des familles d'ingrédients (icônes et pastilles). */
export const FAM_COLOR = { H: '#6CC77A', M: '#67B2EA', O: '#B98AF0', L: '#F2C14E' } as const;

/** Couleur de chaque joueur dans le journal et la barre du haut. */
export const SEAT_COLOR = ['#E3C27E', '#E08AA8', '#7FB0E0', '#E0A060', '#9ED68A'];

export const AVATARS = [
  'sorcier-orages', 'sorciere-phalenes', 'sorcier-citrouille', 'sorciere-abeilles', 'sorcier-champignons',
  'sorcier-cerf', 'sorciere-chandelles', 'sorciere-glaces', 'sorciere-marais', 'sorcier-poisons',
];
export const avatarSrc = (seat: number) => `/img/avatars/${AVATARS[seat % AVATARS.length]}.webp`;
