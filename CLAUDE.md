# Potion — contexte du projet

Jeu de société de 2 à 5 joueurs conçu par Vincent et Lisa (nom provisoire : « Potion »). Les joueurs réunissent des ingrédients pour réaliser des commandes publiques, se sabotent avec des sorts, et reçoivent un rôle secret à la pleine lune.

## Les règles : un seul fichier, `regles/regles.md`

**`regles/regles.md` est la seule référence des règles.** Ce fichier (CLAUDE.md) ne les résume pas : les lire là-bas.

- **Changer une règle** : écrire d'abord dans `regles/regles.md`, nulle part ailleurs. Les chiffres (pioches, prix, valeurs, sorts, 35 commandes, réglages des rôles) sont dans ses tableaux marqués `<!-- donnees: … -->` ; changer la ligne `<!-- version: … -->` quand la version change.
- **`regles/donnees.json`** est généré depuis regles.md par `node outils/regles.js` : ne jamais le modifier à la main (le hook le refuse). Le moteur du jeu (`app/rules/src/data.ts`) lit ce fichier : aucun chiffre de règle n'est recopié dans le code.
- **`regles/cartes.json`** : textes de toutes les cartes (FR/EN), lus par les scripts d'images et par l'appli (`app/client/src/plateau/texts.ts`). Ils suivent regles.md. Après une modification, `node outils/cartes.js` réexporte les cartes modifiées (images dans `docs/da/<série>/rendu/`, ignorées par git).
- **Vérification** : `node outils/regles.js --verifier` contrôle que tout concorde (donnees.json à jour, prestige des commandes, Matériel, noms et chiffres des cartes, appli branchée sur regles/, entrée de la version dans `regles/CHANGELOG.md`). Elle tourne :
  - après chaque modification par Claude (hook dans `.claude/settings.json`) : régénère donnees.json, vérifie, réexporte les cartes touchées, puis demande à Claude de comparer **le sens** des cartes avec regles.md (skill `verif-cartes`). Pendant une version en cours, les cartes attendent (voir « Versions des règles ») ;
  - avant chaque commit (`outils/hooks/pre-commit`, activé par `git config core.hooksPath outils/hooks`).
- Le comportement codé (ordre du tour, effets des sorts…) est écrit dans le moteur (`app/rules`). S'il fait autrement que regles.md, c'est le moteur qui a tort : le corriger, ou demander à Vincent de trancher puis changer regles.md d'abord.
- Ailleurs, seulement des liens vers regles.md : le doc en ligne en est une copie republiée (jamais modifiée à la main) ; `app/README.md` ne décrit que les choix d'interprétation de l'appli.

## Versions des règles

Les règles avancent par versions (V2.5 actuelle depuis le 28/11, puis V2.6… ; V3 pour un gros changement), qui portent aussi l'équilibrage. **Une session par version** : worktree sur la branche `regles/vX.Y`. Quand Vincent la juge terminée, on l'enregistre dans `regles/CHANGELOG.md` (changements pour les joueurs, équilibre mesuré, empreinte), on fusionne sur `main` et on pose le tag `regles-vX.Y`. Marche à suivre : skill `version-regles`.

- La ligne `<!-- version: … -->` de regles.md change à l'ouverture de la version ; le changelog a alors une entrée « en cours » (la vérification l'exige).
- Chaque règle validée pendant la session s'ajoute aussitôt à cette entrée.
- **Cartes en dernier** : pendant une version en cours, on ne touche ni au texte des cartes (`regles/cartes.json`) ni aux images. Elles se mettent à jour une seule fois, à l'enregistrement de la version, avec le changelog (Vincent, 21/11 : une règle peut changer plusieurs fois pendant la réflexion). La vérification signale alors les écarts de cartes sans bloquer, et le hook ne réexporte rien.
- Comparer deux versions : `git diff regles-v2.2 regles-v2.3 -- regles/regles.md`.

## Un seul moteur : `app/rules`

Depuis le 20/11, le moteur de l'appli (`app/rules` + son IA v2) sert à la fois à jouer et à simuler. L'ancien simulateur (`engine.js`, `ui.html`, IA v1, `variantes/`, `test-role.js`) est supprimé ; il reste dans l'historique git.

- Simuler : la page Statistiques de l'appli (`cd app && npm run dev`), ou depuis Node :
  - `node outils/roles.js [parties] [tables] [variante JSON]` : % de victoire de chaque rôle et score moyen. Une variante = des réglages de `Config` (`app/rules/src/types.ts`) modifiés, par ex. `node outils/roles.js 2000 4 '{"roles":{"radineIncome":2}}'` ;
  - `node outils/empreinte.js` : empreinte des résultats (seeds fixes). Doit rester identique après un changement censé ne rien modifier au jeu (refactor, mise en forme, renommage). Actuelle (règles V2.5) : `0dc1fb8a…`.
- Ces outils compilent le moteur à la volée (`outils/app-moteur.js`, esbuild de l'appli : lancer d'abord `cd app && npm install`).

## En ligne

- **Jeu en ligne** : https://potion-kka.pages.dev (Cloudflare Pages, projet `potion`) ; serveur https://potion-serveur.foyer-vl.workers.dev (Worker `potion-serveur`, compte Cloudflare de Vincent, à côté du worker « budget-couple »). Mettre en ligne, depuis `app/` : `npm run deploy -w server` (serveur), `npm run deploy -w client` (site ; l'adresse du serveur est dans `app/client/.env.production`). Claude peut lancer ces deux commandes (autorisées dans `.claude/settings.json`, 01/12), par exemple en Remote Control sur le Mac de Vincent (Node 22, `wrangler login` fait) ; sinon, depuis le terminal de Vincent.

- **Règles** (doc Claude, copie de `regles/regles.md`) : https://claude.ai/artifact/GMeaEbXixYrfDHfCSyLvg9 — à republier depuis regles.md après chaque changement de règle, jamais modifié à la main.
- **Liste des cartes** (sheet Claude) : https://claude.ai/artifact/T2Dvnu9UvU8vsPRndrrssJ — à régénérer depuis `regles/donnees.json` et `regles/cartes.json`.
- Ancien simulateur en ligne (https://claude.ai/artifact/Gm2gXMBAgyG4dRmr41ZbUb) : abandonné le 20/11 avec `engine.js`, ne plus le republier.

## Où on en est (28/11)

À mettre à jour à chaque fusion sur `main` ou à chaque changement de chantier. En cas de doute, `git log` et `git worktree list` font foi.

- **Source unique des règles et un seul moteur (20/11)** : `regles/` (regles.md, donnees.json, cartes.json), vérification et hooks ; le moteur de l'appli remplace le simulateur.
- **Règles V2.3 (24/11, tag `regles-v2.3`)** : équilibrage des 7 rôles (bonus de fin du Voleur, bonus relevés, nouveaux pouvoirs : Grimoire, Coffre fort de 4 + Marchandage, Grand panier à 4 Items, goule au choix parmi 2, transmutation en Légendaire, Récupération au hasard). Appli, regles.md et cartes Rôle disent la même chose ; tous les rôles à ±3 points de la part équitable à 3–5 j (tableau « Rôles » ci-dessous). Détail : `regles/CHANGELOG.md`.
- **Règles V2.3.1 (24/11, tag `regles-v2.3.1`)** : la commande prise n'est remplacée qu'à la fin du tour du joueur. Appli : Ticket promo utilisable à tout moment de son tour, commande en attente annulable (« Annuler la commande »).
- **Règles V2.3.2 (24/11, tag `regles-v2.3.2`)** : l'Eau de lune valide la potion à la fin du tour (l'Alchimiste, avec Feu vif, tout de suite) ; cartes Eau de lune et Alchimiste refaites.
- **Règles V2.4 (26/11, tag `regles-v2.4`)** : plus aucun effet de pleine lune sur les cartes (la pleine lune sert seulement à tirer son rôle) ; Corneille à 3 yeux (Invisibilité seulement), Flamme éternelle et le nouveau Mimic (contre le Gobelin) deviennent des Objets, posés librement pendant son tour ou en coup fourré quand l'attaque vise, et Distraction ne les contre pas ; Pierre philosophale à usage unique, Légendaire compris, 5 pièces. Moteur, IA, appli, cartes (Mimic illustré, fond dans `docs/da/objets/fonds/`) et images à jour. L'IA pose toujours sa protection aussitôt (pas de bluff, choix de Vincent).
- **Règles V2.5 (28/11, tag `regles-v2.5`)** : à la nouvelle lune, le chaudron resert dès que la potion est validée, on enchaîne les commandes (y compris après une potion surchauffée reposée) ; Alchimiste : transmutation une fois par commande, Feu vif relance après chaque Eau de lune, +6 pour les 4 difficultés. Carte Alchimiste refaite. Écarts d'équilibre gardés en attendant des parties avec de vrais joueurs (choix de Vincent, tableau « Rôles » ci-dessous).
- **Retours de partie (28/11, fusionnés)** : après « Vider le chaudron » ou « Annuler la commande », on peut relancer une commande dans le même tour (sauf potion posée ce tour-ci) ; au contre, la carte Distraction est montrée en entier avec « X se défend. Votre Distraction peut l'annuler » ; nom des joueurs sous les avatars des duels.
- **Application web** (`app/`) : moteur V2.5, IA v2, plateau design (carrefour en début de tour, marché qui se retourne quand on pioche), accueil, statistiques, musique d'ambiance (`Musique.tsx`).
- **Jeu en ligne (25/11, fusionné)** : serveur `app/server` (Worker Cloudflare + une Durable Object `Partie` par salon, WebSocket ; logique pure dans `salon.ts`, messages dans `protocol.ts`, tests `test/salon.test.ts`) qui fait autorité : siège tiré du jeton de connexion, chaque joueur ne reçoit que `viewFor`, journal complet rejouable. Règles du salon (Vincent, 25/11) : le gérant ajoute des IA et lance ; salon plein, un humain qui arrive prend la place d'une IA (28/11) ; pas de minuteur sauf 10 s pour une réaction, comptées par le serveur depuis l'ouverture de la fenêtre sur l'écran du joueur (message `reaction`, au plus tard 15 s après l'attaque ; tout de suite si le joueur est déconnecté), temps restant envoyé à tous et affiché (« Se défendre (7s) », « X peut se défendre… (7s) ») (30/11) ; expulsion à plus de 80 % des autres humains, jamais l'hôte (28/11) ; si l'hôte quitte le salon d'attente, le premier humain restant devient hôte (28/11) ; lien périmé (30/11) : partie terminée, plus de nouveaux venus (les joueurs présents peuvent revenir au salon et inviter d'autres amis), salon fermé pour de bon sans humain connecté depuis 10 min ou sans activité depuis 12 h (`EMPTY_MS`, `IDLE_MS`, message `ferme`) ; après une déconnexion, l'IA joue à sa place au bout de 1 min et le joueur peut revenir reprendre la main pendant 10 min, puis IA définitive (27/11) ; chat libre effacé en fin de partie ; la partie garde sa version des règles ; pseudo + portrait, sans compte. Client (`app/client/src/online/`) : entrée `#/en-ligne`, page « Rejoindre la partie », salon d'attente (maquettes Claude Design), partie sur le même `Plateau` (piloté par une vue `V` ; contrôles locaux dans `solo`), retour au salon en fin de partie. Portraits (28/11) : le plateau montre le portrait choisi au salon (`portraits` du `Plateau`, lu par `avatarSrc` partout : duels, animations) ; une place tenue par une IA montre le sorcier robotique, un fond de couleur par siège (`ROBOTS`, `portraitDuSiege` dans `plateau/texts.ts` ; aussi en partie locale, sauf le tutoriel : `robotsIA={false}`) ; images faites par `outils/avatars-robot.py` depuis `docs/da/avatars/robot-source.webp`. Local : `cd app/server && npm run dev` (port 8787) + client (`VITE_SERVEUR`, défaut `http://127.0.0.1:8787`). Étape suivante : déployer (compte Cloudflare de Vincent, `wrangler login` puis `npm run deploy -w server` ; client sur Pages, adresses gratuites `*.workers.dev` / `*.pages.dev`). Reste : fenêtre factice pendant les réactions (on voit encore qui a une défense), état « Prêt », EN.
- **Discussion en jeu (28/11, fusionnée)** : `online/Fil.tsx`, boutons « Joueurs (n) » (humains seulement, avec l'expulsion) et « Discussion » (messages collés en bas, pastille des non-lus) en bas à droite ; pseudos en gras à la couleur de la place (`SEAT_COLOR`), aussi dans le journal (`NomsEnCouleur`). Bouton son de la barre du plateau (`BoutonSon` dans `Musique.tsx`) : pause au clic, volume vertical au survol ; le lecteur du bas se cache tant qu'un plateau est affiché.
- **Archives des parties en ligne (27/11, fusionné)** : chaque partie en ligne terminée est écrite dans une base D1 (`ARCHIVES`, `app/server/schema.sql`) : début, fin, durée, version, sièges humain/IA (au lancement et à la fin), journal complet. Lecture réservée : `GET /api/parties` avec `Authorization: Bearer <CLE_ADMIN>`. `node outils/parties-en-ligne.js` (clé dans `outils/.cle-admin`, ignoré par git, ou `POTION_CLE_ADMIN`) télécharge dans `parties-en-ligne/` (ignoré), rejoue chaque journal et écrit le tableau de bord `parties-en-ligne/tableau.html` (modèle `outils/tableau-parties.html` : parties par jour, durées, rôles, le jeu en chiffres — points, or, cartes, sorts, attaques —, humains et IA, dernières parties). Aucun pseudo dans le tableau ni dans le résumé (Vincent, 27/11) ; l'archive les garde. Base `potion-archives` créée (27/11, `database_id` dans `app/server/wrangler.toml`), secret `CLE_ADMIN` posé (Vincent, 30/11). À vérifier : la table (`npx wrangler d1 execute potion-archives --remote --file=schema.sql` depuis `app/server`, sans risque si elle existe déjà).
- **Annonce Discord (28/11, fusionnée)** : case « Annoncer la partie sur Discord » sous « Créer une partie » (cochée par défaut, retenue dans `potion.annonceDiscord`) ; le serveur poste le lien du salon par un webhook (secret `DISCORD_WEBHOOK`, posé par Vincent le 28/11), puis modifie le message quand la partie commence, se termine ou revient au salon (`app/server/src/discord.ts`, lien `SITE/#/salon/<id>`, `SITE` dans `wrangler.toml`). Sans mention possible ; un échec n'empêche pas de jouer. En local : `app/server/.dev.vars` (ignoré).
- **Chaudron et retouches du plateau (25/11, fusionnés)** : mon chaudron illustré (`Chaudron.tsx`, `chaudron.css` ; images `app/client/public/img/chaudron/`, découpées par `outils/decouper-chaudron.py` depuis `docs/da/plateau/chaudron/`) : ingrédients debout dedans, recette et bonus (Pierre, Eau de lune) épinglés devant ; animation du lancement d'une commande (fondu du tableau, recette épinglée, ingrédients qui sautent de la main, feu) et envol du contenu à la validation. Boutons d'action sur la banderole des cartes (`img/ruban.webp`), carrefour à deux boutons toujours visibles, barre du haut « Tour de X » + phase au-dessus des lunes. Un Chaudron ou un Génie de la donne de départ reste en main pour les humains (`keepStartBonus`, action `useBonus` ; UX de l'appli, pas une règle, empreinte inchangée).
- **Animations d'attaque (25/11, fusionnées)** : flèche de visée, une animation par attaque d'après les storyboards de Vincent (Surchauffe, Souffle glacé : `AttaqueChaudron.tsx` ; Invisibilité : `AttaqueVol.tsx` ; Gobelin : `AttaqueGobelin.tsx`), défense de la cible et contre par Distraction (10 s chacun), éléments communs dans `DuelCommun.tsx`. Page de démonstration : `#anim` (`#anim/souffle`, `#anim/vol`, `#anim/gobelin`), avec un curseur pour figer un instant. Images : `docs/da/animations/`, découpées par `outils/decouper-attaques-chaudron.py`. La protection permanente (Flamme éternelle, Corneille) se pose comme une défense, contrable par Distraction (scénarios « protection permanente » de `#anim`). Reste sur l'ancien Duel : le renvoi de la pleine lune. Génie en bouteille : animation et choix dans `AnimGenie.tsx` (`#anim/genie`). Assistant stagiaire : `AnimStagiaire.tsx` (`#anim/stagiaire`), faces visibles du lanceur seulement. Gobelin paré par le Mimic (28/11) : pas de bouclier, la bourse se change en Mimic qui mord la main (`img/duel/mimic.webp`, source `docs/da/animations/gobelin/mimic-source.webp`) ; un coup fourré montre la protection posée, pas la défense consommable.
- **Une animation à la fois (28/11, fusionnée)** : attaque, Génie et Stagiaire passent par une file commune (`plateau/sequence.ts`) : la plus ancienne du journal joue, les autres attendent sans être montées (plus de superposition, plus de Génie rejoué depuis le début). En ligne, le plateau envoie `{ t: 'anim', on }` au serveur, qui fait attendre ses IA pendant les animations des humains connectés (`ANIM_MAX_MS` = 15 s au plus). Déployer le serveur avant le site (un ancien serveur répond « Message inconnu »).
- **Page de règles visuelle (26/11, fusionnée)** : `#/regles` (`app/client/src/regles/`), 8 écrans illustrés à feuilleter (flèches, ←/→, lunes en guise de points) : but, matériel, tour, commandes, marché, sorts, lune, fin. Tous les chiffres viennent du moteur (`regles/donnees.ts`), les cartes du composant `Carte`. Lunes 1 à 3 corrigées (`public/img/lune/`). Liens « Règles » sur la page d'entrée, « Jouer seul », l'entrée en ligne, et dans le salon et « Rejoindre la partie » (nouvel onglet, pour ne pas quitter le salon).
- **Tutoriel (26/11, fusionné)** : `#/tutoriel` (`app/client/src/tutoriel/`), fausse partie guidée sur le vrai plateau, 4 joueurs (le joueur « Novice » contre Morgane, Balthazar, Ysolde). `preparation.ts` crée une vraie partie puis range les cartes par échange avec les pioches (mains, marché, dessus des pioches, tableau composé pour qu'une seule commande soit faisable à chaque brassage), adversaires à coups imposés, saut jusqu'à la pleine lune (rôle Voleur : seul l'état du hasard est choisi) ; moteur inchangé. `etapes.tsx` : le script (bulle, éléments montrés, clics permis, action attendue ; chiffres lus dans la config, textes des sorts et rôles dans cartes.json). `Tutoriel.tsx` : voile SVG percé à la forme exacte des éléments montrés (cartes inclinées, rubans des boutons), lueur par filtre SVG, filtre des clics et des survols ; pause de l'animation du Gobelin pour expliquer la défense. Fin : finir la partie contre l'IA v2 ou retour à l'accueil. Au passage (jeu normal) : fond sombre et flou à la révélation du rôle, survol léger de la carte du rôle.
- **Annonce de la nouvelle lune (27/11, fusionnée)** : `NouvelleLune.tsx` (+ `nouvelle-lune.css`), plein écran au passage en phase 8, une fois par partie : brume qui dérive, lune noire, sablier qui part en fumée, « Sa magie efface tout temps de décoction », marché fermé ; « Ne plus montrer » retenu dans le navigateur (`potion.cacherNouvelleLune`). Démo `#anim/nouvelle-lune`. La révélation du rôle et cette annonce attendent la fin des animations (attaque, Génie, Stagiaire, chaudron) puis 400 ms de calme, IA en attente. Boutons d'action et plaque du nom des joueurs : ruban marron clair (`img/ruban.webp`), `img/bouton.webp` supprimé.
- **Téléphone (27/11, fusionné)** : sur écran tactile (`pointer: coarse`), `Mobile.tsx` + `mobile.css` : portrait interdit (voile « Tournez votre téléphone »), plein écran et paysage verrouillé au premier toucher (Android ; iPhone : « Sur l'écran d'accueil », `public/manifest.webmanifest`), zoom de la page bloqué, appui long sur une carte = aperçu en grand (`Carte.tsx`), agrandissements au survol retirés. Musique : état partagé `useMusique` (`Musique.tsx`), bouton son à droite de la barre du plateau, pas de lecteur en bas au doigt. Reste : textes très petits sur téléphone (scène 1440 × 900 réduite à ~40 %), une mise en page propre au téléphone serait un autre chantier.
- **Direction artistique** (nouvelle branche `da/<sujet>` pour la suite) : règles de la série, prompts, cartes Rôle, avatars, Ingrédients, Objets, Commandes, dos des cartes, prix d'achat sur les Ingrédients, Objets et Sorts (pièces d'or dans `docs/da/pieces/`, lues par `outils/assembler-cartes.py`, chiffres pris dans `regles/donnees.json`), or gagné sur les 35 Commandes (pièce accrochée au sceau de prestige, 26/11, `outils/cartes-commandes.py`), en cours sur le plateau. Fichiers dans `docs/da/`.
- **À faire** :
  - cartes encore incomplètes : noms des 35 Commandes provisoires (« Commande N », à changer dans regles.md) et fond provisoire ;
  - V2.3 pas encore essayée dans l'appli elle-même (Grimoire, Coffre fort, goule à 2 cartes, transmutation en Légendaire, Grand panier) ;
  - équilibre V2.5 à revoir après des parties avec de vrais joueurs : Ingénieuse, Glaneuse, Nécromancien hauts (+5/+6) ; Archimage bas (−8 à 2 j, −5 à 3 j), Voleur un peu bas à 3 j.

## Fichiers

- `regles/` : règles (voir plus haut). `outils/regles.js` (génération et vérification), `outils/cartes.js` (réexport des cartes).
- `app/` : application web (TypeScript). `app/rules` = moteur de règles (état pur + actions + journal rejouable), aussi utilisé pour les simulations ; `app/client` = plateau design sur un écran, accueil et statistiques (React + Vite). `cd app && npm install && npm test` / `npm run dev`. Choix d'interprétation de l'appli : `app/README.md`.
- IA : `app/rules/src/ai/v2.ts` (portage de l'IA v2 de l'ancien simulateur ; profils `AI_PROFILES`, tous au même niveau, seuls les styles diffèrent). Historique des diagnostics de l'IA : `docs/diagnostic-ia.md`.
- `outils/roles.js`, `outils/empreinte.js`, `outils/app-moteur.js` : mesures (voir « Un seul moteur »). `outils/parties-en-ligne.js` : parties en ligne archivées et leur tableau de bord.
- Aperçu des liens partagés : balises og/twitter dans `app/client/index.html`, image `app/client/public/og.jpg` faite par `python outils/image-partage.py`.
- Cartes (images) : `outils/maquette-roles.py`, `outils/assembler-cartes.py`, `outils/cartes-commandes.py`, lancés par `node outils/cartes.js`. Impression : `outils/impression.py`. Fonds et éléments graphiques dans `docs/da/`.

## Travail en parallèle (une session par chantier)

- Chaque session travaille dans son propre worktree git (branche `regles/vX.Y` pour une version des règles, `ia/<sujet>`, `da/<sujet>`), jamais directement sur `main`.
- Une session de version teste ses variantes d'équilibrage avec `node outils/roles.js … '<variante JSON>'`. Une variante qui n'existe pas encore en réglage s'ajoute comme option de `Config` dans `app/rules` (valeur par défaut = la règle actuelle, empreinte inchangée). Une variante validée par Vincent devient une règle : elle s'écrit dans `regles/regles.md` (tableaux et texte), puis dans le code et la carte.
- Ne pas toucher au code d'IA commun (évaluation, achats, sorts, brassage) dans une session de version : c'est le chantier IA. Si un défaut d'IA fausse les mesures du rôle, le noter dans le rapport plutôt que le corriger.
- La mise à jour des artefacts en ligne se fait une fois les branches fusionnées sur `main`.
- Les % de victoire dépendent de l'IA : après une amélioration de l'IA fusionnée sur `main`, remesurer les rôles avant de conclure.

Les noms de rôles sont ceux de regles.md partout (Ingénieuse, Glaneuse, Voleur, Radine, Archimage, Alchimiste, Nécromancien).

La pioche des ingrédients et des objets s'appelle partout **Ingrédients** (« pioche Ingrédients », « 2 cartes Ingrédients », « 4 Ingrédients au coffre ») ; plus jamais « Items » dans un texte que lisent les joueurs (Vincent, 28/11). Les identifiants du code (`startItems`, `drawItem`…) restent tels quels.

## Contraintes de design (à respecter)

- Chiffres ronds uniquement, pas de demi-points.
- Rien à compter pendant la partie (pas de bonus « par action réalisée »).
- Matériel minimal : pas de chaudron physique, ingrédients face cachée sous la commande.
- Pas de mécanique de rattrapage, pas de règle qui dépend du nombre de joueurs (sauf 2 rôles par joueur à 2 et 3 joueurs).
- Chaque rôle : un pouvoir qui change la façon de jouer + un objectif de fin qui peut renverser la partie. On doit pouvoir ignorer son rôle et jouer normalement.
- Éviter les bonus qui poussent à garder des cartes au lieu de fabriquer (fin de partie monotone).
- Cible d'équilibre : chaque rôle proche de la part équitable (50 / 33 / 25 / 20 % de victoires à 2 / 3 / 4 / 5 joueurs). Plus de cible de score moyen ni de points de bonus (Vincent, 21/11).

## Rôles : équilibre mesuré (règles V2.5, 7 rôles ensemble, moteur de l'appli + IA v2, 3 000 parties, 2/3/4/5 j)

Pouvoirs et bonus : voir `regles/regles.md`, section « Les rôles secrets ». Mesure : `node outils/roles.js 3000`. Historique des mesures : `regles/CHANGELOG.md`.

| Rôle | % de victoire 2/3/4/5 j | État |
|---|---|---|
| Ingénieuse | 51/39/27/21 % | Haut à 3 j (+6) |
| Glaneuse | 49/33/30/23 % | Haut à 4 j (+5) |
| Voleur | 49/28/22/19 % | Un peu bas à 3 j (−5) |
| Radine | 53/34/23/20 % | OK. L'IA du coffre est simple (range l'Item le moins utile, ne reprend que pour finir une commande) |
| Archimage | 42/28/22/16 % | Bas à 2 et 3 j (−8, −5) |
| Alchimiste | 51/34/23/18 % | OK |
| Nécromancien | 55/38/29/23 % | Haut (+5 à 2 et 3 j) |

Score moyen 97/94/72/67 (bonus 24,1/23,4/10,7/10,3). Vincent (28/11) : on garde ces écarts et on rééquilibrera après des parties avec de vrais joueurs.

## Méthode

- Tester une variante : 2 000 à 3 000 parties par nombre de joueurs (2, 3, 4, 5), seeds fixes, comparer le % de victoire du rôle à la part équitable (marge ±3 points environ).
- Après un changement validé : `regles/regles.md` d'abord, une ligne dans l'entrée « en cours » de `regles/CHANGELOG.md` (le hook régénère les chiffres et vérifie), puis le code du moteur (`app/rules`) si le comportement change. Les cartes (`regles/cartes.json`, images), le doc en ligne et la liste des cartes suivent à l'enregistrement de la version.
- Vincent écrit en français ; réponses en français.
