# Diagnostic de l'IA du simulateur — 17/11

Mesures : copie instrumentée du moteur (`outils/diagnostic/`), 1 500 parties par table, profils de `test-role.js`.
Relancer : `node outils/diagnostic/instrument.js && node outils/diagnostic/diag.js`.

## Failles mesurées

| # | Faille | Mesure (4 j / 5 j) | Où dans `engine.js` | Effet sur l'équilibrage |
|---|---|---|---|---|
| 1 | **L'Archimage jette ses sorts gratuits** alors qu'ils seraient perdus de toute façon | 64 % / 62 % défaussés, dont ~1 000 / 1 345 attaques rentables jetées | `spellPhase` : seuil `thr = 2.2 × (1.3 − agressivité)`, pensé pour « garder le sort pour plus tard », appliqué à un sort qui sera défaussé | L'Archimage « un peu faible » l'est peut-être en partie à cause de l'IA |
| 2 | **La goule du Nécromancien choisit au hasard** | carte utile prise 21 %, alors qu'une carte utile était disponible 40 % du temps | pouvoir `ghoul` : `C.ghoulChoose` absent → tirage au hasard | Si la règle laisse choisir, le rôle est sous-évalué |
| 3 | **Une seule potion par chaudron et par tour** : le chaudron libéré par une validation immédiate (nouvelle lune, Eau, Flamme) n'est pas réutilisé | ~0,6 combo complet laissé en main par partie au dernier tour | `brew` : `for (const cau of p.caul)` ne repasse pas sur le chaudron remplacé | À trancher : la règle permet-elle de poser plusieurs potions dans le même tour ? |
| 4 | **Action principale tirée à pile ou face** | 37 % / 31 % des tours ; décision inversée 18 % / 14 % | `mainAction` : `if (R() > reflexion) choice = R() < 0.4` | Bruit qui écrase l'effet des rôles |
| 5 | **Bruit uniforme sur toutes les décisions** (même évidentes) | — | `scoreCmd` ±80 % pour le Débutant, `brew` ±40 %, attaques ±60 % | Erreurs sur les coups évidents, peu humaines |
| 6 | **Or perdu en fin de partie** (hors Voleur) | 8,1 / 8,8 pièces par joueur | `coinValue` vaut encore 0,25 en phase 7 ; achats filtrés à `net > 0.2` | À décomposer : une partie vient des +2 pièces de la phase 8 (boutiques fermées), donc inévitable |
| 7 | **Défausses forcées** : pioche avec la main pleine | Légendaires 0,69 / 0,98, sorts 2,0 / 2,75 par partie | `mainAction` : `gainDraw` ne tient pas compte de la limite de main | Pénalise les rôles qui stockent (Collectionneur, Archimage) |
| 8 | **Le niveau de jeu compte à peine** | Débutant 19 % / 17 %, Stratège 23 % (5 j) | — | Signe que les décisions pèsent peu face au hasard : un bon joueur devrait gagner nettement plus |
| 9 | **L'IA lit des informations cachées** | — | `estBonus` et `attackValue` (Invisibilité) utilisent `q.hand` réel pour estimer le bonus du Collectionneur | Léger avantage irréaliste |

À 2 joueurs, seuls les profils Équilibré et Agressif jouent (`base.slice(0, n)`).

## Pistes d'amélioration

1. **Coups évidents jamais bruités.** Avant toute décision bruitée, vérifier une liste de coups que même un débutant fait :
   - poser un combo complet sur la commande qui sort, ou au dernier tour ;
   - lancer un sort gratuit (Archimage) dès que sa valeur est positive ;
   - dépenser son or à la dernière boutique (phase 7) ;
   - ne pas piocher main pleine quand un achat vaut presque autant ;
   - ne jamais défausser un Légendaire utile ;
   - jouer sa défense quand l'attaque coûte une potion.
2. **Remplacer pile ou face par un choix « softmax »** : probabilité proportionnelle à exp(valeur / température), avec une température par profil. Les erreurs portent alors surtout sur les choix serrés, comme chez un humain.
3. **Erreurs d'inattention = lapsus discrets**, avec un taux par profil au lieu d'un bruit continu : oubli du pouvoir de rôle ce tour-ci, oubli d'une réaction défensive, combo non vu, mauvais achat, myopie (horizon d'un tour).
4. **Profil Débutant = stratégie simple** (glouton, horizon court, joue peu son rôle) plutôt qu'aléatoire.
5. **Combiner achat + pose** : évaluer « acheter la carte manquante puis poser le combo » sur toutes les commandes du tableau, pas seulement la cible du chaudron.
6. **Ne lire que l'information publique** (cartes vues, nombre de cartes en main, sorts achetés à la boutique).

## Mesurer la qualité de l'IA

- **Tournoi IA v2 contre IA v1** : une place jouée par la nouvelle IA, les autres par l'ancienne, mêmes seeds. La v2 doit dépasser nettement la part équitable.
- **Tables miroir** (tous les joueurs avec le même profil) pour isoler la force d'un rôle, en plus des tables mixtes.
- **Compteurs natifs** dans le moteur (sorts gratuits perdus, combos non posés, or perdu, défausses forcées) pour suivre ces indicateurs à chaque version.

## Ordre conseillé

Corriger l'IA d'abord (branche `ia/…`), puis rééquilibrer les rôles en parallèle : les % de victoire mesurés avant la correction ne seront plus valables après.
