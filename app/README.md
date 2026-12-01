# Potion — application web

Premier passage : **moteur de règles** (TypeScript, partagé client/serveur) + **client brut** pour jouer à plusieurs sur un même écran. Pas de design, pas encore de réseau.

## Lancer

```
cd app
npm install
npm test          # tests du moteur (parties aléatoires 2 à 5 joueurs, conservation des cartes, rejouabilité du journal)
npm run dev       # client sur http://localhost:5199
```

## Structure

- `rules/` — moteur pur, sans dépendance. `createGame(joueurs, graine)`, `applyAction(état, place, action)` (renvoie un nouvel état ou lève une `RuleError` en français), `viewFor(état, place)` (ce qu'un joueur a le droit de voir), `replay(journal)`, `randomStep` (joueur aléatoire pour les tests).
- `rules/src/ai/` — bots. `createBot('random' | 'v2', graine, profil)`. L'IA v2 est le portage de l'IA de l'ancien simulateur `engine.js`, supprimé le 20/11 (mêmes évaluations, mêmes 5 styles) ; ses écarts sont listés en tête de `ai/v2.ts`.
- `client/` — React + Vite. « Voir en tant que » pour changer de joueur, chaque place jouée par un humain, l'IA aléatoire ou l'IA v2 (au choix du style), vitesse des IA, « Annuler », export et import du journal. Sur le site public (build), Statistiques, démos `#anim`, export et import du journal et vue texte sont retirés : ils ne sont là qu'avec `npm run dev`.
- Prochain passage : `server/` (Cloudflare Worker + une Durable Object par partie), qui appellera le même moteur et n'enverra à chaque joueur que `viewFor`.

## Journal de partie

Le journal contient `rulesVersion`, la config complète, la graine, les joueurs et la liste des actions (place + action + horodatage). `replay(journal)` reconstruit exactement la partie : c'est le format à stocker pour les statistiques. Le hasard est dans l'état (`rng`) et n'est jamais montré aux joueurs.

### Archives des parties en ligne

Le serveur (`server/`) archive chaque partie en ligne terminée dans une base D1 (`ARCHIVES`, table de `server/schema.sql`) : salon, début, fin, durée en secondes, version des règles, joueurs (humain ou IA au lancement et à la fin), gagnants et journal complet. Si l'écriture échoue, la partie reste dans la sauvegarde du salon et sera réécrite au prochain changement. `GET /api/parties` les rend, avec l'en-tête `Authorization: Bearer <CLE_ADMIN>` (secret Wrangler). `node outils/parties-en-ligne.js` (clé dans `outils/.cle-admin`, ignoré par git, ou `POTION_CLE_ADMIN`) les télécharge dans `parties-en-ligne/` (ignoré par git), rejoue chaque journal et affiche un résumé : durée, joueurs, gagnants, rôles. Il écrit aussi un tableau de bord, `parties-en-ligne/tableau.html` (modèle `outils/tableau-parties.html`) : parties par jour, durées, victoires par rôle face à la part équitable, le jeu en chiffres (points, or gagné et dépensé, cartes, sorts, attaques, comptés en rejouant chaque partie), humains et IA, tables, dernières parties. Aucun pseudo n'y figure, ni dans le résumé du terminal (l'archive les garde). Mise en place, une fois : voir la fin de `server/wrangler.toml`.

## Règles codées

Les règles sont celles de `regles/regles.md`, la seule référence. Les chiffres (pioches, prix, valeurs, sorts, commandes, réglages des rôles) et la version (`RULES_VERSION`) sont lus dans `regles/donnees.json`, généré depuis regles.md ; les textes des cartes affichés par le plateau viennent de `regles/cartes.json`. Ne rien recopier ici : un changement de règle s'écrit dans regles.md, puis dans le moteur si le comportement change.

Options du moteur qui gardent d'anciennes variantes (pour les mesures) : `reservePlaces` (places réservées, V2.1), `instantBoard`, `boardRefillEndTurn` (false = commande prise remplacée tout de suite, avant la V2.3.1), `marketTopUp`, `roles.voleurIgnoresPerm`, `roles.archimageFixed`, `roles.archimagePerSort` (points par sort différent en main, avant le livre de la V2.3).

Choix d'interprétation (à valider) :

- Validation avant les pouvoirs de début de tour (ordre du doc V2 ; l'ancien simulateur faisait l'inverse, sans effet mesurable sur les % de victoire).
- Larcin, goule, sort gratuit de l'Archimage : proposés au début du tour, à accepter ou refuser tout de suite.
- Toute carte obtenue (pioche, achat, larcin, goule, Fouille, Troc, Stagiaire) déclenche son effet immédiat : le Chaudron devient un 2e chaudron, le Génie se joue tout de suite. La Bourse, elle, reste en main.
- Vœu avec la pioche des commandes vide : refusé, il faut prendre la Fortune.
- Vider une potion en décoction : la commande retourne sous la pile (V2). Renoncer à une commande en attente : elle retourne à sa place.
- Un chaudron vidé par l'Eau de lune ne resert pas avant le tour suivant ; l'Alchimiste (Feu vif, V2.5) relance après chaque Eau de lune. Après « Vider le chaudron » ou « Annuler la commande », on peut relancer une commande dans le même tour (retour de partie, 27/11), sauf si la potion vidée avait été posée ce tour-ci. À la nouvelle lune (V2.5), le chaudron resert dès que la potion est validée.
- Défense en réaction : on ne demande à la cible que si elle a la bonne défense. En ligne, le serveur ajoutera une fenêtre factice pour ne rien trahir.
- Bourse et coffre « à tout moment » : seulement pendant son propre tour (pas en réaction au tour d'un autre).
- Ticket promo : la carte ne le limite pas à l'action marché, donc il sert à tout moment de son tour, même après avoir pioché (pas à la nouvelle lune, magicien fermé). Au marché, il paie d'office le sort le plus cher du panier.
- Confort de l'appli, pas une règle : avec 0 or, « Aller au marché » est grisé (rien à y acheter ; le Ticket promo, lui, se joue aussi après avoir pioché). Avec de vraies cartes, le joueur le voit lui-même.
- Points des adversaires masqués sur le plateau (plus de challenge), visibles en fin de partie ou en cochant « voir les points des adversaires » dans les réglages. Au survol de la fiole : ses commandes validées avec leurs points ; pour un adversaire, sans les points.


## IA v2 : fidélité et premier constat sur la V2.1

Avec l'ancienne règle du tableau (`config.reservePlaces = false`), le nouveau moteur et l'IA v2 retrouvent les scores du simulateur (400 et 120 parties par nombre de joueurs) :

| Joueurs | Simulateur | Moteur, tableau V2 | Moteur, tableau V2.1 | Commandes visibles en moyenne (V2.1) |
|---|---|---|---|---|
| 2 | 78,6 | 80,8 | 71,8 | 2,9 |
| 3 | 71,3 | 70,8 | 54,1 | 2,1 |
| 4 | 57,1 | 58,0 | 39,2 | 1,7 |
| 5 | 50,9 | 51,9 | 31,8 | 1,5 |

Les places réservées vident le tableau quand on est nombreux : à 5 joueurs, il ne reste en moyenne qu'une commande et demie à prendre. Le score chute d'un tiers, et la règle dépend en pratique du nombre de joueurs. **Décision de Vincent (18/11) : on garde le tableau V2.1** (`reservePlaces: true`). Remplacée le 20/11 par le tableau rempli tout de suite (point 11). Les scores cibles (~50 à 4–5 joueurs) et les % des rôles sont à remesurer avec cette règle.
