import { describe, expect, it } from 'vitest';
import { messageAnnonce } from '../src/discord';

const site = 'https://potion-kka.pages.dev';
const lien = `${site}/#/salon/ab12cd34`;

describe('annonce Discord', () => {
  it('salon ouvert : le lien du salon et le gérant', () => {
    const m = messageAnnonce({ etat: 'lobby', gerant: 'Lisa', lien, joueurs: 1, site });
    expect(m.embeds[0].description).toContain(`[Rejoindre le salon](${lien})`);
    expect(m.embeds[0].description).toContain('**Lisa**');
    expect(m.embeds[0].url).toBe(lien);
    expect(m.avatar_url).toBe(`${site}/img/icone-512.png`);
  });

  it('partie commencée ou terminée : plus de lien', () => {
    for (const etat of ['playing', 'over'] as const) {
      const m = messageAnnonce({ etat, gerant: 'Lisa', lien, joueurs: 4, site });
      expect(m.embeds[0].description).not.toContain(lien);
      expect(m.embeds[0].url).toBeUndefined();
    }
    expect(messageAnnonce({ etat: 'playing', gerant: 'Lisa', lien, joueurs: 4, site }).embeds[0].description).toContain('4 joueurs');
  });

  it('un pseudo ne mentionne personne et ne casse pas la mise en forme', () => {
    const m = messageAnnonce({ etat: 'lobby', gerant: '@everyone **[x](y)**', lien, joueurs: 1, site });
    expect(m.allowed_mentions.parse).toEqual([]);
    expect(m.embeds[0].description).toContain(String.raw`\*\*\[x\]\(y\)\*\*`);
  });
});
