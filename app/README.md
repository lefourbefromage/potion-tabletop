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
- `rules/src/ai/` — bots. `createBot('random' | 'v2', graine, profil)`. L'IA v2 est le portage de l'IA du simulateur (mêmes évaluations, mêmes 5 styles que `outils/profils.js`) ; ses écarts sont listés en tête de `ai/v2.ts`.
- `client/` — React + Vite. « Voir en tant que » pour changer de joueur, chaque place jouée par un humain, l'IA aléatoire ou l'IA v2 (au choix du style), vitesse des IA, « Annuler », export et import du journal.
- Prochain passage : `server/` (Cloudflare Worker + une Durable Object par partie), qui appellera le même moteur et n'enverra à chaque joueur que `viewFor`.

## Journal de partie

Le journal contient `rulesVersion`, la config complète, la graine, les joueurs et la liste des actions (place + action + horodatage). `replay(journal)` reconstruit exactement la partie : c'est le format à stocker pour les statistiques. Le hasard est dans l'état (`rng`) et n'est jamais montré aux joueurs.

## Règles codées : V2.1

Base : règles V2 telles que les code `engine.js` au 18/11 (rôles du tableau de `CLAUDE.md`). Écarts décidés par Vincent le 18/11 :

1. **Surchauffe** : 1 ingrédient (2 à la pleine lune) brûlé au hasard, les autres reviennent dans la main de la cible. La commande reste **en attente** devant le joueur : pendant son prochain tour, il peut reposer le combo complet dans ce chaudron (la décoction repart). Sinon, à la fin de ce tour, la commande retourne à sa place sur le tableau. Seules les potions en décoction sont exposées.
2. **Tableau des commandes** : une commande prise laisse sa place **réservée**. En fin de tour de table, la commande visible la plus à droite (la plus ancienne) sort. Les places libérées par des validations sont remplies, et les places réservées restent. Le tableau n'est plus complété au moment où une commande est prise.
3. **Ordre du tour** : la validation et les pouvoirs de début de tour se font automatiquement, puis vient l'action principale (piocher ou marché). Ensuite, sort, brassage, Vider son chaudron et fin de tour se font **dans l'ordre qu'on veut**.
4. **Cible des attaques** : avec 2 chaudrons, l'attaquant choisit le chaudron visé par Souffle glacé et Surchauffe.
5. ~~Chapardeuse (ex-Voleur) : ses attaques passent outre les défenses permanentes~~ : retiré le 20/11 (absent de la carte).

Textes des cartes du 19/11 (codés le 20/11, `RULES_VERSION = 'V2.1-cartes'`) :

6. **Noms des rôles** : ceux des cartes, dans le code comme à l'écran (`ingenieuse`, `glaneuse`, `chapardeuse`, `radine`).
7. **Bourse de composants** : gardée en main (compte dans les 7 cartes) ; action `openBourse`, à tout moment pendant son tour. Une Bourse piochée par une Bourse reste en main.
8. **Génie en bouteille** : Fortune (8 prestige) ou Vœu (`choice: 'wish'`) : la 1re commande de la pioche des commandes est validée gratuitement. Plus de dé ni d'invite `genieChoose`.
9. **Souffle glacé** : retarde d'un tour, sans effet de pleine lune.
10. **Radine** : le coffre (3 Items au plus, pas de sorts) reste devant elle. Action `chest` (`store` ou `take`), 1 fois par tour, à tout moment pendant son tour. Intérêts au début de son tour : +1 pièce par Item au coffre. `endTurn` ne prend plus de coffre.

Règles du 20/11 (`RULES_VERSION = 'V2.2'`, choix de Vincent) :

11. **Tableau des commandes** : une commande prise est remplacée tout de suite par une nouvelle, à gauche (`instantBoard`, plus de places réservées : `reservePlaces: false`). En fin de tour de table, la plus ancienne (à droite) retourne sous la pile des commandes. Une commande en attente abandonnée revient à gauche du tableau, qui peut alors compter plus de 5 commandes jusqu'à la fin du tour de table.
12. **Défausse des sorts** : les sorts joués ou défaussés vont dans leur propre défausse, face visible, remélangée quand la pile des sorts est vide.
13. **Étals complétés** après le tour de chaque joueur (`marketTopUp`), en plus du renouvellement de fin de tour de table.

Choix d'interprétation (à valider) :

- Validation avant les pouvoirs de début de tour (ordre du doc V2 ; le simulateur fait l'inverse).
- Larcin, goule, sort gratuit de l'Archimage : proposés au début du tour, à accepter ou refuser tout de suite.
- Toute carte obtenue (pioche, achat, larcin, goule, Fouille, Troc, Stagiaire) déclenche son effet immédiat : le Chaudron devient un 2e chaudron, le Génie se joue tout de suite. La Bourse, elle, reste en main.
- Vœu avec la pioche des commandes vide : refusé, il faut prendre la Fortune.
- Vider une potion en décoction : la commande retourne sous la pile (V2). Renoncer à une commande en attente : elle retourne à sa place.
- Un chaudron vidé dans le tour (Vider, Eau de lune, nouvelle lune) ne resert pas avant le tour suivant, sauf pour l'Alchimiste (1 fois).
- Défense en réaction : on ne demande à la cible que si elle a la bonne défense. En ligne, le serveur ajoutera une fenêtre factice pour ne rien trahir.
- Bourse et coffre « à tout moment » : seulement pendant son propre tour (pas en réaction au tour d'un autre).

Le simulateur (`engine.js`) n'a pas encore les points 1 à 3 : à reporter avant de remesurer les rôles en V2.1.

## IA v2 : fidélité et premier constat sur la V2.1

Avec l'ancienne règle du tableau (`config.reservePlaces = false`), le nouveau moteur et l'IA v2 retrouvent les scores du simulateur (400 et 120 parties par nombre de joueurs) :

| Joueurs | Simulateur | Moteur, tableau V2 | Moteur, tableau V2.1 | Commandes visibles en moyenne (V2.1) |
|---|---|---|---|---|
| 2 | 78,6 | 80,8 | 71,8 | 2,9 |
| 3 | 71,3 | 70,8 | 54,1 | 2,1 |
| 4 | 57,1 | 58,0 | 39,2 | 1,7 |
| 5 | 50,9 | 51,9 | 31,8 | 1,5 |

Les places réservées vident le tableau quand on est nombreux : à 5 joueurs, il ne reste en moyenne qu'une commande et demie à prendre. Le score chute d'un tiers, et la règle dépend en pratique du nombre de joueurs. **Décision de Vincent (18/11) : on garde le tableau V2.1** (`reservePlaces: true`). Remplacée le 20/11 par le tableau rempli tout de suite (point 11). Les scores cibles (~50 à 4–5 joueurs) et les % des rôles sont à remesurer avec cette règle.
