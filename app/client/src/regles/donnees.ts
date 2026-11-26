// Chiffres et cartes affichés par la page de règles. Tout vient du moteur (@potion/rules, qui lit regles/donnees.json,
// généré depuis regles/regles.md) : aucun chiffre de règle n'est écrit ici.
import {
  COMMANDES, RARITY_ORDER, cmdValue, defaultConfig,
  type BonusCard, type BonusKind, type Command, type Fam, type IngCard, type Rarity, type SortCard, type SortKind,
} from '@potion/rules';

export const C = defaultConfig();

/** la commande n° n (1 à 35), comme dans le moteur */
export const cmd = (n: number): Command => {
  const [rarity, H, O, M, L] = COMMANDES[n - 1];
  return { id: `c${n}`, rarity, need: { H, O, M, L } };
};
export const TOUTES = COMMANDES.map((_, i) => cmd(i + 1));
export const prestige = (c: Command) => cmdValue(C, c);

let n = 0;
export const ing = (f: Fam): IngCard => ({ id: `r${n++}`, t: 'ing', f });
export const sort = (k: SortKind): SortCard => ({ id: `r${n++}`, t: 'sort', k });
export const objet = (k: BonusKind): BonusCard => ({ id: `r${n++}`, t: 'bonus', k });

/** ingrédients d'une commande, dans l'ordre H, O, M, L */
export const recette = (c: Command): Fam[] => (['H', 'O', 'M', 'L'] as Fam[]).flatMap(f => Array(c.need[f]).fill(f));

/** nombres de joueurs possibles (ceux qui ont un nombre de rôles) */
const NJ = C.rolesPerPlayer.map((r, i) => (r > 0 ? i : 0)).filter(Boolean);
export const JOUEURS_MIN = Math.min(...NJ);
export const JOUEURS_MAX = Math.max(...NJ);

export const FAMS_ING: Fam[] = ['H', 'M', 'O', 'L'];
export const OBJETS: BonusKind[] = ['bourse', 'ticket', 'chaudron', 'eau', 'pierre', 'genie', 'corneille', 'flamme', 'mimic'];

export const NB_INGREDIENTS = FAMS_ING.reduce((s, f) => s + C.deck[f], 0);
export const NB_OBJETS = OBJETS.reduce((s, k) => s + C.deck[k], 0);
export const NB_SORTS = Object.values(C.sorts).reduce((s, [ex]) => s + ex, 0);
export const NB_COMMANDES = COMMANDES.length;
export const PAR_RARETE = Object.fromEntries(RARITY_ORDER.map(r => [r, TOUTES.filter(c => c.rarity === r)])) as Record<Rarity, Command[]>;
/** nombre d'ingrédients d'une commande de chaque rareté */
export const TAILLE = Object.fromEntries(RARITY_ORDER.map(r => [r, recette(PAR_RARETE[r][0]).length])) as Record<Rarity, number>;
const PTS = TOUTES.map(prestige);
export const PRESTIGE_MIN = Math.min(...PTS);
export const PRESTIGE_MAX = Math.max(...PTS);
/** pièces gagnées en validant la commande (moteur : cmdGold, + cmdGoldLeg si la recette a un Légendaire) */
export const orGagne = (c: Command) => C.cmdGold + (c.need.L > 0 ? C.cmdGoldLeg : 0);
