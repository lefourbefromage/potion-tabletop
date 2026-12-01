// Entrée HTTP (Worker) et Durable Object « Partie » : un salon = une instance, avec ses WebSockets et son état sauvegardé.
// Routes :
//   POST /api/salons            -> { id } : crée un identifiant de salon (le salon existe dès la première connexion)
//   GET  /api/salons/:id/ws     -> WebSocket (protocole dans protocol.ts)
//   (annonce Discord des parties : discord.ts)
//   GET  /api/parties           -> parties terminées archivées (D1), réservé : en-tête « Authorization: Bearer <CLE_ADMIN> »
//                                  ?depuis=<ms> (fin après cette heure, exclue), ?limite=<n> (100 au plus), plus anciennes d'abord
import { RuleError } from '@potion/rules';
import { Salon, type PartieArchivee, type SalonSnapshot } from './salon';
import type { ClientMsg, ServerMsg } from './protocol';
import { etatAnnonce, messageAnnonce, modifier, publier, type AnnonceDiscord } from './discord';

export interface Env {
  SALON: DurableObjectNamespace;
  /** base des parties terminées (schema.sql) ; sans elle, rien n'est archivé */
  ARCHIVES?: D1Database;
  /** secret (wrangler secret put CLE_ADMIN) qui ouvre GET /api/parties ; sans lui, l'adresse n'existe pas */
  CLE_ADMIN?: string;
  /** secret (wrangler secret put DISCORD_WEBHOOK) : adresse du webhook Discord où annoncer les parties ; sans lui, pas d'annonce */
  DISCORD_WEBHOOK?: string;
  /** adresse du site (wrangler.toml, [vars]) : le lien des annonces est SITE/#/salon/<id> */
  SITE?: string;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const ID = /^[a-z0-9]{8}$/;
const TICK_MS = 600;

function newSalonId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/api/salons' && req.method === 'POST') {
      return Response.json({ id: newSalonId() }, { headers: CORS });
    }
    if (url.pathname === '/api/parties' && req.method === 'GET') return listeParties(req, url, env);
    const m = url.pathname.match(/^\/api\/salons\/([a-z0-9]{8})\/ws$/);
    if (m && req.headers.get('Upgrade') === 'websocket') {
      if (!ID.test(m[1])) return new Response('Salon inconnu', { status: 404, headers: CORS });
      const stub = env.SALON.get(env.SALON.idFromName(m[1]));
      const headers = new Headers(req.headers);
      headers.set('x-salon-id', m[1]);
      return stub.fetch(new Request(req, { headers }));
    }
    return new Response('Introuvable', { status: 404, headers: CORS });
  },
};

async function listeParties(req: Request, url: URL, env: Env): Promise<Response> {
  if (!env.CLE_ADMIN || !env.ARCHIVES) return new Response('Introuvable', { status: 404 });
  if (req.headers.get('Authorization') !== `Bearer ${env.CLE_ADMIN}`) return new Response('Refusé', { status: 401 });
  const depuis = Number(url.searchParams.get('depuis') ?? 0) || 0;
  const limite = Math.min(100, Math.max(1, Number(url.searchParams.get('limite') ?? 100) || 100));
  const { results } = await env.ARCHIVES
    .prepare('SELECT partie FROM parties WHERE fin > ? ORDER BY fin LIMIT ?')
    .bind(depuis, limite)
    .all<{ partie: string }>();
  const parties = results.map(r => JSON.parse(r.partie) as PartieArchivee);
  return Response.json({ parties });
}

/** Écrit une partie terminée dans D1 (une seconde écriture de la même partie est ignorée). */
async function archiver(db: D1Database, a: PartieArchivee): Promise<void> {
  const gagnants = (a.log.result ?? []).filter(r => r.win).map(r => r.name).join(', ');
  await db
    .prepare(`INSERT OR IGNORE INTO parties (id, salon, debut, fin, duree_s, version, joueurs, humains, gagnants, partie)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(a.id, a.salon, a.startedAt, a.endedAt, a.durationS, a.rulesVersion, a.players, a.humans, gagnants, JSON.stringify(a))
    .run();
}

type Att = { token: string | null };

export class Partie {
  private room: Salon | null = null;
  /** annonce Discord de ce salon (null : pas annoncé) ; aAnnoncer : le gérant vient de la demander */
  private annonce: AnnonceDiscord | null = null;
  private aAnnoncer = false;

  constructor(private ctx: DurableObjectState, private env: Env) {
    ctx.blockConcurrencyWhile(async () => {
      const snap = await ctx.storage.get<SalonSnapshot>('salon');
      if (snap) this.room = Salon.restore(snap);
      this.annonce = (await ctx.storage.get<AnnonceDiscord>('discord')) ?? null;
    });
  }

  async fetch(req: Request): Promise<Response> {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Attendu : WebSocket', { status: 426 });
    const id = req.headers.get('x-salon-id') ?? 'inconnu';
    await this.ctx.blockConcurrencyWhile(async () => {
      if (!this.room) this.room = new Salon(id);
    });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ token: null } satisfies Att);
    // un vieux salon se ferme à la première visite ; sinon le nouveau venu reçoit la situation (lobby ou sa vue de partie)
    const room = this.room!;
    const ferme = room.closed;
    room.expire(Date.now());
    if (room.closed && !ferme) await this.changed();
    this.send(server, room.messageFor(null));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const room = this.room!;
    const att = (ws.deserializeAttachment() ?? { token: null }) as Att;
    const now = Date.now();
    if (room.closed) { this.send(ws, room.messageFor(null)); return; }
    room.touch(now);
    try {
      const msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)) as ClientMsg;
      switch (msg.t) {
        case 'join': {
          const r = room.join(msg.name, msg.token ?? null, now, msg.avatar);
          ws.serializeAttachment({ token: r.token } satisfies Att);
          this.send(ws, { t: 'joined', seat: r.seat, token: r.token });
          if (msg.annonce && r.seat === 0 && room.state === 'lobby' && !this.annonce) this.aAnnoncer = true;
          break;
        }
        case 'addAi': room.addAi(att.token ?? ''); break;
        case 'removeAi': room.removeAi(att.token ?? ''); break;
        case 'aiProfile': room.setAiProfile(att.token ?? '', msg.seat, msg.profile); break;
        case 'start': room.start(att.token ?? '', now); break;
        case 'act': room.act(att.token ?? '', msg.action, now); break;
        case 'chat': room.say(att.token ?? '', msg.text, now); break;
        case 'kick': room.kick(att.token ?? '', msg.seat, now); break;
        case 'retourSalon': room.backToLobby(att.token ?? ''); break;
        case 'avatar': room.setAvatar(att.token ?? '', msg.avatar); break;
        // rien à envoyer aux joueurs : l'IA reprend au prochain réveil
        case 'anim': room.anim(att.token ?? '', !!msg.on, now); return;
        // tout le monde reçoit le temps restant (changed)
        case 'reaction': room.reactionOuverte(att.token ?? '', now); break;
        default: throw new RuleError('Message inconnu.');
      }
    } catch (e) {
      if (e instanceof RuleError) this.send(ws, { t: 'error', message: e.message });
      else { console.error(e); this.send(ws, { t: 'error', message: 'Erreur du serveur.' }); }
    }
    await this.changed();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const att = (ws.deserializeAttachment() ?? { token: null }) as Att;
    if (att.token && this.room) this.room.disconnect(att.token, Date.now());
    await this.changed();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }

  /** réveil programmé : temps qui passe (IA, déconnexions, réactions) */
  async alarm(): Promise<void> {
    const room = this.room;
    if (!room) return;
    const now = Date.now();
    room.tick(now);
    room.advance(now);
    await this.changed();
  }

  /** après chaque changement : sauvegarde, envoi à chacun de sa vue, réveil si besoin */
  private async changed(): Promise<void> {
    const room = this.room;
    if (!room) return;
    room.expire(Date.now());
    if (room.archive && this.env.ARCHIVES) {
      // en cas d'échec, la partie reste en attente dans la sauvegarde et sera réécrite au prochain changement
      try { await archiver(this.env.ARCHIVES, room.archive); room.archive = null; }
      catch (e) { console.error('archivage de la partie', e); }
    }
    await this.ctx.storage.put('salon', room.snapshot());
    for (const ws of this.ctx.getWebSockets()) {
      const att = (ws.deserializeAttachment() ?? { token: null }) as Att;
      const i = room.humanIndex(att.token);
      this.send(ws, room.messageFor(i >= 0 ? i : null));
    }
    // réveil : tout de suite s'il y a à jouer, sinon à l'heure où le salon pourrait se fermer (vide, oublié)
    const fin = room.nextExpiry();
    if (room.needsTick()) await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    else if (fin !== null) await this.ctx.storage.setAlarm(fin);
    else await this.ctx.storage.deleteAlarm();
    await this.annoncer();
  }

  /** Discord : publie l'annonce demandée par le gérant, ou la met à jour quand son texte change (joueurs, état du salon, gérant). Un échec n'empêche pas de jouer. */
  private async annoncer(): Promise<void> {
    const room = this.room;
    const webhook = this.env.DISCORD_WEBHOOK;
    if (!room || !webhook) return;
    if (!this.aAnnoncer && !this.annonce) return;
    // salon d'attente fermé pour de bon : l'annonce perd son lien « Rejoindre » (partie commencée ou finie : texte inchangé)
    const etat = room.closed && room.state === 'lobby' ? 'ferme' : etatAnnonce(room.state, room.seats[0]);
    // le gérant affiché : celui du salon tant qu'il en a un, sinon le dernier annoncé (parti)
    const gerant = etat === 'ferme' ? (this.annonce?.gerant ?? '') : room.seats[0].name;
    const site = (this.env.SITE ?? 'https://potion-kka.pages.dev').replace(/\/$/, '');
    const humains = room.seats.filter(s => s.kind === 'human').length;
    const infos = { etat, gerant, lien: `${site}/#/salon/${room.id}`, joueurs: room.seats.length, humains, site };
    // on ne modifie le message que si son texte change (arrivée ou départ d'un joueur, IA, état, gérant)
    const texte = JSON.stringify(messageAnnonce(infos).embeds);
    if (!this.aAnnoncer && this.annonce?.texte === texte) return;
    try {
      if (this.aAnnoncer) {
        this.aAnnoncer = false;
        const messageId = await publier(webhook, infos);
        if (messageId) this.annonce = { messageId, etat, gerant, texte };
      } else if (this.annonce) {
        this.annonce = { ...this.annonce, etat, gerant, texte };
        await modifier(webhook, this.annonce.messageId, infos);
      }
      if (this.annonce) await this.ctx.storage.put('discord', this.annonce);
    } catch (e) { console.error('annonce Discord', e); }
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try { ws.send(JSON.stringify(msg)); } catch { /* connexion déjà fermée */ }
  }
}
