# Potion — contexte du projet

Jeu de société de 2 à 5 joueurs conçu par Vincent et Lisa (nom provisoire : « Potion »). Les joueurs réunissent des ingrédients pour réaliser des commandes publiques, se sabotent avec des sorts, et reçoivent un rôle secret à la pleine lune.

## Où est la vérité

- **Règles V2** (doc Claude) : https://claude.ai/artifact/GMeaEbXixYrfDHfCSyLvg9 — c'est la référence.
- **Liste des cartes** (sheet Claude) : https://claude.ai/artifact/T2Dvnu9UvU8vsPRndrrssJ — onglets Ingrédients, Commandes (ancien set de 25, le moteur utilise 35 commandes « expo »), Sorts, Spécialités, Réglages & Lune.
- **Simulateur en ligne** : https://claude.ai/artifact/Gm2gXMBAgyG4dRmr41ZbUb

## Où on en est (20/11)

À mettre à jour à chaque fusion sur `main` ou à chaque changement de chantier. En cas de doute, `git log` et `git worktree list` font foi.

- **Équilibrage des rôles** : terminé pour les règles V2. Les 7 rôles sont fusionnés sur `main` et proches de la part équitable (tableau « Rôles » ci-dessous).
- **Base commune (20/11)** : tout est sur `main`, poussé sur `origin` (fusion de `regles/cartes`, `app/web` et `da/cartes`) ; toutes les autres branches et tous les worktrees sont supprimés : seul `main` reste.
- **Règles du 20/11** : rôles renommés partout comme sur les cartes (Ingénieuse, Glaneuse, Chapardeuse, Radine) ; moteur aligné sur les cartes (Génie sans dé, Bourse gardée, Souffle sans pleine lune, Surchauffe « en attente », Chapardeuse sans passe-défenses, nouveau coffre de la Radine) ; tableau rempli tout de suite (la plus ancienne retourne sous la pile), défausse des sorts à part, étals complétés après chaque joueur. Simulateur, appli (V2.2) et doc des règles V2 disent la même chose. Remesure : Radine trop faible (14 % à 4 j), Alchimiste trop fort (31 % à 4 j, lié à la Bourse gardée), score moyen 57/55 à 4/5 j.
- **Application web** (`app/`) : moteur V2.2, IA v2, plateau design, accueil, statistiques. Étape suivante : le serveur Cloudflare (Worker + Durable Object), puis le multijoueur.
- **Direction artistique** (sur `main` depuis le 20/11 ; nouvelle branche `da/<sujet>` pour la suite) : règles de la série, prompts, cartes Rôle, avatars, Ingrédients, Objets, Commandes, dos des cartes, en cours sur le plateau. Fichiers dans `docs/da/`.
- **À faire** :
  - mettre à jour les artefacts (simulateur en ligne, liste des cartes) ; le doc des règles V2 est à jour depuis le 20/11 ;
  - cartes encore incomplètes : prix d'achat absent des Ingrédients, Objets et Sorts ; noms des 35 Commandes provisoires (« Commande N ») et fond provisoire ;
  - équilibrer la Radine (coffre) et l'Alchimiste (IA de la Bourse) avec les règles du 20/11.

## Fichiers

- `engine.js` : moteur de simulation (module UMD `PotionSim`). `defaultConfig()`, `playGame(C, profils, seed, log)`, `summarize(parties, n)`.
- `ui.html` : interface du simulateur, contient le marqueur `/*ENGINE*/`.
- Build : `node outils/build.js` (régénère `simulateur-potion.html`, fichier ignoré par git).
- `test-role.js` : `node test-role.js <Rôle> [parties]` mesure le % de victoire du rôle avec les règles actuelles puis chaque variante de `variantes/<role>.js`. Profils dans `outils/profils.js` : tous au même niveau (réflexion 0,9), seuls les styles diffèrent ; les niveaux (Débutant/Stratège) reviendront une fois les rôles calés.
- `outils/empreinte.js` : empreinte des résultats (seeds fixes), en IA v1 et v2. Doit rester identique après un changement censé ne rien modifier au jeu (refactor, mise en forme). Empreintes actuelles (règles du 20/11 : cartes, tableau, sorts, étals) : v1 `abac4d95…`, v2 `379366f2…`. Avec `genieWish: 'dice', bourseKeep: false, soufflePL: true, surchMode: 'refill', thiefIgnorePerm: true, chestMode: 'turn', chestIncome: 2, chestIncomeMax: 2, boardRefill: 'round', expireTo: 'out', sortDiscard: false, marketTopUp: false` on retrouve celles du 18/11 (v1 `2368299e…`, v2 `7cda20e0…`, rôles sous leurs anciens noms).
- `app/` : application web (TypeScript). `app/rules` = moteur de règles jouable par des humains (état pur + actions + journal rejouable, règles V2.2), `app/client` = plateau design sur un écran, accueil et statistiques (React + Vite). `cd app && npm install && npm test` / `npm run dev`. Détails des règles codées : `app/README.md`.
- IA : `C.aiVersion` (2 par défaut, 1 = ancienne IA, ou `pr.ai` par profil). Outils : `outils/diagnostic-ia.js` (compteurs natifs), `outils/tournoi-ia.js` (v2 contre v1), `outils/roles-ia.js` (% de victoire des rôles en v1/v2), `outils/reglage-ia.js` (tester `C.aiTune`). Détails et mesures : `docs/diagnostic-ia.md`.

## Travail en parallèle (une session par rôle)

- Chaque session travaille dans son propre worktree git (branche `role/<rôle>` ou `ia/<sujet>`), jamais directement sur `main`.
- Une session d'équilibrage ne modifie que : son fichier `variantes/<role>.js`, le bloc `Object.assign(C, { // <Rôle>` de `defaultConfig()`, le code propre à son rôle dans `engine.js` (les branches `hasRole(p, '<Rôle>')`), sa ligne du tableau « Rôles » ci-dessous, et le champ de son rôle dans `ui.html`.
- Ne pas toucher au code d'IA commun (évaluation, achats, sorts, brassage) dans une session de rôle : c'est le chantier IA. Si un défaut d'IA fausse les mesures du rôle, le noter dans le rapport plutôt que le corriger.
- Ne pas committer `simulateur-potion.html` ; le build et la mise à jour des artefacts (simulateur en ligne, règles, liste des cartes) se font une fois les branches fusionnées sur `main`.
- Les % de victoire dépendent de l'IA : après une amélioration de l'IA fusionnée sur `main`, remesurer les rôles avant de conclure.

Le code, le doc des règles et les cartes utilisent les mêmes noms de rôles (20/11) : Ingénieuse (ex-Crafteur / Ingénieur), Glaneuse (ex-Aventurier), Chapardeuse (ex-Voleur), Radine (ex-Curieux / Radin / Collectionneur), Archimage, Alchimiste, Nécromancien. Les clés de config gardent leurs préfixes historiques (`craft…`, `adv…`, `thief…`, `coll…`/`chest…`). `test-role.js` accepte encore les anciens noms. L'appli (`app/`) utilise les mêmes noms et les mêmes règles des cartes depuis le 20/11 (`RULES_VERSION = 'V2.2'`, détails dans `app/README.md`).

Textes des cartes : `docs/da/<série>/textes.json`. Le plateau de l'appli en reprend le texte dans `app/client/src/plateau/texts.ts`. Ce sont eux qui portent les dernières décisions de Vincent ; le doc des règles et le moteur doivent les suivre.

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
- Mise en place : 4 pièces, 3 Items + 1 sort. Limite de main 7. 5 commandes au tableau. Une commande prise est remplacée tout de suite par une nouvelle, à gauche ; à chaque tour de table, la plus ancienne (à droite) retourne sous la pile des commandes (choix de Vincent, 20/11).
- Marché : les étals sont complétés après le tour de chaque joueur (6 objets, 3 sorts) et renouvelés en fin de tour de table.
- Action : piocher 2 Items + 1 sort, OU acheter (illimité, selon l'or). Personne ne revend sauf la Glaneuse.
- Pose : 1 craft par chaudron et par tour. Avec la carte Chaudron (2e chaudron), on peut faire 2 crafts dans le tour. Un chaudron vidé dans le tour (Eau de lune, nouvelle lune) ne resert pas avant le tour suivant. `reuseCaulRoles` permet de tester un rôle qui peut le réutiliser.
- Validation : prestige de la commande + 2 pièces (4 avec un Légendaire). La commande reste, les ingrédients vont à la défausse.
- Sorts : 1 par tour. Défenses consommables jouées en réaction depuis la main. Distraction = contre. Tout sort qui quitte le jeu va dans la défausse des sorts (face visible), remélangée quand la pile des sorts est vide ; la défausse commune n'a jamais de sorts.
- Génie en bouteille : objet unique (pioche Items), joué immédiatement : Fortune (8 prestige) OU Vœu (1re commande de la pioche des commandes, validée gratuitement). Plus de dé dans le jeu.
- Bourse de composants : gardée en main (compte dans les 7 cartes), défaussée quand on veut pour piocher 4 Items.
- Souffle glacé : retarde d'un tour, sans effet de pleine lune ; ou en réaction, annule une Surchauffe.
- Surchauffe : 1 ingrédient détruit au hasard (2 à la pleine lune), les autres reviennent en main ; la commande reste en attente devant le joueur, qui peut reposer la potion complète à son tour suivant, sinon elle retourne au tableau.
- Victoire : prestige des commandes + bonus de rôle. Égalité : commandes validées, puis or, puis duel de pouces.

## Rôles (règles du 20/11, 7 rôles ensemble, IA v2, 3 000 parties, 2/3/4/5 j)

| Rôle | Pouvoir | Bonus de fin | État |
|---|---|---|---|
| Ingénieuse | Récupération : garde 1 ingrédient (non Légendaire) de chaque commande validée | 1 pt pour 2 commandes | OK — 50/32/24/19 % |
| Glaneuse | Grand panier : pioche 3 Items au lieu de 2 ; Brocante : revend 1 pièce/carte à tout moment | 1 pt par commande Épique ou Légendaire validée | OK — 49/33/24/19 % |
| Chapardeuse | Larcin : chaque tour, prend gratuitement 1 carte chez le commerçant (pas de Légendaire). Ses attaques ne passent plus outre les défenses permanentes (20/11) | Aucun (à revoir : 2e pouvoir ou objectif, Vincent 19/11) | OK — 49/33/25/19 % |
| Radine | Coffre : jusqu'à 3 Items devant elle, intouchables, hors limite de main ; à son tour, range 1 Item OU en reprend 1. Intérêts : +1 pièce par Item au coffre au début du tour | 1 pt pour 2 pièces | **Trop faible** — 37/21/14/10 % (ancien coffre : 23 % à 4 j). L'IA du coffre est simple (range l'Item le moins utile, ne reprend que pour finir une commande) |
| Archimage | 1 sort bonus par tour, lancé tout de suite sinon défaussé | 2 pts par sort différent en main | OK — 51/34/27/21 % |
| Alchimiste | Transmutation 1×/tour (comme la Pierre) ; Feu vif : peut reposer tout de suite dans un chaudron vidé par une validation immédiate (Eau de lune, nouvelle lune) | 1 pt par difficulté différente validée, +2 si les 4 | **Trop fort** — 57/41/31/28 % (la Bourse gardée en main y est pour beaucoup) |
| Nécromancien | Goule : 1 carte **au hasard** de la défausse par tour (pioche si elle est vide ; garder ou revendre, Légendaires autorisés). Joker : dans chaque commande, 1 Occulte peut remplacer 1 ingrédient non Légendaire | +6 pts dès 6 Occultes demandés par ses commandes validées | Fort à 4–5 j (choix de Vincent) — 56/39/30/23 % |

Score moyen 70/67/57/55 (bonus 7,4/7,1/3,2/3,1) : le nouveau tableau et les étals complétés remontent les scores (51/47 à 4/5 j sans eux). Effet de chaque règle des cartes à 4 j, mesuré avant le nouveau tableau (2 000 parties, en remettant l'ancienne règle) : la Bourse gardée en main fait passer l'Alchimiste de 27 à 35 % et le score moyen de 57 à 51 (l'IA n'ouvre la Bourse que si les 4 cartes tiennent dans la main : sans doute trop prudent) ; le nouveau coffre fait passer la Radine de 23 à 16 % ; Génie, Souffle, Surchauffe et Chapardeuse bougent les rôles de 1 à 3 points.

## Méthode

- Tester une variante : 2 000 à 3 000 parties par nombre de joueurs (2, 3, 4, 5), seeds fixes, comparer le % de victoire du rôle à la part équitable (marge ±3 points environ).
- Après un changement validé : mettre à jour `engine.js` (défauts), `ui.html` (valeurs par défaut des champs), rebuild, puis les règles et la liste des cartes.
- Vincent écrit en français ; réponses en français.
