# Potion — contexte du projet

Jeu de société de 2 à 5 joueurs conçu par Vincent et Lisa (nom provisoire : « Potion »). Les joueurs réunissent des ingrédients pour réaliser des commandes publiques, se sabotent avec des sorts, et reçoivent un rôle secret à la pleine lune.

## Les règles : un seul fichier, `regles/regles.md`

**`regles/regles.md` est la seule référence des règles.** Ce fichier (CLAUDE.md) ne les résume pas : les lire là-bas.

- **Changer une règle** : écrire d'abord dans `regles/regles.md`, nulle part ailleurs. Les chiffres (pioches, prix, valeurs, sorts, 35 commandes, réglages des rôles) sont dans ses tableaux marqués `<!-- donnees: … -->` ; changer la ligne `<!-- version: … -->` quand la version change.
- **`regles/donnees.json`** est généré depuis regles.md par `node outils/regles.js` : ne jamais le modifier à la main (le hook le refuse). Le simulateur (`engine.js`), son interface (`ui.html`) et l'appli (`app/rules/src/data.ts`) lisent ce fichier : aucun chiffre de règle n'est recopié dans le code.
- **`regles/cartes.json`** : textes de toutes les cartes (FR/EN), lus par les scripts d'images et par l'appli (`app/client/src/plateau/texts.ts`). Ils suivent regles.md. Après une modification, `node outils/cartes.js` réexporte les cartes modifiées (images dans `docs/da/<série>/rendu/`, ignorées par git).
- **Vérification** : `node outils/regles.js --verifier` contrôle que tout concorde (donnees.json à jour, prestige des commandes, Matériel, noms et chiffres des cartes, config du simulateur, appli branchée sur regles/). Elle tourne :
  - après chaque modification par Claude (hook dans `.claude/settings.json`) : régénère donnees.json, vérifie, réexporte les cartes touchées, puis demande à Claude de comparer **le sens** des cartes avec regles.md (skill `verif-cartes`) ;
  - avant chaque commit (`outils/hooks/pre-commit`, activé par `git config core.hooksPath outils/hooks`).
- Le comportement codé (ordre du tour, effets des sorts…) reste écrit dans les moteurs. Si un moteur fait autrement que regles.md, c'est le moteur qui a tort : le corriger, ou demander à Vincent de trancher puis changer regles.md d'abord.
- Ailleurs, seulement des liens vers regles.md : le doc en ligne en est une copie republiée (jamais modifiée à la main) ; `app/README.md` ne décrit que les choix d'interprétation de l'appli.

## En ligne

- **Règles** (doc Claude, copie de `regles/regles.md`) : https://claude.ai/artifact/GMeaEbXixYrfDHfCSyLvg9 — à republier depuis regles.md après chaque changement de règle, jamais modifié à la main.
- **Liste des cartes** (sheet Claude) : https://claude.ai/artifact/T2Dvnu9UvU8vsPRndrrssJ — à régénérer depuis `regles/donnees.json` et `regles/cartes.json`.
- **Simulateur en ligne** : https://claude.ai/artifact/Gm2gXMBAgyG4dRmr41ZbUb (`node outils/build.js` puis publier `simulateur-potion.html`)

## Où on en est (20/11)

À mettre à jour à chaque fusion sur `main` ou à chaque changement de chantier. En cas de doute, `git log` et `git worktree list` font foi.

- **Source unique des règles (20/11)** : `regles/` (regles.md, donnees.json, cartes.json), vérification et hooks. Étape suivante : un seul moteur (le simulateur utilisera le moteur de l'appli).
- **Équilibrage des rôles** : terminé pour les règles V2. Les 7 rôles sont fusionnés sur `main` et proches de la part équitable (tableau « Rôles » ci-dessous).
- **Règles du 20/11** : simulateur, appli (V2.2) et regles.md disent la même chose. Remesure : Radine trop faible (14 % à 4 j), Alchimiste trop fort (31 % à 4 j, lié à la Bourse gardée), score moyen 57/55 à 4/5 j.
- **Application web** (`app/`) : moteur V2.2, IA v2, plateau design, accueil, statistiques. Étape suivante : le serveur Cloudflare (Worker + Durable Object), puis le multijoueur.
- **Direction artistique** (nouvelle branche `da/<sujet>` pour la suite) : règles de la série, prompts, cartes Rôle, avatars, Ingrédients, Objets, Commandes, dos des cartes, en cours sur le plateau. Fichiers dans `docs/da/`.
- **À faire** :
  - cartes encore incomplètes : prix d'achat absent des Ingrédients, Objets et Sorts ; noms des 35 Commandes provisoires (« Commande N », à changer dans regles.md) et fond provisoire ;
  - équilibrer la Radine (coffre) et l'Alchimiste (IA de la Bourse) avec les règles du 20/11.

## Fichiers

- `regles/` : règles (voir plus haut). `outils/regles.js` (génération et vérification), `outils/cartes.js` (réexport des cartes).
- `engine.js` : moteur de simulation (module UMD `PotionSim`). `defaultConfig()`, `playGame(C, profils, seed, log)`, `summarize(parties, n)`. Ses valeurs par défaut viennent de `regles/donnees.json` ; ses autres options sont des variantes à tester.
- `ui.html` : interface du simulateur, contient le marqueur `/*ENGINE*/` ; les champs chiffrés prennent les valeurs de `defaultConfig()`.
- Build : `node outils/build.js` (régénère `simulateur-potion.html`, fichier ignoré par git, avec les données de regles/).
- `test-role.js` : `node test-role.js <Rôle> [parties]` mesure le % de victoire du rôle avec les règles actuelles puis chaque variante de `variantes/<role>.js`. Profils dans `outils/profils.js` : tous au même niveau (réflexion 0,9), seuls les styles diffèrent ; les niveaux (Débutant/Stratège) reviendront une fois les rôles calés.
- `outils/empreinte.js` : empreinte des résultats (seeds fixes), en IA v1 et v2. Doit rester identique après un changement censé ne rien modifier au jeu (refactor, mise en forme). Empreintes actuelles (règles du 20/11 : cartes, tableau, sorts, étals ; rôle « Voleur ») : v1 `76a58787…`, v2 `97d2fe65…`. Avec `genieWish: 'dice', bourseKeep: false, soufflePL: true, surchMode: 'refill', thiefIgnorePerm: true, chestMode: 'turn', chestIncome: 2, chestIncomeMax: 2, boardRefill: 'round', expireTo: 'out', sortDiscard: false, marketTopUp: false` on retrouve celles du 18/11 (v1 `2368299e…`, v2 `7cda20e0…`, rôles sous leurs anciens noms).
- `app/` : application web (TypeScript). `app/rules` = moteur de règles jouable par des humains (état pur + actions + journal rejouable), `app/client` = plateau design sur un écran, accueil et statistiques (React + Vite). `cd app && npm install && npm test` / `npm run dev`. Choix d'interprétation de l'appli : `app/README.md`.
- IA : `C.aiVersion` (2 par défaut, 1 = ancienne IA, ou `pr.ai` par profil). Outils : `outils/diagnostic-ia.js` (compteurs natifs), `outils/tournoi-ia.js` (v2 contre v1), `outils/roles-ia.js` (% de victoire des rôles en v1/v2), `outils/reglage-ia.js` (tester `C.aiTune`). Détails et mesures : `docs/diagnostic-ia.md`.
- Cartes (images) : `outils/maquette-roles.py`, `outils/assembler-cartes.py`, `outils/cartes-commandes.py`, lancés par `node outils/cartes.js`. Fonds et éléments graphiques dans `docs/da/`.

## Travail en parallèle (une session par chantier)

- Chaque session travaille dans son propre worktree git (branche `role/<rôle>`, `ia/<sujet>`, `regles/<sujet>`, `da/<sujet>`), jamais directement sur `main`.
- Une session d'équilibrage teste ses variantes dans `variantes/<role>.js` et le code de son rôle dans `engine.js` (les branches `hasRole(p, '<Rôle>')`). Une variante validée par Vincent devient une règle : elle s'écrit dans `regles/regles.md` (tableaux et texte), puis dans le code et la carte.
- Ne pas toucher au code d'IA commun (évaluation, achats, sorts, brassage) dans une session de rôle : c'est le chantier IA. Si un défaut d'IA fausse les mesures du rôle, le noter dans le rapport plutôt que le corriger.
- Ne pas committer `simulateur-potion.html` ; le build et la mise à jour des artefacts en ligne se font une fois les branches fusionnées sur `main`.
- Les % de victoire dépendent de l'IA : après une amélioration de l'IA fusionnée sur `main`, remesurer les rôles avant de conclure.

Les noms de rôles sont ceux de regles.md partout (Ingénieuse, Glaneuse, Voleur, Radine, Archimage, Alchimiste, Nécromancien). Dans `engine.js`, les clés de config gardent leurs préfixes historiques (`craft…`, `adv…`, `thief…`, `coll…`/`chest…`) et la Corneille à 3 yeux s'appelle `chevalier`. `test-role.js` accepte encore les anciens noms.

## Contraintes de design (à respecter)

- Chiffres ronds uniquement, pas de demi-points.
- Rien à compter pendant la partie (pas de bonus « par action réalisée »).
- Matériel minimal : pas de chaudron physique, ingrédients face cachée sous la commande.
- Pas de mécanique de rattrapage, pas de règle qui dépend du nombre de joueurs (sauf 2 rôles par joueur à 2 et 3 joueurs).
- Chaque rôle : un pouvoir qui change la façon de jouer + un objectif de fin qui peut renverser la partie. On doit pouvoir ignorer son rôle et jouer normalement.
- Éviter les bonus qui poussent à garder des cartes au lieu de fabriquer (fin de partie monotone).
- Cible d'équilibre : chaque rôle proche de la part équitable (50 / 33 / 25 / 20 % de victoires à 2 / 3 / 4 / 5 joueurs), score moyen ~50 à 4–5 joueurs dont 7–10 points de bonus.

## Rôles : équilibre mesuré (règles du 20/11, 7 rôles ensemble, IA v2, 3 000 parties, 2/3/4/5 j)

Pouvoirs et bonus : voir `regles/regles.md`, section « Les rôles secrets ».

| Rôle | % de victoire 2/3/4/5 j | État |
|---|---|---|
| Ingénieuse | 50/32/24/19 % | OK |
| Glaneuse | 49/33/24/19 % | OK |
| Voleur | 49/33/25/19 % | OK (pas de bonus de fin : à revoir, 2e pouvoir ou objectif, Vincent 19/11) |
| Radine | 37/21/14/10 % (ancien coffre : 23 % à 4 j) | **Trop faible**. L'IA du coffre est simple (range l'Item le moins utile, ne reprend que pour finir une commande) |
| Archimage | 51/34/27/21 % | OK |
| Alchimiste | 57/41/31/28 % | **Trop fort** (la Bourse gardée en main y est pour beaucoup) |
| Nécromancien | 56/39/30/23 % | Fort à 4–5 j (choix de Vincent) |

Score moyen 70/67/57/55 (bonus 7,4/7,1/3,2/3,1) : le nouveau tableau et les étals complétés remontent les scores (51/47 à 4/5 j sans eux). Effet de chaque règle des cartes à 4 j, mesuré avant le nouveau tableau (2 000 parties, en remettant l'ancienne règle) : la Bourse gardée en main fait passer l'Alchimiste de 27 à 35 % et le score moyen de 57 à 51 (l'IA n'ouvre la Bourse que si les 4 cartes tiennent dans la main : sans doute trop prudent) ; le nouveau coffre fait passer la Radine de 23 à 16 % ; Génie, Souffle, Surchauffe et Voleur bougent les rôles de 1 à 3 points.

## Méthode

- Tester une variante : 2 000 à 3 000 parties par nombre de joueurs (2, 3, 4, 5), seeds fixes, comparer le % de victoire du rôle à la part équitable (marge ±3 points environ).
- Après un changement validé : `regles/regles.md` d'abord (le hook régénère les chiffres et vérifie), puis le code des moteurs si le comportement change, la carte dans `regles/cartes.json`, rebuild, et republier le doc en ligne et la liste des cartes.
- Vincent écrit en français ; réponses en français.
