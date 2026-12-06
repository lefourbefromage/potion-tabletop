# Potion — Règles

<!-- version: V2.6 | 2026-12-06 -->

**Ce fichier est la seule référence des règles.** Toute décision de règle s'écrit ici d'abord. Le moteur du jeu (l'appli, qui sert aussi aux simulations) lit ses chiffres dans les tableaux marqués `donnees` (via `regles/donnees.json`, généré par `node outils/regles.js`). Les textes des cartes (`regles/cartes.json`) et le doc en ligne doivent suivre ce fichier ; `node outils/regles.js --verifier` signale les écarts.

## But du jeu

Fabriquez les potions commandées au centre de la table pour gagner du **prestige**. À la fin du cycle de la lune, le joueur qui a le plus de prestige gagne. L'or sert uniquement à acheter : il ne compte pas dans le score, sauf pour la Radine.

Chaque joueur réunit en secret les ingrédients d'une commande publique, les pose d'un coup face cachée sous la commande devant lui, puis laisse la potion décocter un tour. Pendant ce temps, les autres peuvent la saboter avec leurs sorts. À la pleine lune, chacun reçoit un rôle secret avec un pouvoir et un bonus de fin de partie.

2 à 5 joueurs. Durée : 8 tours de table, un par phase de lune.

## Matériel

| Élément | Quantité | Rôle |
| --- | --- | --- |
| Plateau | 1 | Marché (cartes chez le commerçant : joueurs + 1, 5 au plus ; 3 chez le magicien ; la défausse, la défausse des sorts), piste de lune à 8 cercles, tableau de 5 commandes |
| Pion lune | 1 | Avance d'un cercle à chaque tour de table |
| Pioche Ingrédients | 97 cartes | 81 ingrédients (28 Herbes, 26 Occultes, 19 Minéraux, 8 Légendaires) et 16 objets |
| Pioche Sorts | 33 cartes | Attaques, défenses et utilitaires |
| Commandes | 35 cartes | 14 Simples (2 ingrédients), 10 Rares (3), 7 Épiques (4), 4 Légendaires (5) |
| Rôles | 7 cartes | Distribués au hasard à la pleine lune |
| Pièces d'or | réserve | Monnaie pour acheter |

Il n'y a pas de chaudron à part : les ingrédients d'une potion se posent face cachée sous la carte commande. Les sous-noms des ingrédients (ortie, sel, os, œuf de phénix…) servent à l'illustration : une recette demande une famille, jamais un ingrédient précis.

## Mise en place

1. Mélangez séparément les pioches Ingrédients, Sorts et Commandes. Mettez les 7 rôles de côté, face cachée.
2. Révélez 5 commandes sur le tableau, de gauche à droite, quel que soit le nombre de joueurs.
3. Posez face visible autant de cartes Ingrédients chez le commerçant qu'il y a de joueurs, plus 1 (5 au plus), et 3 cartes Sorts chez le magicien.
4. Placez le pion lune sur le premier cercle (premier croissant).
5. Chaque joueur prend 4 pièces d'or, 3 cartes Ingrédients et 1 carte Sort. Avec une première pioche (2 Ingrédients + 1 sort), on atteint pile la limite de 7 cartes.
6. Tirez le premier joueur au hasard. On joue ensuite dans le sens des aiguilles d'une montre, toute la partie.

## Le tour de jeu

À votre tour, faites ces étapes dans l'ordre.

1. **Validation.** Si une de vos potions a décocté depuis votre tour précédent, retournez ses cartes et validez-la (voir Commandes et décoction). À partir de la pleine lune, utilisez aussi les pouvoirs de début de tour de votre rôle (Voleur, Archimage, Nécromancien, Radine).
2. **Action principale, au choix :**
   - **Piocher** 2 cartes Ingrédients et 1 carte Sort ;
   - **ou aller au marché** : achetez autant que votre or le permet chez le commerçant et le magicien.
3. **Sort (facultatif).** Jouez au maximum 1 sort : une attaque ou un utilitaire.
4. **Brassage (facultatif).** Si vous avez tous les ingrédients d'une commande et un chaudron libre, prenez la commande et posez tous ses ingrédients d'un coup, face cachée, en dessous.
5. **Fin de tour.** Si vous avez plus de 7 cartes en main (sorts compris), défaussez l'excédent. Le coffre de la Radine ne compte pas dans sa main.

**Début de chaque tour**, avant toute action (y compris celui du joueur qui vient de jouer) :

- chaque place vide du tableau des commandes reçoit une nouvelle commande, à gauche ;
- le commerçant et le magicien complètent leurs étals (voir Le marché).

Les commandes ne glissent pas : une commande reste au tableau jusqu'à ce qu'on la prenne.

**Fin d'un tour de table**, une fois que tout le monde a joué : la lune avance d'une phase. En passant au tour 5, les étals du commerçant et du magicien sont entièrement remplacés (voir Le marché).

## Commandes et décoction

On prépare une potion en secret, dans sa main, puis on la pose d'un coup. Elle n'est exposée aux attaques que pendant sa décoction.

- **Réunir.** Gardez en main les ingrédients d'une commande du tableau. Rien ne vous la réserve : si quelqu'un la prend avant vous, vos cartes restent en main pour une autre commande.
- **Poser.** Avec le combo complet, prenez la commande, posez-la devant vous et placez tous ses ingrédients dessous, face cachée. Cette pile est votre chaudron. Sa place reste vide jusqu'au début du tour suivant (de n'importe quel joueur) : une nouvelle commande arrive alors à gauche du tableau.
- **Décocter.** La potion décocte jusqu'au début de votre tour suivant. Pendant ce temps, les autres peuvent la retarder (Souffle glacé) ou la saboter (Surchauffe).
- **Valider.** Au début de votre tour suivant, retournez les cartes. Si elles correspondent à la recette, vous marquez le prestige de la commande et gagnez 2 pièces (4 si elle contient un Légendaire). Gardez la carte commande devant vous jusqu'à la fin de la partie, comme trace ; ses ingrédients vont à la défausse. Votre chaudron est libre : vous pouvez poser un nouveau combo dans le même tour.
- **Surchauffe.** Si une Surchauffe détruit un ingrédient, la décoction s'arrête : les autres ingrédients reviennent dans votre main et vous gardez la commande en attente devant vous. À votre prochain tour, reposez la potion complète (elle repart pour un tour de décoction), sinon la commande retourne au tableau, à gauche.

Si vous êtes bloqué, vous pouvez **vider votre chaudron** pendant votre tour : ses ingrédients vont à la défausse et la commande retourne sous la pile des commandes.

**Prestige d'une commande** = la somme des valeurs de ses ingrédients + un bonus de taille.

<!-- donnees: ingredients -->
| Ingrédient | Exemplaires | Prix d'achat | Valeur en commande |
| --- | --- | --- | --- |
| Herbe | 28 | 1 | 2 |
| Minéral | 19 | 1 | 2 |
| Occulte | 26 | 2 | 3 |
| Légendaire | 8 | 4 | 5 |

<!-- donnees: taille -->
| Ingrédients dans la commande | Bonus de taille |
| --- | --- |
| 2 | 0 |
| 3 | 1 |
| 4 | 2 |
| 5 | 4 |

Une commande rapporte ainsi de 4 à 21 points de prestige. La liste des 35 commandes est en fin de document.

Chaque joueur a un seul chaudron, donc une seule potion en décoction à la fois. L'objet Chaudron en donne un 2e. Personne ne peut en avoir plus de 2. On pose au plus une potion par chaudron et par tour : un chaudron vidé par l'Eau de lune ne resert qu'au tour suivant, sauf pour l'Alchimiste. Exception : pendant la nouvelle lune, un chaudron resert dès que sa potion est validée, et on enchaîne les commandes tant qu'on a de quoi les faire.

## Le marché

- **Commerçant** : autant de cartes Ingrédients face visible que de joueurs, plus 1 (5 au plus), au prix indiqué sur chaque carte. On ne peut pas lui revendre de cartes (sauf la Glaneuse, et le Nécromancien pour ce que lui ramène sa goule).
- **Magicien** : 3 sorts face visible, au prix indiqué.
- Le commerçant et le magicien sont **fermés pendant le tour 4** et pendant la nouvelle lune (phase 8).

Pendant l'action marché, les achats ne sont pas limités, sauf par votre or. Au début de chaque tour, les étals sont complétés jusqu'à leur nombre ; les cartes invendues restent en place d'un tour à l'autre. **Au tour 5**, tous les étals sont remplacés : les invendus vont à la défausse (les sorts dans la défausse des sorts), et les étals se remplissent de cartes neuves. Quand la pioche Ingrédients est vide, mélangez la défausse pour la refaire.

Les sorts achetés chez le magicien sont vus de tous. Ceux que vous piochez restent secrets.

**Objets de la pioche Ingrédients**

<!-- donnees: objets -->
| Carte | Ex. | Prix | Effet |
| --- | --- | --- | --- |
| Bourse de composants | 4 | 3 | Reste en main (compte dans les 7 cartes). Quand vous le souhaitez, défaussez-la et piochez 4 cartes Ingrédients. |
| Ticket promo | 3 | 1 | Achetez 1 sort gratuitement chez le magicien, puis défaussez le ticket. |
| Chaudron | 2 | 3 | Un 2e chaudron : 2 potions en décoction en même temps. |
| Eau de lune | 2 | 3 | Ingrédient optionnel : posée avec une potion, elle la valide à la fin de votre tour, sans décoction (personne ne peut l'attaquer d'ici là). |
| Pierre philosophale | 1 | 5 | Reste en main (compte dans les 7 cartes, peut être volée). Usage unique : pour une potion, utilisez 1 ingrédient comme un autre, Légendaire compris, puis défaussez la Pierre. |
| Corneille à 3 yeux | 1 | 5 | Permanent. Protège de l'Invisibilité. |
| Flamme éternelle | 1 | 6 | Permanent. Protège du Souffle glacé. |
| Mimic | 1 | 4 | Permanent. Protège des Gobelins. |
| Génie en bouteille | 1 | 5 | Unique. Se joue dès que vous l'obtenez (pioché ou acheté), puis est retiré du jeu. Au choix : Fortune, gagnez 8 points de prestige ; OU Vœu, révélez la première commande de la pioche des commandes et validez-la gratuitement. |

**Protections permanentes** (Corneille à 3 yeux, Flamme éternelle, Mimic) : pendant votre tour, à tout moment, posez-les devant vous ; ce n'est pas votre sort du tour. Posés, ils restent en jeu toute la partie, ne comptent plus dans votre main et ne peuvent plus être volés. Tant qu'ils sont dans votre main, ils comptent dans les 7 cartes et peuvent être volés comme les autres cartes. Une protection posée annule toute attaque correspondante qui vous vise ; Distraction ne peut pas la contrer.

**Coup fourré** : une protection (Corneille, Flamme, Mimic) gardée en main peut aussi se poser au moment où l'attaque correspondante vous vise, même hors de votre tour. L'attaque est annulée, sans que Distraction puisse la contrer, et la protection reste posée devant vous pour le reste de la partie.

## Les sorts

Chaque attaque a sa défense attitrée, et sa protection permanente parmi les objets (sauf la Surchauffe). Tout sort qui quitte le jeu (lancé, défense jouée, défaussé, invendu du magicien) va dans la défausse des sorts, face visible ; quand la pile des sorts est vide, mélangez cette défausse pour la refaire. La défausse commune ne contient jamais de sorts, et ni la Fouille ni la goule du Nécromancien ne peuvent en reprendre.

- **Défenses consommables** : gardez-les en main. Quand l'attaque correspondante vous vise, montrez la défense : l'attaque est annulée et la défense défaussée. Les jouer ne compte pas comme votre sort du tour.
- **Distraction** : c'est un contre. Quand une défense consommable annule votre attaque, jouez Distraction : l'attaque passe quand même. Une défense jouée est toujours défaussée, contrée ou non.

<!-- donnees: sorts -->
| Sort | Famille | Ex. | Prix | Effet |
| --- | --- | --- | --- | --- |
| Souffle glacé | Attaque | 5 | 2 | Retarde d'un tour la décoction d'un joueur, OU se joue en réaction pour annuler une Surchauffe. |
| Surchauffe | Attaque | 4 | 2 | Détruit au hasard 1 ingrédient d'une potion en décoction ; les autres reviennent en main (voir Commandes et décoction). |
| Invisibilité | Attaque | 3 | 3 | Vole 1 carte au hasard dans la main d'un joueur. |
| Gobelin | Attaque | 3 | 2 | Vole 2 pièces à un joueur. |
| Allume-feu | Défense consommable | 3 | 2 | Annule un Souffle glacé qui vous vise. |
| Parchemin de protection | Défense consommable | 3 | 2 | Annule un Gobelin qui vous vise. |
| Détection des invisibles | Défense consommable | 3 | 2 | Annule une Invisibilité qui vous vise. |
| Assistant stagiaire | Utilitaire | 3 | 2 | Piochez 4 Ingrédients, gardez-en 2, remettez les autres sous la pioche. |
| Troc | Utilitaire | 2 | 1 | Prenez 1 carte chez le commerçant en payant avec des cartes de votre main (1 carte = 1 pièce). |
| Distraction | Utilitaire | 2 | 3 | Contre : l'attaque annulée par une défense consommable passe quand même (jamais contre une protection permanente). |
| Fouille | Utilitaire | 2 | 1 | Prenez la carte de votre choix dans la défausse. |

## La lune

La partie dure un cycle complet de 8 phases, une par tour de table. La partie commence au premier croissant et se termine sur la nouvelle lune. La pleine lune, en phase 4, est le tournant de la partie.

1. Premier croissant.
2. Premier quartier.
3. Gibbeuse croissante : dernier tour pour se préparer.
4. **Pleine lune** : chaque joueur tire un rôle secret. Les cartes n'ont pas d'effet de pleine lune.
5. Gibbeuse décroissante.
6. Dernier quartier.
7. Dernier croissant.
8. **Nouvelle lune** : dernier tour de table. Le commerçant et le magicien sont fermés, et toute potion posée est validée tout de suite, sans décoction. Le chaudron resert aussitôt : on peut poser plusieurs commandes d'affilée, y compris après avoir reposé une potion surchauffée. Seul le tableau des commandes limite.

## Les rôles secrets

Au début de la pleine lune, chaque joueur tire un rôle au hasard et le garde secret (2 rôles à 2 et 3 joueurs). Les rôles restants restent de côté sans être révélés : personne ne sait lesquels sont en jeu. Chaque rôle a un pouvoir, utilisable dès la pleine lune, et un bonus de fin de partie. Utiliser son pouvoir peut trahir son rôle.

<!-- donnees: roles -->
| Rôle | Pouvoir | Bonus de fin |
| --- | --- | --- |
| Ingénieuse | Récupération : quand elle valide une commande, elle reprend en main 1 de ses ingrédients tiré au hasard, Légendaire compris. | 2 points par commande Simple ou Rare validée. |
| Glaneuse | Grand panier : quand elle pioche, elle prend 4 cartes Ingrédients et aucun sort, au lieu de 2 Ingrédients et 1 sort. Brocante : à tout moment, elle peut revendre des cartes de sa main 1 pièce chacune, y compris celles qu'elle devrait défausser (c'est la seule à pouvoir revendre). | 3 points par commande Épique ou Légendaire validée. |
| Voleur | Larcin : chaque tour, en plus de son action, il prend gratuitement 1 carte de son choix chez le commerçant (jamais un Légendaire ; rien aux tours où le marché est fermé, tour 4 et nouvelle lune). | 2 points par carte dans sa main (sorts compris). |
| Radine | Coffre fort : jusqu'à 4 Ingrédients posés face cachée devant elle (les autres joueurs n'en voient pas le contenu), intouchables et hors de sa limite de 7 cartes (pas de sorts). À son tour, elle y range et en reprend autant d'Ingrédients qu'elle veut. Intérêts : au début de chacun de ses tours, elle gagne 1 pièce par Ingrédient au coffre. Marchandage : chaque carte qu'elle achète au marché lui coûte 1 pièce de moins (jamais moins de 1 pièce). | 1 point par pièce gardée. |
| Archimage | Prescience : au début de chacun de ses tours, il pioche 1 sort gratuit et peut le lancer tout de suite, en plus de son sort du tour, ou l'inscrire dans son grimoire. Sinon, il le défausse. Grimoire : à son tour, il inscrit autant de sorts de sa main qu'il veut dans son grimoire en les glissant face cachée sous sa carte Rôle ; un seul exemplaire de chaque sort, et un sort inscrit y reste jusqu'à la fin. | 3 points par sort inscrit dans son grimoire. |
| Alchimiste | Transmutation : une fois par commande, il utilise 1 ingrédient comme un autre, Légendaire compris. Feu vif : son Eau de lune valide la commande tout de suite (pas à la fin du tour), et il peut relancer une autre commande dans le même tour, après chaque Eau de lune. | 2 points par difficulté différente validée (Simple, Rare, Épique, Légendaire) ; +6 points en plus s'il a validé les 4. |
| Nécromancien | Goule : au début de chacun de ses tours, elle lui montre 2 cartes tirées au hasard dans la défausse, Légendaires compris ; il en prend 1 et l'autre retourne dans la défausse (s'il n'y a qu'une carte, il la prend ; si la défausse est vide, le dessus de la pioche Ingrédients). Il peut garder la carte prise ou la revendre 1 pièce. Rituel : dans chaque commande, 1 Occulte peut remplacer 1 ingrédient non Légendaire. | 1 point par Occulte demandé par ses commandes validées. |

## Fin de partie et décompte

La partie s'arrête après le tour de table de la nouvelle lune (phase 8). Les potions encore en décoction à ce moment (par exemple retardées par un Souffle glacé) ne comptent pas.

Chaque joueur révèle son rôle et additionne :

1. le prestige de ses commandes validées ;
2. le bonus de fin de son rôle.

L'or ne rapporte rien, sauf à la Radine. Le plus haut total gagne. En cas d'égalité, le joueur qui a validé le plus de commandes l'emporte ; s'il y a encore égalité, celui qui a le plus d'or ; et en dernier recours, un duel de pouces.

## Les 35 commandes

Les noms sont provisoires. Le prestige se calcule (valeurs des ingrédients + bonus de taille) : `node outils/regles.js --verifier` contrôle cette colonne.

<!-- donnees: commandes -->
| N° | Nom | Rareté | Herbe | Occulte | Minéral | Légendaire | Prestige |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Commande 1 | Simple | 2 | 0 | 0 | 0 | 4 |
| 2 | Commande 2 | Simple | 2 | 0 | 0 | 0 | 4 |
| 3 | Commande 3 | Simple | 0 | 2 | 0 | 0 | 6 |
| 4 | Commande 4 | Simple | 0 | 2 | 0 | 0 | 6 |
| 5 | Commande 5 | Simple | 0 | 0 | 2 | 0 | 4 |
| 6 | Commande 6 | Simple | 0 | 0 | 2 | 0 | 4 |
| 7 | Commande 7 | Simple | 1 | 1 | 0 | 0 | 5 |
| 8 | Commande 8 | Simple | 1 | 1 | 0 | 0 | 5 |
| 9 | Commande 9 | Simple | 1 | 0 | 1 | 0 | 4 |
| 10 | Commande 10 | Simple | 1 | 0 | 1 | 0 | 4 |
| 11 | Commande 11 | Simple | 0 | 1 | 1 | 0 | 5 |
| 12 | Commande 12 | Simple | 1 | 0 | 0 | 1 | 7 |
| 13 | Commande 13 | Simple | 0 | 1 | 0 | 1 | 8 |
| 14 | Commande 14 | Simple | 0 | 0 | 1 | 1 | 7 |
| 15 | Commande 15 | Rare | 3 | 0 | 0 | 0 | 7 |
| 16 | Commande 16 | Rare | 0 | 3 | 0 | 0 | 10 |
| 17 | Commande 17 | Rare | 1 | 2 | 0 | 0 | 9 |
| 18 | Commande 18 | Rare | 0 | 1 | 2 | 0 | 8 |
| 19 | Commande 19 | Rare | 1 | 1 | 1 | 0 | 8 |
| 20 | Commande 20 | Rare | 2 | 1 | 0 | 0 | 8 |
| 21 | Commande 21 | Rare | 0 | 2 | 1 | 0 | 9 |
| 22 | Commande 22 | Rare | 2 | 0 | 1 | 0 | 7 |
| 23 | Commande 23 | Rare | 0 | 1 | 1 | 1 | 11 |
| 24 | Commande 24 | Rare | 1 | 0 | 1 | 1 | 10 |
| 25 | Commande 25 | Épique | 2 | 2 | 0 | 0 | 12 |
| 26 | Commande 26 | Épique | 1 | 3 | 0 | 0 | 13 |
| 27 | Commande 27 | Épique | 1 | 2 | 1 | 0 | 12 |
| 28 | Commande 28 | Épique | 4 | 0 | 0 | 0 | 10 |
| 29 | Commande 29 | Épique | 1 | 1 | 2 | 0 | 11 |
| 30 | Commande 30 | Épique | 2 | 0 | 2 | 0 | 10 |
| 31 | Commande 31 | Épique | 1 | 1 | 1 | 1 | 14 |
| 32 | Commande 32 | Légendaire | 2 | 2 | 1 | 0 | 16 |
| 33 | Commande 33 | Légendaire | 2 | 1 | 2 | 0 | 15 |
| 34 | Commande 34 | Légendaire | 2 | 1 | 1 | 1 | 18 |
| 35 | Commande 35 | Légendaire | 1 | 1 | 1 | 2 | 21 |

## Réglages chiffrés

Les autres chiffres des règles, sous la forme que lit le moteur du jeu. La colonne « Carte » relie un réglage à une carte : le chiffre doit apparaître dans la règle de cette carte (ci-dessus) et sur la carte elle-même, sinon la vérification le signale.

<!-- donnees: reglages -->
| Réglage | Valeur | Clé | Carte |
| --- | --- | --- | --- |
| Nombre de phases de lune | 8 | phases | |
| Phase de la pleine lune | 4 | fullMoon | |
| Pièces au départ | 4 | startGold | |
| Cartes Ingrédients au départ | 3 | startItems | |
| Cartes Sort au départ | 1 | startSorts | |
| Limite de main | 7 | handLimit | |
| Cartes Ingrédients piochées par l'action Piocher | 2 | draw | |
| Commandes au tableau | 5 | boardSize | |
| Cartes chez le commerçant, au plus | 5 | merchantItems | |
| Cartes chez le commerçant en plus du nombre de joueurs | 1 | merchantExtra | |
| Tour où le marché est fermé (il est entièrement renouvelé au tour suivant) | 4 | marketClosed | |
| Sorts chez le magicien | 3 | magicSorts | |
| Prix de revente d'une carte | 1 | sellPrice | |
| Pièces gagnées par commande validée | 2 | cmdGold | |
| Pièces en plus si la commande contient un Légendaire | 2 | cmdGoldLeg | |
| Prestige de la Fortune du Génie | 8 | geniePts | genie |
| Rôles par joueur à 2 et 3 joueurs | 2 | rolesFew | |
| Rôles par joueur à 4 et 5 joueurs | 1 | rolesMany | |
| Ingénieuse : points par commande Simple ou Rare validée | 2 | roles.ingenieusePts | ingenieuse |
| Ingénieuse : raretés qui comptent pour son bonus, à partir de Simple (2 = Simple et Rare) | 2 | roles.ingenieuseUpTo | |
| Ingénieuse : ingrédient récupéré au hasard, Légendaire compris (1 = oui, 0 = elle choisit, jamais un Légendaire) | 1 | roles.ingenieuseRandom | |
| Glaneuse : cartes Ingrédients piochées en plus | 2 | roles.glaneuseExtraDraw | |
| Glaneuse : sorts piochés par l'action Piocher | 0 | roles.glaneuseDrawSorts | |
| Glaneuse : points par commande Épique ou Légendaire | 3 | roles.glaneuseEpicLeg | glaneuse |
| Voleur : points par carte en main à la fin | 2 | roles.voleurHandPts | voleur |
| Radine : Ingrédients au coffre au plus | 4 | roles.radineChest | radine |
| Radine : pièces d'intérêts par Ingrédient au coffre | 1 | roles.radineIncome | radine |
| Radine : pièces par point | 1 | roles.radineDiv | radine |
| Radine : pièces de remise par carte achetée | 1 | roles.radineDiscount | radine |
| Archimage : points par sort inscrit dans son grimoire | 3 | roles.archimageBookPts | archimage |
| Alchimiste : points par difficulté différente | 2 | roles.alchimisteDistinct | alchimiste |
| Alchimiste : points en plus avec les 4 difficultés | 6 | roles.alchimisteAll | alchimiste |
| Alchimiste : transmutation en Légendaire permise (1 = oui, 0 = non) | 1 | roles.alchiToL | |
| Nécromancien : cartes ramenées par la goule | 1 | roles.necroGhoul | necromancien |
| Nécromancien : cartes de la défausse montrées par la goule (il en prend 1) | 2 | roles.necroGhoulPick | necromancien |
| Nécromancien : Occultes de remplacement par commande (Rituel) | 1 | roles.necroJoker | necromancien |
| Nécromancien : points par Occulte demandé par ses commandes validées | 1 | roles.necroOccPer | necromancien |
