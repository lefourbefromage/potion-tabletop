import { describe, expect, it } from 'vitest';
import { etatAnnonce, messageAnnonce } from '../src/discord';

const site = 'https://potion-kka.pages.dev';
const lien = `${site}/#/salon/ab12cd34`;

describe('annonce Discord', () => {
  it('salon ouvert : le lien du salon et le gérant', () => {
    const m = messageAnnonce({ etat: 'lobby', gerant: 'Lisa', lien, joueurs: 1, humains: 1, site });
    expect(m.embeds[0].description).toContain(`[Rejoindre le salon](${lien})`);
    expect(m.embeds[0].description).toContain('**Lisa**');
    expect(m.embeds[0].url).toBe(lien);
    expect(m.avatar_url).toBe(`${site}/img/icone-512.png`);
    expect(m.embeds[0].description).toContain('**1/5** joueur');
    expect(m.embeds[0].description).not.toContain('IA');
  });

  it('salon ouvert : seuls les joueurs humains comptent, sur 5', () => {
    const d = messageAnnonce({ etat: 'lobby', gerant: 'Lisa', lien, joueurs: 5, humains: 2, site }).embeds[0].description;
    expect(d).toContain('**2/5** joueurs');
    expect(d).not.toContain('IA');
  });

  it('partie commencée ou terminée : plus de lien', () => {
    for (const etat of ['playing', 'over', 'ferme'] as const) {
      const m = messageAnnonce({ etat, gerant: 'Lisa', lien, joueurs: 4, humains: 2, site });
      expect(m.embeds[0].description).not.toContain(lien);
      expect(m.embeds[0].url).toBeUndefined();
    }
    expect(messageAnnonce({ etat: 'playing', gerant: 'Lisa', lien, joueurs: 4, humains: 2, site }).embeds[0].description).toContain('4 joueurs');
  });

  it('un pseudo ne mentionne personne et ne casse pas la mise en forme', () => {
    const m = messageAnnonce({ etat: 'lobby', gerant: '@everyone **[x](y)**', lien, joueurs: 1, humains: 1, site });
    expect(m.allowed_mentions.parse).toEqual([]);
    expect(m.embeds[0].description).toContain(String.raw`\*\*\[x\]\(y\)\*\*`);
  });

  it('salon fermé : le gérant est parti avant de lancer (plus personne, ou seulement des IA)', () => {
    expect(etatAnnonce('lobby', { kind: 'human' })).toBe('lobby');
    expect(etatAnnonce('lobby', undefined)).toBe('ferme');
    expect(etatAnnonce('lobby', { kind: 'ai' })).toBe('ferme');
    expect(etatAnnonce('playing', { kind: 'ai' })).toBe('playing');
    expect(messageAnnonce({ etat: 'ferme', gerant: 'Lisa', lien, joueurs: 0, humains: 0, site }).embeds[0].description).toContain('**Lisa** a quitté le salon');
  });
});
