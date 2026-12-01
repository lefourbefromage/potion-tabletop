// Messages échangés entre le navigateur et le serveur (JSON sur WebSocket).
// Le serveur ne fait jamais confiance au siège : il le déduit de la connexion (jeton), jamais d'un champ du message.
import type { Action, GameView } from '@potion/rules';

export type ClientMsg =
  /** annonce : le gérant qui crée la partie demande à l'annoncer sur Discord (discord.ts) */
  | { t: 'join'; name: string; token?: string | null; avatar?: number; annonce?: boolean }
  | { t: 'addAi' }
  | { t: 'removeAi' }
  /** le gérant choisit le style d'une IA du salon (index dans AI_PROFILES) */
  | { t: 'aiProfile'; seat: number; profile: number }
  | { t: 'start' }
  | { t: 'act'; action: Action }
  | { t: 'chat'; text: string }
  | { t: 'kick'; seat: number }
  /** après la partie : retour au salon d'attente, avec les mêmes places */
  | { t: 'retourSalon' }
  /** changer son portrait (index 0 à 9) */
  | { t: 'avatar'; avatar: number }
  /** une animation se joue sur mon plateau (attaque, Génie, Stagiaire, rôle, nouvelle lune) : les IA attendent (ANIM_MAX_MS au plus) */
  | { t: 'anim'; on: boolean }
  /** la fenêtre de défense (ou de contre) vient de s'ouvrir sur mon écran : le décompte de REACTION_MS part de là */
  | { t: 'reaction' };

/** avatar : index du portrait (0 à 9) */
export type PublicSeat = { seat: number; name: string; kind: 'human' | 'ai'; online: boolean; avatar: number; /** déconnecté, l'IA joue à sa place en attendant son retour */ standIn?: boolean; /** IA : son style (index dans AI_PROFILES) */ profile?: number };

export type ServerMsg =
  | { t: 'joined'; seat: number; token: string }
  | { t: 'error'; message: string }
  /** salon en attente : places, et ma place (null = spectateur) */
  | { t: 'lobby'; state: 'lobby'; you: number | null; seats: PublicSeat[]; chat: ChatMsg[]; rulesVersion: string; kickVotes: Record<number, number> }
  /** partie en cours ou terminée : ma vue uniquement (viewFor). Pour un spectateur, view est null. */
  | { t: 'partie'; state: 'playing' | 'over'; you: number | null; seats: PublicSeat[]; view: GameView | null; chat: ChatMsg[]; rulesVersion: string; kickVotes: Record<number, number>;
      /** défense ou contre en attente d'un humain : son siège et le temps qui lui reste (null : sa fenêtre ne s'est pas encore ouverte) */
      reaction?: { seat: number; leftMs: number | null } | null }
  /** ce lien n'est plus valable (partie terminée, salon fermé) */
  | ServerFerme;

// lien périmé : partie terminée (pour qui n'en était pas) ou salon fermé pour de bon
/** raison : partie terminée, ou salon expiré (vide, sans activité) */
export type ServerFerme = { t: 'ferme'; message: string; raison?: 'terminee' | 'expire' };

export type ChatMsg = { seat: number; name: string; text: string; at: number };
