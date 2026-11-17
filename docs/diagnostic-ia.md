# Diagnostic de l'IA du simulateur — mis à jour le 17/11 (après correction)

L'IA corrigée (« v2 ») est désormais celle par défaut : `C.aiVersion = 2`. L'ancienne reste disponible avec `C.aiVersion = 1`, ou pour un seul joueur avec `pr.ai = 1` dans son profil. Avec `aiVersion = 1`, l'empreinte reste `9a6644b25c41536b99a9b9ed6536227c78282c8c`, identique à avant la correction.

## Outils

| Commande | Ce qu'elle mesure |
|---|---|
| `node outils/diagnostic-ia.js [parties] [tables] [versions]` | Compteurs natifs de `G.stats` (sorts gratuits perdus, combos non posés, or perdu, défausses forcées, lapsus) et % de victoire par profil. Remplace l'ancienne copie instrumentée `outils/diagnostic/` |
| `node outils/tournoi-ia.js [parties] [tables]` | Tournoi : une place en v2, les autres en v1, mêmes seeds, rotation des places |
| `node outils/roles-ia.js [parties] [tables] [versions]` | % de victoire de chaque rôle, en v1 et en v2 |
| `node outils/reglage-ia.js '<json>' [parties] [tables]` | Tournoi en une ligne pour tester un réglage `C.aiTune` |
| `node outils/empreinte.js [1\|2]` | Empreinte des résultats en v1 et en v2 |

Profils : ceux de `test-role.js` (`outils/profils.js`). À 2 joueurs, seuls Équilibré et Agressif jouent ; à 3 joueurs, Équilibré, Agressif et Prudent.

## Ce qui a changé dans l'IA (v2)

### 1. Sort gratuit de l'Archimage — corrigé
Le sort est évalué avec la vraie main (Distraction, Troc…) et **lancé dès que sa valeur attendue est positive** : c'est un coup évident, sans seuil « garder pour plus tard » ni bruit. Les sorts encore perdus sont surtout des défenses consommables : elles ne se jouent qu'en réaction, donc un sort gratuit de ce type ne peut pas servir. C'est une conséquence de la règle, pas de l'IA.

### 2. Action principale — corrigé
Le pile ou face a disparu. La v2 fait un **choix pondéré (softmax)** entre « piocher » et « acheter » : la probabilité est proportionnelle à exp(valeur / T), avec une température T = 2 × (1 − réflexion)^1,3, soit environ 0,04 pour un Stratège et 1,3 pour un Débutant. Les erreurs portent donc sur les choix serrés. La décision à la dernière boutique (phase 7) n'est jamais bruitée.

### 3. Bruit uniforme → choix pondéré + coups évidents — corrigé
Le choix pondéré remplace le bruit multiplicatif dans `scoreCmd` (cible, via `chooseTargets`), dans `brew` (combo à poser), dans les attaques (avec une option « garder le sort ») et dans les achats.

Ces **coups évidents** ne sont jamais bruités ni touchés par un lapsus :
- poser un combo complet quand la commande qui sort est posable, ou au dernier tour ;
- lancer un sort gratuit utile, ou lancer ses attaques au dernier tour (un sort gardé ne vaut plus rien) ;
- décider à la dernière boutique ;
- se défendre quand l'attaque coûte une potion (Surchauffe, Souffle qui ferait perdre la potion) ;
- ne pas défausser un Légendaire en premier : il passe devant les sorts à la limite de main, et la Pierre ou la transmutation transforme la carte la moins utile.

Enfin, ne pas griller une Distraction sur une attaque faible devient déterministe.

### 4. Lapsus et Débutant — corrigé
Les erreurs d'inattention sont des événements discrets. Taux = 0,2 × (1 − réflexion)^1,2, soit environ 0,5 % pour un Stratège, 4,7 % pour un Équilibré et 13 % pour un Débutant. On peut le régler par profil avec `pr.lapse`, et la température avec `pr.temp`. Quatre lapsus existent :
- **pouvoir oublié ce tour-ci** (Archimage, Alchimiste, Voleur, Nécromancien), à la moitié du taux ;
- **défense oubliée** en réaction (sauf si l'attaque coûte une potion) ;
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

### Tournoi : une v2 seule contre des v1 (1 500 parties par place)

| Table | Part équitable | v2 seule à la table | Score v1 → v2 |
|---|---|---|---|
| 2 j | 50 % | **62,8 %** | 70 → 78 |
| 3 j | 33 % | **42,8 %** | 67 → 73 |
| 4 j | 25 % | **33,0 %** | 54 → 59 |
| 5 j | 20 % | **25,2 %** | 50 → 54 |

Le gain vaut pour tous les profils, Débutant compris (4 j : 19 → 26 % ; 5 j : 17 → 21 %).

### Indicateurs (tables tout en v1 puis tout en v2, 1 500 parties)

| Indicateur | 2 j | 3 j | 4 j | 5 j |
|---|---|---|---|---|
| Sorts gratuits de l'Archimage perdus | 70 → 50 % | 66 → 39 % | 64 → 37 % | 62 → 34 % |
| … dont attaques utiles perdues (/partie) | 0,52 → 0,15 | 0,96 → 0,08 | 0,70 → 0,06 | 0,92 → 0,06 |
| Action principale contraire au calcul | 15 → 3 % | 13 → 2 % | 18 → 5 % | 14 → 4 % |
| Combos non posés sur la commande qui sort (/partie) | 0,39 → 0 | 0,42 → 0 | 0,24 → 0 | 0,15 → 0 |
| Légendaires défaussés (/partie) | 0,33 → 0,12 | 0,51 → 0,18 | 0,69 → 0,23 | 0,98 → 0,27 |
| Or en fin de partie, hors Voleur (dont après phase 7) | 9,5 (3,5) → 9,4 (3,1) | 9,7 (4,3) → 10,5 (4,7) | 8,1 (4,1) → 8,5 (4,2) | 8,8 (5,1) → 9,5 (5,7) |
| Score moyen (bonus de rôle) | 70,3 (10,1) → 76,3 (10,5) | 67,2 (10,2) → 71,6 (10,6) | 53,6 (4,5) → 56,7 (4,6) | 50,1 (4,5) → 52,0 (4,7) |

Lapsus en v2 à 5 j, par partie : 0,52 combo non vu, 0,39 pouvoir oublié, 0,11 défense oubliée.

### Débutant contre Stratège (tables miroir à 5 j)

| | Débutant | Stratège | Écart |
|---|---|---|---|
| v1 | 17 % | 23 % | 6 pts (×1,35) |
| v2 | 15 % | 22 % | 7 pts (×1,47) |

L'écart se creuse, mais modestement. Le Débutant baisse surtout à cause de son choix pondéré : sans lapsus, il ne gagne qu'un point. Le Stratège reste proche de l'Équilibré et du Prudent (21 %), parce que la v2 a retiré presque toutes leurs erreurs. Pour que le Stratège se détache vraiment, il lui faudrait un vrai calcul à plusieurs tours (planifier la fin de partie, anticiper les commandes qui sortent) : c'est un chantier à part. Le hasard du jeu (pioche, commandes, dés) pèse aussi beaucoup.

### Rôles : % de victoire, v1 → v2 (3 000 parties par table)

Part équitable : 50 / 33 / 25 / 20 %.

| Rôle | 2 j | 3 j | 4 j | 5 j |
|---|---|---|---|---|
| Ingénieur | 54 → 52 | 42 → 41 | 33 → **34** | 27 → **29** |
| Aventurier | 47 → 49 | 29 → 31 | 21 → 22 | 15 → **14** |
| Voleur | 54 → 48 | 36 → 33 | 28 → 26 | 24 → 23 |
| Collectionneur | 52 → 53 | 38 → 36 | 29 → 27 | 22 → 22 |
| Archimage | 46 → 50 | 30 → 33 | 22 → 23 | 18 → 19 |
| Alchimiste | 50 → 48 | 31 → 30 | 22 → 23 | 19 → 19 |
| Nécromancien | 46 → 49 | 26 → 30 | 19 → 21 | 15 → 15 |
| Score moyen (bonus) | 70 (10) → 76 (11) | 67 (10) → 72 (11) | 54 (4,5) → 56 (4,6) | 50 (4,6) → 52 (4,6) |

C'est **la nouvelle base pour les sessions d'équilibrage**. Ce qu'il faut retenir :
- **L'Archimage** remonte à la part équitable à 2 et 3 j (50 / 33 %) et frôle la cible à 4 et 5 j (23 / 19 %). Sa faiblesse venait en partie de l'IA.
- **Le Nécromancien** remonte nettement (+3 à +4 points à 2–4 j), mais reste sous la cible à 4 et 5 j.
- **L'Ingénieur est trop fort à 4–5 j** (34 / 29 % pour 25 / 20 %), déjà en v1. C'est le rôle le plus éloigné de l'équilibre.
- **L'Aventurier est trop faible à 5 j** (14 %).
- **Le Voleur** perd son avance à 2–3 j, maintenant que les autres jouent mieux.

## Réglages de l'IA v2 (`C.aiTune`, valeurs par défaut)

`coinStep 0.3`, `coinCap 0.7` (valeur d'une pièce par boutique à venir), `tgt 1.3` (ingrédient de la cible), `junk 0.7` (ingrédient hors cible), `drawMul 1.2` (pioche), `wait 0` (attente d'une plus grosse commande), `compl 1` (carte qui complète une autre commande), `keepL 6` (priorité des Légendaires à la limite de main), `thrAtk 1` (seuil pour garder un sort). `C.aiTuneSimple` règle les valeurs naïves du Débutant.

## Pistes restantes

- Un Stratège qui calcule plusieurs tours à l'avance (planifier les phases 7–8, anticiper les commandes qui sortent et la concurrence).
- Tables miroir par rôle, pour isoler la force d'un rôle de celle des profils.
