// Données de jeu — règles V2.1 (V2 du 18/11 telle que codée dans engine.js + changements validés par Vincent).
import type { AttackKind, Config, Fam, Rarity, RoleId, SortKind, BonusKind } from './types';

export const RULES_VERSION = 'V2.2'; // 20/11 : textes des cartes du 19/11 + tableau rempli tout de suite, défausse des sorts, étals complétés

export const FAMS: Fam[] = ['H', 'O', 'M', 'L'];
export const FAM_NAME: Record<Fam, string> = { H: 'Herbe', O: 'Occulte', M: 'Minéral', L: 'Légendaire' };

export const BONUS_NAME: Record<BonusKind, string> = {
  ticket: 'Ticket promo', chaudron: 'Chaudron', eau: 'Eau de lune',
  pierre: 'Pierre philosophale', bourse: 'Bourse de composants', genie: 'Génie en bouteille',
};

export const SORT_NAME: Record<SortKind, string> = {
  souffle: 'Souffle glacé', surchauffe: 'Surchauffe', invisibilite: 'Invisibilité', gobelin: 'Gobelin',
  parefeu: 'Allume-feu', parchemin: 'Parchemin de protection', detection: 'Détection des invisibles',
  corneille: 'Corneille à 3 yeux', flamme: 'Flamme éternelle',
  stagiaire: 'Assistant stagiaire', troc: 'Troc', distraction: 'Distraction', fouille: 'Fouille',
};

export const ROLE_NAME: Record<RoleId, string> = {
  ingenieuse: 'Ingénieuse', glaneuse: 'Glaneuse', chapardeuse: 'Chapardeuse', radine: 'Radine',
  archimage: 'Archimage', alchimiste: 'Alchimiste', necromancien: 'Nécromancien',
};
export const ROLES: RoleId[] = ['ingenieuse', 'glaneuse', 'chapardeuse', 'radine', 'archimage', 'alchimiste', 'necromancien'];

export const PHASE_NAME = [
  '', 'Premier croissant', 'Premier quartier', 'Gibbeuse croissante', 'Pleine lune',
  'Gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant', 'Nouvelle lune',
];

export const ATTACKS: AttackKind[] = ['souffle', 'surchauffe', 'invisibilite', 'gobelin'];
/** défense consommable (jouée en réaction depuis la main) contre chaque attaque */
export const DEF_FOR: Record<AttackKind, SortKind> = { souffle: 'parefeu', gobelin: 'parchemin', invisibilite: 'detection', surchauffe: 'souffle' };
/** défense permanente contre chaque attaque */
export const PERM_FOR: Partial<Record<AttackKind, SortKind>> = { souffle: 'flamme', gobelin: 'corneille', invisibilite: 'corneille' };
export const PERMANENT: SortKind[] = ['corneille', 'flamme'];

/** 35 commandes « expo » : [rareté, Herbe, Occulte, Minéral, Légendaire] */
export const COMMANDES: [Rarity, number, number, number, number][] = [
  ['Simple', 2, 0, 0, 0], ['Simple', 2, 0, 0, 0], ['Simple', 0, 2, 0, 0], ['Simple', 0, 2, 0, 0],
  ['Simple', 0, 0, 2, 0], ['Simple', 0, 0, 2, 0], ['Simple', 1, 1, 0, 0], ['Simple', 1, 1, 0, 0],
  ['Simple', 1, 0, 1, 0], ['Simple', 1, 0, 1, 0], ['Simple', 0, 1, 1, 0], ['Simple', 1, 0, 0, 1],
  ['Simple', 0, 1, 0, 1], ['Simple', 0, 0, 1, 1],
  ['Rare', 3, 0, 0, 0], ['Rare', 0, 3, 0, 0], ['Rare', 1, 2, 0, 0], ['Rare', 0, 1, 2, 0], ['Rare', 1, 1, 1, 0],
  ['Rare', 2, 1, 0, 0], ['Rare', 0, 2, 1, 0], ['Rare', 2, 0, 1, 0], ['Rare', 0, 1, 1, 1], ['Rare', 1, 0, 1, 1],
  ['Épique', 2, 2, 0, 0], ['Épique', 1, 3, 0, 0], ['Épique', 1, 2, 1, 0], ['Épique', 4, 0, 0, 0],
  ['Épique', 1, 1, 2, 0], ['Épique', 2, 0, 2, 0], ['Épique', 1, 1, 1, 1],
  ['Légendaire', 2, 2, 1, 0], ['Légendaire', 2, 1, 2, 0], ['Légendaire', 2, 1, 1, 1], ['Légendaire', 1, 1, 1, 2],
];

export function defaultConfig(): Config {
  return {
    phases: 8, fullMoon: 4, startGold: 4, startItems: 3, startSorts: 1, handLimit: 7, draw: 2,
    boardSize: 5, merchantItems: 6, magicSorts: 3, sellPrice: 1,
    deck: { H: 28, O: 26, M: 19, L: 8, ticket: 3, chaudron: 2, eau: 2, pierre: 1, bourse: 4, genie: 1 },
    price: { H: 1, O: 2, M: 1, L: 4, ticket: 1, chaudron: 3, eau: 3, pierre: 7, bourse: 3, genie: 5 },
    value: { H: 2, O: 3, M: 2, L: 5 },
    sizeBonus: [0, 0, 0, 1, 2, 4],
    sorts: {
      souffle: [5, 2], surchauffe: [4, 2], invisibilite: [3, 3], gobelin: [3, 2],
      parefeu: [3, 2], parchemin: [3, 2], detection: [3, 2], corneille: [1, 6], flamme: [1, 5],
      stagiaire: [3, 2], troc: [2, 1], distraction: [2, 3], fouille: [2, 1],
    },
    reservePlaces: false, instantBoard: true, marketTopUp: true,
    cmdGold: 2, cmdGoldLeg: 2, geniePts: 8,
    rolesPerPlayer: [0, 0, 2, 2, 1, 1],
    roles: {
      ingenieuseDiv: 2,
      glaneuseExtraDraw: 1, glaneuseEpicLeg: 1,
      chapardeuseIgnoresPerm: false,
      radineChest: 3, radineIncome: 1, radineDiv: 2,
      archimageFixed: 0, archimagePerSort: 2,
      alchimisteDistinct: 1, alchimisteAll: 2,
      necroGhoul: 1, necroJoker: 1, necroOccThr: 6, necroOccPts: 6,
    },
  };
}
