// Annonce des parties sur Discord, par un webhook (secret DISCORD_WEBHOOK) : quand le gérant crée une partie en cochant
// « Annoncer sur Discord », un message avec le lien du salon part dans le salon Discord ; il est ensuite modifié quand la
// partie commence, se termine ou revient au salon d'attente, pour que personne ne suive un lien périmé.
// Ici : les messages (purs, testés dans test/discord.test.ts) et les deux appels au webhook.
import type { SalonState } from './salon';

/** ce que le salon garde de son annonce (stockage de la Durable Object) */
export type AnnonceDiscord = { messageId: string; etat: SalonState };

/** site : adresse du site (SITE), d'où vient l'image de l'Alchimiste qui poste */
export type InfosAnnonce = { etat: SalonState; gerant: string; lien: string; joueurs: number; site: string };

const COULEUR: Record<SalonState, number> = { lobby: 0xc2412f, playing: 0xe3c27e, over: 0x5e5040 };

/** Corps du message Discord pour l'état du salon. Aucune mention possible (un pseudo « @everyone » reste du texte). */
export function messageAnnonce({ etat, gerant, lien, joueurs, site }: InfosAnnonce) {
  const nom = gerant.replace(/[\\*_~`|>[\]()]/g, '\\$&');
  const texte = {
    lobby: { titre: '🧪 Nouvelle partie de Potion', desc: `**${nom}** ouvre une partie.\n\n**[Rejoindre le salon](${lien})**` },
    playing: { titre: '🔥 Partie de Potion commencée', desc: `La partie de **${nom}** a commencé à ${joueurs} joueurs. Le salon est fermé.` },
    over: { titre: '🌑 Partie de Potion terminée', desc: `La partie de **${nom}** est terminée.` },
  }[etat];
  return {
    // image de celui qui poste : la fiole, icône du jeu (app/client/public/img)
    avatar_url: `${site}/img/icone-512.png`,
    allowed_mentions: { parse: [] as string[] },
    embeds: [{ title: texte.titre, description: texte.desc, color: COULEUR[etat], ...(etat === 'lobby' ? { url: lien } : {}) }],
  };
}

/** Envoie l'annonce ; renvoie l'identifiant du message (pour le modifier ensuite), ou null en cas d'échec. */
export async function publier(webhook: string, infos: InfosAnnonce): Promise<string | null> {
  const r = await fetch(`${webhook}?wait=true`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(messageAnnonce(infos)),
  });
  if (!r.ok) { console.error('annonce Discord', r.status, await r.text()); return null; }
  return ((await r.json()) as { id: string }).id;
}

/** Remplace le texte de l'annonce par celui du nouvel état. */
export async function modifier(webhook: string, messageId: string, infos: InfosAnnonce): Promise<boolean> {
  // l'image de celui qui poste ne se change pas après coup : on ne l'envoie pas
  const { avatar_url: _, ...corps } = messageAnnonce(infos);
  const r = await fetch(`${webhook}/messages/${messageId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  if (!r.ok) console.error('annonce Discord (modification)', r.status, await r.text());
  return r.ok;
}
