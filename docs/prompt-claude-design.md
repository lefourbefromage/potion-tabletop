# Prompt pour Claude Design — maquette du plateau de Potion

À coller tel quel dans Claude Design. Tout ce qui suit la ligne est le prompt.

---

## Contexte

Je conçois avec Lisa un jeu de société de cartes, **Potion** (nom provisoire), de 2 à 5 joueurs. Je veux en faire une **application web jouable en ligne** pour le faire tester sans imprimer les cartes : on crée une partie, on envoie un lien d'invitation, chacun entre un pseudo et on joue en temps réel (souvent avec un appel vocal à côté). Langues : français et anglais.

Ce que je te demande : **la direction artistique et la maquette de l'écran de jeu** (plateau), plus les écrans secondaires listés plus bas. Pas de code de jeu : c'est une maquette visuelle et d'interface qui sera ensuite développée.

**Cible : ordinateur uniquement** (écran 1440 × 900 environ, doit rester lisible en 1280 × 720). Pas de version mobile.

## Le jeu en bref

Les joueurs sont des alchimistes. Ils réunissent en secret dans leur main les ingrédients d'une **commande** publique, les posent d'un coup face cachée sous la commande (c'est leur « chaudron »), laissent la potion **décocter** un tour, puis la valident pour gagner du **prestige**. Pendant la décoction, les autres peuvent la saboter avec des **sorts**. La partie dure **8 tours de table**, un par phase de la lune. À la **pleine lune** (phase 4), chaque joueur reçoit un **rôle secret** avec un pouvoir et un bonus de fin. Le plus haut prestige gagne.

### Un tour de joueur
1. **Validation** : une potion qui a décocté depuis son dernier tour est retournée et validée (prestige + 2 pièces, 4 si elle contient un ingrédient Légendaire).
2. **Action principale**, au choix : **piocher** 2 cartes Items + 1 carte Sort, **ou aller au marché** (acheter autant que son or le permet).
3. **Sort** (facultatif, 1 maximum).
4. **Brassage** (facultatif) : poser tous les ingrédients d'une commande d'un coup dans un chaudron libre.
5. **Fin de tour** : limite de 7 cartes en main, défausser l'excédent.

Fin d'un tour de table : la commande la plus à droite du tableau sort, les autres glissent et on complète à 5 ; les étals du marché sont renouvelés ; la lune avance.

## Les zones du plateau (à placer à l'écran)

1. **Piste de lune** : 8 phases (premier croissant, premier quartier, gibbeuse croissante, **pleine lune**, gibbeuse décroissante, dernier quartier, dernier croissant, **nouvelle lune**). La pleine lune et la nouvelle lune doivent se distinguer. À la nouvelle lune, le marché est fermé.
2. **Tableau des commandes** : 5 cartes en ligne, de gauche à droite ; la plus à droite va bientôt sortir (le montrer).
3. **Le marché**, en deux étals :
   - **le commerçant** (le vendeur) : 6 cartes Items face visible, avec leur prix ;
   - **le magicien** : 3 cartes Sorts face visible, avec leur prix.
4. **Les pioches** : pioche Items, pioche Sorts (face cachée, avec le nombre de cartes restantes), pioche Commandes, **défausse** (face visible, consultable).
5. **Ma zone** (en bas, la plus grande) :
   - ma **main** (jusqu'à 7 cartes, parfois 8 ou 9 avant de défausser), cartes bien lisibles, survol = carte agrandie ;
   - mon **or** ;
   - mes **chaudrons** (1, ou 2 avec la carte Chaudron) : la commande posée, les ingrédients face cachée dessous, et l'état (« en décoction », « retardée de 1 tour » par un Souffle glacé, « ingrédient détruit » par une Surchauffe, « prête ») ;
   - mes **défenses permanentes** posées devant moi ;
   - mes **commandes validées** (empilées, avec le total de prestige) ;
   - mon **rôle secret** à partir de la pleine lune (carte retournable, visible de moi seul), plus le **coffre** de 3 objets si je suis le Radin.
6. **Les adversaires** (1 à 4, autour du haut et des côtés) : pseudo, couleur, **nombre de cartes en main** (dos de cartes, contenu caché), **commandes validées**, chaudrons en cours (commande visible, ingrédients face cachée, état), défenses permanentes posées. Leur rôle est caché jusqu'à la fin. Indicateur « c'est son tour », et « déconnecté ».
7. **Panneau latéral** à onglets : **journal** des actions (« Lisa achète 2 Herbes », « Tom lance Surchauffe sur Lisa ») et **chat** texte.
8. **Barre d'actions** contextuelle : « Piocher », « Aller au marché », « Lancer un sort », « Brasser », « Vider un chaudron », « Fin du tour ». Seules les actions possibles sont actives, et l'étape en cours du tour est visible.

## Les cartes

Format portrait, type carte de jeu (environ 63 × 88 mm), avec un emplacement pour une **illustration** (elles seront générées par IA plus tard ; mets des espaces réservés soignés). Chaque type de carte a son cadre propre. Il faut aussi des **dos de carte** pour Items, Sorts et Commandes.

### Ingrédients (81 cartes, 4 familles)
Une recette demande une **famille**, jamais un ingrédient précis. Les sous-noms servent seulement à l'illustration.
| Famille | Exemples d'illustration | Prix | Valeur en commande |
|---|---|---|---|
| Herbe | ortie, mandragore… | 1 | 2 |
| Minéral | sel, quartz… | 1 | 2 |
| Occulte | os, œil de crapaud… | 2 | 3 |
| Légendaire | œuf de phénix… | 4 | 5 |

Chaque famille doit avoir une **couleur et une icône** reconnaissables d'un coup d'œil, même en petit. Les icônes se retrouvent sur les commandes.

### Objets bonus (pioche Items)
| Carte | Prix | Effet |
|---|---|---|
| Bourse de composants | 3 | Dès qu'on l'obtient : piocher 4 cartes Items. |
| Ticket promo | 1 | Acheter 1 sort gratuitement chez le magicien. |
| Chaudron | 3 | Un 2e chaudron : 2 potions en même temps. |
| Eau de pleine lune | 3 | Valider sa potion tout de suite, sans décoction. |
| Pierre philosophale | 7 | 1×/tour : transformer un ingrédient en un autre (jamais en Légendaire). |
| Génie en bouteille (unique) | 5 | Joué dès qu'on l'obtient : 8 prestige, OU un dé pour valider gratuitement une commande du tableau. |

### Commandes (35 cartes, 4 difficultés)
14 **Simples** (2 ingrédients), 10 **Rares** (3), 7 **Épiques** (4), 4 **Légendaires** (5). Chaque carte montre la **recette** en icônes de famille (ex. 2 Herbes + 1 Occulte), la **difficulté** (couleur de cadre) et le **prestige** (de 4 à 21 points, gros et lisible). Exemple : Rare, 1 Herbe + 1 Occulte + 1 Minéral = 8 prestige.

### Sorts (35 cartes)
Familles : **attaque**, **défense consommable** (gardée en main, jouée en réaction), **défense permanente** (posée devant soi), **utilitaire**. Chaque sort a un **effet normal** et un **effet de pleine lune** (plus fort), les deux visibles sur la carte.
| Sort | Famille | Prix | Effet | Pleine lune |
|---|---|---|---|---|
| Souffle glacé | Attaque | 2 | Retarde d'un tour la décoction d'un joueur, OU annule une Surchauffe en réaction | Retarde de 2 tours |
| Surchauffe | Attaque | 2 | Détruit au hasard 1 ingrédient d'un chaudron | 2 ingrédients |
| Invisibilité | Attaque | 3 | Vole 1 carte au hasard dans une main | 2 cartes |
| Gobelin | Attaque | 2 | Vole 2 pièces | 4 pièces |
| Allume-feu | Défense consommable | 2 | Annule un Souffle glacé | Renvoie l'effet à l'attaquant |
| Parchemin de protection | Défense consommable | 2 | Annule un Gobelin | Renvoie l'effet |
| Détection des invisibles | Défense consommable | 2 | Annule une Invisibilité | Renvoie l'effet |
| Corneille à 3 yeux | Défense permanente | 6 | Protège des Gobelins et de l'Invisibilité | Renvoie l'effet |
| Flamme éternelle | Défense permanente | 5 | Protège du Souffle glacé | Décoction terminée tout de suite |
| Assistant stagiaire | Utilitaire | 2 | Piocher 4 Items, en garder 2 | En garder 3 |
| Troc | Utilitaire | 1 | Échanger des cartes de sa main contre un objet du commerçant (1 carte = 1 pièce) | 1 carte = 2 pièces |
| Distraction | Utilitaire | 3 | Contre : l'attaque annulée par une défense passe quand même | Défausse toutes les protections de la cible |
| Fouille | Utilitaire | 1 | Prendre la carte de son choix dans la défausse | En prendre 2 |

### Rôles secrets (7 cartes, tirés à la pleine lune ; 2 par joueur à 2 et 3 joueurs)
| Rôle | Pouvoir | Bonus de fin |
|---|---|---|
| Ingénieur | Garde 1 ingrédient (non Légendaire) de chaque commande validée | 1 pt pour 2 commandes validées |
| Aventurier | Pioche 3 Items au lieu de 2 ; peut revendre ses cartes 1 pièce | 1 pt par commande Épique ou Légendaire validée |
| Voleur | Larcin : chaque tour, prend gratuitement 1 objet du marché (pas de Légendaire) | Aucun |
| Radin | Coffre de 3 objets inviolables, hors limite de main ; +2 pièces par tour si le coffre n'est pas vide | 1 pt pour 2 pièces |
| Archimage | 1 sort gratuit par tour, lancé tout de suite sinon défaussé | 2 pts + 2 pts par sort différent en main |
| Alchimiste | Transmutation 1×/tour (comme la Pierre philosophale) | 1 pt par difficulté différente validée, +2 si les 4 |
| Nécromancien | Une goule ramène 1 objet au hasard de la défausse par tour ; 1 Occulte peut remplacer 1 ingrédient non Légendaire dans chaque commande | +6 pts dès 6 Occultes demandés par ses commandes validées |

## Moments d'interface à maquetter

1. **Le plateau en cours de partie à 4 joueurs**, vu par un joueur, pendant son tour (état principal).
2. **Le même plateau pendant le tour d'un adversaire** (mes actions grisées, son tour mis en avant).
3. **Le marché ouvert** : je sélectionne plusieurs cartes chez le commerçant et le magicien, le total s'affiche, je confirme l'achat.
4. **Lancer une attaque** : je choisis un sort, puis je clique sur le joueur visé (et sur son chaudron pour Souffle glacé et Surchauffe).
5. **Réaction à une attaque**, vue par la cible : une fenêtre « Tom lance Surchauffe sur votre chaudron » avec un compte à rebours de quelques secondes ; la carte de défense qui peut contrer **brille dans ma main** ; boutons « Réagir » et « Laisser passer ». La fenêtre doit apparaître même si je n'ai pas de défense, pour ne rien révéler aux autres. Puis le cas de l'attaquant qui répond avec Distraction.
6. **Brassage** : je sélectionne les ingrédients de ma main, la commande ciblée se met en surbrillance quand la recette est complète, je pose.
7. **La pleine lune** : moment fort, révélation de mon rôle secret (animation de retournement de carte).
8. **Défausse de fin de tour** : j'ai 9 cartes, je dois en choisir 2 à défausser.
9. **Fin de partie** : révélation des rôles, décompte par joueur (prestige des commandes + bonus de rôle), classement.

## Écrans secondaires (plus simples)

- **Accueil** : logo « Potion », boutons « Créer une partie » et « Rejoindre », lien vers les règles, choix FR / EN.
- **Salon d'attente** : lien d'invitation à copier, liste des joueurs connectés (2 à 5), version des règles (« V2 »), bouton « Lancer la partie » pour l'hôte.
- **Vote de remplacement** : « Lisa s'est déconnectée. La remplacer par une IA en attendant son retour ? » avec Oui / Non et le décompte des votes.
- **Page des règles** : longue page illustrée et structurée (but, mise en place, tour de jeu, commandes et décoction, marché, sorts, lune, rôles, fin de partie), avec un emplacement pour une courte vidéo d'explication.

## Direction artistique

Je n'ai **pas encore choisi** de style. Propose-moi **3 directions distinctes** (par exemple : grimoire ancien et parchemin ; aquarelle féerique et lumineuse ; sombre et gothique aux reflets de lune), chacune avec palette, typographies, style de cadre de carte et une carte exemple de chaque type. Puis développe la maquette complète dans la direction qui te semble la plus forte, en gardant les autres comme pistes.

Contraintes :
- **Lisibilité avant tout** : à 5 joueurs le plateau est dense, chiffres (prix, prestige, or) et icônes de famille lisibles de loin.
- Les 4 familles d'ingrédients et les 4 difficultés de commande se distinguent par la couleur **et** par la forme ou l'icône.
- Les cartes doivent rester reconnaissables en miniature (cartes des adversaires, marché) et en grand (survol).
- Ambiance magique, thème de la lune présent sans gêner la lecture.
- Prévoir les textes en français et en anglais (l'anglais est souvent plus court, le français plus long).
