// Salon et partie en ligne : logique pure, sans entrées-sorties. worker.ts (Durable Object) la branche sur les WebSockets.
// Règles retenues (questions de Vincent, 25/11) :
// - le gérant (siège 0) ajoute des sièges IA puis lance ; la partie compte les places présentes (humains + IA, 2 à 5) ;
//   salon plein : un humain qui arrive prend la place de la dernière IA (28/11) ;
// - pas de minuteur de tour ; une réaction (contre) a 10 s, sinon elle est refusée ;
// - kick : plus de 80 % des autres humains le demandent ; l'hôte (siège 0) ne peut pas être expulsé (28/11) ;
// - déconnexion : au bout de 1 min l'IA joue à sa place ; le joueur peut revenir pendant 10 min et reprend la main,
//   ensuite le siège passe définitivement à l'IA (Vincent, 27/11) ;
// - chat libre, effacé à la fin de la partie ;
// - la partie garde la version des règles de son lancement (RULES_VERSION, figée dans le journal) ;
// - lien périmé (Vincent, 30/11) : une partie terminée n'accepte plus de nouveaux venus (les joueurs présents peuvent
//   revenir au salon et y inviter d'autres amis) ; le salon se ferme pour de bon quand aucun humain n'y est connecté
//   depuis EMPTY_MS, ou sans aucune activité des joueurs depuis IDLE_MS (partie en cours) ou LOBBY_IDLE_MS
//   (salon d'attente ou partie terminée, 01/12).
import {
  AI_PROFILES, RULES_VERSION, RuleError, activeSeat, applyAction, createBot, createGame, defaultConfig, viewFor,
  type Action, type Bot, type GameLog, type GameState, type PlayerSetup,
} from '@potion/rules';
import type { ChatMsg, PublicSeat, ServerMsg } from './protocol';

export const MAX_SEATS = 5;
export const MIN_PLAYERS = 2;
export const STANDIN_MS = 60_000;
export const RECONNECT_MS = 10 * 60_000;
/** temps laissé pour se défendre ou contrer, compté depuis l'ouverture de la fenêtre sur l'écran du joueur (message 'reaction') */
export const REACTION_MS = 10_000;
/** si l'écran du joueur ne signale jamais l'ouverture (ancienne version, animations en file), on la considère ouverte au bout de ce délai */
export const OUVERTURE_MAX_MS = 15_000;
/** les IA attendent la fin des animations des humains connectés, mais pas plus longtemps que ça (plateau bloqué, fenêtre restée ouverte) */
export const ANIM_MAX_MS = 15_000;
export const KICK_RATIO = 0.8;
/** salon sans aucun humain connecté depuis ce temps : fermé pour de bon (laisse le temps de recharger la page) */
export const EMPTY_MS = 10 * 60_000;
/** salon sans aucun message des joueurs depuis ce temps : fermé pour de bon (partie oubliée) */
export const IDLE_MS = 12 * 3600_000;
/** salon d'attente (ou partie terminée) sans aucun message des joueurs depuis ce temps : fermé pour de bon (01/12) */
export const LOBBY_IDLE_MS = 30 * 60_000;
export const MSG_FERME = "Cette partie est terminée : ce lien n'est plus valable.";
const CHAT_KEEP = 200;
const CHAT_LEN = 300;

/** Réaction en attente (défense ou contre) : clé de l'invite, heure d'apparition, heure d'ouverture de la fenêtre chez le joueur (null : pas encore ; absent dans les sauvegardes d'avant le 30/11). */
export type Reaction = { key: string; since: number; open?: number | null };

/** standIn : IA qui joue à la place du joueur déconnecté depuis plus de STANDIN_MS (absent dans les sauvegardes d'avant le 27/11) */
export type HumanSeat = { kind: 'human'; name: string; token: string; online: boolean; offlineSince: number | null; avatar: number; standIn?: { profile: number; botSeed: number } | null };
export type AiSeat = { kind: 'ai'; name: string; profile: number; botSeed: number; avatar: number };
export type SeatInfo = HumanSeat | AiSeat;
export type SalonState = 'lobby' | 'playing' | 'over';

export type SalonSnapshot = {
  id: string;
  state: SalonState;
  seats: SeatInfo[];
  G: GameState | null;
  log: GameLog | null;
  chat: ChatMsg[];
  votes: Record<number, number[]>;
  reaction: Reaction | null;
  /** absents dans les sauvegardes d'avant le 27/11 */
  startedAt?: number | null;
  humansAtStart?: boolean[];
  archive?: PartieArchivee | null;
  /** absents dans les sauvegardes d'avant le 30/11 */
  closed?: boolean;
  lastActivity?: number;
  emptySince?: number | null;
};

/** Une partie terminée, telle qu'elle est archivée (worker.ts l'écrit dans D1, outils/parties-en-ligne.js la relit). */
export type PartieArchivee = {
  /** salon + heure de début : unique, et réécrire deux fois la même partie ne fait pas de doublon */
  id: string;
  salon: string;
  /** heures en millisecondes (Date.now()) ; durationS = durée de la partie en secondes */
  startedAt: number;
  endedAt: number;
  durationS: number;
  rulesVersion: string;
  players: number;
  /** humains au lancement */
  humans: number;
  /** sièges : humain ou IA au lancement, et à la fin (un humain déconnecté finit joué par l'IA) */
  seats: { name: string; kind: 'human' | 'ai'; endedAs: 'human' | 'ai' }[];
  /** journal complet, rejouable par replay() */
  log: GameLog;
};

const newToken = () => globalThis.crypto.randomUUID();

/** nombre de portraits proposés aux joueurs (client : app/client/src/online/portraits.ts) */
export const AVATAR_COUNT = 10;
const avatarIndex = (n: number) => (Number.isInteger(n) && n >= 0 && n < AVATAR_COUNT ? n : 0);

function cleanName(name: string): string {
  const n = (name ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);
  if (!n) throw new RuleError('Donnez un pseudo.');
  return n;
}

export class Salon {
  state: SalonState = 'lobby';
  seats: SeatInfo[] = [];
  G: GameState | null = null;
  log: GameLog | null = null;
  chat: ChatMsg[] = [];
  /** votes d'expulsion : siège visé -> sièges qui ont voté pour */
  votes: Record<number, number[]> = {};
  /** réaction en attente (défense ou contre) */
  reaction: Reaction | null = null;
  /** heure du lancement de la partie en cours, et sièges humains à ce moment-là */
  startedAt: number | null = null;
  humansAtStart: boolean[] = [];
  /** partie terminée qui attend d'être archivée (worker.ts la vide une fois écrite) */
  archive: PartieArchivee | null = null;
  /** fermé pour de bon : le lien n'est plus valable (plus personne n'entre, plus rien ne se joue) */
  closed = false;
  /** dernier message d'un joueur, et depuis quand aucun humain n'est connecté (null : quelqu'un est là) */
  lastActivity: number;
  emptySince: number | null = null;
  private bots = new Map<number, Bot>();
  /** animations en cours sur le plateau des humains : siège -> heure de début (message 'anim') */
  private anims = new Map<number, number>();

  constructor(
    readonly id: string,
    private random: () => number = Math.random,
    now: number = Date.now(),
  ) {
    this.lastActivity = now;
  }

  // ----- lecture -----

  humanIndex(token: string | null | undefined): number {
    if (!token) return -1;
    return this.seats.findIndex(s => s.kind === 'human' && s.token === token);
  }

  isHost(token: string | null | undefined): boolean {
    const h = this.seats[0];
    return !!token && !!h && h.kind === 'human' && h.token === token;
  }

  publicSeats(): PublicSeat[] {
    return this.seats.map((s, i) => ({
      seat: i, name: s.name, kind: s.kind === 'human' ? 'human' : 'ai',
      online: s.kind === 'human' ? s.online : true, avatar: s.avatar,
      standIn: s.kind === 'human' && !!s.standIn,
      ...(s.kind === 'ai' ? { profile: s.profile } : {}),
    }));
  }

  /** Aucun message ne contient de jeton, ni de vue d'un autre siège. Un spectateur (seat null) ne reçoit jamais de vue de partie. */
  messageFor(seat: number | null, now = Date.now()): ServerMsg {
    if (this.closed) return { t: 'ferme', message: MSG_FERME, raison: this.state === 'over' ? 'terminee' : 'expire' };
    // partie terminée : le lien ne sert plus qu'aux joueurs de la table
    if (this.state === 'over' && seat == null) return { t: 'ferme', message: MSG_FERME, raison: 'terminee' };
    const kickVotes = Object.fromEntries(Object.entries(this.votes).map(([k, v]) => [k, v.length]));
    if (this.state === 'lobby' || !this.G) {
      return { t: 'lobby', state: 'lobby', you: seat, seats: this.publicSeats(), chat: this.chat, rulesVersion: RULES_VERSION, kickVotes };
    }
    return {
      t: 'partie', state: this.state, you: seat, seats: this.publicSeats(),
      view: seat == null ? null : viewFor(this.G, seat),
      reaction: this.reactionPublique(now),
      chat: this.chat, rulesVersion: this.log?.rulesVersion ?? RULES_VERSION, kickVotes,
    };
  }

  /** Faut-il réveiller le serveur sans message (IA à jouer, réaction en cours, déconnexion à surveiller) ? */
  needsTick(): boolean {
    if (this.closed) return false;
    if (this.state === 'lobby') return this.seats.some(s => s.kind === 'human' && !s.online);
    if (this.state !== 'playing' || !this.G) return false;
    return this.aiTurn() || this.G.prompts.length > 0 || this.seats.some(s => s.kind === 'human' && !s.online);
  }

  private aiTurn(): boolean {
    if (!this.G || this.G.step === 'over' || this.state !== 'playing') return false;
    return this.aiPlays(activeSeat(this.G));
  }

  /** Le siège est joué par l'IA : siège IA, ou joueur déconnecté depuis plus de STANDIN_MS. */
  private aiPlays(seat: number): boolean {
    const s = this.seats[seat];
    return !!s && (s.kind === 'ai' || !!s.standIn);
  }

  // ----- salon -----

  join(name: string, token: string | null, now: number, avatar = 0): { seat: number; token: string } {
    if (this.closed) throw new RuleError(MSG_FERME);
    if (token) {
      const i = this.humanIndex(token);
      if (i >= 0) {
        const s = this.seats[i] as HumanSeat;
        s.online = true;
        s.offlineSince = null;
        if (s.standIn) { s.standIn = null; this.bots.delete(i); }
        return { seat: i, token };
      }
    }
    const clean = cleanName(name);
    if (this.state === 'over') throw new RuleError(MSG_FERME);
    if (this.state !== 'lobby') throw new RuleError('La partie a déjà commencé : on ne peut plus la rejoindre.');
    if (this.seats.length >= MAX_SEATS) {
      // salon plein : le nouvel humain prend la place de la dernière IA (Vincent, 28/11)
      const ia = this.seats.map(s => s.kind).lastIndexOf('ai');
      if (ia < 0) throw new RuleError('Le salon est plein (5 joueurs).');
      this.removeSeat(ia);
    }
    const t = newToken();
    this.seats.push({ kind: 'human', name: clean, token: t, online: true, offlineSince: null, avatar: avatarIndex(avatar) });
    void now;
    this.gerantHumain();
    return { seat: this.humanIndex(t), token: t };
  }

  /** Connexion coupée : en salon le siège est libéré ; en partie l'IA prend le relais au bout de 1 min, le siège reste 10 min. */
  disconnect(token: string, now: number): void {
    const i = this.humanIndex(token);
    if (i < 0) return;
    if (this.state === 'lobby') { this.removeSeat(i); return; }
    const s = this.seats[i] as HumanSeat;
    s.online = false;
    s.offlineSince = now;
    this.anims.delete(i);
  }

  /** Une animation commence ou finit sur le plateau d'un humain (depuis quand, par siège ; pas sauvegardé). */
  anim(token: string, on: boolean, now: number): void {
    const i = this.humanIndex(token);
    if (i < 0 || this.state !== 'playing') return;
    if (!on) this.anims.delete(i);
    else if (!this.anims.has(i)) this.anims.set(i, now);
  }

  /** Un humain connecté regarde une animation (depuis moins de ANIM_MAX_MS) : les IA attendent. */
  private animEnCours(now: number): boolean {
    for (const [i, since] of this.anims) {
      const s = this.seats[i];
      if (s?.kind === 'human' && s.online && now - since < ANIM_MAX_MS) return true;
    }
    return false;
  }

  addAi(token: string): void {
    this.requireHost(token);
    this.requireLobby();
    if (this.seats.length >= MAX_SEATS) throw new RuleError('Le salon est plein (5 places).');
    // premier style pas encore pris (sinon on recommence au début)
    const pris = this.seats.flatMap(s => (s.kind === 'ai' ? [s.profile] : []));
    const libre = AI_PROFILES.findIndex((_, k) => !pris.includes(k));
    const profile = libre >= 0 ? libre : pris.length % AI_PROFILES.length;
    this.seats.push({ kind: 'ai', name: AI_PROFILES[profile].name, profile, botSeed: Math.floor(this.random() * 1e9) + 1, avatar: this.seats.length % AVATAR_COUNT });
  }

  /** Le gérant change le style (profil) d'une IA du salon ; deux IA n'ont pas le même style (même nom à la table). */
  setAiProfile(token: string, seat: number, profile: number): void {
    this.requireHost(token);
    this.requireLobby();
    const s = this.seats[seat];
    if (!s || s.kind !== 'ai') throw new RuleError("Cette place n'est pas une IA.");
    if (!Number.isInteger(profile) || profile < 0 || profile >= AI_PROFILES.length) throw new RuleError("Style d'IA inconnu.");
    if (this.seats.some((o, i) => i !== seat && o.kind === 'ai' && o.profile === profile)) throw new RuleError('Une autre IA a déjà ce style.');
    s.profile = profile;
    s.name = AI_PROFILES[profile].name;
  }

  removeAi(token: string): void {
    this.requireHost(token);
    this.requireLobby();
    for (let i = this.seats.length - 1; i >= 0; i--) {
      if (this.seats[i].kind === 'ai') { this.removeSeat(i); return; }
    }
    throw new RuleError('Aucune place IA à retirer.');
  }

  start(token: string, now: number): void {
    this.requireHost(token);
    this.requireLobby();
    if (this.seats.length < MIN_PLAYERS) throw new RuleError('Il faut au moins 2 joueurs pour lancer la partie.');
    const seed = Math.floor(this.random() * 4294967296) >>> 0 || 1;
    const config = defaultConfig();
    const players: PlayerSetup[] = this.seats.map(s => (s.kind === 'human' ? { name: s.name, keepStartBonus: true } : { name: s.name }));
    this.G = createGame(players, seed, config);
    this.log = { rulesVersion: RULES_VERSION, config, seed, players, actions: [] };
    this.bots.clear();
    this.votes = {};
    this.reaction = null;
    this.state = 'playing';
    this.startedAt = now;
    this.humansAtStart = this.seats.map(s => s.kind === 'human');
  }

  // ----- partie -----

  /** Action d'un joueur : le siège vient du jeton de connexion, jamais du message. Lève RuleError si illégale. */
  act(token: string, action: Action, now: number): void {
    if (this.state !== 'playing' || !this.G || !this.log) throw new RuleError('La partie n\'est pas en cours.');
    const seat = this.humanIndex(token);
    if (seat < 0) throw new RuleError('Vous n\'êtes pas joueur de cette partie.');
    const G = applyAction(this.G, seat, action);
    this.commit(seat, action, G, now);
  }

  /** Un tour d'IA (une action), s'il est à elle de jouer. Renvoie true si elle a joué. */
  advance(now: number): boolean {
    if (!this.aiTurn() || !this.G || this.animEnCours(now)) return false;
    const seat = activeSeat(this.G);
    const bot = this.botFor(seat);
    const s = bot.step(this.G);
    this.commit(s.seat, s.action, s.state, now);
    return true;
  }

  /** Temps qui passe : déconnexions (IA en relais après 1 min, IA définitive après 10 min), réactions sans réponse (refusées). */
  tick(now: number): void {
    this.expire(now);
    if (this.closed) return;
    if (this.state === 'lobby') {
      for (let i = this.seats.length - 1; i >= 0; i--) {
        const s = this.seats[i];
        if (s.kind === 'human' && !s.online && s.offlineSince !== null && now - s.offlineSince >= RECONNECT_MS) this.removeSeat(i);
      }
      return;
    }
    if (this.state !== 'playing' || !this.G) return;
    for (let i = 0; i < this.seats.length; i++) {
      const s = this.seats[i];
      if (s.kind !== 'human' || s.online || s.offlineSince === null) continue;
      if (now - s.offlineSince >= RECONNECT_MS) this.replaceByAi(i);
      else if (!s.standIn && now - s.offlineSince >= STANDIN_MS) {
        s.standIn = { profile: i % AI_PROFILES.length, botSeed: Math.floor(this.random() * 1e9) + 1 };
        this.bots.delete(i);
      }
    }
    const r = this.reactionCourante(now);
    if (r && now >= this.finReaction(r.reaction)) {
      const action: Action = { type: r.kind };
      this.commit(r.seat, action, applyAction(this.G, r.seat, action), now);
    }
  }

  /** La défense ou le contre qu'un humain doit décider (null sinon) ; tient this.reaction à jour. */
  private reactionCourante(now: number): { seat: number; kind: 'react' | 'counter'; reaction: Reaction } | null {
    const pr = this.G?.prompts[0];
    if (this.state !== 'playing' || !pr || (pr.kind !== 'react' && pr.kind !== 'counter') || this.aiPlays(pr.seat)) {
      this.reaction = null;
      return null;
    }
    const key = `${pr.kind}:${pr.seat}:${pr.attack.attacker}:${pr.attack.target}:${pr.attack.k}`;
    if (!this.reaction || this.reaction.key !== key) this.reaction = { key, since: now, open: null };
    // joueur déconnecté : personne ne regarde, la fenêtre compte depuis l'apparition de l'invite
    const s = this.seats[pr.seat];
    if (this.reaction.open == null && s?.kind === 'human' && !s.online) this.reaction.open = this.reaction.since;
    return { seat: pr.seat, kind: pr.kind, reaction: this.reaction };
  }

  /** Heure limite de la réponse : REACTION_MS après l'ouverture de la fenêtre chez le joueur (au plus tard OUVERTURE_MAX_MS après l'invite). */
  private finReaction(r: Reaction): number {
    return (r.open ?? r.since + OUVERTURE_MAX_MS) + REACTION_MS;
  }

  /** La fenêtre de défense (ou de contre) vient de s'ouvrir sur l'écran du joueur qui doit répondre : son décompte part de là. */
  reactionOuverte(token: string, now: number): void {
    const i = this.humanIndex(token);
    const r = this.reactionCourante(now);
    if (!r || r.seat !== i || r.reaction.open != null) return;
    r.reaction.open = now;
  }

  /** Pour tous : qui doit répondre et le temps qui lui reste (null tant que sa fenêtre n'est pas ouverte). On sait déjà qui a une invite (vue « hidden »). */
  private reactionPublique(now: number): { seat: number; leftMs: number | null } | null {
    const r = this.reactionCourante(now);
    if (!r) return null;
    return { seat: r.seat, leftMs: r.reaction.open == null ? null : Math.max(0, this.finReaction(r.reaction) - now) };
  }

  /** Vote d'expulsion : plus de 80 % des autres humains. Renvoie true si le siège est expulsé. */
  kick(token: string, target: number, now: number): boolean {
    const voter = this.humanIndex(token);
    if (voter < 0) throw new RuleError('Vous n\'êtes pas joueur de ce salon.');
    if (this.state === 'over') throw new RuleError('La partie est terminée.');
    const t = this.seats[target];
    if (!t || t.kind !== 'human') throw new RuleError('Seul un joueur humain peut être expulsé.');
    if (target === voter) throw new RuleError('Vous ne pouvez pas voter votre propre expulsion.');
    // l'hôte (première place) ne peut pas être expulsé, ni en salon ni en partie (Vincent, 28/11)
    if (target === 0) throw new RuleError("L'hôte ne peut pas être expulsé.");
    const electors = this.seats.filter((s, i) => s.kind === 'human' && i !== target).length;
    const list = new Set(this.votes[target] ?? []);
    list.add(voter);
    this.votes[target] = [...list];
    if (list.size / electors > KICK_RATIO) {
      if (this.state === 'lobby') this.removeSeat(target);
      else this.replaceByAi(target);
      return true;
    }
    void now;
    return false;
  }

  // ----- lien périmé -----

  /** Un joueur vient d'envoyer un message (action, chat, salon…) : le salon est vivant. */
  touch(now: number): void {
    this.lastActivity = now;
  }

  /** Temps sans activité au bout duquel le salon ferme : court tant que la partie n'est pas en cours. */
  private idleMs(): number {
    return this.state === 'playing' ? IDLE_MS : LOBBY_IDLE_MS;
  }

  /** Ferme le salon pour de bon s'il est vide depuis EMPTY_MS ou sans activité depuis idleMs(). */
  expire(now: number): void {
    if (this.closed) return;
    const occupe = this.seats.some(s => s.kind === 'human' && s.online);
    if (occupe) this.emptySince = null;
    else this.emptySince ??= now;
    if ((this.emptySince !== null && now - this.emptySince >= EMPTY_MS) || now - this.lastActivity >= this.idleMs()) this.close();
  }

  /** Heure du prochain contrôle de expire() (null : salon déjà fermé). */
  nextExpiry(): number | null {
    if (this.closed) return null;
    const idle = this.lastActivity + this.idleMs();
    return this.emptySince === null ? idle : Math.min(idle, this.emptySince + EMPTY_MS);
  }

  /** Fermeture définitive : on garde les places (annonce Discord) et la partie à archiver, le reste est effacé. */
  private close(): void {
    this.closed = true;
    this.G = null;
    this.log = null;
    this.chat = [];
    this.votes = {};
    this.reaction = null;
    this.bots.clear();
    this.anims.clear();
  }

  /** Après une partie terminée : retour au salon d'attente. Les places restent ; les humains déconnectés sont retirés. */
  backToLobby(token: string): void {
    if (this.humanIndex(token) < 0) throw new RuleError("Vous n'êtes pas joueur de ce salon.");
    if (this.state !== 'over') throw new RuleError("La partie n'est pas terminée.");
    for (let i = this.seats.length - 1; i >= 0; i--) {
      const s = this.seats[i];
      if (s.kind === 'human' && !s.online) this.seats.splice(i, 1);
    }
    this.state = 'lobby';
    this.gerantHumain();
    this.G = null;
    this.log = null;
    this.startedAt = null;
    this.humansAtStart = [];
    this.bots.clear();
    this.votes = {};
    this.reaction = null;
  }

  /** Changer son portrait, à tout moment. */
  setAvatar(token: string, avatar: number): void {
    const i = this.humanIndex(token);
    if (i < 0) throw new RuleError("Vous n'êtes pas joueur de ce salon.");
    (this.seats[i] as HumanSeat).avatar = avatarIndex(avatar);
  }

  say(token: string, text: string, now: number): void {
    const seat = this.humanIndex(token);
    if (seat < 0) throw new RuleError('Vous n\'êtes pas joueur de ce salon.');
    const t = (text ?? '').trim().slice(0, CHAT_LEN);
    if (!t) throw new RuleError('Message vide.');
    this.chat.push({ seat, name: this.seats[seat].name, text: t, at: now });
    if (this.chat.length > CHAT_KEEP) this.chat.splice(0, this.chat.length - CHAT_KEEP);
  }

  // ----- interne -----

  private requireHost(token: string): void {
    if (!this.isHost(token)) throw new RuleError('Seul le gérant du salon peut faire cela.');
  }

  private requireLobby(): void {
    if (this.state !== 'lobby') throw new RuleError('La partie a déjà commencé.');
  }

  private removeSeat(i: number): void {
    this.anims.clear(); // les sièges sont renumérotés
    this.seats.splice(i, 1);
    this.votes = {};
    this.gerantHumain();
  }

  /** En salon d'attente, le gérant est la première place : si elle n'est plus humaine (gérant parti, ou remplacé par l'IA
   *  pendant la partie), le premier humain qui reste y passe. Sans humain, le salon attend : le prochain arrivé sera gérant. */
  private gerantHumain(): void {
    if (this.state !== 'lobby' || this.seats[0]?.kind === 'human') return;
    const h = this.seats.findIndex(s => s.kind === 'human');
    if (h > 0) this.seats.unshift(...this.seats.splice(h, 1));
  }

  private replaceByAi(i: number): void {
    const s = this.seats[i];
    if (s.kind !== 'human') return;
    if (s.standIn) {
      // l'IA qui jouait en relais garde la main (même bot)
      this.seats[i] = { kind: 'ai', name: s.name, profile: s.standIn.profile, botSeed: s.standIn.botSeed, avatar: s.avatar };
    } else {
      this.seats[i] = { kind: 'ai', name: s.name, profile: i % AI_PROFILES.length, botSeed: Math.floor(this.random() * 1e9) + 1, avatar: s.avatar };
      this.bots.delete(i);
    }
    delete this.votes[i];
  }

  private botFor(seat: number): Bot {
    let bot = this.bots.get(seat);
    if (!bot) {
      const s = this.seats[seat];
      const ia = s.kind === 'ai' ? s : s.standIn;
      if (!ia || !this.G) throw new Error('Pas d\'IA sur ce siège.');
      bot = createBot('v2', ia.botSeed, AI_PROFILES[ia.profile]);
      this.bots.set(seat, bot);
    }
    return bot;
  }

  private commit(seat: number, action: Action, G: GameState, now: number): void {
    this.G = G;
    this.log!.actions.push({ seat, action, at: now });
    this.reaction = null;
    if (G.step === 'over') {
      this.state = 'over';
      this.log!.result = G.result;
      this.archive = this.archiveOf(now);
      this.chat = [];
      this.votes = {};
    }
  }

  private archiveOf(now: number): PartieArchivee {
    const startedAt = this.startedAt ?? now;
    return {
      id: `${this.id}-${startedAt}`,
      salon: this.id,
      startedAt,
      endedAt: now,
      durationS: Math.round((now - startedAt) / 1000),
      rulesVersion: this.log!.rulesVersion,
      players: this.seats.length,
      humans: this.humansAtStart.filter(Boolean).length,
      seats: this.seats.map((s, i) => ({
        name: s.name,
        kind: this.humansAtStart[i] ? 'human' : 'ai',
        endedAs: s.kind === 'human' && !s.standIn ? 'human' : 'ai',
      })),
      log: this.log!,
    };
  }

  snapshot(): SalonSnapshot {
    return {
      id: this.id, state: this.state, seats: this.seats, G: this.G, log: this.log,
      chat: this.chat, votes: this.votes, reaction: this.reaction,
      startedAt: this.startedAt, humansAtStart: this.humansAtStart, archive: this.archive,
      closed: this.closed, lastActivity: this.lastActivity, emptySince: this.emptySince,
    };
  }

  static restore(snap: SalonSnapshot, random?: () => number, now: number = Date.now()): Salon {
    const s = new Salon(snap.id, random, now);
    s.state = snap.state;
    s.seats = snap.seats;
    s.G = snap.G;
    s.log = snap.log;
    s.chat = snap.chat;
    s.votes = snap.votes;
    s.reaction = snap.reaction ? { open: null, ...snap.reaction } : null;
    s.startedAt = snap.startedAt ?? null;
    s.humansAtStart = snap.humansAtStart ?? snap.seats.map(x => x.kind === 'human');
    s.archive = snap.archive ?? null;
    // sauvegarde d'avant le 30/11 : le compte à rebours part de maintenant
    s.closed = snap.closed ?? false;
    s.lastActivity = snap.lastActivity ?? now;
    s.emptySince = snap.emptySince ?? null;
    return s;
  }
}
