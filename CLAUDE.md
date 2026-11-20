# Potion — contexte du projet

Jeu de société de 2 à 5 joueurs conçu par Vincent et Lisa (nom provisoire : « Potion »). Les joueurs réunissent des ingrédients pour réaliser des commandes publiques, se sabotent avec des sorts, et reçoivent un rôle secret à la pleine lune.

## Où est la vérité

- **Règles V2** (doc Claude) : https://claude.ai/artifact/GMeaEbXixYrfDHfCSyLvg9 — c'est la référence.
- **Liste des cartes** (sheet Claude) : https://claude.ai/artifact/T2Dvnu9UvU8vsPRndrrssJ — onglets Ingrédients, Commandes (ancien set de 25, le moteur utilise 35 commandes « expo »), Sorts, Spécialités, Réglages & Lune.
- **Simulateur en ligne** : https://claude.ai/artifact/Gm2gXMBAgyG4dRmr41ZbUb

## Où on en est (20/11)

À mettre à jour à chaque fusion sur `main` ou à chaque changement de chantier. En cas de doute, `git log` et `git worktree list` font foi.

- **Équilibrage des rôles** : terminé pour les règles V2. Les 7 rôles sont fusionnés sur `main` et proches de la part équitable (tableau « Rôles » ci-dessous).
- **Règles V2.1** (worktree `regles-tableau`, jamais committé) : remplacé par la branche `regles/cartes` le 20/11 (on garde son tableau, pas sa Surchauffe). Worktree et branche supprimés le 20/11.
- **Application web** (`app/`, branche `app/web`) : le moteur V2.1, l'IA v2 et le client sur un seul écran sont sur `main`. Des modifications du moteur et du client ne sont pas committées dans le worktree `app-web`. Étape suivante : le serveur Cloudflare (Worker + Durable Object), puis le multijoueur.
- **Règles des cartes** (branche `regles/cartes`, worktree `regles-cartes`, pas fusionnée) : rôles renommés partout dans le code comme sur les cartes (Ingénieuse, Glaneuse, Chapardeuse, Radine) ; moteur aligné sur les cartes (Génie sans dé, Bourse gardée, Souffle sans pleine lune, Surchauffe « en attente », Chapardeuse sans passe-défenses, nouveau coffre de la Radine). Le 20/11 aussi : tableau rempli tout de suite (la plus ancienne retourne sous la pile), défausse des sorts à part, étals complétés après chaque joueur. Simulateur et appli (V2.2) ont les mêmes règles. Remesure : Radine trop faible (14 % à 4 j), Alchimiste trop fort (31 % à 4 j, lié à la Bourse gardée), score moyen 57/55 à 4/5 j. Le doc des règles V2 est à jour (20/11). Le travail non committé du worktree `app-web` (V2.2 du 18/11 : défausse des sorts, étals, accueil, statistiques, plateau) reste à fusionner avec cette branche.
- **Direction artistique** (branche `da/cartes`) : règles de la série, prompts, cartes Rôle, avatars, Ingrédients, Objets, Commandes, dos des cartes, en cours sur le plateau. Fichiers dans `docs/da/`.
- **À faire** :
  - pousser `main` (27 commits d'avance sur `origin` au 19/11) ;
  - mettre à jour les artefacts (simulateur en ligne, liste des cartes) ; le doc des règles V2 est à jour depuis le 20/11 ;
  - cartes encore incomplètes : prix d'achat absent des Ingrédients, Objets et Sorts ; noms des 35 Commandes provisoires (« Commande N ») et fond provisoire ;
  - supprimer les worktrees des rôles déjà fusionnés.

## Fichiers

- `engine.js` : moteur de simulation (module UMD `PotionSim`). `defaultConfig()`, `playGame(C, profils, seed, log)`, `summarize(parties, n)`.
- `ui.html` : interface du simulateur, contient le marqueur `/*ENGINE*/`.
- Build : `node outils/build.js` (régénère `simulateur-potion.html`, fichier ignoré par git).
- `test-role.js` : `node test-role.js <Rôle> [parties]` mesure le % de victoire du rôle avec les règles actuelles puis chaque variante de `variantes/<role>.js`. Profils dans `outils/profils.js` : tous au même niveau (réflexion 0,9), seuls les styles diffèrent ; les niveaux (Débutant/Stratège) reviendront une fois les rôles calés.
- `outils/empreinte.js` : empreinte des résultats (seeds fixes), en IA v1 et v2. Doit rester identique après un changement censé ne rien modifier au jeu (refactor, mise en forme). Empreintes actuelles (règles du 18/11) : v1 `66cb78ab…`, v2 `4e716c05…`.
- IA : `C.aiVersion` (2 par défaut, 1 = ancienne IA, ou `pr.ai` par profil). Outils : `outils/diagnostic-ia.js` (compteurs natifs), `outils/tournoi-ia.js` (v2 contre v1), `outils/roles-ia.js` (% de victoire des rôles en v1/v2), `outils/reglage-ia.js` (tester `C.aiTune`). Détails et mesures : `docs/diagnostic-ia.md`.

## Travail en parallèle (une session par rôle)

- Chaque session travaille dans son propre worktree git (branche `role/<rôle>` ou `ia/<sujet>`), jamais directement sur `main`.
- Une session d'équilibrage ne modifie que : son fichier `variantes/<role>.js`, le bloc `Object.assign(C, { // <Rôle>` de `defaultConfig()`, le code propre à son rôle dans `engine.js` (les branches `hasRole(p, '<Rôle>')`), sa ligne du tableau « Rôles » ci-dessous, et le champ de son rôle dans `ui.html`.
- Ne pas toucher au code d'IA commun (évaluation, achats, sorts, brassage) dans une session de rôle : c'est le chantier IA. Si un défaut d'IA fausse les mesures du rôle, le noter dans le rapport plutôt que le corriger.
- Ne pas committer `simulateur-potion.html` ; le build et la mise à jour des artefacts (simulateur en ligne, règles, liste des cartes) se font une fois les branches fusionnées sur `main`.
- Les % de victoire dépendent de l'IA : après une amélioration de l'IA fusionnée sur `main`, remesurer les rôles avant de conclure.

Noms internes ≠ noms affichés : `Crafteur` = Ingénieur, `Curieux` = Radin (ex-Collectionneur). Les autres rôles gardent leur nom (Aventurier, Voleur, Archimage, Alchimiste, Nécromancien).

## Contraintes de design (à respecter)

- Chiffres ronds uniquement, pas de demi-points.
- Rien à compter pendant la partie (pas de bonus « par action réalisée »).
- Matériel minimal : pas de chaudron physique, ingrédients face cachée sous la commande.
- Pas de mécanique de rattrapage, pas de règle qui dépend du nombre de joueurs (sauf 2 rôles par joueur à 2 et 3 joueurs).
- Chaque rôle : un pouvoir qui change la façon de jouer + un objectif de fin qui peut renverser la partie. On doit pouvoir ignorer son rôle et jouer normalement.
- Éviter les bonus qui poussent à garder des cartes au lieu de fabriquer (fin de partie monotone).
- Cible d'équilibre : chaque rôle proche de la part équitable (50 / 33 / 25 / 20 % de victoires à 2 / 3 / 4 / 5 joueurs), score moyen ~50 à 4–5 joueurs dont 7–10 points de bonus.

## Règles actuelles (résumé)

- 8 phases : premier croissant → nouvelle lune. Pleine lune en phase 4 (rôles tirés). Nouvelle lune (phase 8) : boutiques fermées, toute potion posée est validée tout de suite.
- Mise en place : 4 pièces, 3 Items + 1 sort. Limite de main 7. 5 commandes au tableau (la plus à droite sort à chaque tour de table).
- Action : piocher 2 Items + 1 sort, OU acheter (illimité, selon l'or). Personne ne revend sauf l'Aventurier.
- Pose : 1 craft par chaudron et par tour. Avec la carte Chaudron (2e chaudron), on peut faire 2 crafts dans le tour. Un chaudron vidé dans le tour (Eau de lune, nouvelle lune) ne resert pas avant le tour suivant. `reuseCaulRoles` permet de tester un rôle qui peut le réutiliser.
- Validation : prestige de la commande + 2 pièces (4 avec un Légendaire). La commande reste, les ingrédients vont à la défausse.
- Sorts : 1 par tour. Défenses consommables jouées en réaction depuis la main. Distraction = contre. Tout sort quittant le jeu repart sous la pile des sorts.
- Génie en bouteille : objet unique (pioche Items), joué immédiatement : 8 prestige OU commande au dé (6 = au choix).
- Victoire : prestige des commandes + bonus de rôle. Égalité : commandes validées, puis or, puis duel de pouces.

## Rôles (état au 18/11, mesuré avec les 7 rôles ensemble, IA v2, 3 000 parties)

| Rôle | Pouvoir | Bonus de fin | État |
|---|---|---|---|
| Ingénieur | Garde 1 ingrédient (non Légendaire) de chaque commande validée (plus d'insensibilité au Souffle glacé, 17/11) | 1 pt pour 2 commandes | Un peu faible à 4 j — 48/30/21/18 % (7 rôles ensemble, v2) |
| Aventurier | Pioche 3 Items au lieu de 2 ; revend 1 pièce/carte à tout moment | 1 pt par commande Épique ou Légendaire validée | OK — 47/33/25/19 % (7 rôles ensemble, v2) |
| Voleur | Larcin : chaque tour, prend gratuitement 1 objet du marché (pas de Légendaire) | Aucun | Un peu faible à 5 j — 53/34/23/17 % (7 rôles ensemble, v2) |
| Radin (ex-Collectionneur) | Coffre de 3 objets inviolables hors limite de main ; +2 pièces par tour si le coffre n'est pas vide | 1 pt pour 2 pièces | OK — 47/32/25/21 % (7 rôles ensemble, v2) |
| Archimage | 1 sort gratuit par tour, lancé tout de suite sinon défaussé | 2 pts + 2 pts par sort différent en main | Un peu fort à 4–5 j — 53/36/28/23 % (7 rôles ensemble, v2) |
| Alchimiste | Transmutation 1×/tour (comme la Pierre) ; peut reposer tout de suite dans un chaudron vidé par une validation immédiate (Eau de lune, nouvelle lune) | 1 pt par difficulté différente validée, +2 si les 4 | OK — 48/33/24/19 % (7 rôles ensemble, v2) |
| Nécromancien | Une goule ramène 1 objet **au hasard** de la défausse par tour (pioche si elle est vide ; garder ou revendre, Légendaires autorisés). **Occulte joker** : dans chaque commande, 1 Occulte peut remplacer 1 ingrédient non Légendaire | +6 pts dès 6 Occultes demandés par ses commandes validées | Un peu fort à 4–5 j (choix de Vincent) — 53/36/29/23 % (7 rôles ensemble, v2) |

## Méthode

- Tester une variante : 2 000 à 3 000 parties par nombre de joueurs (2, 3, 4, 5), seeds fixes, comparer le % de victoire du rôle à la part équitable (marge ±3 points environ).
- Après un changement validé : mettre à jour `engine.js` (défauts), `ui.html` (valeurs par défaut des champs), rebuild, puis les règles et la liste des cartes.
- Vincent écrit en français ; réponses en français.
