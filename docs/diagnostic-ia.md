# Diagnostic de l'IA du simulateur — mis à jour le 17/11 (après correction)

> **Historique.** L'ancien simulateur (`engine.js`), son IA v1 et les outils cités ici ont été supprimés le 20/11 (ils restent dans l'historique git). L'IA v2 décrite ici vit maintenant dans `app/rules/src/ai/v2.ts` ; les mesures se font avec `node outils/roles.js`.

L'IA corrigée (« v2 ») est désormais celle par défaut : `C.aiVersion = 2`. L'ancienne reste disponible avec `C.aiVersion = 1`, ou pour un seul joueur avec `pr.ai = 1` dans son profil. Avec `aiVersion = 1`, l'empreinte reste `9a6644b25c41536b99a9b9ed6536227c78282c8c`, identique à avant la correction.

## Outils

| Commande | Ce qu'elle mesure |
|---|---|
| `node outils/diagnostic-ia.js [parties] [tables] [versions]` | Compteurs natifs de `G.stats` (sorts gratuits perdus, combos non posés, or perdu, défausses forcées, lapsus) et % de victoire par profil. Remplace l'ancienne copie instrumentée `outils/diagnostic/` |
| `node outils/tournoi-ia.js [parties] [tables]` | Tournoi : une place en v2, les autres en v1, mêmes seeds, rotation des places |
| `node outils/roles-ia.js [parties] [tables] [versions]` | % de victoire de chaque rôle, en v1 et en v2 |
| `node outils/reglage-ia.js '<json>' [parties] [tables]` | Tournoi en une ligne pour tester un réglage `C.aiTune` |
| `node outils/empreinte.js [1\|2]` | Empreinte des résultats en v1 et en v2 |

Profils (`outils/profils.js`, aussi utilisés par `test-role.js`) : **tous au même niveau** (réflexion 0,9, demandé par Vincent le 17/11 pour que l'équilibrage des rôles ne dépende pas d'écarts de niveau). Seuls les styles diffèrent : Équilibré, Agressif, Prudent, Opportuniste (peu tourné vers son bonus de rôle) et Ambitieux (très tourné vers son bonus). À 2 joueurs, seuls Équilibré et Agressif jouent ; à 3 joueurs, s'ajoute Prudent. Les anciens profils avec niveaux (Débutant, Stratège) restent disponibles (`AVEC_NIVEAUX`, option `niveaux` de `diagnostic-ia.js`) et reviendront une fois les rôles calés. L'empreinte v1 les utilise toujours.

## Ce qui a changé dans l'IA (v2)

### 1. Sort gratuit de l'Archimage — corrigé
Le sort est évalué avec la vraie main (Distraction, Troc…) et **lancé dès que sa valeur attendue est positive** : c'est un coup évident, sans seuil « garder pour plus tard » ni bruit. Les sorts encore perdus sont surtout des défenses consommables : elles ne se jouent qu'en réaction, donc un sort gratuit de ce type ne peut pas servir. C'est une conséquence de la règle, pas de l'IA.

### 2. Action principale — corrigé
Le pile ou face a disparu. La v2 fait un **choix pondéré (softmax)** entre « piocher » et « acheter » : la probabilité est proportionnelle à exp(valeur / T), avec une température T = 2 × (1 − réflexion)^1,3, soit environ 0,1 au niveau commun des mesures (réflexion 0,9), 0,04 pour un Stratège et 1,3 pour un Débutant. Les erreurs portent donc sur les choix serrés. La décision à la dernière boutique (phase 7) n'est jamais bruitée.

### 3. Bruit uniforme → choix pondéré + coups évidents — corrigé
Le choix pondéré remplace le bruit multiplicatif dans `scoreCmd` (cible, via `chooseTargets`), dans `brew` (combo à poser), dans les attaques (avec une option « garder le sort ») et dans les achats.

Ces **coups évidents** ne sont jamais bruités ni touchés par un lapsus :
- poser un combo complet quand la commande qui sort est posable, ou au dernier tour ;
- lancer un sort gratuit utile, ou lancer ses attaques au dernier tour (un sort gardé ne vaut plus rien) ;
- décider à la dernière boutique ;
- **se défendre, toujours**, dès qu'on a la bonne défense (vol d'ingrédients ou de pièces compris). Seul l'Archimage réfléchit : il garde le sort si ses 2 points de fin (s'il n'a pas d'autre sort de ce type), pondérés par la chance de le garder jusqu'au bout (×0,3 tôt, ×0,5 à 2 tours de la fin, ×0,8 à 1 tour, ×1 au dernier), valent plus que l'attaque subie ;
- ne pas défausser un Légendaire en premier : il passe devant les sorts à la limite de main, et la Pierre ou la transmutation transforme la carte la moins utile.

Enfin, ne pas griller une Distraction sur une attaque faible devient déterministe.

### 4. Lapsus et Débutant — corrigé
Les erreurs d'inattention sont des événements discrets. Taux = 0,2 × (1 − réflexion)^1,2, soit environ 1,3 % au niveau commun des mesures (réflexion 0,9), 0,5 % pour un Stratège et 13 % pour un Débutant. On peut le régler par profil avec `pr.lapse`, et la température avec `pr.temp`. Trois lapsus existent (l'oubli de défense a été retiré : on se défend toujours) :
- **pouvoir oublié ce tour-ci** (Archimage, Alchimiste, Voleur, Nécromancien), à la moitié du taux ;
- **combo non vu** (sauf coup évident) ;
- **myopie** : a servi au calcul d'attente, qui est désactivé (voir plus bas).

Le **Débutant** (réflexion < 0,4) suit une stratégie simple plutôt qu'aléatoire : il garde les valeurs naïves (pioche non revalorisée, ingrédients hors cible peu valorisés), ne cherche pas la carte qui compléterait une autre commande et ne calcule pas d'attente.

### 5. Défausses forcées et or perdu — expliqué, partiellement corrigé
- **Piocher main pleine n'est pas une erreur.** J'ai essayé de pénaliser la pioche et les achats main pleine (défausse estimée des cartes les moins utiles). La v2 gagnait alors **moins** : 32 % contre 34 % à 4 j. La limite de main sert de tri, puisqu'on garde les meilleures cartes. La pénalité est donc retirée. Le nombre de défausses forcées augmente (la v2 pioche plus), mais **les Légendaires défaussés passent de 0,98 à 0,27 par partie** à 5 j : c'était la vraie perte.
- **La pioche était sous-évaluée.** Une pioche vaut plus que la valeur moyenne de ses cartes, parce qu'elle apporte du choix. La v2 la multiplie par 1,2 (réglé par tournoi). En plus, l'Aventurier compte enfin ses 3 cartes : la v1 n'en comptait que 2.
- **Or perdu : ~9 pièces par joueur.** Environ la moitié arrive pendant la phase 8 (+2/+4 par validation, boutiques fermées) : c'est inévitable. Il reste 4 à 6 pièces après la dernière boutique. En v2, une pièce vaut 0 en phase 7 (`coinValue` ne compte que les boutiques à venir). Pourtant, forcer l'achat à la dernière boutique ne change rien au % de victoire (tests ±2 et ±5 points de bonus à l'achat, tous dans le bruit). Piocher y vaut autant qu'acheter : cet or n'est pas convertible en points, ce n'est pas une faille.

### 6. Information publique — corrigé
`estBonus` et la valeur de l'Invisibilité ne lisent plus la main réelle du Collectionneur supposé. L'IA estime à partir du nombre de cartes visibles (2,5 par objet du coffre estimé, 1 point par carte volée).

### 7. Acheter la carte manquante puis poser — fait
Si un seul ingrédient manque pour poser une commande du tableau et qu'un chaudron est libre, cet ingrédient vaut comme une carte de la cible. L'effet mesuré est faible, mais positif : +1 point à 4 j.

### Désactivé : l'attente d'une plus grosse commande
La v1 garde parfois un combo complet pour viser une commande plus grosse. Mesuré en v2 : **sans attente, la v2 gagne plus** (30,3 % contre 28,3 % à 4 j). C'est désactivé en v2 (`aiTune.wait = 0`). La v1 garde son attente.

## Mesures avant / après

Toutes les mesures ci-dessous utilisent des profils **de même niveau** (réflexion 0,9) et les mêmes seeds en v1 et en v2.

### Tournoi : une v2 seule contre des v1 (1 500 parties par place)

| Table | Part équitable | v2 seule à la table | Score v1 → v2 |
|---|---|---|---|
| 2 j | 50 % | **59,6 %** | 72 → 78 |
| 3 j | 33 % | **41,7 %** | 68 → 73 |
| 4 j | 25 % | **30,9 %** | 55 → 58 |
| 5 j | 20 % | **24,2 %** | 51 → 53 |

Chaque profil gagne plus en v2 qu'en v1, à chaque table.

### Indicateurs (tables tout en v1 puis tout en v2, 1 500 parties)

| Indicateur | 2 j | 3 j | 4 j | 5 j |
|---|---|---|---|---|
| Sorts gratuits de l'Archimage perdus | 69 → 49 % | 66 → 39 % | 63 → 35 % | 63 → 33 % |
| … dont attaques utiles perdues (/partie) | 0,49 → 0,11 | 1,01 → 0,07 | 0,69 → 0,02 | 0,93 → 0,02 |
| Action principale contraire au calcul | 5 → 1 % | 5 → 1 % | 5 → 1 % | 5 → 1 % |
| Combos non posés sur la commande qui sort (/partie) | 0,53 → 0 | 0,50 → 0 | 0,43 → 0 | 0,23 → 0 |
| Légendaires défaussés (/partie) | 0,36 → 0,11 | 0,52 → 0,16 | 0,72 → 0,18 | 1,00 → 0,26 |
| Or en fin de partie, hors Voleur (dont après phase 7) | 8,9 (2,9) → 9,3 (3,1) | 9,7 (4,3) → 10,6 (4,8) | 8,3 (4,2) → 9,0 (4,8) | 9,1 (5,4) → 9,7 (6,0) |
| Score moyen (bonus de rôle) | 71,8 (9,9) → 77,4 (10,7) | 68,1 (10,2) → 72,4 (10,6) | 55,2 (4,6) → 57,9 (4,8) | 50,9 (4,7) → 52,6 (4,8) |

Avec la réflexion à 0,9, la v1 ne tire plus à pile ou face que 10 % du temps, d'où seulement 5 % de décisions inversées. Lapsus en v2 à 5 j, par partie : 0,13 combo non vu, 0,10 pouvoir oublié.

À 5 j, l'Ambitieux (très tourné vers son bonus de rôle) gagne un peu moins que les autres (17 % contre 20–21 %). L'IA surestime peut-être encore la valeur des bonus de rôle : à surveiller pendant l'équilibrage.

### Niveaux de jeu (pour plus tard)

Le réglage existe toujours : température, lapsus et stratégie simple du Débutant. Il n'est plus utilisé dans les mesures. Pour référence, avec les anciens profils : Débutant 17 % → 15 %, Stratège 23 % → 22 % en miroir à 5 j (v1 → v2). L'écart se creuse un peu, surtout parce que le Débutant joue plus mal. Pour qu'un Stratège se détache vraiment, il faudra un calcul sur plusieurs tours.

### Rôles : % de victoire, v1 → v2 (3 000 parties par table, même niveau)

Part équitable : 50 / 33 / 25 / 20 %.

| Rôle | 2 j | 3 j | 4 j | 5 j |
|---|---|---|---|---|
| Ingénieur | 55 → **57** | 39 → **41** | 34 → **35** | 28 → **29** |
| Aventurier | 47 → 46 | 29 → 30 | 20 → 20 | 15 → **16** |
| Voleur | 51 → 49 | 37 → 34 | 31 → 25 | 24 → 23 |
| Collectionneur | 52 → 53 | 37 → 36 | 26 → 28 | 22 → 20 |
| Archimage | 48 → 49 | 31 → 32 | 23 → 23 | 17 → 18 |
| Alchimiste | 51 → 48 | 33 → 30 | 23 → 24 | 20 → 18 |
| Nécromancien | 46 → 48 | 27 → 30 | 19 → 20 | 13 → **16** |
| Score moyen (bonus) | 72 (9,9) → 77 (10,7) | 68 (10,2) → 72 (10,6) | 55 (4,6) → 58 (4,7) | 51 (4,6) → 53 (4,8) |

C'est **la nouvelle base pour les sessions d'équilibrage**. À retenir :
- **L'Ingénieur est trop fort partout** (57 / 41 / 35 / 29 %). C'est le rôle le plus loin de l'équilibre.
- **L'Aventurier et le Nécromancien sont trop faibles à 4–5 j** (20 / 16 %).
- **L'Archimage et l'Alchimiste** sont un peu sous la cible à 4–5 j (−1 à −2 points).
- **Le Voleur** retombe à la part équitable maintenant que les autres jouent mieux (il était à 31 % à 4 j en v1).
- **Le Collectionneur** est proche de la cible.

## Réglages de l'IA v2 (`C.aiTune`, valeurs par défaut)

`coinStep 0.3`, `coinCap 0.7` (valeur d'une pièce par boutique à venir), `tgt 1.3` (ingrédient de la cible), `junk 0.7` (ingrédient hors cible), `drawMul 1.2` (pioche), `wait 0` (attente d'une plus grosse commande), `compl 1` (carte qui complète une autre commande), `keepL 6` (priorité des Légendaires à la limite de main), `thrAtk 1` (seuil pour garder un sort). `C.aiTuneSimple` règle les valeurs naïves du Débutant.

## Pistes restantes

- Un Stratège qui calcule plusieurs tours à l'avance (planifier les phases 7–8, anticiper les commandes qui sortent et la concurrence).
- Tables miroir par rôle, pour isoler la force d'un rôle de celle des profils.
