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

/** [effet normal, effet de pleine lune] */
export const SORT_TEXT: Record<SortKind, [string, string]> = {
  souffle: ['Retarde d’un tour la décoction d’un joueur, ou annule une Surchauffe en réaction.', 'Retarde de 2 tours.'],
  surchauffe: ['Détruit au hasard 1 ingrédient d’un chaudron.', 'Détruit 2 ingrédients.'],
  invisibilite: ['Vole 1 carte au hasard dans une main.', 'Vole 2 cartes.'],
  gobelin: ['Vole 2 pièces à un joueur.', 'Vole 4 pièces.'],
  parefeu: ['Annule un Souffle glacé. Jouée en réaction.', 'Renvoie l’effet à l’attaquant.'],
  parchemin: ['Annule un Gobelin. Jouée en réaction.', 'Renvoie l’effet à l’attaquant.'],
  detection: ['Annule une Invisibilité. Jouée en réaction.', 'Renvoie l’effet à l’attaquant.'],
  corneille: ['Posée devant vous : protège des Gobelins et de l’Invisibilité.', 'Renvoie l’effet.'],
  flamme: ['Posée devant vous : protège du Souffle glacé.', 'Décoction terminée tout de suite.'],
  stagiaire: ['Piochez 4 Items, gardez-en 2.', 'Gardez-en 3.'],
  troc: ['Échangez des cartes de votre main contre un objet du commerçant (1 carte = 1 pièce).', '1 carte = 2 pièces.'],
  distraction: ['Contre : l’attaque annulée par une défense passe quand même.', 'Défausse toutes les protections de la cible.'],
  fouille: ['Prenez la carte de votre choix dans la défausse.', 'Prenez-en 2.'],
};

export const BONUS_TEXT: Record<BonusKind, string> = {
  bourse: 'Dès que vous l’obtenez : piochez 4 cartes Items.',
  ticket: 'Achetez 1 sort gratuitement chez le magicien.',
  chaudron: 'Un 2e chaudron : 2 potions en même temps.',
  eau: 'Validez votre potion tout de suite, sans décoction.',
  pierre: '1×/tour : transformez un ingrédient en un autre (jamais en Légendaire).',
  genie: 'Joué dès qu’obtenu : 8 prestige, ou un dé pour valider une commande.',
};

/** [pouvoir, bonus de fin] */
export const ROLE_TEXT: Record<RoleId, [string, string]> = {
  ingenieur: ['Gardez 1 ingrédient (non Légendaire) de chaque commande validée.', '1 pt pour 2 commandes validées.'],
  aventurier: ['Piochez 3 Items au lieu de 2 ; revendez vos cartes 1 pièce.', '1 pt par commande Épique ou Légendaire.'],
  voleur: ['Larcin : chaque tour, prenez gratuitement 1 objet du marché (pas de Légendaire).', 'Pas de bonus de fin.'],
  radin: ['Coffre de 3 objets inviolables ; +2 pièces par tour s’il n’est pas vide.', '1 pt pour 2 pièces.'],
  archimage: ['1 sort gratuit par tour, lancé tout de suite sinon défaussé.', '2 pts par sort différent en main.'],
  alchimiste: ['Transmutation 1×/tour (comme la Pierre philosophale).', '1 pt par difficulté validée, +2 si les 4.'],
  necromancien: ['Une goule ramène 1 objet de la défausse par tour ; 1 Occulte remplace 1 ingrédient.', '+6 pts dès 6 Occultes demandés.'],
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
