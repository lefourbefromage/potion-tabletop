import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// regles/ (à la racine du dépôt) contient les chiffres et les textes des cartes : le serveur doit pouvoir le lire
const racine = fileURLToPath(new URL('../..', import.meta.url));
export default defineConfig({ plugins: [react()], server: { port: 5199, fs: { allow: [racine] } } });
