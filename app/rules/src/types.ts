// Types du moteur de règles Potion. Tout l'état est sérialisable en JSON (rejouable depuis le journal).

export type Fam = 'H' | 'O' | 'M' | 'L';
export type Rarity = 'Simple' | 'Rare' | 'Épique' | 'Légendaire';
export type BonusKind = 'ticket' | 'chaudron' | 'eau' | 'pierre' | 'bourse' | 'genie';
export type SortKind =
  | 'souffle' | 'surchauffe' | 'invisibilite' | 'gobelin'
  | 'parefeu' | 'parchemin' | 'detection'
  | 'corneille' | 'flamme'
  | 'stagiaire' | 'troc' | 'distraction' | 'fouille';
export type AttackKind = 'souffle' | 'surchauffe' | 'invisibilite' | 'gobelin';
export type RoleId = 'ingenieuse' | 'glaneuse' | 'voleur' | 'radine' | 'archimage' | 'alchimiste' | 'necromancien';

export type IngCard = { id: string; t: 'ing'; f: Fam; ghost?: boolean };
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
  /** chaudron vidé ce tour-ci par une validation immédiate (Eau de lune, nouvelle lune) */
  emptiedThisTurn: boolean;
  /** commande en attente créée depuis le dernier début de tour du joueur (ne périme pas encore) */
  pendingFresh: boolean;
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
  perms: SortCard[];
  done: Command[];
  prestige: number;
  roles: RoleId[];
};

export type AttackCtx = {
  attacker: number;
  target: number;
  k: AttackKind;
  pl: boolean;
  cauldron: number | null;
  /** la défense jouée (si la cible a réagi) */
  defense?: SortKind;
  /** l'attaque a été bloquée par une défense permanente */
  perm?: boolean;
};

export type Prompt =
  | { kind: 'genie'; seat: number }
  | { kind: 'archimage'; seat: number; card: SortCard }
  | { kind: 'ghoul'; seat: number; card: Card }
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
  /** Glaneuse (essai V2.3) : trocs faits ce tour-ci */
  swapUsed?: number;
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
  /** 20/11 : les étals sont complétés après le tour de chaque joueur */
  marketTopUp: boolean;
  cmdGold: number;
  cmdGoldLeg: number;
  geniePts: number;
  /** nombre de rôles par joueur selon le nombre de joueurs (index = nombre de joueurs) */
  rolesPerPlayer: number[];
  roles: {
    /** points par commande validée */
    ingenieusePts: number;
    glaneuseExtraDraw: number;
    glaneuseEpicLeg: number;
    /** essai V2.3, Glanage : cartes de la défausse qu'elle peut prendre à la place d'Items quand elle pioche (0 = aucune) */
    glaneuseGlean?: number;
    /** essais V2.3 : limite de main de la Glaneuse (0 = la limite normale) ; Brocante au prix d'achat des Items */
    glaneuseHandLimit?: number;
    glaneuseSellAtPrice?: boolean;
    /** essai V2.3, Troc : une fois par tour, 1 Item de sa main contre 1 Item du commerçant de prix égal ou inférieur */
    glaneuseSwap?: boolean;
    /** essai V2.3, Troc : les cartes qui coûtent moins que ce prix comptent pour ce prix (2 = Occulte au prix du Minéral) */
    glaneuseSwapTier?: number;
    /** essai V2.3, Troc : trocs permis par tour (1 par défaut) */
    glaneuseSwapPerTurn?: number;
    /** essai V2.3 : quand la Glaneuse pioche, elle ne prend pas de sort */
    glaneuseNoSort?: boolean;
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
    necroGhoul: number;
    necroJoker: number;
    /** points par Occulte demandé par ses commandes validées */
    necroOccPer: number;
  };
};

export type PlayerSetup = { name: string };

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
  /** glean : Glaneuse (essai V2.3), cartes prises sur le dessus de la défausse à la place d'Items */
  | { type: 'draw'; glean?: number }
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
      pierrePL?: boolean;
      eau?: boolean;
    }
  | { type: 'emptyCauldron'; cauldron: number }
  | { type: 'sell'; card: string }
  /** Glaneuse (essai V2.3) : Troc, give (main) contre take (commerçant) */
  | { type: 'swap'; give: string; take: string }
  /** Bourse de composants gardée en main : l'ouvrir (pendant son tour, à tout moment) */
  | { type: 'openBourse'; card: string }
  /** Radine : ranger 1 Item de la main dans le coffre, ou en reprendre 1 (1 fois par tour) */
  | { type: 'chest'; card: string; dir: 'store' | 'take' }
  | { type: 'book'; card: string }
  | { type: 'endTurn' }
  // réponses aux invites
  /** Fortune (prestige) ou Vœu (1re commande de la pioche des commandes, validée gratuitement) */
  | { type: 'genie'; choice: 'prestige' | 'wish' }
  /** book : inscrire le sort gratuit dans le livre au lieu de le lancer */
  | { type: 'archimage'; cast: boolean; book?: boolean } & CastParams
  | { type: 'ghoul'; keep: boolean }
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
