// Données de jeu. Les chiffres viennent de regles/donnees.json, généré depuis regles/regles.md (la seule référence des règles) :
// ne recopier aucun chiffre ici, changer regles.md puis lancer node outils/regles.js.
import type { AttackKind, Config, Fam, Rarity, RoleId, SortKind, BonusKind } from './types';
import D from '../../../regles/donnees.json';

export const RULES_VERSION = D.version;
export const RULES_DATE = D.date;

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
  ingenieuse: 'Ingénieuse', glaneuse: 'Glaneuse', voleur: 'Voleur', radine: 'Radine',
  archimage: 'Archimage', alchimiste: 'Alchimiste', necromancien: 'Nécromancien',
};
/** raretés des commandes, de la plus simple à la plus difficile */
export const RARITY_ORDER: Rarity[] = ['Simple', 'Rare', 'Épique', 'Légendaire'];
export const ROLES: RoleId[] = ['ingenieuse', 'glaneuse', 'voleur', 'radine', 'archimage', 'alchimiste', 'necromancien'];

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

/** les 35 commandes (regles.md) : [rareté, Herbe, Occulte, Minéral, Légendaire] */
export const COMMANDES: [Rarity, number, number, number, number][] =
  D.commandes.map(c => [c.rarete as Rarity, c.recette.H, c.recette.O, c.recette.M, c.recette.L]);
/** noms des commandes, dans le même ordre */
export const COMMANDE_NOMS: string[] = D.commandes.map(c => c.nom);

export function defaultConfig(): Config {
  return {
    phases: D.phases, fullMoon: D.fullMoon, startGold: D.startGold, startItems: D.startItems, startSorts: D.startSorts,
    handLimit: D.handLimit, draw: D.draw, boardSize: D.boardSize, merchantItems: D.merchantItems, magicSorts: D.magicSorts,
    sellPrice: D.sellPrice,
    deck: { ...D.deck },
    price: { ...D.price },
    value: { ...D.value },
    sizeBonus: D.sizeBonus.slice(),
    sorts: Object.fromEntries(Object.entries(D.sorts).map(([k, x]) => [k, [x[0], x[1]]])) as Config['sorts'],
    reservePlaces: false, instantBoard: true, boardRefillEndTurn: true, eauEndTurn: true, marketTopUp: true,
    cmdGold: D.cmdGold, cmdGoldLeg: D.cmdGoldLeg, geniePts: D.geniePts,
    rolesPerPlayer: D.rolesPerPlayer.slice(),
    roles: {
      ...D.roles,
      voleurIgnoresPerm: false,
      archimageFixed: 0,
      archimagePerSort: 0, // ancien bonus (sorts différents en main), remplacé par le livre en V2.3
    },
  };
}
