# Potion — Historique des versions des règles

Une version = une session de travail (règles et équilibrage), enregistrée ici quand Vincent la juge terminée. La plus récente en haut. Méthode : skill `version-regles` (`.claude/skills/version-regles/SKILL.md`).

Pour chaque version : ce qui change pour les joueurs, l'équilibre mesuré (`node outils/roles.js 3000`, moteur de l'appli + IA v2), l'empreinte du moteur (`node outils/empreinte.js`) et le tag git `regles-vX.Y` posé sur `main`.

<!-- Le titre de la version de regles.md (ligne « version: ») doit exister ici : « ## V2.3 — 2026-11-25 » ou « ## V2.3 — en cours ». node outils/regles.js --verifier le contrôle. -->

## V2.3 — en cours

**Objectif** : équilibrer les rôles et affiner le gameplay.

**Changements par rapport à la V2.2**
- Voleur : bonus de fin de 2 points par carte dans sa main, sorts compris (avant : aucun bonus).
- Bonus de fin relevés pour rejoindre le Voleur :
  - Ingénieuse : 2 points par commande validée (avant : 1 pour 2) ;
  - Glaneuse : 3 points par commande Épique ou Légendaire (avant : 1) ;
  - Radine : 1 point par pièce (avant : 1 pour 2) ;
  - Alchimiste : 2 points par difficulté validée, +2 avec les 4 (avant : 1 et +2) ;
  - Nécromancien : 1 point par Occulte demandé par ses commandes validées (avant : +6 dès 6 Occultes).
- Archimage : livre de sorts. Il peut inscrire son sort gratuit dans son livre au lieu de le lancer, et à son tour il y inscrit autant de sorts de sa main qu'il veut (un seul exemplaire de chaque sort, un sort inscrit y reste). Bonus de fin : 3 points par sort inscrit (avant : 3 points par sort différent en main).
- Radine : à son tour, elle range et reprend autant d'Items qu'elle veut dans son coffre (avant : 1 Item rangé ou repris par tour). Coffre de 4 Items (avant : 3). Nouveau pouvoir, Marchandage : chaque carte qu'elle achète au marché lui coûte 1 pièce de moins (jamais moins de 1).
- Glaneuse, Grand panier : quand elle pioche, elle prend 4 Items et aucun sort (avant : 3 Items et 1 sort). Avec la Brocante, elle revend ce qu'elle ne garde pas et achète ses sorts si elle en veut.
- Nécromancien, Goule : elle lui montre 2 cartes tirées au hasard dans la défausse et il en prend 1, l'autre retourne dans la défausse (avant : 1 carte au hasard).
- Alchimiste, Transmutation : il peut transmuter un ingrédient en Légendaire (avant : jamais en Légendaire, comme la Pierre philosophale, qui ne change pas).
- Ingénieuse : Récupération au hasard parmi les ingrédients de la potion, Légendaire compris (avant : 1 ingrédient de son choix, jamais un Légendaire). Bonus de fin : 2 points par commande Simple ou Rare validée (avant : par commande, toutes difficultés) ; l'Épique et le Légendaire restent le terrain de la Glaneuse.
- Carte Voleur : le Larcin se fait « chez le commerçant » (la carte disait « du marché »), comme dans les règles.

**Essayé, non retenu** (2 000 parties, % de victoire du Voleur à 2/3/4/5 j ; sans bonus : 46/28/20/15)
- Voleur, 1 point pour 2 pièces : 51/34/25/21 (pile sur la part équitable, mais même objectif que la Radine).
- Voleur, 1 point pour 3 / 4 / 5 pièces : 50/32/22/18, 49/31/22/17, 48/30/21/16.
- 1re passe des bonus relevés (3 000 parties, 2/3/4/5 j) — Ingénieuse 1 pt par commande : 43/27/18/15 ; Glaneuse 2 pts par Épique ou Légendaire : 45/27/18/13 ; Alchimiste 3 pts par difficulté, +4 : 57/41/34/28 ; Nécromancien 2 pts par Occulte : 60/45/39/30 ; Radine (1 mouvement par tour) : 45/27/18/13 ; Archimage : 45/30/18/14 ; Voleur : 54/36/29/26.
- Archimage (3 000 parties, 2/3/4/5 j ; 3 pts par sort différent en main : 46/28/18/15) — garder son sort gratuit en main : 48/30/21/16 ; livre à places limitées et barème croissant (3 places 3/7/12 : 48/31/20/17 ; 4 places 2/5/9/14 : 52/34/26/22 ; 5 places 1/3/6/10/15 : 53/36/27/22) ; livre sans limite à 4 pts par sort : 56/41/37/33 ; livre limité à 1 sort inscrit par tour : 40/25/19/15 à 3 pts, 43/30/26/21 à 4 pts. Retenu : livre sans limite à 3 pts par sort, 49/33/26/21.
- Radine (3 000 parties, 2/3/4/5 j ; coffre de 3 sans limite de mouvements : 45/29/20/14) — coffre de 4 : 50/31/23/18 ; coffre de 5 : 50/32/26/20 ; intérêts à 2 pièces par Item : 59/41/36/29 ; Marchandage seul : 51/32/23/17. Retenu : coffre de 4 + Marchandage, 53/34/25/21.
- Glaneuse (3 000 parties, 2/3/4/5 j ; 3 Items + 1 sort : 47/29/22/15) — Glanage (prendre 1 à 3 cartes du dessus de la défausse en piochant) : 47/29/21/15 au mieux ; main de 10 cartes : 56/36/27/21 ; main sans limite : 66/45/34/27 (trop proche du coffre de la Radine) ; Brocante au prix d'achat : 49/30/22/15 ; Troc (1 Item de sa main contre 1 du commerçant, prix égal, 1 fois par tour) : 50/29/22/16 ; Troc avec l'Occulte compté au prix du Minéral : 52/30/23/17 ; Occulte à 1 pièce pour tous + Troc : 50/31/25/15 (+ 2 trocs par tour : 51/32/24/17) ; 4 Items sans sort + Occulte à 1 pièce : 47/31/24/17. Retenu : 4 Items sans sort, 47/32/26/20.
- Nécromancien (3 000 parties, 2/3/4/5 j ; goule à 1 carte au hasard : 49/30/23/17) — goule au choix parmi 3 : 54/37/27/23 ; goule qui ramène 2 cartes : 59/41/32/25 ; joker de 2 Occultes par commande : 50/31/23/17. Retenu : goule au choix parmi 2, 52/35/26/21.
- Alchimiste (3 000 parties, 2/3/4/5 j ; règles actuelles : 50/31/22/15) — 2 transmutations dans la même potion : 54/33/23/16. Retenu : transmutation en Légendaire, 54/35/25/19.
- Ingénieuse (3 000 parties, 2/3/4/5 j ; règles actuelles : 47/36/28/23) — Récupération au hasard, Légendaire compris : 50/39/29/24 ; 1 point par commande : 40/26/19/14 (avec le hasard : 41/30/20/15) ; 3 points pour 2 commandes : 42/30/23/17 (avec le hasard : 44/33/23/18) ; 2 points par Simple ou Rare, elle choisit : 42/29/22/17 ; 3 points par Simple ou Rare : 47/36/28/24 (avec le hasard : 49/38/30/25). Retenu : 2 points par Simple ou Rare + Récupération au hasard, 43/32/23/18.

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
