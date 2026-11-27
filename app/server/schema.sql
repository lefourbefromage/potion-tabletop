-- Base D1 des parties en ligne terminées (binding ARCHIVES dans wrangler.toml).
-- Créer la table : npx wrangler d1 execute potion-archives --remote --file=schema.sql
-- Une ligne par partie ; « partie » = l'archive complète en JSON (PartieArchivee de src/salon.ts, journal rejouable compris).
CREATE TABLE IF NOT EXISTS parties (
  id       TEXT PRIMARY KEY,   -- salon + heure de début
  salon    TEXT NOT NULL,
  debut    INTEGER NOT NULL,   -- ms (Date.now())
  fin      INTEGER NOT NULL,   -- ms
  duree_s  INTEGER NOT NULL,   -- durée de la partie en secondes
  version  TEXT NOT NULL,      -- version des règles
  joueurs  INTEGER NOT NULL,
  humains  INTEGER NOT NULL,   -- humains au lancement
  gagnants TEXT NOT NULL,      -- noms, séparés par des virgules
  partie   TEXT NOT NULL       -- JSON
);
CREATE INDEX IF NOT EXISTS parties_fin ON parties (fin);
