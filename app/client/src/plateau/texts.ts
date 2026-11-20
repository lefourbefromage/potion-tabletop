// Textes des cartes affichés par le client (le moteur ne connaît que les noms).
import type { BonusKind, RoleId, SortKind } from '@potion/rules';
import CARTES from '../../../../regles/cartes.json';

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

// Textes des cartes : regles/cartes.json (la même source que les cartes imprimées), jamais recopiés ici.
type TexteCarte = { titre: string; effet?: string[]; lune?: string[]; pouvoir?: string[]; fin?: string };
type EntreeCarte = { cle: string; fr: TexteCarte; en: TexteCarte };
const SERIES = CARTES as unknown as Record<string, Record<string, EntreeCarte | string>>;
const parCle = (serie: string): Record<string, EntreeCarte> => Object.fromEntries(
  Object.entries(SERIES[serie]).filter(([k, v]) => !k.startsWith('_') && typeof v === 'object').map(([, v]) => [(v as EntreeCarte).cle, v as EntreeCarte]));

const ICONES: Record<string, [string, string]> = {
  occ: ['Occulte', 'Occultes'], herbe: ['Herbe', 'Herbes'], mineral: ['Minéral', 'Minéraux'], leg: ['Légendaire', 'Légendaires'],
  sort: ['sort', 'sorts'], objet: ['objet', 'objets'],
};
/** balisage des cartes ({pts:6}, {piece:2}, {occ}, **gras**, {ou:Ou}) → texte simple pour l'écran */
export function texteSimple(paragraphes: string[] | string | undefined): string {
  const ps = paragraphes == null ? [] : Array.isArray(paragraphes) ? paragraphes : [paragraphes];
  return ps.map(p => p
    .replace(/^\{ou:([^}]+)\}$/, (_, m: string) => m.toLowerCase())
    .replace(/\*\*/g, '')
    .replace(/\{pts:(\d+)\}( prestige)?/g, (_, n, pr) => pr ? `${n} prestige` : `${n} pt${+n > 1 ? 's' : ''}`)
    .replace(/\{piece:(\d+)\}/g, (_, n) => `${n} pièce${+n > 1 ? 's' : ''}`)
    .replace(/(\d+)?(\s?)\{(\w+)\}/g, (m, n, sp, k) => ICONES[k] ? `${n ?? ''}${sp}${ICONES[k][n && +n > 1 ? 1 : 0]}` : m),
  ).join(' ').replace(/\s+/g, ' ').trim();
}

const SORTS = parCle('sorts'), OBJETS = parCle('objets'), ROLES_C = parCle('roles');

/** [effet normal, effet de pleine lune] */
export const SORT_TEXT = Object.fromEntries(Object.entries(SORTS).map(([k, c]) =>
  [k, [texteSimple(c.fr.effet), c.fr.lune ? texteSimple(c.fr.lune) : 'Pas d’effet de pleine lune.']])) as Record<SortKind, [string, string]>;

/** textes des cartes Objet */
export const BONUS_TEXT = Object.fromEntries(Object.entries(OBJETS).map(([k, c]) =>
  [k, texteSimple(c.fr.effet) + (c.fr.lune ? ' Pleine lune : ' + texteSimple(c.fr.lune).replace(/^./, x => x.toLowerCase()) : '')])) as Record<BonusKind, string>;

/** [pouvoir, bonus de fin] — cartes Rôle */
export const ROLE_TEXT = Object.fromEntries(Object.entries(ROLES_C).map(([k, c]) =>
  [k, [texteSimple(c.fr.pouvoir), texteSimple(c.fr.fin)]])) as Record<RoleId, [string, string]>;

/** Couleurs des familles d'ingrédients (icônes et pastilles). */
export const FAM_COLOR = { H: '#6CC77A', M: '#67B2EA', O: '#B98AF0', L: '#F2C14E' } as const;

/** Couleur de chaque joueur dans le journal et la barre du haut. */
export const SEAT_COLOR = ['#E3C27E', '#E08AA8', '#7FB0E0', '#E0A060', '#9ED68A'];

export const AVATARS = [
  'sorcier-orages', 'sorciere-phalenes', 'sorcier-citrouille', 'sorciere-abeilles', 'sorcier-champignons',
  'sorcier-cerf', 'sorciere-chandelles', 'sorciere-glaces', 'sorciere-marais', 'sorcier-poisons',
];
export const avatarSrc = (seat: number) => `/img/avatars/${AVATARS[seat % AVATARS.length]}.webp`;
