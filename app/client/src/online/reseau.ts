// Connexion au serveur de jeu : une WebSocket par page, reconnectée toute seule après une coupure.
import type { ClientMsg, ServerMsg } from '../../../server/src/protocol';

export const SERVEUR: string = import.meta.env.VITE_SERVEUR ?? 'http://127.0.0.1:8787';

export type Statut = 'connexion' | 'ouvert' | 'coupe';

/** Crée un identifiant de salon côté serveur. Le salon existe dès que quelqu'un s'y connecte. */
export async function nouveauSalon(): Promise<string> {
  const r = await fetch(`${SERVEUR}/api/salons`, { method: 'POST' });
  if (!r.ok) throw new Error('Serveur injoignable.');
  return ((await r.json()) as { id: string }).id;
}

export class Connexion {
  private ws: WebSocket | null = null;
  private timer: number | undefined;
  private fermee = false;

  constructor(
    private readonly id: string,
    private readonly on: { statut: (s: Statut) => void; msg: (m: ServerMsg) => void },
  ) {}

  open(): void {
    this.fermee = false;
    this.connect();
  }

  private connect(): void {
    this.on.statut('connexion');
    const ws = new WebSocket(`${SERVEUR.replace(/^http/, 'ws')}/api/salons/${this.id}/ws`);
    this.ws = ws;
    ws.onopen = () => this.on.statut('ouvert');
    ws.onmessage = e => this.on.msg(JSON.parse(String(e.data)) as ServerMsg);
    ws.onclose = () => {
      if (this.fermee) return;
      this.on.statut('coupe');
      this.timer = window.setTimeout(() => this.connect(), 1500);
    };
  }

  send(m: ClientMsg): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  close(): void {
    this.fermee = true;
    window.clearTimeout(this.timer);
    this.ws?.close();
  }
}
