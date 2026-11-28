// Plateau de jeu, d'après la maquette Claude Design « Potion — application en ligne » (planche « Plateau · mon tour »).
// Scène fixe de 1440 × 900 mise à l'échelle de la fenêtre. Le moteur ne change pas : tout passe par viewFor / Action.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ATTACKS, BONUS_NAME, DEF_FOR, FAMS, FAM_NAME, isPermanent, PHASE_NAME, ROLE_NAME, SORT_NAME, buyPrice, cardPrice, shopsOpen, viewFor,
  type Action, type AttackKind, type BonusKind, type Card, type Command, type Fam, type GameState, type GameView, type SortCard, type SortKind,
} from '@potion/rules';
import { SeatSelect, type SeatKind } from '../seats';
import { Carte, type CardFace, type CardState } from './Carte';
import { Icon } from './Icon';
import { Dialogs } from './Dialogs';
import { Carrefour } from './Carrefour';
import { Duel, type VolAffiche } from './Duel';
import { CAU_BOX_H, Chaudron, T_ALLUME, T_ENVOL, T_FONDU, lancementDuree, type Contenu, type Lancement } from './Chaudron';
import { Genie } from './AnimGenie';
import { Stagiaire } from './AnimStagiaire';
import { VignettePerm } from './VignettePerm';
import { FioleCommandes } from './FioleCommandes';
import { FlecheAttaque } from './Fleche';
import { NL_CACHER, NouvelleLune } from './NouvelleLune';
import { useSequence } from './sequence';
import { FAM_COLOR, SEAT_COLOR, SORT_FAM, SORT_TEXT, avatarSrc, portraitDuSiege, setPortraitsDesSieges, type SortFam } from './texts';
import { BoutonSon } from '../Musique';
import './plateau.css';
import './chaudron.css';

/** Commandes réservées à la partie locale (un écran, plusieurs joueurs, IA réglables) */
export type SoloControls = {
  seats: SeatKind[];
  follow: boolean;
  speed: number;
  onSpeed: (ms: number) => void;
  onViewer: (s: number) => void;
  onFollow: (b: boolean) => void;
  onRandom: () => void;
  onUndo: () => void;
  onExport: () => void;
  onSeat: (seat: number, kind: SeatKind) => void;
  onTextView: () => void;
};

export type PlateauProps = {
  /** ce que le joueur `viewer` a le droit de voir (viewFor, ou la vue reçue du serveur en ligne) */
  V: GameView;
  viewer: number;
  /** vrai pour les sièges pilotés par l'ordinateur (affichage « IA ») */
  ai: boolean[];
  /** portrait de chaque siège (index dans AVATARS), choisi au salon en ligne ; absent = d'après le numéro du siège */
  portraits?: number[];
  /** faux : les IA gardent un portrait de sorcier (tutoriel, où les adversaires sont des personnages) ; défaut : le robot */
  robotsIA?: boolean;
  error: string | null;
  onAction: (a: Action) => void;
  onActions: (as: Action[]) => void;
  /** partie locale seulement : absent en ligne */
  solo?: SoloControls;
  /** une animation d'attaque se joue, ou la révélation du rôle est affichée : les IA attendent */
  onHold?: (hold: boolean) => void;
  /** quitter la partie (retour à l'accueil) */
  onLeave: () => void;
  /** libellé du bouton de fin de partie, si différent de « Nouvelle partie » */
  quitLabel?: string;
  /** en ligne : panneau de discussion et d'expulsion, à superposer au plateau */
  overlay?: React.ReactNode;
};

const W = 1440, H = 900;
const NEED_CAULDRON: SortKind[] = ['souffle', 'surchauffe'];
const isAttack = (k: SortKind): k is AttackKind => (ATTACKS as SortKind[]).includes(k);

function useStageScale() {
  const calc = () => Math.min(window.innerWidth / W, window.innerHeight / H);
  const [s, setS] = useState(calc);
  useEffect(() => {
    const f = () => setS(calc());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return s;
}

function readPref(key: string) { try { return localStorage.getItem(key) === '1'; } catch { return false; } }
function writePref(key: string, on: boolean) { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* stockage indisponible */ } }

/** Places des adversaires, dans le sens horaire à partir de ma gauche. */
type Slot = 'L' | 'TL' | 'TR' | 'R';
const SLOTS: Record<number, Slot[]> = { 1: ['TL'], 2: ['TL', 'TR'], 3: ['L', 'TL', 'TR'], 4: ['L', 'TL', 'TR', 'R'] };
const SLOT_POS: Record<Slot, { x: number; y: number; side: boolean }> = {
  TL: { x: 24, y: 58, side: false },
  TR: { x: 925, y: 58, side: false },
  L: { x: 14, y: 236, side: true },
  R: { x: 1206, y: 236, side: true },
};
/** Tableau des commandes : 3 cartes en haut, 2 en bas ; la dernière (à droite) sort à la fin du tour de table. */
// centré entre la Boutique (bord droit 494) et le Magicien (bord gauche 930) : même écart de chaque côté
const CMD_POS: [number, number, number][] = [[535, 232, -3], [659, 222, 2], [781, 236, 3], [573, 380, -2], [721, 384, 2]];

/** Même calcul que le moteur (brew) : la sélection remplit-elle la recette (avec les jokers Occulte du Nécromancien) ? */
function fits(cmd: Command, fams: Fam[], joker: number) {
  const size = FAMS.reduce((s, f) => s + cmd.need[f], 0);
  if (fams.length !== size) return false;
  const cnt = { H: 0, O: 0, M: 0, L: 0 } as Record<Fam, number>;
  for (const f of fams) cnt[f]++;
  const def = { H: 0, O: 0, M: 0, L: 0 } as Record<Fam, number>;
  for (const f of FAMS) def[f] = Math.max(0, cmd.need[f] - cnt[f]);
  let j = Math.min(joker, Math.max(0, cnt.O - cmd.need.O));
  for (const f of ['H', 'M'] as Fam[]) while (j > 0 && def[f] > 0) { def[f]--; j--; }
  return FAMS.reduce((s, f) => s + def[f], 0) === 0;
}

type BrewOpts = { transmute?: { card: string; to: Fam } };
/**
 * Cherche comment poser la sélection sur cette commande : d'abord telle quelle, puis avec une transmutation.
 * Tout est automatique : l'ingrédient transmuté est marqué en main.
 */
function solveBrew(cmd: Command, ings: { id: string; f: Fam }[], o: {
  canTransmute: boolean; fams: Fam[]; joker: number;
}): BrewOpts | null {
  const base = ings.map(c => c.f);
  if (fits(cmd, base, o.joker)) return {};
  if (!o.canTransmute) return null;
  for (let i = 0; i < ings.length; i++) {
    for (const to of o.fams) {
      if (to === ings[i].f) continue;
      if (fits(cmd, base.map((f, k) => (k === i ? to : f)), o.joker)) return { transmute: { card: ings[i].id, to } };
    }
  }
  return null;
}

export function Plateau(props: PlateauProps) {
  const { V } = props;
  const solo = props.solo;
  // posé pendant le rendu pour que les enfants (portraits, duels, animations) le lisent aussitôt ; retiré en quittant
  setPortraitsDesSieges(V.players.map((_, i) => portraitDuSiege(i, props.robotsIA !== false && !!props.ai[i], props.portraits?.[i])));
  useEffect(() => () => setPortraitsDesSieges(null), []);
  const viewer = props.viewer < V.players.length ? props.viewer : 0;
  const C = V.config;
  const me = V.players[viewer];
  // vol (Invisibilité) en cours d'animation : on montre les mains d'avant le vol jusqu'à la fin de l'animation
  const [volAffiche, setVolAffiche] = useState<VolAffiche | null>(null);
  const volees = new Set((volAffiche?.cards ?? []).map(c => c?.id).filter((id): id is string => !!id));
  const hand = !volAffiche ? (me.hand ?? [])
    : volAffiche.target === viewer ? [...(me.hand ?? []).filter(c => !volees.has(c.id)), ...volAffiche.cards.filter((c): c is Card => !!c)]
    : volAffiche.attacker === viewer ? (me.hand ?? []).filter(c => !volees.has(c.id))
    : (me.hand ?? []);
  /** nombre de cartes en main affiché (avant le vol pendant son animation) */
  const handCountOf = (seat: number) => V.players[seat].handCount
    + (volAffiche?.target === seat ? volAffiche.cards.length : 0) - (volAffiche?.attacker === seat ? volAffiche.cards.length : 0);
  const scale = useStageScale();
  const stageRef = useRef<HTMLDivElement>(null);

  // ---- état local de l'interface ----
  const [sel, setSel] = useState<string[]>([]);
  const [basket, setBasket] = useState<string[]>([]);
  const [take, setTake] = useState('');
  const [pick, setPick] = useState<string[]>([]);
  // commande survolée pendant le brassage : c'est elle qui décide de l'ingrédient marqué « transmuté »
  const [hoverCmd, setHoverCmd] = useState<string | null>(null);
  const [journal, setJournal] = useState(() => readPref('potion.journal'));
  const [triMain, setTriMain] = useState(() => readPref('potion.triMain'));
  // points des adversaires : masqués par défaut (plus de challenge), visibles en fin de partie
  const [voirPoints, setVoirPoints] = useState(() => readPref('potion.voirPoints'));
  const [settings, setSettings] = useState(false);
  const [showChest, setShowChest] = useState(false);
  const [showBook, setShowBook] = useState(false);
  const [seenRoles, setSeenRoles] = useState<string[]>([]);
  // tour où la popup du carrefour a été fermée (elle revient au tour suivant)
  const [carrefourFerme, setCarrefourFerme] = useState('');

  type Vol = { id: number; cost: number; where: 'merchant' | 'magician' };
  const [vols, setVols] = useState<Vol[]>([]);
  const vus = useRef(V.events.length);
  useEffect(() => { vus.current = V.events.length; setVols([]); }, [viewer]);
  useEffect(() => {
    if (V.events.length < vus.current) { vus.current = V.events.length; return; } // annulation
    const add: Vol[] = [];
    for (let i = vus.current; i < V.events.length; i++) {
      const e = V.events[i];
      const d = e.data as { cost?: number; where?: 'merchant' | 'magician' } | undefined;
      if (e.type === 'buy' && e.seat === viewer && d?.cost && d.where) add.push({ id: i, cost: d.cost, where: d.where });
    }
    vus.current = V.events.length;
    if (!add.length) return;
    setVols(v => [...v, ...add]);
    // pas de nettoyage au rendu suivant : les pièces doivent finir leur vol même si d'autres événements arrivent
    setTimeout(() => setVols(v => v.filter(x => !add.includes(x))), 2600);
  }, [V.events.length]);

  const resetUi = () => { setSel([]); setBasket([]); setTake(''); setPick([]); setHoverCmd(null); };
  useEffect(resetUi, [viewer, V.events.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { resetUi(); setSettings(false); setShowChest(false); setShowBook(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const toggle = (id: string) => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : discardPrompt && s.length >= discardPrompt.n ? s : [...s, id]));

  // ---- qui joue, qu'est-ce qui est possible ----
  const act = props.onAction;
  const prompt = V.prompts[0];
  const myPrompt = prompt && prompt.seat === viewer && !('hidden' in prompt) ? prompt : null;
  // la réponse à une attaque se fait dans le Duel, pas dans une fenêtre
  const duelPrompt = myPrompt?.kind === 'react' || myPrompt?.kind === 'counter';
  const myTurn = !V.prompts.length && V.current === viewer && V.step !== 'over';
  const free = myTurn && V.step === 'free';
  const market = myTurn && V.step === 'market';
  const over = V.step === 'over';

  const selCards = sel.map(id => hand.find(c => c.id === id)).filter((c): c is Card => !!c);
  // sort à lancer : le premier sort sélectionné (les autres cartes servent de paiement pour le Troc)
  const castCard = free && !V.spellUsed ? (selCards.find(c => c.t === 'sort') as SortCard | undefined) : undefined;
  const archiCard = myPrompt?.kind === 'archimage' ? myPrompt.card : undefined;
  const spell = archiCard ?? castCard;
  const give = sel.filter(id => id !== castCard?.id);
  const selIngs = selCards.filter((c): c is Extract<Card, { t: 'ing' }> => c.t === 'ing');
  const brewing = free && !castCard && selIngs.length > 0;
  const attackMode = !!spell && isAttack(spell.k);
  const needCau = !!spell && NEED_CAULDRON.includes(spell.k);
  const fouilleMax = 1;

  const castWith = (params: { target?: number; cauldron?: number; take?: string; give?: string[]; pick?: string[] }) => {
    if (archiCard) act({ type: 'archimage', cast: true, ...params });
    else if (castCard) act({ type: 'cast', card: castCard.id, ...params });
  };
  const spellParams = () => ({
    take: spell?.k === 'troc' ? take : undefined,
    give: spell?.k === 'troc' ? give : undefined,
    pick: spell?.k === 'fouille' ? pick : undefined,
  });

  // marché retourné (dos des planches) : à la nouvelle lune, ou quand le joueur actif a choisi de piocher ce tour-ci.
  // La Boutique se rouvre le temps d'un Troc ou d'un Larcin, qui y prennent une carte.
  const lastMain = [...V.events].reverse().find(e => e.seat === V.current && (e.type === 'draw' || e.type === 'market'));
  const drewThisTurn = V.step === 'free' && lastMain?.type === 'draw';
  const shopClosed = !shopsOpen(V) || drewThisTurn;
  const boutiqueClosed = shopClosed && !(shopsOpen(V) && (spell?.k === 'troc' || myPrompt?.kind === 'larcin'));
  const closedTxt = !shopsOpen(V) ? 'à la nouvelle lune' : 'ce tour-ci';

  // chaudrons où poser une potion
  const usable = me.cauldrons.map((c, i) => (c.state === 'empty' && !c.usedThisTurn && (!c.emptiedThisTurn || V.alchiReuseLeft > 0) ? i : -1)).filter(i => i >= 0);
  const brewCau = usable[0] ?? me.cauldrons.findIndex(c => c.state === 'empty');
  const hasPierre = hand.some(c => c.t === 'bonus' && c.k === 'pierre') || me.perms.some(c => c.k === 'pierre');
  const canTransmute = (hasPierre || !!me.roles?.includes('alchimiste')) && !V.transmuteUsed;
  // familles possibles : l'Alchimiste peut aussi transmuter en Légendaire (V2.3)
  // essai V2.4 : la Pierre à usage unique transmute aussi en Légendaire
  const toL = me.roles?.includes('alchimiste') ? !!C.roles.alchiToL : C.pierreUnique && hasPierre;
  const trFams: Fam[] = toL ? ['H', 'O', 'M', 'L'] : ['H', 'O', 'M'];
  // à la nouvelle lune, toute potion est déjà validée tout de suite : l'Eau n'apporte rien
  const hasEau = hand.some(c => c.t === 'bonus' && c.k === 'eau') && shopsOpen(V);
  // l'Eau de lune sélectionnée avec les ingrédients part avec la commande, comme bonus
  const eau = hasEau && selCards.some(c => c.t === 'bonus' && c.k === 'eau');
  const joker = me.roles?.includes('necromancien') ? C.roles.necroJoker : 0;
  const solve = (cmd: Command, ings: { id: string; f: Fam }[] = selIngs) => solveBrew(cmd, ings, {
    canTransmute, fams: trFams, joker,
  });
  // recette encore atteignable avec cette sélection (mise en avant), sinon estompée
  // recette encore atteignable en ajoutant des ingrédients que j'ai vraiment en main
  // (mêmes possibilités que pour poser : transmutation, jokers du Nécromancien)
  const restIngs = hand.filter((c): c is Extract<Card, { t: 'ing' }> => c.t === 'ing' && !sel.includes(c.id));
  const compatible = (cmd: Command) => {
    const size = FAMS.reduce((n, f) => n + cmd.need[f], 0);
    if (selIngs.length > size) return false;
    const room = Math.min(restIngs.length, size - selIngs.length);
    const pick = (from: number, chosen: typeof restIngs): boolean => {
      if (chosen.length && solve(cmd, [...selIngs, ...chosen])) return true;
      if (chosen.length >= room) return false;
      for (let k = from; k < restIngs.length; k++) if (pick(k + 1, [...chosen, restIngs[k]])) return true;
      return false;
    };
    return pick(0, []);
  };
  const brew = (cauldron: number, entry?: number, cmd?: Command) => {
    // si la recette n'est complète qu'avec une transmutation, on l'ajoute nous-mêmes
    // chaudron en attente (après une Surchauffe) : on le complète pour sa propre commande
    const target = cmd ?? me.cauldrons[cauldron]?.cmd;
    const o = target ? solve(target) : null;
    act({
      type: 'brew', cauldron, entry, cards: selIngs.map(c => c.id),
      transmute: o?.transmute, eau: eau || undefined,
    });
  };
  // ingrédient qui sera transmuté : pour la commande survolée, sinon pour la seule commande complète
  const completeCmds = brewing ? [
    ...V.board.flatMap(e => (e.kind === 'cmd' ? [e.cmd] : [])),
    ...me.cauldrons.flatMap(c => (c.state === 'pending' && c.cmd ? [c.cmd] : [])),
  ].filter(c => solve(c)) : [];
  const trFor = completeCmds.find(c => c.id === hoverCmd) ?? (completeCmds.length === 1 ? completeCmds[0] : undefined);
  const trPreview = trFor ? solve(trFor)?.transmute : undefined;

  const isTicket = (c: Card) => c.t === 'bonus' && c.k === 'ticket';
  const tickets = hand.filter(isTicket).length;
  /** prix que je paie (Marchandage de la Radine) */
  const myPrice = (c: Card) => buyPrice(C, me.roles, cardPrice(C, c));
  const shopCard = (id: string) => [...V.merchant, ...V.magician].find(x => x.id === id);
  /** Ticket promo au marché : chaque ticket en main paie d'office le sort le plus cher du panier */
  const withTickets = (ids: string[]) => {
    const paid = ids.map(shopCard).filter((c): c is Card => c?.t === 'sort')
      .sort((a, b) => myPrice(b) - myPrice(a)).slice(0, tickets).map(c => c.id);
    return ids.map(id => ({ id, ticket: paid.includes(id) }));
  };
  const costOf = (ids: string[]) => withTickets(ids).reduce((s, b) => {
    const c = shopCard(b.id);
    return s + (c && !b.ticket ? myPrice(c) : 0);
  }, 0);
  const basketT = withTickets(basket);
  const basketCost = costOf(basket);
  const tooMuchFor = (id: string) => !basket.includes(id) && costOf([...basket, id]) > me.gold;
  const toggleBasket = (id: string) => setBasket(b => (b.includes(id) ? b.filter(x => x !== id) : [...b, id]));
  // Ticket promo hors de l'action marché : on le sélectionne dans sa main, puis on clique sur un sort du magicien
  const ticketTime = myTurn && (V.step === 'main' || V.step === 'free') && shopsOpen(V);
  const ticketSel = ticketTime && selCards.length === 1 && isTicket(selCards[0]);
  // le Magicien se rouvre le temps d'un Ticket promo, qui y prend un sort
  const magicienClosed = shopClosed && !ticketSel;

  // 0 or : on ne propose pas le marché (rien à y acheter ; confort de l'appli, pas une règle).
  // Le Ticket promo n'y change rien : il se joue à tout moment du tour, même après avoir pioché.
  const noGold = me.gold === 0;
  const radine = !!me.roles?.includes('radine');
  const archimage = !!me.roles?.includes('archimage') && C.roles.archimageBookPts > 0;
  const inBook = (c: Card) => c.t === 'sort' && !!me.book?.some(b => b.t === 'sort' && b.k === c.k);
  const glaneuse = !!me.roles?.includes('glaneuse');
  const discardPrompt = myPrompt?.kind === 'discard' ? myPrompt : null;
  const reactDef = myPrompt?.kind === 'react' ? DEF_FOR[myPrompt.attack.k] : null;

  // ---- textes de la barre du haut et de l'invite ----
  const attacked = myPrompt?.kind === 'react';

  // Chaudron ou Génie gardé en main depuis la donne de départ (à activer soi-même)
  const startBonus = hand.find((c): c is Extract<Card, { t: 'bonus' }> => c.t === 'bonus' && (c.k === 'genie' || (c.k === 'chaudron' && me.cauldrons.length < 2)));
  let hint: { text: string; col: string } | null = null;
  if (myPrompt?.kind === 'larcin') hint = { text: 'Larcin : cliquez sur un objet de la boutique (pas de Légendaire)', col: '#E0483A' };
  else if (discardPrompt) hint = null;
  else if (spell && attackMode) hint = { text: `${SORT_NAME[spell.k]} : cliquez sur ${needCau ? 'un chaudron en décoction' : 'un adversaire'} · Échap pour annuler`, col: '#E0483A' };
  else if (spell?.k === 'troc') hint = { text: 'Troc : cliquez sur un objet de la boutique ; les autres cartes sélectionnées servent de paiement', col: '#C9A15A' };
  else if (spell?.k === 'fouille') hint = { text: 'Fouille : choisissez dans la défausse', col: '#C9A15A' };
  else if (free && V.spellUsed && selCards.some(c => c.t === 'sort' && !(archimage && !inBook(c))) && !selIngs.length) hint = { text: 'Vous avez déjà lancé votre sort ce tour-ci', col: '#E0483A' };
  else if (brewing) hint = { text: me.cauldrons.some(c => c.state === 'pending') ? 'Cliquez sur votre chaudron en attente pour le compléter' : 'Les commandes possibles avec ces ingrédients sont mises en avant ; cliquez sur celle qui brille (recette complète)', col: '#2E86A6' };
  else if (ticketSel) hint = { text: 'Ticket promo : cliquez sur un sort du magicien pour le prendre gratuitement · Échap pour annuler', col: '#C9A15A' };
  else if (market && tickets > 0) hint = { text: 'Cliquez sur les cartes des étals ; votre Ticket promo paiera le sort le plus cher du panier', col: '#C9A15A' };
  else if (market && !basket.length && [...V.merchant, ...V.magician].every(c => tooMuchFor(c.id)))
    hint = { text: `Pas assez d'or pour acheter (vous avez ${me.gold} or) · Terminez les achats`, col: '#E0483A' };
  else if (market) hint = { text: 'Cliquez sur les cartes des étals pour remplir le panier', col: '#C9A15A' };
  else if (myTurn && V.step === 'main') hint = { text: 'Piochez ou allez au marché', col: '#C9A15A' };
  else if (free && startBonus) hint = { text: `Vous avez commencé avec ${startBonus.k === 'chaudron' ? 'un Chaudron' : 'le Génie en bouteille'} : sélectionnez-le pour l'activer`, col: '#C9A15A' };
  else if (free) hint = { text: 'Sélectionnez des ingrédients pour brasser, ou un sort à lancer', col: '#C9A15A' };

  // ---- adversaires ----
  const others = V.players.map((_, i) => (viewer + 1 + i) % V.players.length).slice(0, V.players.length - 1);
  const slots = SLOTS[others.length] ?? [];

  const seatPortrait = (seat: number, cote: 'gauche' | 'droite') => {
    const p = V.players[seat];
    const targetable = attackMode && !needCau;
    return (
      <Portrait
        key={'p' + seat} seat={seat} name={p.name} gold={p.gold} done={p.done} prestige={p.prestige} config={C} points={voirPoints || over} cote={cote}
        active={!over && (V.current === seat || prompt?.seat === seat)} ai={props.ai[seat]}
        perms={p.perms.map(s => s.k)} roles={p.roles?.map(r => ROLE_NAME[r])}
        target={targetable} onClick={targetable ? () => castWith({ target: seat }) : undefined}
      />
    );
  };

  const oppCauldrons = (seat: number) => V.players[seat].cauldrons.map((c, i) => {
    if (c.state === 'empty') return V.players[seat].cauldrons.length > 1 ? <div key={i} className="chaudron-vide petit" title="Chaudron libre"><Icon k="cauldron" size={22} color="rgba(241,232,212,.6)" /></div> : null;
    const tgt = needCau && c.state === 'decoct';
    return (
      <div key={i} className={'opp-chaudron' + (tgt ? ' cible' : '')} onClick={tgt ? () => castWith({ target: seat, cauldron: i }) : undefined}>
        {c.cmd && <Carte face={{ t: 'cmd', cmd: c.cmd }} w={60} />}
        {c.state === 'decoct' && !c.delay && !c.eau && <img className="feu" src="/img/flamme.webp" alt="" />}
        {c.eau && <img className="eau-mini" src="/img/cartes/eau.webp" alt="Eau de lune" title="Eau de lune : potion validée à la fin du tour" />}
        <StatePill c={c} />
      </div>
    );
  });

  const backs = (n: number) => (
    <div className="dos-main" aria-label={`${n} cartes en main`} title={`${n} cartes en main`} style={{ paddingLeft: 52 - Math.min(26, 130 / Math.max(n, 1)) }}>
      {Array.from({ length: n }, (_, i) => <img key={i} src="/img/cartes/dos.webp" alt="" style={{ marginLeft: -(52 - Math.min(26, 130 / Math.max(n, 1))), transform: `rotate(${(i - (n - 1) / 2) * 3}deg)` }} />)}
      <span className="dos-n">{n}</span>
    </div>
  );

  // ---- mes chaudrons (au plus 2) : alignés à droite contre les compteurs, en bas du plateau ----
  const nCau = me.cauldrons.length;
  const cauRight = 226 + nCau * 136 - 12;
  const cauW = nCau > 1 ? 228 : 250;
  const cauLeft = (i: number) => cauRight - (nCau - i) * (cauW + 6);
  const CAU_TOP = 900 - CAU_BOX_H;

  // ---- ma main ----
  // la main va des compteurs (or, potions) jusqu'à la carte de rôle
  const CARD_W = 120;
  const handLeft = 226 + nCau * 136 + 72;
  const handRight = 1032;
  const fanCards = discardPrompt ? hand.filter(c => !sel.includes(c.id)) : hand;
  const n = fanCards.length;
  // une seule main en éventail, les sorts regroupés à droite avec un petit décalage.
  // Tri par famille (interrupteur sous la main) : ingrédients H, O, M, L, puis objets, puis sorts attaque, défense, utilitaire.
  const SORT_ORDER: SortFam[] = ['att', 'dc', 'ut'];
  const rang = (c: Card) => c.t === 'ing' ? FAMS.indexOf(c.f) : c.t === 'bonus' ? 10 : c.t === 'sort' ? 20 + SORT_ORDER.indexOf(SORT_FAM[c.k]) : 30;
  const nom = (c: Card) => c.t === 'bonus' || c.t === 'sort' ? c.k : '';
  const trier = (cs: Card[]) => triMain ? [...cs].sort((a, b) => rang(a) - rang(b) || nom(a).localeCompare(nom(b))) : cs;
  const items = trier(fanCards.filter(c => c.t !== 'sort'));
  const HAND_GAP = items.length && items.length < n ? 18 : 0;
  const step = n > 1 ? Math.min(74, (handRight - handLeft - CARD_W - HAND_GAP) / (n - 1)) : 0;
  const fanW = CARD_W + HAND_GAP + step * Math.max(0, n - 1);
  const fanX = handLeft + (handRight - handLeft - fanW) / 2;
  const fanLayout = [...items, ...trier(fanCards.filter(c => c.t === 'sort'))].map((c, i) => ({
    c, k: i, d: i - (n - 1) / 2, x: fanX + i * step + (i >= items.length ? HAND_GAP : 0),
  }));
  // départ de la flèche d'attaque : le haut de la carte du sort (relevée), ou la carte de rôle pour le sort gratuit de l'Archimage
  const castSlot = castCard && fanLayout.find(f => f.c.id === castCard.id);
  const arrowFrom = castSlot ? { x: castSlot.x + CARD_W / 2, y: 700 - 36 + 10 } : { x: 1040 + 56, y: 720 };

  // ---- lancement d'une commande : on compare avec le rendu précédent (même joueur vu) ----
  // un chaudron passe en décoction, ou une commande est validée tout de suite (Eau de lune de l'Alchimiste, nouvelle lune) :
  // la commande arrivée quitte le tableau, les ingrédients posés sautent depuis leur place dans la main
  const [launch, setLaunch] = useState<Lancement | null>(null);
  const [fondu, setFondu] = useState<{ key: number; cmd: Command; pos: number } | null>(null);
  type Prev = { viewer: number; cauldrons: typeof me.cauldrons; board: typeof V.board; hand: Card[]; done: number; fan: Map<string, { x: number; y: number }> };
  const prev = useRef<Prev | null>(null);
  const fanPos = new Map(fanLayout.map(({ c, x }) => [c.id, { x, y: 700 + (sel.includes(c.id) ? -36 : 0) }]));
  useLayoutEffect(() => {
    const p = prev.current;
    prev.current = { viewer, cauldrons: me.cauldrons, board: V.board, hand, done: me.done.length, fan: fanPos };
    if (!p || p.viewer !== viewer || p.cauldrons === me.cauldrons) return;
    const key = Date.now();
    const depart = (ids: string[]) => Object.fromEntries(ids.map((id, k) => [id, p.fan.get(id) ?? { x: 700 + k * 40, y: 720 }]));
    const quitteTableau = (cmd: Command) => {
      const pos = p.board.findIndex(e => e.kind === 'cmd' && e.cmd.id === cmd.id);
      if (pos >= 0) setFondu({ key, cmd, pos });
    };
    // potion mise en décoction (nouvelle commande, ou commande en attente complétée)
    for (const [i, c] of me.cauldrons.entries()) {
      const was = p.cauldrons[i];
      if (!was || c.state !== 'decoct' || was.state === 'decoct' || !c.cmd) continue;
      const newCard = was.cmd?.id !== c.cmd.id;
      const avant = contenuDe(was);
      const apres = contenuDe(c);
      if (newCard) quitteTableau(c.cmd);
      setLaunch({
        key, cauldron: i, newCard, phase: 'run',
        from: depart(apres.ings.filter(g => !avant.ings.some(o => o.id === g.id)).map(g => g.id)),
        newBonus: apres.bonus.filter(b => !avant.bonus.some(o => o.id === b.id)).map(b => b.id),
      });
      return;
    }
    // potion validée tout de suite : le chaudron est déjà vide, on rejoue tout depuis la main d'avant
    if (me.done.length > p.done) {
      const cmd = me.done[me.done.length - 1];
      // décoction arrivée à terme, ou Eau de lune validée à la fin du tour : le contenu s'envole
      const fini = p.cauldrons.findIndex(c => c.state === 'decoct' && c.cmd?.id === cmd.id);
      if (fini >= 0) {
        setLaunch({ key, cauldron: fini, newCard: false, phase: 'envol', from: {}, newBonus: [], instant: contenuDe(p.cauldrons[fini]) });
        return;
      }
      const fromBoard = p.board.some(e => e.kind === 'cmd' && e.cmd.id === cmd.id);
      let i = p.cauldrons.findIndex(c => c.cmd?.id === cmd.id);
      if (i < 0 && !fromBoard) return;
      // chaudron de la pose (événement brew) : à la nouvelle lune, il est déjà vide et resert aussitôt (V2.5)
      if (i < 0) {
        const pose = [...V.events].reverse().find(e => e.type === 'brew' && (e.data as { cmd?: string } | undefined)?.cmd === cmd.id);
        i = (pose?.data as { cauldron?: number } | undefined)?.cauldron ?? Math.max(0, me.cauldrons.findIndex((c, k) => c.emptiedThisTurn && !p.cauldrons[k]?.emptiedThisTurn));
      }
      const inHand = new Set(hand.map(c => c.id));
      const gone = p.hand.filter(c => !inHand.has(c.id));
      const ings = gone.filter(c => c.t === 'ing');
      const bonus: Card[] = gone.filter(c => c.t === 'bonus' && c.k === 'eau');
      if (fromBoard) quitteTableau(cmd);
      setLaunch({
        key, cauldron: i, newCard: p.cauldrons[i]?.cmd?.id !== cmd.id, phase: 'run',
        from: depart(ings.map(c => c.id)), newBonus: bonus.map(b => b.id), instant: { cmd, ings, bonus },
      });
    }
  });
  useEffect(() => {
    if (!launch) return;
    const next = launch.phase === 'run' ? (launch.instant ? 'lit' : null) : launch.phase === 'lit' ? 'envol' : null;
    const wait = launch.phase === 'run' ? lancementDuree(launch) : launch.phase === 'lit' ? T_ALLUME : T_ENVOL;
    const t = setTimeout(() => setLaunch(l => (l?.key !== launch.key ? l : next ? { ...l, phase: next } : null)), wait);
    return () => clearTimeout(t);
  }, [launch?.key, launch?.phase]);
  useEffect(() => {
    if (!fondu) return;
    const t = setTimeout(() => setFondu(f => (f?.key === fondu.key ? null : f)), T_FONDU + 50);
    return () => clearTimeout(t);
  }, [fondu]);

  const handState = (c: Card): CardState => {
    if (discardPrompt) return sel.includes(c.id) ? 'x' : '';
    if (reactDef && c.t === 'sort' && c.k === reactDef) return 'glow';
    if (myPrompt?.kind === 'counter' && c.t === 'sort' && c.k === 'distraction') return 'glow';
    if (sel.includes(c.id)) return 'sel';
    // sort du tour déjà lancé : les autres sorts sont grisés (la Glaneuse peut encore les revendre)
    // (l'Archimage peut encore inscrire dans son grimoire ceux qui n'y sont pas)
    if (free && V.spellUsed && c.t === 'sort' && !(archimage && !inBook(c))) return 'dim';
    return '';
  };
  const handClickable = free || !!discardPrompt || (myTurn && glaneuse) || archiCard?.k === 'troc';


  // rôle révélé à la pleine lune (une fois par joueur vu)
  const roleKey = `${viewer}:${me.roles?.join('+')}`;
  // les IA attendent pendant une animation d'attaque, et tant que la révélation du rôle est affichée
  // (sinon elles jouent, et attaquent, derrière la fenêtre)
  // attaque, Génie, Stagiaire : une seule animation à la fois, dans l'ordre du journal (sequence.ts)
  const seq = useSequence();
  // les fenêtres plein écran (rôle, nouvelle lune) attendent la fin des animations en cours (attaque, Génie, Stagiaire,
  // chaudron), et un court instant de calme : une animation démarre un rendu après le changement d'état qui la cause
  const anime = seq.retient || !!launch;
  const roleAVoir = !!me.roles?.length && !over && !seenRoles.includes(roleKey) && V.phase >= C.fullMoon && !market;
  // annonce du dernier tour (nouvelle lune) : une fois par partie, sauf « Ne plus montrer »
  const [nlCachee, setNlCachee] = useState(() => readPref(NL_CACHER));
  const [nlVue, setNlVue] = useState(false);
  const derniereLune = V.phase === C.phases;
  useEffect(() => { if (!derniereLune) setNlVue(false); }, [derniereLune]);
  const nlAVoir = derniereLune && !over && !nlVue && !nlCachee;
  // calme : aucune animation depuis 400 ms pour cette fenêtre à venir (une nouvelle fenêtre repart de zéro, dès le rendu)
  const aVoir = roleAVoir ? 'role:' + roleKey : nlAVoir ? 'nl' : '';
  const [calmePour, setCalmePour] = useState('');
  useEffect(() => {
    if (anime || !aVoir) { setCalmePour(''); return; }
    const t = setTimeout(() => setCalmePour(aVoir), 400);
    return () => clearTimeout(t);
  }, [anime, aVoir]);
  const calme = !anime && !!aVoir && calmePour === aVoir;
  const revealRole = roleAVoir && calme;
  const nouvelleLune = nlAVoir && !roleAVoir && calme;
  // une fenêtre plein écran (rôle, nouvelle lune) cache le reste
  const modal = revealRole || nouvelleLune;
  // une fenêtre à venir retient aussi les IA, pendant qu'elle attend la fin des animations
  const attente = seq.retient || roleAVoir || nlAVoir;
  useEffect(() => { props.onHold?.(attente); }, [attente]);
  // la révélation passe avant la défausse de fin de tour
  const discardBar = discardPrompt && !modal;
  // début de tour : popup du carrefour (forêt = piocher, village = marché), sauf si on l'a fermée pour ce tour
  const turnKey = `${V.phase}-${V.turnInRound}-${V.current}`;
  const carrefour = myTurn && V.step === 'main' && !modal && !myPrompt && carrefourFerme !== turnKey;
  const drawLabel = `${C.draw + (glaneuse ? C.roles.glaneuseExtraDraw : 0)} Ingrédients${(glaneuse ? C.roles.glaneuseDrawSorts : 1) ? ' + 1 sort' : ''}`;
  const backdrop = (market || !!discardBar || carrefour) && !modal;

  return (
    <div className="scene">
      {props.overlay}
      <div className="scene-cadre" style={{ width: W * scale, height: H * scale }}>
        <div className={'planches' + (attackMode ? ' en-visee' : '')} ref={stageRef} style={{ transform: `scale(${scale})` }}>

          {/* ===== Barre du haut ===== */}
          {/* barre du haut : à gauche le joueur actif, au centre la phase au-dessus des lunes, à droite les boutons */}
          <header className="barre">
            <span className="tour">{over ? 'Partie terminée' : <>Tour de <b style={{ color: SEAT_COLOR[V.current % SEAT_COLOR.length] }}>{V.players[V.current].name}</b></>}</span>
            <div className="barre-lune">
              <span className="phase">{PHASE_NAME[V.phase]}{!shopsOpen(V) ? ' · marché fermé' : ''}</span>
              <div className="lunes" role="img" aria-label={`Phase de la lune : ${PHASE_NAME[V.phase]}`}>
                {PHASE_NAME.slice(1).map((name, i) => (
                  <span key={i} title={name} className={'lune' + (i + 1 === V.phase ? ' cur' : '') + (i + 1 < V.phase ? ' passee' : '')}>
                    <img src={`/img/lune/${i + 1}.webp`} alt="" />
                  </span>
                ))}
              </div>
            </div>
            <div className="barre-btns">
              {solo && <button type="button" className="icone-btn" onClick={solo.onUndo} title="Annuler (revient à la dernière action d'un humain)" aria-label="Annuler"><Icon k="undo" color="#E3C27E" /></button>}
              <button type="button" className={'icone-btn' + (journal ? ' on' : '')} onClick={() => { setJournal(!journal); writePref('potion.journal', !journal); }} title="Journal" aria-label="Journal des actions"><Icon k="log" color="#E3C27E" /></button>
              {solo && <button type="button" className={'icone-btn' + (settings ? ' on' : '')} onClick={() => setSettings(!settings)} title="Réglages de la partie" aria-label="Réglages"><Icon k="gear" color="#E3C27E" /></button>}
              <BoutonSon />
            </div>
          </header>

          {/* ===== Adversaires ===== */}
          {others.map((seat, i) => {
            const slot = slots[i];
            const pos = SLOT_POS[slot];
            const p = V.players[seat];
            return (
              <div key={seat} className={'adversaire ' + (pos.side ? 'cote' : 'haut')} style={{ left: pos.x, top: pos.y }}>
                {seatPortrait(seat, slot === 'TL' || slot === 'L' ? 'gauche' : 'droite')}
                <div className="adv-zone">
                  {backs(handCountOf(seat))}
                  {p.chestCount > 0 && <span className="coffre-n" title={`Coffre : ${p.chestCount} objet(s)`}><Icon k="chest" size={14} color="#1B2233" sw={2.2} />{p.chestCount}</span>}
                  <div className="adv-chaudrons">{oppCauldrons(seat)}</div>
                </div>
              </div>
            );
          })}

          {/* ===== Titre et tableau des commandes ===== */}
          {/* pendant le marché ou la défausse, le tableau reste au-dessus du voile : on voit les commandes en choisissant */}
          <h2 className="titre-commandes" style={backdrop ? { zIndex: 21 } : undefined}>Commandes</h2>
          {V.board.map((e, i) => {
            const [x, y, rot] = CMD_POS[i] ?? [566 + i * 60, 520, 0];
            const last = i === V.board.length - 1;
            let body: ReactNode;
            if (e.kind === 'cmd') {
              // recette complète : brille ; encore atteignable : mise en avant ; sinon estompée
              const st: CardState = !brewing ? '' : solve(e.cmd) ? 'glow' : compatible(e.cmd) ? 'compat' : 'dim';
              const click = brewing && brewCau >= 0 ? () => brew(brewCau, i, e.cmd) : undefined;
              body = <Carte face={{ t: 'cmd', cmd: e.cmd }} w={108} state={st} onClick={click} className="zoom" />;
            } else if (e.kind === 'reserved') {
              const cmd = V.players[e.seat].cauldrons.find(c => c.cmd?.id === e.cmdId)?.cmd;
              body = (
                <div className="place-reservee">
                  {cmd ? <Carte face={{ t: 'cmd', cmd }} w={108} state="dim" /> : <div className="place-vide" />}
                  <span className="pastille-place haut" style={{ background: SEAT_COLOR[e.seat % SEAT_COLOR.length] }}>Chez {V.players[e.seat].name}</span>
                </div>
              );
            } else {
              // place libre : validée (variante des places réservées) ou commande prise, remplacée à la fin du tour (V2.3.1)
              body = <div className="place-vide"><span>{C.reservePlaces ? 'Validée' : 'Nouvelle commande à la fin du tour'}</span></div>;
            }
            return (
              <div key={i} className="commande" style={{ left: x, top: y, transform: `rotate(${rot}deg)`, zIndex: (backdrop ? 21 : 5) + i }}
                onMouseEnter={e.kind === 'cmd' ? () => setHoverCmd(e.cmd.id) : undefined} onMouseLeave={() => setHoverCmd(null)}>
                {body}
                {last && e.kind === 'cmd' && <span className="pastille-place sort">Sous la pile à la fin du tour</span>}
              </div>
            );
          })}

          {fondu && (() => {
            const [x, y, rot] = CMD_POS[fondu.pos] ?? [566 + fondu.pos * 60, 520, 0];
            return (
              <div key={fondu.key} className="commande-fondu" style={{ left: x, top: y, transform: `rotate(${rot}deg)`, ['--t' as string]: `${T_FONDU}ms` }} aria-hidden="true">
                <Carte face={{ t: 'cmd', cmd: fondu.cmd }} w={108} />
              </div>
            );
          })()}

          {/* ===== Boutique (commerçant) ===== */}
          <section className={'etal boutique' + (market || myPrompt?.kind === 'larcin' || spell?.k === 'troc' ? ' actif' : '') + (boutiqueClosed ? ' retourne' : '')} aria-label={boutiqueClosed ? `Boutique fermée ${closedTxt}` : 'Boutique'}>
            <div className="etal-dos" aria-hidden="true"><span>Boutique</span><small>Fermée {closedTxt}</small></div>
            <h2>Boutique</h2>
            {!shopsOpen(V) ? <p className="ferme">Fermée à la nouvelle lune</p> : (
              <div className="etal-grille">
                {V.merchant.map(c => {
                  const price = myPrice(c);
                  const inBasket = basket.includes(c.id);
                  let state: CardState = '';
                  let click: (() => void) | undefined;
                  if (market) { const tooMuch = tooMuchFor(c.id); state = inBasket ? 'sel' : tooMuch ? 'dim' : ''; click = tooMuch ? undefined : () => toggleBasket(c.id); }
                  else if (myPrompt?.kind === 'larcin') { const ok = !(c.t === 'ing' && c.f === 'L'); state = ok ? 'target' : 'dim'; click = ok ? () => act({ type: 'larcin', card: c.id }) : undefined; }
                  else if (spell?.k === 'troc') { state = take === c.id ? 'sel' : 'target'; click = () => setTake(c.id); }
                  return <Carte key={c.id} face={c} w={80} price={price !== cardPrice(C, c) ? price : null} state={state} onClick={click} className="zoom" />;
                })}
              </div>
            )}
          </section>

          {/* ===== Magicien ===== */}
          <section className={'etal magicien' + (market || ticketSel ? ' actif' : '') + (magicienClosed ? ' retourne' : '')} aria-label={magicienClosed ? `Magicien fermé ${closedTxt}` : 'Magicien'}>
            <div className="etal-dos" aria-hidden="true"><span>Magicien</span><small>Fermé {closedTxt}</small></div>
            <h2>Magicien</h2>
            {!shopsOpen(V) ? <p className="ferme">Fermé à la nouvelle lune</p> : (
              <div className="etal-colonne">
                {V.magician.map((c, i) => {
                  const price = myPrice(c);
                  const b = basket.includes(c.id);
                  const tooMuch = tooMuchFor(c.id);
                  const state: CardState = market ? (b ? 'sel' : tooMuch ? 'dim' : '') : ticketSel ? 'target' : '';
                  const click = market ? (tooMuch ? undefined : () => toggleBasket(c.id))
                    : ticketSel ? () => { setSel([]); act({ type: 'buy', card: c.id, ticket: true }); } : undefined;
                  return (
                    <div key={c.id} className="etal-penche" style={{ transform: `rotate(${[-3, 2, -2][i % 3]}deg)` }}>
                      <Carte face={c} w={80} price={price !== cardPrice(C, c) ? price : null} state={state} onClick={click} className="zoom" />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ===== Deux défausses face cachée : Ingrédients (ingrédients et objets) et sorts.
                La défausse des Ingrédients ne s'ouvre qu'au lanceur d'une Fouille. ===== */}
          <div className={'pile' + (spell?.k === 'fouille' ? ' actif' : '')} style={{ left: 556 }}>
            <span className="pile-titre">Ingrédients</span>
            <div className="pile-zone">
              {V.discard.length ? <img src="/img/cartes/dos.webp" alt="Défausse des ingrédients et objets, face cachée" className="pile-dos" /> : <span className="pile-vide">vide</span>}
            </div>
          </div>
          <div className="pile" style={{ left: 716 }}>
            <span className="pile-titre">Sorts</span>
            <div className="pile-zone">
              {V.sortDiscard.length ? <img src="/img/cartes/dos.webp" alt="Défausse des sorts, face cachée" className="pile-dos" /> : <span className="pile-vide">vide</span>}
            </div>
          </div>

          {/* ===== Mes chaudrons ===== */}
          {me.cauldrons.map((c, i) => {
            const canEmpty = free && c.state !== 'empty';
            const completes = brewing && c.state === 'pending';
            const lancement = launch?.cauldron === i ? launch : null;
            return (
              <Chaudron key={i} left={cauLeft(i)} top={CAU_TOP} w={cauW} contenu={lancement?.instant ?? contenuDe(c)} launch={lancement}
                lit={(c.state === 'decoct' && !c.delay && !c.eau && !lancement) || lancement?.phase === 'lit'}
                lunaire={!!c.eau && !lancement}
                cardState={attacked && myPrompt.attack.cauldron === i ? 'target' : ''}
                className={completes ? 'cible-bleue' : ''}
                onClick={completes ? () => brew(i) : undefined}
                title={c.state === 'empty' && !lancement ? `Chaudron ${nCau > 1 ? i + 1 + ' ' : ''}libre` : undefined}>
                {c.state === 'empty' && nCau > 1 && !lancement && <span className="chaudron-libre">Chaudron {i + 1}</span>}
                {c.state !== 'empty' && <StatePill c={c} />}
                {canEmpty && !lancement && (
                  <div className="vider">
                    {/* commande en attente après une Surchauffe : le chaudron est déjà vide, on renonce à la commande */}
                    {c.state === 'pending' ? <>
                      <button type="button" className="btn rouge" onClick={e => { e.stopPropagation(); if (confirm('Annuler cette commande ? Elle retourne sur le tableau.')) act({ type: 'emptyCauldron', cauldron: i }); }}>Annuler la commande</button>
                      <span>La commande retourne sur le tableau.</span>
                    </> : <>
                      <button type="button" className="btn rouge" onClick={e => { e.stopPropagation(); if (confirm('Vider ce chaudron ? Les ingrédients partent à la défausse.')) act({ type: 'emptyCauldron', cauldron: i }); }}>Vider le chaudron</button>
                      <span>Les ingrédients vont à la défausse.</span>
                    </>}
                  </div>
                )}
              </Chaudron>
            );
          })}
          <div className="mes-compteurs" style={{ left: 226 + nCau * 136 - 4 }}>
            <span className="piece" title="Or"><img src="/img/piece.webp" alt="" /><b>{me.gold}</b></span>
            <FioleCommandes className="fiole" done={me.done} prestige={me.prestige} config={C} points><img src="/img/potion.webp" alt="" /><b>{me.done.length}</b></FioleCommandes>
            {/* le prestige est dans l'infobulle de la fiole (total en bas) */}
            {/* protections permanentes posées : vignettes, la carte en grand au survol */}
            {/* côte à côte sous les compteurs (la colonne fait 70 px : plus petites quand il y en a deux) */}
            {me.perms.length > 0 && <span className="mes-perms">{me.perms.map(s => <VignettePerm key={s.id} k={s.k} size={me.perms.length > 1 ? 33 : 44} />)}</span>}
          </div>

          {backdrop && <div className="voile" aria-hidden="true" />}

          {/* achat : les pièces glissent de ma bourse jusque sous l'étal (Boutique ou Magicien) */}
          {vols.map(v => {
            const from = { x: 226 + nCau * 136 - 4 + 35, y: 712 };
            const to = v.where === 'merchant' ? { x: 358, y: 672 } : { x: 1046, y: 672 };
            return Array.from({ length: Math.min(v.cost, 8) }, (_, i) => (
              <img key={`${v.id}-${i}`} className="piece-vol" src="/img/duel/piece.webp" alt=""
                style={{ left: from.x - 18, top: from.y - 16, animationDelay: `${i * 110}ms`,
                  ['--dx' as string]: `${to.x - from.x + (i - (Math.min(v.cost, 8) - 1) / 2) * 16}px`, ['--dy' as string]: `${to.y - from.y}px` }} />
            ));
          })}

          {/* ===== Invite ===== */}
          {(props.error || (hint && !carrefour)) && !modal && (
            <div className="invite">
              {props.error ? <span className="erreur">{props.error}</span> : hint && <span style={{ borderColor: hint.col }}>{hint.text}</span>}
            </div>
          )}

          {/* ===== Ma main ===== */}
          <div className={'main' + (backdrop ? ' dessus' : '') + (myPrompt?.kind === 'react' || myPrompt?.kind === 'counter' ? ' au-dessus' : '')} aria-label="Ma main">
            {fanLayout.map(({ c, x, d, k: i }) => {
              const st = handState(c);
              let lift = d * d * (n > 8 ? 1.2 : 2);
              if (st === 'sel' || st === 'x') lift -= 36;
              if (st === 'glow') lift -= 30;
              return (
                <div key={c.id} className="main-carte"
                  style={{ left: x, zIndex: st && st !== 'dim' ? 20 + i : i, ['--tf' as string]: `rotate(${d * (n > 8 ? 2 : 3)}deg) translateY(${lift}px)` }}>
                  <Carte face={c} w={CARD_W} state={st} className={trPreview?.card === c.id ? 'transmutee' : undefined}
                    style={trPreview?.card === c.id ? { ['--fam' as string]: FAM_COLOR[trPreview.to] } : undefined}
                    teinte={trPreview?.card === c.id ? FAM_COLOR[trPreview.to] : undefined}
                    onClick={(handClickable && (st !== 'dim' || glaneuse)) || (ticketTime && isTicket(c)) ? () => toggle(c.id) : undefined}>
                    {/* transmutation automatique : cet ingrédient change de famille pour compléter la recette */}
                    {/* la carte prend la couleur de sa nouvelle famille, la Pierre posée au centre */}
                    {trPreview?.card === c.id && <span className="carte-pierre" title={`Transmuté en ${FAM_NAME[trPreview.to]}`}>
                      <img src="/img/pierre-philo.webp" alt="" /><img className="carte-pierre-fam" src={`/img/pastilles/${trPreview.to}.webp`} alt="" />
                    </span>}
                  </Carte>
                </div>
              );
            })}
            {n > 1 && (
              <button type="button" role="switch" aria-checked={triMain} className={'tri-main' + (triMain ? ' on' : '')}
                style={{ left: (handLeft + handRight) / 2 }}
                onClick={() => { setTriMain(!triMain); writePref('potion.triMain', !triMain); }}>
                <span className="tri-switch" aria-hidden="true" />Trier par famille
              </button>
            )}
            {!n && <span className="main-vide" style={{ left: handLeft, width: handRight - handLeft }}>Main vide</span>}
          </div>

          {/* ===== Mon rôle ===== */}
          <div className="mon-role">
            {me.roles?.length
              ? me.roles.length > 1
                // deux rôles (2 et 3 joueurs) : chaque carte a une zone de survol fixe, qui ne bouge pas quand la carte grandit
                // (sinon la carte agrandie quitte la souris, qui tombe sur l'autre carte, et le survol clignote)
                ? me.roles.map((r, i) => (
                    <div key={r} className="role-zone" style={{ left: i * 30, top: i * 14, width: 90, height: Math.round(90 * 1.4) }}>
                      <Carte face={{ t: 'role', role: r }} w={90} />
                    </div>
                  ))
                : <Carte face={{ t: 'role', role: me.roles[0] }} w={112} className="zoom-haut" style={{ position: 'absolute' }} />
              : <Carte face={{ t: 'roleBack' }} w={112} title="Rôle secret tiré à la pleine lune" />}
            {radine && (
              <button type="button" className="coffre-btn" onClick={() => setShowChest(!showChest)} title="Coffre de la Radine">
                <Icon k="chest" size={16} color="#1B2233" sw={2.2} />{me.chestCount}/{C.roles.radineChest}
              </button>
            )}
            {archimage && (
              <button type="button" className="coffre-btn" style={radine ? { top: 22 } : undefined} onClick={() => setShowBook(!showBook)} title="Grimoire de l'Archimage">
                Grimoire {me.bookCount}
              </button>
            )}
          </div>

          {/* ===== Boutons d'action ===== */}
          <div className={'actions-btns' + (backdrop && !carrefour ? ' dessus' : '')}>
            {myPrompt?.kind === 'larcin' && !modal && <button type="button" className="bouton" onClick={() => act({ type: 'larcin' })}>Ne rien prendre</button>}
            {myTurn && V.step === 'main' && <>
              <button type="button" className="bouton" onClick={() => act({ type: 'draw' })}>Piocher <small>{drawLabel}</small></button>
              <button type="button" className="bouton" disabled={!shopsOpen(V) || noGold} title={noGold ? 'Vous n’avez pas d’or' : undefined} onClick={() => act({ type: 'market' })}>Aller au marché{noGold && shopsOpen(V) ? <small>pas d’or</small> : null}</button>
            </>}
            {market && (basket.length
              ? <button type="button" className="bouton" disabled={basketCost > me.gold} onClick={() => props.onActions([...basketT.map(b => ({ type: 'buy', card: b.id, ticket: b.ticket || undefined }) as Action), { type: 'endMarket' }])}>Acheter · {basketCost}</button>
              : <button type="button" className="bouton" onClick={() => act({ type: 'endMarket' })}>Terminer les achats</button>)}
            {free && radine && selCards.length === 1 && selCards[0].t !== 'sort' && (me.chest?.length ?? 0) < C.roles.radineChest && <button type="button" className="bouton" onClick={() => act({ type: 'chest', card: sel[0], dir: 'store' })}>Ranger au coffre <small>+{C.roles.radineIncome} or/tour</small></button>}
            {free && archimage && selCards.length === 1 && selCards[0].t === 'sort' && !inBook(selCards[0]) && <button type="button" className="bouton" onClick={() => act({ type: 'book', card: sel[0] })}>Inscrire au grimoire <small>+{C.roles.archimageBookPts} pts</small></button>}
            {free && selCards.length === 1 && selCards[0].t === 'bonus' && selCards[0].k === 'chaudron' && nCau < 2 && <button type="button" className="bouton" onClick={() => act({ type: 'useBonus', card: sel[0] })}>Poser le Chaudron <small>un 2e chaudron</small></button>}
            {free && selCards.length === 1 && selCards[0].t === 'bonus' && selCards[0].k === 'genie' && <button type="button" className="bouton" onClick={() => act({ type: 'useBonus', card: sel[0] })}>Libérer le Génie <small>Fortune ou Vœu</small></button>}
            {free && selCards.length === 1 && selCards[0].t === 'bonus' && isPermanent(C, selCards[0].k) && <button type="button" className="bouton" onClick={() => act({ type: 'pose', card: sel[0] })}>Poser {BONUS_NAME[selCards[0].k]} <small>devant vous</small></button>}
            {free && selCards.length === 1 && selCards[0].t === 'bonus' && selCards[0].k === 'bourse' && <button type="button" className="bouton" onClick={() => act({ type: 'openBourse', card: sel[0] })}>Ouvrir la Bourse <small>4 Ingrédients</small></button>}
            {myTurn && glaneuse && selCards.length > 0 && <button type="button" className="bouton" onClick={() => act({ type: 'sell', cards: selCards.map(c => c.id) })}>Revendre{selCards.length > 1 ? ` ${selCards.length} cartes` : ''} <small>+{selCards.length * C.sellPrice} or</small></button>}
            {!myTurn && !over && <>
              <button type="button" className="bouton" disabled>Piocher</button>
              <button type="button" className="bouton" disabled>Aller au marché</button>
            </>}
            <button type="button" className="bouton" disabled={!free} onClick={() => act({ type: 'endTurn' })}>Terminer mon tour</button>
          </div>

          {carrefour && (
            <Carrefour board={V.board} players={V.players} drawLabel={drawLabel} marketOpen={shopsOpen(V)} noGold={noGold}
              merchant={V.merchant} magician={V.magician} priceBadge={c => (myPrice(c) !== cardPrice(C, c) ? myPrice(c) : null)}
              onDraw={() => act({ type: 'draw' })} onMarket={() => act({ type: 'market' })} onClose={() => setCarrefourFerme(turnKey)} />
          )}

          {/* ===== Barre contextuelle du sort ===== */}
          {spell && !attackMode && !archiCard && spell.k !== 'fouille' && (
            <div className="barre-ctx">
              <b>{SORT_NAME[spell.k]}</b>
              {spell.k === 'troc' && <span>{take ? 'objet choisi' : 'choisissez un objet'} · paiement : {give.length} carte(s)</span>}
              <button type="button" className="btn rouge" onClick={() => castWith(spellParams())}>Lancer</button>
              <button type="button" className="btn" onClick={resetUi}>Annuler</button>
            </div>
          )}

          {attackMode && !modal && <FlecheAttaque from={arrowFrom} stage={stageRef} scale={scale} />}

          {/* ===== Fenêtres ===== */}
          <Dialogs
            V={V} viewer={viewer} prompt={duelPrompt || myPrompt?.kind === 'genie' || myPrompt?.kind === 'stagiaire' ? null : myPrompt} sel={sel} act={act} castWith={castWith} spellParams={spellParams}
            take={take} setTake={setTake} pick={pick} setPick={setPick}
            basket={basketT} clearBasket={() => setBasket([])} basketCost={basketCost} market={market}
            revealRole={revealRole} onRoleSeen={() => setSeenRoles(s => [...s, roleKey])}
            onExport={solo?.onExport} onQuit={props.onLeave} quitLabel={props.quitLabel}
          />
          {/* attaques : animation et réponse (défense, contre) */}
          <Duel V={V} viewer={viewer} prompt={myPrompt} act={act} signale={seq.signale} tour={seq.tour} onVol={setVolAffiche} />
          {/* Génie en bouteille : animation et choix (Vœu ou Fortune) */}
          {/* Assistant stagiaire : animation et choix des cartes ; le Génie éventuellement gardé attend la fin */}
          <Stagiaire V={V} viewer={viewer} act={act} signale={seq.signale} tour={seq.tour} />
          <Genie V={V} viewer={viewer} act={act} signale={seq.signale} tour={seq.tour} />
          {nouvelleLune && <NouvelleLune phase={C.phases} onClose={cacher => {
            setNlVue(true);
            if (cacher) { setNlCachee(true); writePref(NL_CACHER, true); }
          }} />}

          {spell?.k === 'fouille' && !modal && (
            <div className="popover defausse-vue" role="dialog" aria-label="Fouille" onClick={e => e.stopPropagation()}>
              <div className="popover-tete">
                <b>{archiCard ? 'Sort gratuit de l\'Archimage · ' : ''}Fouille : prenez {fouilleMax === 1 ? '1 carte' : '1 ou 2 cartes'} de la défausse</b>
                <span className="ligne-btns">
                  <button type="button" className="btn rouge" disabled={!pick.length} onClick={() => castWith(spellParams())}>
                    Prendre {pick.length ? `(${pick.length})` : ''}
                  </button>
                  {archiCard
                    ? <button type="button" className="btn" onClick={() => act({ type: 'archimage', cast: false })}>Laisser passer</button>
                    : <button type="button" className="btn" onClick={resetUi}>Annuler</button>}
                </span>
              </div>
              <div className="cartes-liste">
                {V.discard.map(c => (
                  <Carte key={c.id} face={c} w={70} state={pick.includes(c.id) ? 'sel' : ''}
                    onClick={() => setPick(p => (p.includes(c.id) ? p.filter(x => x !== c.id)
                      : fouilleMax === 1 ? [c.id] : p.length >= fouilleMax ? [...p.slice(1), c.id] : [...p, c.id]))} />
                ))}
                {!V.discard.length && <span>La défausse est vide : rien à prendre.</span>}
              </div>
            </div>
          )}
          {showChest && me.chest && (
            <div className="popover coffre-vue">
              <div className="popover-tete"><b>Coffre de la Radine</b><small> · ranger ou reprendre autant d'Ingrédients que voulu</small><button type="button" className="btn" onClick={() => setShowChest(false)}>Fermer</button></div>
              <div className="cartes-liste">
                {me.chest.map(c => <Carte key={c.id} face={c} w={70} title="Reprendre en main" onClick={myTurn && !myPrompt ? () => act({ type: 'chest', card: c.id, dir: 'take' }) : undefined} />)}
                {!me.chest.length && <span>Coffre vide. Sélectionnez une carte puis « Ranger au coffre ».</span>}
              </div>
            </div>
          )}
          {showBook && me.book && (
            <div className="popover coffre-vue">
              <div className="popover-tete"><b>Grimoire de l'Archimage</b><small> · {C.roles.archimageBookPts} pts par sort inscrit, un exemplaire de chaque</small><button type="button" className="btn" onClick={() => setShowBook(false)}>Fermer</button></div>
              <div className="cartes-liste">
                {me.book.map(c => <Carte key={c.id} face={c} w={70} />)}
                {!me.book.length && <span>Grimoire vide. Sélectionnez un sort puis « Inscrire au grimoire ».</span>}
              </div>
            </div>
          )}

          {discardBar && (
            <div className="defausse-choix" role="group" aria-label="Cartes choisies pour la défausse (cliquez pour les remettre en main)">
              {selCards.map((c, i) => {
                const w = 140, gap = 14, k = selCards.length;
                const left = (W - (k * w + (k - 1) * gap)) / 2 + i * (w + gap);
                return (
                  <div key={c.id} className="defausse-carte" style={{ left }}>
                    <Carte face={c} w={w} state="x" onClick={() => toggle(c.id)} title="Remettre en main" />
                  </div>
                );
              })}
            </div>
          )}
          {discardBar && (
            <div className="barre-defausse">
              <span className="compte">{me.handCount}<small>/{C.handLimit}</small></span>
              <div><b>Trop de cartes en main</b><span>Cliquez sur {discardPrompt.n} carte{discardPrompt.n > 1 ? 's' : ''} à défausser{glaneuse ? ' (revendues 1 or chacune)' : ''}.</span></div>
              <button type="button" className="btn rouge" disabled={sel.length !== discardPrompt.n} onClick={() => act({ type: 'discard', cards: sel })}>Défausser {sel.length}/{discardPrompt.n}</button>
            </div>
          )}

          {settings && solo && (
            <div className="popover reglages">
              <div className="popover-tete"><b>Réglages de la partie</b><button type="button" className="btn" onClick={() => setSettings(false)}>Fermer</button></div>
              <label>Voir en tant que{' '}
                <select value={viewer} onChange={e => solo?.onViewer(+e.target.value)}>
                  {V.players.map(p => <option key={p.seat} value={p.seat}>{p.name}{solo?.seats[p.seat] !== 'human' ? ' (IA)' : ''}</option>)}
                </select>
              </label>
              <label><input type="checkbox" checked={solo?.follow} onChange={e => solo?.onFollow(e.target.checked)} /> suivre le joueur actif</label>
              <label><input type="checkbox" checked={voirPoints} onChange={e => { setVoirPoints(e.target.checked); writePref('potion.voirPoints', e.target.checked); }} /> voir les points des adversaires</label>
              <label>Vitesse des IA{' '}
                <select value={solo?.speed} onChange={e => solo?.onSpeed(+e.target.value)}>
                  <option value={1200}>lente</option><option value={300}>normale</option><option value={30}>rapide</option>
                </select>
              </label>
              <div className="sieges">
                {V.players.map(p => <label key={p.seat}><span>{p.name}</span><SeatSelect value={solo?.seats[p.seat]!} onChange={k => solo?.onSeat(p.seat, k)} /></label>)}
              </div>
              <div className="ligne-btns">
                <button type="button" className="btn" onClick={solo?.onRandom} title="Joue une action au hasard pour le joueur qui doit agir">Coup au hasard</button>
                <button type="button" className="btn" onClick={solo?.onUndo}>Annuler</button>
                <button type="button" className="btn" onClick={solo?.onExport}>Exporter le journal</button>
              </div>
              <div className="ligne-btns">
                <button type="button" className="btn" onClick={solo?.onTextView}>Vue texte</button>
                <button type="button" className="btn rouge" onClick={props.onLeave}>Quitter la partie</button>
              </div>
            </div>
          )}

          {journal && <Journal V={V} onClose={() => { setJournal(false); writePref('potion.journal', false); }} />}
        </div>
      </div>
    </div>
  );
}

function Portrait(p: {
  seat: number; name: string; gold: number; done: Command[]; prestige: number; config: GameView['config']; points: boolean; active: boolean; ai: boolean;
  /** côté de l'écran : l'infobulle de la fiole s'ouvre vers l'intérieur */
  cote: 'gauche' | 'droite';
  perms: BonusKind[]; roles?: string[]; target: boolean; onClick?: () => void;
}) {
  return (
    <div className={'portrait' + (p.target ? ' cible' : '')} onClick={p.onClick} title={`${p.name}${p.points ? ` · ${p.prestige} prestige` : ''}${p.ai ? ' · IA' : ''}`}>
      <div className={'portrait-rond' + (p.active ? ' actif' : '')}><img src={avatarSrc(p.seat)} alt="" /></div>
      <div className="plaque">{p.name}</div>
      <FioleCommandes className="fiole" done={p.done} prestige={p.prestige} config={p.config} points={p.points} dessous aligne={p.cote}><img src="/img/potion.webp" alt="" /><b>{p.done.length}</b></FioleCommandes>
      <span className="piece" title="Or"><img src="/img/piece.webp" alt="" /><b>{p.gold}</b></span>
      {p.points && <span className="prestige-adv">{p.prestige} pts</span>}
      {p.active && <span className="joue">Joue…</span>}
      {p.ai && <span className="ia" title="Joué par une IA"><Icon k="robot" size={13} color="#1B2233" sw={2.2} /></span>}
      {p.perms.length > 0 && <span className="perms-adv">{p.perms.map((k, i) => <VignettePerm key={i} k={k} size={38} />)}</span>}
      {p.roles && p.roles.length > 0 && <span className="roles-reveles">{p.roles.join(' + ')}</span>}
    </div>
  );
}

/** Ce que montre mon chaudron : la recette, les ingrédients debout dedans, l'Eau de lune épinglée. */
function contenuDe(c: GameView['players'][number]['cauldrons'][number]): Contenu {
  const ings = c.slots.filter((s): s is Extract<Card, { t: 'ing' }> => s.t === 'ing');
  return {
    cmd: c.cmd,
    ings,
    bonus: [
      // V2.3.2 : l'Eau de lune reste épinglée jusqu'à la validation, à la fin du tour
      ...(c.eau ? [{ id: 'eau-' + c.cmd?.id, t: 'bonus', k: 'eau' } as Card] : []),
    ],
  };
}

function StatePill({ c }: { c: GameView['players'][number]['cauldrons'][number] }) {
  if (c.state === 'pending') return <span className="etat" style={{ background: '#F0927E' }} title="Commande en attente après une Surchauffe : chaudron vide, ingrédients revenus en main"><Icon k="flame" size={12} color="#1B2233" sw={2.4} />En attente</span>;
  if (c.eau) return <span className="etat" style={{ background: '#C9B8F0' }} title="Posée avec l'Eau de lune : validée à la fin du tour, personne ne peut l'attaquer d'ici là"><Icon k="moon" size={12} color="#1B2233" sw={2.4} />Validée en fin de tour</span>;
  if (c.delay) return <span className="etat" style={{ background: '#9ED6EA' }}><Icon k="snow" size={12} color="#1B2233" sw={2.4} />Retardée {c.delay}</span>;
  return <span className="etat" style={{ background: '#F0B35A' }}><Icon k="flame" size={12} color="#1B2233" sw={2.4} />En décoction</span>;
}

/** Noms des joueurs dans un texte du journal : en gras, à la couleur de leur place. */
function NomsEnCouleur({ texte, noms }: { texte: string; noms: string[] }) {
  const tries = noms.map((n, seat) => ({ n, seat })).filter(x => x.n).sort((a, b) => b.n.length - a.n.length);
  if (!tries.length) return <>{texte}</>;
  const motif = new RegExp(`(${tries.map(x => x.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return <>{texte.split(motif).map((bout, i) => {
    const j = tries.find(x => x.n === bout);
    return j && i % 2 ? <b key={i} className="nom-joueur" style={{ color: SEAT_COLOR[j.seat % SEAT_COLOR.length] }}>{bout}</b> : bout;
  })}</>;
}

function Journal({ V, onClose }: { V: GameView; onClose: () => void }) {
  return (
    <aside className="journal-tiroir">
      <div className="popover-tete"><b>Journal</b><button type="button" className="btn clair" onClick={onClose}>Fermer</button></div>
      <div className="journal-liste">
        {V.events.slice().reverse().slice(0, 300).map((e, i) => (
          <div key={i} className={'ev ev-' + e.type + (e.vis !== 'all' ? ' prive' : '')}>
            <span className="ev-phase">[{e.phase}]</span>{' '}
            {e.seat != null && <i className="ev-pastille" style={{ background: SEAT_COLOR[e.seat % SEAT_COLOR.length] }} />}
            <NomsEnCouleur texte={e.text} noms={V.players.map(p => p.name)} />
          </div>
        ))}
      </div>
    </aside>
  );
}

export type CastParamsFn = (params: { target?: number; cauldron?: number; take?: string; give?: string[]; pick?: string[] }) => void;
export type { CardFace };
