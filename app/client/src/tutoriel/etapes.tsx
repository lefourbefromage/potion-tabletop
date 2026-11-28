// Script du tutoriel : une étape = une bulle (texte, éléments montrés) + ce qui est cliquable + ce qui la fait avancer.
// Textes fidèles à regles/regles.md ; les chiffres viennent de la configuration du moteur (regles/donnees.json),
// les textes des sorts et des rôles de regles/cartes.json (texts.ts). Rien n'est recopié.
import type { ReactNode } from 'react';
import {
  BONUS_NAME, FAM_NAME, PHASE_NAME, ROLE_NAME, SORT_NAME, cardPrice, cmdValue,
  type Action, type Command, type Fam, type GameState,
} from '@potion/rules';
import { ROLE_TEXT, SORT_TEXT, avatarSrc } from '../plateau/texts';
import { MES_ROLES, MOI, MORGANE, NOMS, RECETTE_1, RECETTE_2, commandeAuTableau, preparerTour2 } from './preparation';

export type Ctx = { G: GameState };

export type Etape = {
  id: string;
  texte: (c: Ctx) => ReactNode;
  /** éléments montrés : le reste de l'écran est assombri (aucun : bulle au centre) */
  cible?: (c: Ctx) => Element | (Element | null)[] | null;
  /** place de la bulle : plutôt au-dessus (par défaut), en dessous, ou sur le côté */
  cote?: 'haut' | 'bas' | 'cote';
  /** la bulle se place à côté de cet élément (sinon : de l'ensemble des éléments montrés) */
  ancre?: (c: Ctx) => Element | null;
  /** un seul trou et un seul cadre autour de tous les éléments montrés */
  ensemble?: boolean;
  /** élément dont le survol est imposé (moitié du carrefour) */
  survol?: () => Element | null;
  /** ce qui reste cliquable sur le plateau pendant l'étape */
  permis?: (el: Element, c: Ctx) => boolean;
  /** action du joueur attendue : acceptée, elle fait passer à l'étape suivante */
  accepte?: (as: Action[], c: Ctx) => boolean;
  /** passe tout seul à l'étape suivante quand c'est vrai (vérifié après chaque coup et régulièrement) */
  fini?: (c: Ctx & { hold: boolean }) => boolean;
  /** bouton de la bulle pour passer à la suite */
  suivant?: string;
  /** les adversaires jouent : petite bulle sans bouton, plateau non assombri */
  attente?: boolean;
  /** plateau non assombri (bulle par-dessus une animation) */
  sansVoile?: boolean;
  /** les adversaires attendent (la réponse de Morgane à l'attaque est retenue pendant l'explication) */
  bloqueIA?: boolean;
  /** état rangé en entrant dans l'étape */
  entree?: (G: GameState) => GameState;
  /** dernière étape : finir la partie ou retour à l'accueil */
  conclusion?: boolean;
  /** clic sur « suivant » : saut jusqu'à la pleine lune */
  saut?: boolean;
};

// ---------- repérage des éléments du plateau (sans rien changer au plateau) ----------
const q = (sel: string) => document.querySelector(sel);
const qs = (sel: string) => [...document.querySelectorAll(sel)];
const imgSrc = (el: Element) => el.closest('.carte')?.querySelector('img.carte-img')?.getAttribute('src') ?? '';
const dans = (el: Element, sel: string) => !!el.closest(sel);
const bouton = (el: Element, debut: string) => !!el.closest('button')?.textContent?.trim().startsWith(debut);
const boutonTexte = (sel: string, debut: string) => qs(`${sel} button`).find(b => b.textContent?.trim().startsWith(debut)) ?? null;
const carteFin = (el: Element, fin: string) => imgSrc(el).endsWith(fin);
/** carte de ma main d'une de ces familles */
const carteMain = (el: Element, fams: Fam[]) => dans(el, '.main') && fams.some(f => carteFin(el, `/ing-${f}.webp`));
/** cartes de ma main pour une recette : les premières de chaque famille demandée */
const cartesRecette = (need: Partial<Record<Fam, number>>) => {
  const main = qs('.main .carte');
  return (Object.entries(need) as [Fam, number][]).flatMap(([f, n]) => main.filter(c => carteFin(c, `/ing-${f}.webp`)).slice(0, n));
};
const toutesLesCartes = () => qs('.main .carte');
const commandes = () => qs('.commande .carte');
const carteCommande = (cmd: Command | undefined) => (cmd ? q(`.commande img[src$="/${cmd.id}.webp"]`)?.closest('.carte') ?? null : null);
const estCommande = (el: Element, cmd: Command | undefined) => !!cmd && dans(el, '.commande') && carteFin(el, `/${cmd.id}.webp`);
const portrait = (seat: number) => q(`.portrait img[src="${avatarSrc(seat)}"]`)?.closest('.portrait') ?? null;
const selection = () => qs('.main .carte.st-sel').length;
const piocher = (el: Element) => dans(el, '.carrefour-moitie.gauche') || (dans(el, '.carrefour-ctas') && bouton(el, 'Piocher'));
const allerAuMarche = (el: Element) => dans(el, '.carrefour-moitie.droite') || bouton(el, 'Aller au marché');
const terminer = () => boutonTexte('.actions-btns', 'Terminer mon tour');

const PLURIEL: Record<Fam, string> = { H: 'Herbes', O: 'Occultes', M: 'Minéraux', L: 'Légendaires' };
/** recette en toutes lettres : « 2 Herbes + 1 Occulte » */
const recette = (cmd: Command) => (['H', 'O', 'M', 'L'] as Fam[]).filter(f => cmd.need[f])
  .map(f => `${cmd.need[f]} ${cmd.need[f] > 1 ? PLURIEL[f] : FAM_NAME[f]}`).join(' + ');
const cmd1 = (G: GameState) => commandeAuTableau(G, RECETTE_1);
const cmd2 = (G: GameState) => commandeAuTableau(G, RECETTE_2);
const sansPoint = (s: string) => s.replace(/\.$/, '');

/** la fenêtre du rôle a-t-elle été affichée pendant l'étape « pleine lune » ? (remis à zéro en entrant dans l'étape) */
let roleVu = false;

export const ETAPES: Etape[] = [
  {
    id: 'bienvenue',
    texte: ({ G }) => <>
      <b>Bienvenue à la compétition annuelle des Sorcières de Blackwood !</b> Fabriquez les potions commandées au centre de la table
      pour gagner du <b>prestige</b>. La partie dure {G.config.phases} tours de table, un par phase de lune : à
      la {PHASE_NAME[G.config.phases].toLowerCase()}, le plus de prestige gagne. Vous affrontez {NOMS[1]}, {NOMS[2]} et {NOMS[3]}.
    </>,
    suivant: 'Commencer',
  },
  {
    id: 'carrefour',
    texte: ({ G }) => <>
      C'est votre tour. D'abord, l'<b>action principale</b> : <b>piocher</b> {G.config.draw} cartes Ingrédients et 1 sort (la forêt),
      ou <b>aller au marché</b> acheter (le village). Pour cette fois, <b>piochez</b>.
    </>,
    cible: () => boutonTexte('.carrefour-ctas', 'Piocher'),
    survol: () => q('.carrefour-moitie.gauche'),
    permis: el => piocher(el),
    accepte: as => as.length === 1 && as[0].type === 'draw',
  },
  {
    id: 'main',
    texte: ({ G }) => <>
      Voici <b>votre main</b>, secrète : des <b>ingrédients</b> (Herbe, Occulte, Minéral, Légendaire) et des <b>sorts</b>.
      Survolez la loupe d'une carte pour la lire. À la fin de votre tour, au-delà de {G.config.handLimit} cartes, on défausse l'excédent.
    </>,
    cible: toutesLesCartes,
    suivant: 'Suivant',
  },
  {
    id: 'commandes',
    texte: ({ G }) => {
      const c = cmd1(G)!.cmd;
      const C = G.config;
      return <>
        Voici les <b>commandes</b>, publiques : la première sorcière qui pose tous les ingrédients d'une commande la prend.
        Chacune rapporte du prestige : la valeur de ses ingrédients (Herbe {C.value.H}, Minéral {C.value.M}, Occulte {C.value.O},
        Légendaire {C.value.L}) + un bonus de taille. Par exemple, la Rare <b>{recette(c)}</b> rapporte <b>{cmdValue(C, c)} prestige</b>
        {' '}et {C.cmdGold} pièces.
      </>;
    },
    cible: commandes,
    cote: 'cote',
    suivant: 'Suivant',
  },
  {
    id: 'derniere-commande',
    texte: () => <>
      La commande la plus à droite est la plus ancienne : à la <b>fin de chaque tour de table</b>, elle retourne sous la pile,
      les autres se décalent et une nouvelle arrive à gauche. Une commande prise est remplacée de la même façon, à la fin du tour
      de celle qui l'a prise.
    </>,
    cible: () => [commandes().at(-1) ?? null, q('.commande .pastille-place.sort')],
    cote: 'cote',
    suivant: 'Suivant',
  },
  {
    id: 'brassage',
    texte: ({ G }) => <>
      Vous avez de quoi faire la Rare ! Cliquez sur <b>vos 2 Herbes et votre Occulte</b>, puis sur la <b>commande qui brille</b> :
      vous posez tous ses ingrédients d'un coup, face cachée.
      {selection() >= 3 && cmd1(G) ? <> Cliquez maintenant sur la commande.</> : null}
    </>,
    cible: ({ G }) => [...cartesRecette({ H: 2, O: 1 }), carteCommande(cmd1(G)?.cmd)],
    ancre: ({ G }) => carteCommande(cmd1(G)?.cmd),
    cote: 'cote',
    permis: (el, { G }) => carteMain(el, ['H', 'O']) || estCommande(el, cmd1(G)?.cmd),
    accepte: (as, { G }) => as.length === 1 && as[0].type === 'brew' && as[0].entry === cmd1(G)?.place,
  },
  {
    id: 'decoction',
    texte: () => <>
      Votre potion est dans votre <b>chaudron</b>. Elle <b>décocte</b> jusqu'au début de votre prochain tour : pendant ce temps,
      les autres peuvent la retarder ({SORT_NAME.souffle}) ou la saboter ({SORT_NAME.surchauffe}). Vous n'avez qu'un chaudron,
      mais l'objet Chaudron peut vous en donner un deuxième !
    </>,
    cible: () => q('.mon-chaudron'),
    suivant: 'Suivant',
  },
  {
    id: 'fin-tour-1',
    texte: () => <>
      Vous pourriez aussi lancer <b>1 sort</b> ce tour-ci : gardons-le pour plus tard. Cliquez sur <b>Terminer mon tour</b>.
    </>,
    cible: terminer,
    permis: el => bouton(el, 'Terminer mon tour'),
    accepte: as => as.length === 1 && as[0].type === 'endTurn',
  },
  {
    id: 'adversaires-1',
    texte: () => <>{NOMS[1]}, {NOMS[2]} et {NOMS[3]} jouent leur tour…</>,
    attente: true,
    fini: ({ G }) => G.current === MOI && G.phase === 2 && !G.prompts.length,
  },
  {
    id: 'tour-de-table',
    entree: preparerTour2,
    texte: ({ G }) => <>
      Tout le monde a joué : la <b>lune avance</b> ({PHASE_NAME[G.phase]}). La commande la plus ancienne est partie, une nouvelle
      est arrivée, et les étals du marché sont renouvelés.
    </>,
    cible: () => q('.barre-lune'),
    cote: 'bas',
    suivant: 'Suivant',
  },
  {
    id: 'carrefour-2',
    texte: () => <>Nouveau tour ! Cette fois, allons <b>au marché</b>.</>,
    cible: () => boutonTexte('.carrefour-ctas', 'Aller au marché'),
    survol: () => q('.carrefour-moitie.droite'),
    permis: el => allerAuMarche(el),
    accepte: as => as.length === 1 && as[0].type === 'market',
  },
  {
    id: 'validation',
    texte: ({ G }) => {
      const me = G.players[MOI];
      const c = me.done[me.done.length - 1];
      const C = G.config;
      return <>
        Au début de votre tour, votre potion a fini de décocter : elle est <b>validée</b> ! +{c ? cmdValue(C, c) : '?'} prestige
        et +{C.cmdGold} pièces ({C.cmdGold + C.cmdGoldLeg} si elle contient un Légendaire) : vous avez {me.gold} pièces pour vos achats.
        La fiole compte vos potions (survolez-la pour voir votre prestige). Votre chaudron est libre.
      </>;
    },
    cible: () => q('.mes-compteurs'),
    suivant: 'Suivant',
  },
  {
    id: 'achat',
    texte: ({ G }) => {
      const c = cmd2(G)?.cmd;
      const occ = G.merchant.find(x => x.t === 'ing' && x.f === 'O');
      return <>
        Le <b>commerçant</b> vend des Ingrédients, le <b>magicien</b> des sorts, au prix marqué sur la carte. Il vous manque un Occulte
        pour la commande Simple ({c ? recette(c) : ''}) : cliquez sur <b>un Occulte</b> ({occ ? cardPrice(G.config, occ) : '?'} pièces).
      </>;
    },
    cible: () => q('.boutique img[src$="/ing-O.webp"]')?.closest('.carte') ?? q('.boutique'),
    cote: 'cote',
    permis: el => dans(el, '.boutique') && carteFin(el, '/ing-O.webp'),
    fini: () => !!q('.panier-ligne'),
  },
  {
    id: 'panier',
    texte: () => <>
      L'Occulte est dans votre <b>panier</b>, avec le total à payer. Pendant l'action marché, vous achetez autant que votre or
      le permet. Cliquez sur <b>Acheter</b>.
    </>,
    cible: () => [q('.panier'), boutonTexte('.actions-btns', 'Acheter')],
    ancre: () => q('.panier'),
    cote: 'cote',
    permis: el => bouton(el, 'Acheter'),
    accepte: (as, { G }) => {
      const buys = as.filter(a => a.type === 'buy');
      return buys.length === 1 && as[as.length - 1].type === 'endMarket'
        && buys.every(b => b.type === 'buy' && G.merchant.some(c => c.id === b.card && c.t === 'ing' && c.f === 'O'));
    },
  },
  {
    id: 'sort',
    texte: ({ G }) => <>
      Chaque tour, vous pouvez lancer <b>1 sort</b>. Cliquez sur votre <b>{SORT_NAME.gobelin}</b> ({sansPoint(SORT_TEXT.gobelin)}),
      puis sur <b>{G.players[MORGANE].name}</b>.
    </>,
    cible: () => (q('.main .carte.st-sel') ? portrait(MORGANE) : q('.main img[src$="/sort-gobelin.webp"]')?.closest('.carte') ?? null),
    cote: 'cote',
    permis: el => (dans(el, '.main') && carteFin(el, '/sort-gobelin.webp')) || portrait(MORGANE)?.contains(el) === true,
    accepte: as => as.length === 1 && as[0].type === 'cast' && as[0].target === MORGANE,
  },
  {
    id: 'duel',
    texte: () => <>Regardez bien…</>,
    attente: true,
    bloqueIA: true,
    // l'animation attend la réponse de Morgane (« peut se défendre… ») : on s'arrête là pour expliquer
    fini: ({ G }) => G.prompts[0]?.kind === 'react' && !!q('.sc-titre')?.textContent?.includes('peut se défendre'),
  },
  {
    id: 'parade',
    texte: ({ G }) => <>
      {G.players[MORGANE].name} a une parade : elle joue un <b>{SORT_NAME.parchemin}</b>, la carte de défense contre le
      {' '}{SORT_NAME.gobelin}. Votre attaque est annulée. Chaque attaque a sa <b>défense</b>, gardée en main et jouée quand on
      est visé. En retour, <b>{SORT_NAME.distraction}</b> fait passer l'attaque malgré la défense. Les protections permanentes
      ({BONUS_NAME.corneille}, {BONUS_NAME.flamme}, {BONUS_NAME.mimic}) sont des objets qui se posent devant soi.
    </>,
    cible: () => qs('.sc .sc-avatar')[1] ?? null,
    cote: 'bas',
    sansVoile: true,
    bloqueIA: true,
    suivant: 'Voir la parade',
  },
  {
    id: 'duel-fin',
    texte: () => <>Regardez bien… (cliquez sur l'animation pour la passer)</>,
    attente: true,
    permis: el => dans(el, '.sc-passe'),
    // fini quand l'animation de l'attaque (scène .sc du Duel) est terminée
    fini: ({ G, hold }) => !hold && !q('.sc') && G.events.some(e => e.type === 'blocked') && !G.prompts.length,
  },
  {
    id: 'brassage-2',
    texte: ({ G }) => {
      const c = cmd2(G)?.cmd;
      return <>
        Votre chaudron est libre depuis la validation : posez la commande Simple. Cliquez sur <b>{c ? recette(c) : ''}</b> dans votre main,
        puis sur la commande.
      </>;
    },
    cible: ({ G }) => [...cartesRecette({ O: 1, M: 1 }), carteCommande(cmd2(G)?.cmd)],
    ancre: ({ G }) => carteCommande(cmd2(G)?.cmd),
    cote: 'cote',
    permis: (el, { G }) => carteMain(el, ['O', 'M']) || estCommande(el, cmd2(G)?.cmd),
    accepte: (as, { G }) => as.length === 1 && as[0].type === 'brew' && as[0].entry === cmd2(G)?.place,
  },
  {
    id: 'fin-tour-2',
    texte: () => <>Parfait. <b>Terminez votre tour.</b></>,
    cible: terminer,
    permis: el => bouton(el, 'Terminer mon tour'),
    accepte: as => as.length === 1 && as[0].type === 'endTurn',
  },
  {
    id: 'saut',
    texte: ({ G }) => <>
      Avançons de quelques tours : vos adversaires jouent, et votre potion sera validée au début de votre prochain tour.
      Rendez-vous à la <b>{PHASE_NAME[G.config.fullMoon].toLowerCase()}</b>, le tournant de la partie.
    </>,
    suivant: 'Aller à la pleine lune',
    saut: true,
  },
  {
    id: 'pleine-lune',
    texte: ({ G }) => {
      const roles = G.players[MOI].roles;
      return <>
        <b>{PHASE_NAME[G.config.fullMoon]} !</b> Chacune tire un <b>rôle secret</b> : un <b>pouvoir</b>, utilisable dès maintenant,
        et un <b>bonus de fin de partie</b>. Les rôles restants sont mis de côté sans être révélés.
        {' '}{roles.length > 1 ? 'Vos rôles' : 'Votre rôle'} : <b>{roles.map(r => ROLE_NAME[r]).join(' et ')}</b>.
      </>;
    },
    cible: () => [q('.pleine-lune .pl-texte'), q('.pleine-lune .pl-cartes')],
    ensemble: true,
    cote: 'cote',
    permis: el => dans(el, '.pleine-lune') && bouton(el, 'Garder le secret'),
    // la fenêtre du rôle attend la fin des animations : l'étape finit une fois qu'elle a été vue puis fermée
    entree: g => { roleVu = false; return g; },
    fini: ({ G }) => {
      if (q('.pleine-lune')) roleVu = true;
      return G.phase === G.config.fullMoon && roleVu && !q('.pleine-lune');
    },
  },
  {
    id: 'larcin',
    texte: () => <>
      Votre pouvoir de <b>{ROLE_NAME.voleur}</b> agit dès ce tour. {ROLE_TEXT.voleur[0]} <b>Prenez une carte</b> chez le commerçant.
    </>,
    cible: () => q('.boutique'),
    cote: 'cote',
    permis: el => dans(el, '.boutique .carte.st-target'),
    accepte: as => as.length === 1 && as[0].type === 'larcin' && !!as[0].card,
  },
  {
    id: 'carrefour-3',
    texte: () => <>Votre action principale, maintenant : <b>piochez</b>.</>,
    cible: () => boutonTexte('.carrefour-ctas', 'Piocher'),
    survol: () => q('.carrefour-moitie.gauche'),
    permis: el => piocher(el),
    accepte: as => as.length === 1 && as[0].type === 'draw',
  },
  {
    id: 'roles',
    texte: () => <>
      Votre rôle reste ici : survolez-le pour relire son pouvoir. Pour gagner, visez aussi son <b>bonus de fin</b> :{' '}
      {MES_ROLES.map((r, i) => <span key={r}>{i ? ' ; ' : ''}<b>{ROLE_NAME[r]}</b> {sansPoint(ROLE_TEXT[r][1])}</span>)}.
      {' '}Attention : utiliser son pouvoir peut trahir son rôle.
    </>,
    cible: () => q('.mon-role'),
    suivant: 'Suivant',
  },
  {
    id: 'fin-de-partie',
    texte: ({ G }) => <>
      <b>Fin de partie</b> : après le tour de table de la {PHASE_NAME[G.config.phases].toLowerCase()} (phase {G.config.phases}).
      Pendant ce dernier tour, le marché est fermé et toute potion posée est validée tout de suite. Les potions encore en décoction
      ne comptent pas. <b>Score = prestige des commandes validées + bonus du rôle.</b> L'or ne compte pas, sauf pour la {ROLE_NAME.radine}.
      {' '}Égalité : le plus de commandes, puis le plus d'or.
    </>,
    cible: () => q('.lunes'),
    cote: 'bas',
    suivant: 'Suivant',
  },
  {
    id: 'conclusion',
    texte: () => <>
      <b>Vous connaissez l'essentiel !</b> Vous pouvez finir cette partie contre les IA (vous reprenez votre tour où il en est),
      ou revenir à l'accueil.
    </>,
    conclusion: true,
  },
];
