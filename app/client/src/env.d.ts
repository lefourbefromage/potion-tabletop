/// <reference types="vite/client" />
// VITE_SERVEUR : adresse du serveur de jeu (par défaut le serveur local de « wrangler dev »).
interface ImportMetaEnv {
  readonly VITE_SERVEUR?: string;
}
