// Entrée HTTP (Worker) et Durable Object « Partie » : un salon = une instance, avec ses WebSockets et son état sauvegardé.
// Routes :
//   POST /api/salons            -> { id } : crée un identifiant de salon (le salon existe dès la première connexion)
//   GET  /api/salons/:id/ws     -> WebSocket (protocole dans protocol.ts)
import { RuleError } from '@potion/rules';
import { Salon, type SalonSnapshot } from './salon';
import type { ClientMsg, ServerMsg } from './protocol';

export interface Env {
  SALON: DurableObjectNamespace;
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

type Att = { token: string | null };

export class Partie {
  private room: Salon | null = null;

  constructor(private ctx: DurableObjectState, private env: Env) {
    void env;
    ctx.blockConcurrencyWhile(async () => {
      const snap = await ctx.storage.get<SalonSnapshot>('salon');
      if (snap) this.room = Salon.restore(snap);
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
    // le nouveau venu reçoit la situation tout de suite (lobby ou sa vue de partie)
    this.send(server, this.room!.messageFor(null));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const room = this.room!;
    const att = (ws.deserializeAttachment() ?? { token: null }) as Att;
    const now = Date.now();
    try {
      const msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)) as ClientMsg;
      switch (msg.t) {
        case 'join': {
          const r = room.join(msg.name, msg.token ?? null, now, msg.avatar);
          ws.serializeAttachment({ token: r.token } satisfies Att);
          this.send(ws, { t: 'joined', seat: r.seat, token: r.token });
          break;
        }
        case 'addAi': room.addAi(att.token ?? ''); break;
        case 'removeAi': room.removeAi(att.token ?? ''); break;
        case 'start': room.start(att.token ?? '', now); break;
        case 'act': room.act(att.token ?? '', msg.action, now); break;
        case 'chat': room.say(att.token ?? '', msg.text, now); break;
        case 'kick': room.kick(att.token ?? '', msg.seat, now); break;
        case 'retourSalon': room.backToLobby(att.token ?? ''); break;
        case 'avatar': room.setAvatar(att.token ?? '', msg.avatar); break;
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
    await this.ctx.storage.put('salon', room.snapshot());
    for (const ws of this.ctx.getWebSockets()) {
      const att = (ws.deserializeAttachment() ?? { token: null }) as Att;
      const i = room.humanIndex(att.token);
      this.send(ws, room.messageFor(i >= 0 ? i : null));
    }
    if (room.needsTick()) await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    else await this.ctx.storage.deleteAlarm();
  }

  private send(ws: WebSocket, msg: ServerMsg): void {
    try { ws.send(JSON.stringify(msg)); } catch { /* connexion déjà fermée */ }
  }
}
