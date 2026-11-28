// Types du moteur de règles Potion. Tout l'état est sérialisable en JSON (rejouable depuis le journal).

export type Fam = 'H' | 'O' | 'M' | 'L';
export type Rarity = 'Simple' | 'Rare' | 'Épique' | 'Légendaire';
/** V2.4 : Corneille, Flamme éternelle et Mimic sont des objets (protections permanentes), comme la Pierre (objet permanent) */
export type BonusKind = 'ticket' | 'chaudron' | 'eau' | 'pierre' | 'bourse' | 'genie' | 'corneille' | 'flamme' | 'mimic';
export type SortKind =
  | 'souffle' | 'surchauffe' | 'invisibilite' | 'gobelin'
  | 'parefeu' | 'parchemin' | 'detection'
  | 'stagiaire' | 'troc' | 'distraction' | 'fouille';
export type AttackKind = 'souffle' | 'surchauffe' | 'invisibilite' | 'gobelin';
export type RoleId = 'ingenieuse' | 'glaneuse' | 'voleur' | 'radine' | 'archimage' | 'alchimiste' | 'necromancien';

export type IngCard = { id: string; t: 'ing'; f: Fam };
export type BonusCard = { id: string; t: 'bonus'; k: BonusKind };
export type SortCard = { id: string; t: 'sort'; k: SortKind };
export type Card = IngCard | BonusCard | SortCard;

export type Need = Record<Fam, number>;
export type Command = { id: string; rarity: Rarity; need: Need };

/** Place du tableau : une commande visible, une place réservée par une potion en cours, ou une place libre (validée). */
export type BoardEntry =
  | { kind: 'cmd'; cmd: Command }
  | { kind: 'reserved'; cmdId: string; seat: number }
  | { kind: 'free' };

export type Cauldron = {
  /** empty : libre · decoct : potion en décoction · pending : commande en attente après une Surchauffe */
  state: 'empty' | 'decoct' | 'pending';
  cmd: Command | null;
  slots: IngCard[];
  /** familles « transmutées » (Pierre / Alchimiste) : id de carte → famille jouée */
  asFam: Record<string, Fam>;
  delay: number;
  /** une potion a été posée dans ce chaudron ce tour-ci */
  usedThisTurn: boolean;
  /** chaudron vidé ce tour-ci (Vider, Eau de lune) : ne resert qu'au tour suivant ; pas à la nouvelle lune (V2.5) */
  emptiedThisTurn: boolean;
  /** commande en attente créée depuis le dernier début de tour du joueur (ne périme pas encore) */
  pendingFresh: boolean;
  /** V2.3.2 : potion posée avec l'Eau de lune, validée à la fin du tour du joueur */
  eau?: boolean;
};

export type Player = {
  seat: number;
  name: string;
  hand: Card[];
  chest: Card[];
  /** Archimage : livre de sorts inscrits, hors de la main (un sort inscrit y reste) */
  book: Card[];
  gold: number;
  cauldrons: Cauldron[];
  /** objets permanents posés devant le joueur (Pierre philosophale, protections) : hors de la main, intouchables */
  perms: BonusCard[];
  done: Command[];
  prestige: number;
  roles: RoleId[];
};

export type AttackCtx = {
  attacker: number;
  target: number;
  k: AttackKind;
  cauldron: number | null;
  /** la défense jouée (si la cible a réagi) */
  defense?: SortKind;
  /** l'attaque a été bloquée par une protection permanente */
  perm?: boolean;
};

export type Prompt =
  | { kind: 'genie'; seat: number }
  | { kind: 'archimage'; seat: number; card: SortCard }
  /** options : cartes de la défausse montrées par la goule, il en prend 1 (card = la première) */
  | { kind: 'ghoul'; seat: number; card: Card; options?: Card[] }
  | { kind: 'larcin'; seat: number }
  | { kind: 'keep'; seat: number; cards: IngCard[] }
  | { kind: 'stagiaire'; seat: number; cards: Card[]; keep: number }
  | { kind: 'react'; seat: number; attack: AttackCtx }
  | { kind: 'counter'; seat: number; attack: AttackCtx }
  | { kind: 'discard'; seat: number; n: number };

export type Step = 'main' | 'market' | 'free' | 'over';

export type Visibility = 'all' | number[];
export type GameEvent = { phase: number; text: string; vis: Visibility; seat?: number; type: string; data?: unknown };

export type PlayerResult = {
  seat: number;
  name: string;
  roles: RoleId[];
  prestige: number;
  bonus: number;
  score: number;
  done: number;
  gold: number;
  win: boolean;
};

export type GameState = {
  rulesVersion: string;
  config: Config;
  seed: number;
  rng: number;
  phase: number;
  first: number;
  /** combien de joueurs ont joué dans ce tour de table */
  turnInRound: number;
  current: number;
  turnNo: number;
  step: Step;
  spellUsed: boolean;
  transmuteUsed: boolean;
  /** Radine : a repris au moins un Item de son coffre ce tour-ci (information ; ne limite plus rien depuis la V2.3) */
  chestMoved: boolean;
  alchiReuseLeft: number;
  prompts: Prompt[];
  items: Card[];
  sorts: SortCard[];
  discard: Card[];
  /** défausse des sorts (face visible), remélangée quand la pile des sorts est vide */
  sortDiscard: SortCard[];
  cmdDeck: Command[];
  board: BoardEntry[];
  merchant: Card[];
  magician: SortCard[];
  /** cartes retirées du jeu (commandes sorties du tableau, Génie joué, Chaudron posé) */
  removed: { cards: Card[]; commands: Command[] };
  players: Player[];
  events: GameEvent[];
  result: PlayerResult[] | null;
  idSeq: number;
};

export type Config = {
  phases: number;
  fullMoon: number;
  startGold: number;
  startItems: number;
  startSorts: number;
  handLimit: number;
  draw: number;
  boardSize: number;
  merchantItems: number;
  magicSorts: number;
  sellPrice: number;
  deck: Record<Fam | BonusKind, number>;
  price: Record<Fam | BonusKind, number>;
  value: Record<Fam, number>;
  sizeBonus: number[];
  /** [exemplaires, prix] */
  sorts: Record<SortKind, [number, number]>;
  /** V2.1 : une commande prise laisse sa place réservée (false = règle V2 : la place se libère, tableau complété en fin de tour de table) */
  reservePlaces: boolean;
  /** 20/11 : une commande prise est remplacée tout de suite (nouvelle à gauche) ; la plus ancienne retourne sous la pile en fin de tour de table */
  instantBoard: boolean;
  /** V2.3.1 : la place d'une commande prise reste vide jusqu'à la fin du tour du joueur, puis une nouvelle arrive à gauche (false = remplacée tout de suite) */
  boardRefillEndTurn: boolean;
  /** V2.3.2 : l'Eau de lune valide la potion à la fin du tour du joueur (false = tout de suite ; l'Alchimiste valide toujours tout de suite) */
  eauEndTurn: boolean;
  /** V2.4 : Pierre philosophale à usage unique (gardée en main, défaussée après sa transmutation, Légendaire compris) ; false = objet permanent, une fois par tour, jamais de Légendaire (essai de la V2.4) */
  pierreUnique: boolean;
  /** 20/11 : les étals sont complétés après le tour de chaque joueur */
  marketTopUp: boolean;
  cmdGold: number;
  cmdGoldLeg: number;
  geniePts: number;
  /** nombre de rôles par joueur selon le nombre de joueurs (index = nombre de joueurs) */
  rolesPerPlayer: number[];
  roles: {
    /** points par commande validée (des raretés retenues) */
    ingenieusePts: number;
    /** Récupération (V2.3) : 1 = au hasard parmi les ingrédients de la potion, Légendaire compris ; 0 = elle choisit, jamais un Légendaire */
    ingenieuseRandom: number;
    /** V2.3 : raretés qui comptent pour son bonus, à partir de Simple (2 = Simple et Rare, 4 = toutes) */
    ingenieuseUpTo: number;
    glaneuseExtraDraw: number;
    /** Grand panier (V2.3) : sorts qu'elle prend quand elle pioche (les autres joueurs en prennent 1) */
    glaneuseDrawSorts: number;
    glaneuseEpicLeg: number;
    voleurIgnoresPerm: boolean;
    /** Voleur : points par carte en main à la fin */
    voleurHandPts: number;
    radineChest: number;
    /** Intérêts : pièces par Item au coffre, au début de son tour */
    radineIncome: number;
    radineDiv: number;
    /** Marchandage : pièces de remise sur chaque achat de la Radine (prix minimum 1) */
    radineDiscount: number;
    archimageFixed: number;
    /** ancien bonus : points par sort différent en main (0 depuis la V2.3) */
    archimagePerSort: number;
    /** livre de sorts (un exemplaire de chaque sort) : points de fin par sort inscrit (0 = pas de livre) */
    archimageBookPts: number;
    alchimisteDistinct: number;
    alchimisteAll: number;
    /** Transmutation (V2.3) : 1 = l'Alchimiste peut transmuter en Légendaire */
    alchiToL: number;
    necroGhoul: number;
    /** Goule (V2.3) : cartes de la défausse montrées, il en prend 1 (1 = une carte au hasard) */
    necroGhoulPick: number;
    necroJoker: number;
    /** points par Occulte demandé par ses commandes validées */
    necroOccPer: number;
  };
};

export type PlayerSetup = {
  name: string;
  /** appli (UX, pas une règle) : un Chaudron ou un Génie de la donne de départ reste en main, le joueur l'active lui-même (`useBonus`) */
  keepStartBonus?: boolean;
};

// ----- actions -----
export type CastParams = {
  target?: number;
  cauldron?: number;
  /** Troc : cartes données et objet pris chez le commerçant */
  give?: string[];
  take?: string;
  /** Fouille : cartes prises dans la défausse */
  pick?: string[];
};

export type Action =
  | { type: 'draw' }
  | { type: 'market' }
  | { type: 'buy'; card: string; ticket?: boolean }
  | { type: 'endMarket' }
  | { type: 'cast'; card: string } & CastParams
  | {
      type: 'brew';
      cauldron: number;
      /** index de la place du tableau (absent pour recompléter une commande en attente) */
      entry?: number;
      cards: string[];
      transmute?: { card: string; to: Fam };
      eau?: boolean;
    }
  | { type: 'emptyCauldron'; cauldron: number }
  | { type: 'sell'; cards: string[] }
  /** Bourse de composants gardée en main : l'ouvrir (pendant son tour, à tout moment) */
  | { type: 'openBourse'; card: string }
  /** activer un Chaudron ou un Génie gardé en main depuis la donne de départ (`keepStartBonus`) */
  | { type: 'useBonus'; card: string }
  /** V2.4 : poser devant soi un objet permanent de sa main (Pierre philosophale, protection), à tout moment de son tour */
  | { type: 'pose'; card: string }
  /** Radine : ranger 1 Item de la main dans le coffre, ou en reprendre 1 (1 fois par tour) */
  | { type: 'chest'; card: string; dir: 'store' | 'take' }
  | { type: 'book'; card: string }
  | { type: 'endTurn' }
  // réponses aux invites
  /** Fortune (prestige) ou Vœu (1re commande de la pioche des commandes, validée gratuitement) */
  | { type: 'genie'; choice: 'prestige' | 'wish' }
  /** book : inscrire le sort gratuit dans le livre au lieu de le lancer */
  | { type: 'archimage'; cast: boolean; book?: boolean } & CastParams
  /** pick : carte prise parmi les options de la goule */
  | { type: 'ghoul'; keep: boolean; pick?: string }
  | { type: 'larcin'; card?: string }
  | { type: 'keep'; card: string }
  | { type: 'stagiaire'; cards: string[] }
  | { type: 'react'; card?: string }
  | { type: 'counter'; card?: string }
  | { type: 'discard'; cards: string[] };

export type LoggedAction = { seat: number; action: Action; at?: number };

export type GameLog = {
  rulesVersion: string;
  config: Config;
  seed: number;
  players: PlayerSetup[];
  actions: LoggedAction[];
  result?: PlayerResult[] | null;
};
