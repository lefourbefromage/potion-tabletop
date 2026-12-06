# Potion — Historique des versions des règles

Une version = une session de travail (règles et équilibrage), enregistrée ici quand Vincent la juge terminée. La plus récente en haut. Méthode : skill `version-regles` (`.claude/skills/version-regles/SKILL.md`).

Pour chaque version : ce qui change pour les joueurs, l'équilibre mesuré (`node outils/roles.js 3000`, moteur de l'appli + IA v2), l'empreinte du moteur (`node outils/empreinte.js`) et le tag git `regles-vX.Y` posé sur `main`.

<!-- Le titre de la version de regles.md (ligne « version: ») doit exister ici : « ## V2.3 — 2026-11-25 » ou « ## V2.3 — 2026-11-24 ». node outils/regles.js --verifier le contrôle. -->

## V2.6 — en cours

**Objectif** : simplifier la gestion des cartes (retour de test à deux joueurs : trop de cartes à suivre).

**Changements par rapport à la V2.5**

- Commandes : toujours 5 au tableau, sans glissement (la plus ancienne ne sort plus à la fin du tour de table). Une place vide, après une commande prise, se remplit au début du tour suivant (de n'importe quel joueur).
- Commerçant : joueurs + 1 cartes Ingrédients, 5 au plus (avant : 6). Le magicien garde 3 sorts.
- Étals complétés au début de chaque tour ; les invendus restent en place (plus de renouvellement à chaque fin de tour de table).
- Marché fermé pendant le tour 4 ; au tour 5, tous les étals sont remplacés.

## V2.5 — 2026-11-28

**Objectif** : pendant la nouvelle lune, enchaîner les commandes (retour de partie du 27/11 : surchauffé au tour 7, on ne pouvait plus rien poser après avoir reposé sa potion au tour 8).

**Changements par rapport à la V2.4**

- Nouvelle lune : le chaudron resert dès que sa potion est validée ; on pose autant de commandes d'affilée qu'on peut, y compris après avoir reposé une potion surchauffée. Seul le tableau des commandes limite.
- Alchimiste, bonus de fin : +6 points s'il a validé les 4 difficultés (avant : +2).
- Alchimiste, Transmutation : une fois par commande (avant : une fois par tour).
- Alchimiste, Feu vif : son Eau de lune valide la commande tout de suite et il peut relancer une autre commande dans le même tour, après chaque Eau de lune (avant : une seule relance par tour ; la nouvelle lune n'y figure plus : le chaudron y resert pour tout le monde).

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20 ; entre parenthèses, la V2.4)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 51 (44) | 39 (30) | 27 (21) | 21 (18) | Haut à 3 j (+6) |
| Glaneuse | 49 (46) | 33 (31) | 30 (26) | 23 (21) | Haut à 4 j (+5) |
| Voleur | 49 (53) | 28 (33) | 22 (27) | 19 (23) | Un peu bas à 3 j (−5) |
| Radine | 53 (54) | 34 (34) | 23 (23) | 20 (20) | OK |
| Archimage | 42 (47) | 28 (32) | 22 (26) | 16 (19) | Bas à 2 et 3 j (−8, −5) |
| Alchimiste | 51 (54) | 34 (35) | 23 (25) | 18 (18) | OK |
| Nécromancien | 55 (52) | 38 (37) | 29 (27) | 23 (20) | Haut (+5 à 2 et 3 j) |

L'enchaînement à la nouvelle lune ajoute environ une demi-commande par joueur au dernier tour (validations à la nouvelle lune, 400 parties : 4,0 → 5,5 à 2 j, 5,5 → 7,5 à 3 j, 6,2 → 8,4 à 4 j, 7,2 → 9,0 à 5 j). Il profite surtout à l'Ingénieuse (elle reprend un ingrédient à chaque validation) et au Nécromancien ; l'Archimage, dont le bonus ne vient pas des commandes, recule. L'Alchimiste, qui perdait l'exclusivité du chaudron qui resert à la nouvelle lune (46/27/18/13 avec la seule règle de nouvelle lune), revient dans la marge avec la transmutation par commande et +6 pour les 4 difficultés. Score moyen 97/94/72/67 (V2.4 : 90/86/67/64), dont bonus 24,1/23,4/10,7/10,3. **Choix de Vincent (28/11)** : on garde ces écarts et on rééquilibrera après des parties avec de vrais joueurs.

**Empreinte** (`node outils/empreinte.js`) : `0dc1fb8a3aa3579337617c750dad8a8911298aa4`.

## V2.4 — 2026-11-26

**Objectif** : la pleine lune ne sert plus qu'à tirer son rôle ; les protections permanentes deviennent des Objets, une par attaque volante.

**Changements par rapport à la V2.3.2**
- Pleine lune : plus aucun effet de pleine lune sur les cartes (sorts, Eau de lune, Pierre philosophale). La pleine lune sert seulement à tirer son rôle.
- Corneille à 3 yeux et Flamme éternelle quittent la pioche Sorts pour la pioche Items (objets, achetés chez le commerçant). Pioche Sorts : 33 cartes ; pioche Items : 97 cartes (16 objets).
- Nouvel objet : Mimic, protection permanente contre le Gobelin.
- Corneille à 3 yeux : ne protège plus que de l'Invisibilité.
- Protections permanentes (Corneille, Flamme, Mimic) : se posent devant soi à tout moment de son tour, sans compter comme le sort du tour ; posés, ils ne comptent plus dans la main et ne peuvent plus être volés.
- Pierre philosophale : à usage unique, Légendaire compris (avant : une fois par tour, toute la partie, jamais de Légendaire) ; elle coûte 5 pièces (avant : 7), toujours gardée en main.
- Prix des protections : Corneille à 3 yeux 5 pièces (avant : 6), Flamme éternelle 6 (avant : 5), Mimic 4.
- Coup fourré : une protection gardée en main peut se poser au moment où l'attaque correspondante vous vise, même hors de votre tour ; l'attaque est annulée et la protection reste posée.
- Distraction : ne contre plus les protections permanentes (posées ou en coup fourré), seulement les défenses consommables.
- Cartes : textes sans pleine lune (11 sorts, Eau de lune), Pierre philosophale (usage unique), Distraction, Corneille et Flamme refaites en Objets (le coup fourré est écrit sur la carte), nouvelle carte Mimic illustrée.

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20 ; entre parenthèses, la V2.3.2)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 44 (43) | 30 (31) | 21 (22) | 18 (18) | OK, un peu bas à 2 j |
| Glaneuse | 46 (45) | 31 (30) | 26 (25) | 21 (18) | OK |
| Voleur | 53 (53) | 33 (35) | 27 (27) | 23 (23) | OK, en haut de la marge à 5 j |
| Radine | 54 (54) | 34 (36) | 23 (25) | 20 (19) | OK |
| Archimage | 47 (46) | 32 (32) | 26 (25) | 19 (21) | OK |
| Alchimiste | 54 (55) | 35 (36) | 25 (25) | 18 (20) | OK |
| Nécromancien | 52 (53) | 37 (34) | 27 (26) | 20 (20) | Un peu haut à 3 j (+4) |

L'équilibre bouge peu (3 points au plus) : la Glaneuse remonte à 5 j, le Nécromancien monte à 3 j, juste au-dessus de la marge. Score moyen 90/86/67/64 (V2.3.2 : 93/89/69/65), dont bonus 22,3/21,7/10,0/9,9 : sans effets de pleine lune, les parties rapportent un peu moins. Mesures des objets (porteur, excès de victoires) : Pierre à usage unique +1 point environ, Flamme +5, Corneille et Mimic −1 à −2. L'IA pose toujours sa protection aussitôt (pas de bluff).

**Empreinte** (`node outils/empreinte.js`) : `80f40a6f8648899b739833899fcb66997bac1f52`.

## V2.3.2 — 2026-11-24

**Objectif** : rendre l'Eau de lune compréhensible (le chaudron vidé ne resservait qu'au tour suivant, sans que la carte le dise).

**Changements par rapport à la V2.3.1**
- Eau de lune : la potion posée avec elle est validée à la fin de votre tour (avant : tout de suite), sans décoction ; personne ne peut l'attaquer d'ici là. Le chaudron est libre au tour suivant.
- Alchimiste, Feu vif : son Eau de lune valide la potion tout de suite, et le chaudron resert aussitôt (comme avant pour tous).
- Cartes : Eau de lune (« valide une potion à la fin de votre tour, sans décoction », avant : « dès que sa décoction est lancée ») et Alchimiste (Feu vif).

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20 ; entre parenthèses, la V2.3.1)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 43 (43) | 31 (32) | 22 (23) | 18 (19) | OK, un peu bas à 2 j |
| Glaneuse | 45 (45) | 30 (30) | 25 (25) | 18 (18) | OK, un peu bas à 2 j |
| Voleur | 53 (53) | 35 (36) | 27 (28) | 23 (23) | OK, en haut de la marge à 5 j |
| Radine | 54 (55) | 36 (35) | 25 (24) | 19 (19) | OK |
| Archimage | 46 (46) | 32 (32) | 25 (25) | 21 (21) | OK |
| Alchimiste | 55 (55) | 36 (36) | 25 (25) | 20 (20) | OK |
| Nécromancien | 53 (53) | 34 (34) | 26 (26) | 20 (20) | OK |

L'équilibre ne bouge pas (1 point au plus) : l'IA joue peu l'Eau de lune, et presque toujours sur une grosse commande. Score moyen et bonus inchangés : 93/89/69/65, bonus 23,1/22,5/10,4/10,1.

**Empreinte** (`node outils/empreinte.js`) : `1509768cbb104fa657cda5bc538501d0ab8759b1`.

## V2.3.1 — 2026-11-24

**Objectif** : la place d'une commande prise reste vide jusqu'à la fin du tour du joueur.

**Changements par rapport à la V2.3**
- Commandes : la commande prise n'est plus remplacée aussitôt ; sa place reste vide jusqu'à la fin de votre tour, puis une nouvelle arrive à gauche du tableau (on ne peut donc plus prendre la nouvelle commande dans le même tour).

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20 ; entre parenthèses, la V2.3)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 43 (43) | 32 (33) | 23 (22) | 19 (18) | OK, un peu bas à 2 j |
| Glaneuse | 45 (44) | 30 (30) | 25 (24) | 18 (19) | OK, un peu bas à 2 j |
| Voleur | 53 (53) | 36 (34) | 28 (27) | 23 (23) | OK, en haut de la marge à 3–5 j |
| Radine | 55 (55) | 35 (34) | 24 (24) | 19 (19) | OK |
| Archimage | 46 (46) | 32 (33) | 25 (24) | 21 (20) | OK |
| Alchimiste | 55 (55) | 36 (35) | 25 (27) | 20 (21) | OK |
| Nécromancien | 53 (53) | 34 (35) | 26 (26) | 20 (19) | OK |

L'équilibre bouge à peine (1 à 2 points) : à 3, 4 et 5 joueurs, tous les rôles restent à 3 points au plus de la part équitable. Score moyen 93/89/69/65 (V2.3 : 93/89/70/65), dont bonus 23,1/22,5/10,4/10,1.

**Empreinte** (`node outils/empreinte.js`) : `6a41143db3171a50666d190e2cd7acd30c24899f`.

## V2.3 — 2026-11-24

**Objectif** : équilibrer les rôles et affiner le gameplay.

**Changements par rapport à la V2.2**
- Voleur : bonus de fin de 2 points par carte dans sa main, sorts compris (avant : aucun bonus).
- Bonus de fin relevés pour rejoindre le Voleur :
  - Glaneuse : 3 points par commande Épique ou Légendaire (avant : 1) ;
  - Radine : 1 point par pièce (avant : 1 pour 2) ;
  - Alchimiste : 2 points par difficulté validée, +2 avec les 4 (avant : 1 et +2) ;
  - Nécromancien : 1 point par Occulte demandé par ses commandes validées (avant : +6 dès 6 Occultes).
- Archimage, Grimoire : à son tour, il glisse sous sa carte Rôle, face cachée, autant de sorts de sa main qu'il veut (un seul exemplaire de chaque sort, un sort inscrit y reste). Il peut aussi y inscrire le sort gratuit de la Prescience au lieu de le lancer. Bonus de fin : 3 points par sort inscrit (avant : 2 points par sort différent en main).
- Radine, Coffre fort : 4 Items (avant : 3), posés face cachée (les autres joueurs n'en voient pas le contenu) ; à son tour, elle range et reprend autant d'Items qu'elle veut (avant : 1 Item rangé ou repris par tour). Nouveau pouvoir, Marchandage : chaque carte qu'elle achète au marché lui coûte 1 pièce de moins (jamais moins de 1).
- Glaneuse, Grand panier : quand elle pioche, elle prend 4 Items et aucun sort (avant : 3 Items et 1 sort). Avec la Brocante, elle revend ce qu'elle ne garde pas et achète ses sorts si elle en veut.
- Nécromancien, Goule : elle lui montre 2 cartes tirées au hasard dans la défausse et il en prend 1, l'autre retourne dans la défausse (avant : 1 carte au hasard).
- Alchimiste, Transmutation : il peut transmuter un ingrédient en Légendaire (avant : jamais en Légendaire, comme la Pierre philosophale, qui ne change pas).
- Ingénieuse : Récupération au hasard parmi les ingrédients de la potion, Légendaire compris (avant : 1 ingrédient de son choix, jamais un Légendaire). Bonus de fin : 2 points par commande Simple ou Rare validée (avant : 1 point pour 2 commandes, toutes difficultés) ; l'Épique et le Légendaire restent le terrain de la Glaneuse.
- Noms des pouvoirs : Coffre fort (ex-Coffre) pour la Radine, Prescience (le sort gratuit) et Grimoire pour l'Archimage, Rituel (ex-Joker) pour le Nécromancien.
- Cartes Rôle : textes réécrits au vouvoiement, précisions renvoyées au livret ; carte Voleur : le Larcin se fait « chez le commerçant » (la carte disait « du marché »), comme dans les règles.

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20 ; entre parenthèses, la V2.2)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 43 (47) | 33 (32) | 22 (23) | 18 (19) | OK, un peu bas à 2 j |
| Glaneuse | 44 (51) | 30 (32) | 24 (25) | 19 (19) | OK, un peu bas à 2 j |
| Voleur | 53 (47) | 34 (29) | 27 (19) | 23 (15) | OK (était trop faible) |
| Radine | 55 (42) | 34 (25) | 24 (18) | 19 (13) | OK (était un peu faible) |
| Archimage | 46 (50) | 33 (35) | 24 (25) | 20 (21) | OK |
| Alchimiste | 55 (56) | 35 (40) | 27 (32) | 21 (25) | OK (était trop fort) |
| Nécromancien | 53 (57) | 35 (41) | 26 (33) | 19 (28) | OK (était fort à 4–5 j) |

À 3, 4 et 5 joueurs, tous les rôles sont à 3 points au plus de la part équitable. Score moyen 93/89/70/65 (V2.2 : 74/71/60/57), dont bonus 23,2/22,5/10,4/10,1 (V2.2 : 7,5/7,3/3,2/3,1).

**Empreinte** (`node outils/empreinte.js`) : `9c6b3b51893961407a0f1bbe01af70ee7b037913`.

## V2.2 — 2026-11-20

Point de départ de l'historique. Règles du livret `regles/regles.md` à cette date.

**Changements par rapport à la V2.1**
- Tableau des commandes rempli tout de suite (fin des places réservées de la V2.1, qui vidaient le tableau à 4–5 joueurs).
- Défausse des sorts, étals du marché complétés.
- Textes des cartes du 19/11 : Ingénieuse, Glaneuse, Voleur (ex-Chapardeuse), Radine (l'or compte à la fin), Archimage (2 pts par sort différent, sans points fixes).
- Bourse de l'Alchimiste jouée après le brassage, plus de duel aux dés.

**Équilibre mesuré** (3 000 parties, 7 rôles ensemble, % de victoire à 2/3/4/5 joueurs ; part équitable 50/33/25/20)

| Rôle | 2 j | 3 j | 4 j | 5 j | État |
|---|---|---|---|---|---|
| Ingénieuse | 47 | 32 | 23 | 19 | OK |
| Glaneuse | 51 | 32 | 25 | 19 | OK |
| Voleur | 47 | 29 | 19 | 15 | Trop faible (pas de bonus de fin) |
| Radine | 42 | 25 | 18 | 13 | Un peu faible |
| Archimage | 50 | 35 | 25 | 21 | OK |
| Alchimiste | 56 | 40 | 32 | 25 | Trop fort (Bourse gardée en main) |
| Nécromancien | 57 | 41 | 33 | 28 | Fort à 4–5 j (choix de Vincent) |

Score moyen 74/71/60/57 (bonus 7,5/7,3/3,2/3,1).

**Empreinte** : `4d0380f402330959844cdf1b1e071601a9fa9d57`

## Avant le 20/11 (reconstitué depuis git, sans mesures)

- **V2.1 — 2026-11-18** : places réservées sur le tableau des commandes ; Archimage à 2 pts par sort différent sans points fixes ; première version de l'appli.
- **V2 — 2026-11-17** : rôles fusionnés et réglés un par un (Voleur au larcin sans dé ni bonus de fin, Collectionneur devenu Radin, Nécromancien avec la goule et l'Occulte joker, Alchimiste, Aventurier, Ingénieur) ; 1 potion posée par tour.
