# Fond du plateau de Potion (application en ligne)

Prompt pour générer le fond du plateau avec **ChatGPT**, dans la DA des cartes ([`prompt-da-cartes.md`](prompt-da-cartes.md)). État au 18/11 : **pour le proto, on garde un simple fond de planches** ([`da/plateau/fond-planches.webp`](da/plateau/fond-planches.webp), 1536 × 1024) ; les zones et les emplacements sont dessinés en CSS par l'interface. Le plateau illustré ci-dessous reste une piste pour plus tard (essai 1 bon à 80 %).

Fond de planches : bois noirci bleu nuit, 4 planches horizontales (joints vers y 250, 505 et 765), clous sur les bords. Prompt utilisé : « larges planches de bois sombre vues strictement du dessus… calme et peu contrasté… juste les planches, aucun texte », avec une carte Rôle jointe pour le style.

## Fond de planches répétable (texture)

Le premier fond se répète bien en hauteur mais montre une coupure verticale nette en largeur (planches coupées au bord, clous près des bords). Prompt pour une version qui se répète dans les deux sens : joindre `fond-planches.webp` + une carte Rôle.

```
Crée une texture répétable (seamless, tuilable) de planches de bois, carrée 1024 × 1024, dans le même style et les mêmes couleurs que la première image jointe : bois noirci bleu nuit, contours à l'encre bleu nuit, aplats, ombres en aplat, pas de dégradé ni de rendu 3D.

Règles pour que l'image se répète sans raccord visible quand on la pose côte à côte et l'une au-dessus de l'autre :
- exactement 4 planches horizontales de même hauteur (256 px chacune), séparées par des joints sombres réguliers ; le premier joint est collé au bord supérieur de l'image, et le bas de la dernière planche touche le bord inférieur ;
- chaque planche traverse toute la largeur, sans bout ni coupure verticale ; les veines qui sortent par le bord droit rentrent au même endroit par le bord gauche ;
- aucun clou, aucun nœud, aucune fente marquée à moins de 150 px des bords : les détails restent au centre de l'image, et il y en a peu (2 nœuds au plus, 4 clous au plus) pour que la répétition ne se voie pas ;
- aucune bordure, aucun cadre, aucun assombrissement des bords, même lumière partout.

Vue strictement du dessus, à plat. Calme et peu contrasté : des cartes seront posées dessus. Aucun texte.
```

**Résultat (18/11)** : [`da/plateau/texture-planches.webp`](da/plateau/texture-planches.webp), 1254 × 1254 (ChatGPT n'a pas respecté 1024), 4 planches. Raccords invisibles dans les deux sens (vérifié en mosaïque décalée). Afficher à sa taille réelle ou presque : `background: url(texture-planches.webp) 0 0 / 1254px repeat`. En dessous d'environ 800 px, les nœuds et les clous forment une grille qui se voit.

Vérifier en posant 4 copies côte à côte (en CSS : `background: url(fond.webp) 0 0 / 512px repeat`). S'il reste un raccord : Photopea, *Filtre > Autre > Décalage* de 512 px dans les deux sens, effacer la coupure au tampon, puis refaire le décalage inverse.

## Fichiers

- [`da/plateau/wireframe-annote.png`](da/plateau/wireframe-annote.png) (+ `.svg`) : zones et coordonnées, pour nous et pour l'intégration dans l'interface. **Ne pas le donner à ChatGPT** : il recopierait le texte et les hachures.
- [`da/plateau/guide-composition.png`](da/plateau/guide-composition.png) (+ `.svg`) : même mise en page en aplats, sans texte, **étals unis, sans emplacements**. C'est l'image à joindre au prompt.
- [`da/plateau/emplacements.png`](da/plateau/emplacements.png) (+ `.svg`) : calque transparent des **emplacements de cartes** (pioches, 6 items, 3 sorts, 2 défausses), au format carte exact, dans le style de la série (creux sombre, ombre en aplat, contour encre). À poser par-dessus l'image générée, aux mêmes coordonnées.

**Pourquoi un calque à part** (essais du 18/11) : ChatGPT ne respecte pas le format portrait des cartes pour les cases, et remplace la case de pioche par un objet (un coffre, un coffret de magicien). On ne lui demande donc plus de dessiner les emplacements : les étals sont générés unis, et les cases viennent du calque (Photopea, ou directement en CSS dans l'interface, qui connaît leurs coordonnées).

## Format et zones

- Image **1536 × 1024** (3:2, le format paysage de ChatGPT). L'écran l'affiche en `background-size: cover` : en 16:10 (1440 × 900) on perd 32 px en haut et en bas, en 16:9 (1920 × 1080, 1280 × 720) 80 px. **Tout le plateau tient entre y 80 et y 944.**
- Vue **strictement du dessus**, à plat, sans perspective : les cartes de l'interface sont posées dessus.

| Zone | Coordonnées (px, sur 1536 × 1024) | Ce qu'on y peint |
|---|---|---|
| Barre du haut | y 0–30 | herbe |
| Adversaires haut-gauche / haut-droite | x 200–720 et 816–1336, y 104–192 | terre battue unie |
| Adversaires gauche / droite | x 24–200 et 1336–1512, y 230–670 | terre battue unie |
| Étal du Commerçant | x 236–436, y 220–724 | plateau de bois clair **uni**, lanterne en haut à gauche. Emplacements (calque) : pioche Items en haut au centre, puis 6 cartes en 2 colonnes × 3 rangées, toutes 80 × 112 (63 × 88 mm) |
| Tableau des commandes | x 460–1076, y 220–640 | cadre en bois foncé, **intérieur en planches unies** (les 5 commandes et la pioche Commandes sont posées par l'interface) |
| Étal du Magicien | x 1100–1300, y 220–724 | nappe violette **unie**, bougies sur les bords gauche et droit. Emplacements (calque) : pioche Sorts en haut, puis 3 cartes en colonne au centre (x 1160–1240), 80 × 112 |
| Tombe des défausses | x 600–936, y 648–776 ; **deux fosses** : x 626–762 et 774–910, y 660–764 | deux fosses creusées côte à côte, séparées par une bande de terre, terre remuée autour, pas de pelle ; deux défausses **en paysage, face à face** (le haut de chaque carte tourné vers le centre) : Items à gauche (x 640–752), Sorts à droite (x 784–896), cartes de 112 × 80, y 672–752 |
| Ma zone | y 790–1024, toute la largeur | terre battue unie et sombre, aucun objet (la main déborde vers le haut) |

**Le sol est de l'herbe**, sauf sous les **zones de cartes** (les 4 adversaires et ma zone) : là, des plaques de **terre battue**, comme usée par le passage, unie et peu contrastée, sans caillou ni touffe. L'interface y pose des cartes et du texte, il faut qu'ils restent lisibles. Les bords des plaques de terre sont irréguliers, l'herbe y mord un peu. Les détails (touffes plus hautes, cailloux, racines, champignons, petites fleurs) vont dans l'herbe, entre les zones et sur les bords.

## Choix de DA

- Même trait que les cartes : **contours épais bleu nuit à l'encre, aplats, ombres en aplat plus sombre**, pas de dégradé ni de rendu 3D.
- **La nuit, au clair de lune** : herbe vert sombre un peu bleuté, terre brun-gris, couleurs éteintes. Le fond doit rester **plus sombre et moins saturé que les cartes**, sinon elles se perdent (l'interface est en bleu nuit).
- Pas de lune dans le ciel (vue du dessus), mais la lumière froide de la lune ; une ou deux sources chaudes au plus (une lanterne sur l'étal du Commerçant, des bougies sur celui du Magicien). C'est la « touche vive ».
- Les deux étals se distinguent comme les rôles, par leur matière : bois clair, sacs de jute et paille pour le Commerçant ; bois noirci, nappe violette et petites étoiles brodées pour le Magicien.
- La tombe : la seule chose « inquiétante », conte sombre mais pas macabre (pas d'os ni de crâne, pas de pelle). Deux fosses, une par défausse.
- **Aucun texte**, aucun chiffre, aucun personnage.

## Prompt

Joindre **guide-composition.png** (jamais le calque ni le wireframe) + 2 cartes Rôle en référence de style (Voleur pour l'étal, Alchimiste pour le rendu), puis :

```
Voici un guide de composition (la première image) et deux cartes de mon jeu de société en référence de style.

Crée le fond du plateau de jeu, en image paysage 1536 × 1024, en respectant EXACTEMENT la composition du guide : chaque forme du guide garde sa place, sa taille et ses proportions. Le guide n'est qu'un plan : ne recopie pas ses couleurs plates, dessine les vrais objets.

Vue strictement du dessus, à plat, comme une photo prise à la verticale au-dessus d'une table : aucune perspective, aucun horizon, aucun ciel.

Style : exactement celui des cartes jointes — même dessinateur, contours épais bleu nuit irréguliers comme à l'encre au pinceau, grands aplats, ombres en aplat plus sombre, pas de dégradé ni de rendu 3D. Ambiance conte sombre, la nuit, sous une lumière de lune froide.

Ce que représente chaque forme du guide :
- le fond vert : une prairie d'herbe vue du dessus, herbe courte et dense, avec çà et là des touffes plus hautes, quelques cailloux, petites fleurs et champignons ;
- les plaques brunes (deux en haut, une de chaque côté, toute la bande du bas) : de la terre battue nue, usée par le passage, aux bords irréguliers où l'herbe mord un peu. Cette terre doit rester unie, calme et peu contrastée, sans caillou ni touffe : rien n'y est posé, des cartes y seront ajoutées par-dessus. Il n'y a de la terre nue que dans ces plaques ;
- le grand rectangle au centre : un grand tableau en bois foncé posé au sol, cadre épais avec des clous en fer forgé, intérieur fait de larges planches unies, vides, sans objet ni dessin ;
- le rectangle de gauche : le plateau d'un étal de marchand vu du dessus, en larges planches de bois clair, avec un rebord en bois. Le plateau est VIDE et UNI : aucun objet, aucune caisse, aucun coffre, aucun casier, aucune case, aucune séparation. Seul objet : une petite lanterne allumée, exactement à l'endroit du rond jaune du guide, en haut à gauche ;
- le rectangle de droite : une table de magicien vue du dessus, couverte d'une nappe violet nuit tendue, avec quelques petites étoiles brodées seulement sur la bordure de la nappe. Le centre de la nappe est VIDE et UNI : aucun objet, aucun coffret, aucun coffre, aucune case, aucun cadre. Seuls objets : quatre petites bougies allumées, exactement aux ronds jaunes du guide, sur les bords gauche et droit ;
- les deux formes sombres en bas au centre : deux petites fosses fraîchement creusées vues du dessus, côte à côte, rectangulaires, sombres et vides, séparées par une étroite bande de terre, entourées d'un bourrelet de terre remuée. Aucun outil, pas de pelle, pas d'os ni de crâne.

Important : les étals et le tableau sont vides, comme avant l'ouverture du marché. Des cartes seront posées dessus plus tard, donc ne dessine aucun emplacement, aucun objet en forme de carte ou de boîte.

Palette : bruns, gris-bleus et verts éteints de nuit, plus sombre et moins saturé que les cartes jointes. Les seules touches chaudes sont la lanterne et les bougies.
Aucun texte, aucune lettre, aucun chiffre, aucun personnage.
```

## Retouches utiles

- Perspective qui revient : « vue strictement à la verticale, comme un plan : les côtés des étals et du tableau ne doivent pas être visibles ».
- Zones encombrées : « retire tous les objets, cailloux et touffes des plaques de terre : terre battue unie seulement ».
- Trop de terre : « le sol est de l'herbe partout, la terre nue n'apparaît que dans les plaques brunes du guide ».
- Objets ou cases sur les étals : « les étals sont vides : enlève le coffre, le coffret et toutes les cases ; seulement des planches unies (Commerçant) et une nappe unie (Magicien), plus la lanterne et les bougies ».
- Trop clair ou trop saturé : « même image, plus sombre et plus désaturée, lumière de nuit ».
- Positions qui dérivent : ne pas retoucher, regénérer avec le guide joint. Si un seul élément est bon (la tombe, un étal), le détourer et le recomposer soi-même sur un sol uni (Photopea) aux coordonnées du tableau ci-dessus.

## Essai 1 (18/11) : à garder et corriger sur place

[`da/plateau/essais/essai-1.webp`](da/plateau/essais/essai-1.webp). **Bon** : style, herbe, plaques de terre, tableau, positions conformes au guide. **Raté** : ChatGPT dessine quand même des casiers dans les étals (il ignore « vide » : un « étal » appelle des casiers), occupe la place des pioches (tissu et lanterne à gauche, draperie à droite) et ne fait qu'une fosse.

Leçon : les consignes négatives (« pas de… », « vide ») ne marchent pas. Il faut décrire ce qu'on veut voir, et **ne pas regénérer** une image bonne à 80 % : on corrige zone par zone avec l'outil de **sélection** de ChatGPT (ouvrir l'image, « Sélectionner », peindre la zone, puis écrire la consigne). Une zone par message.

Puisqu'il dessine volontiers des casiers presque au format carte (≈ 80 × 102), on s'en sert : on lui demande une case de plus pour la pioche au lieu de lui interdire les cases.

**Retouche A — pioche du Commerçant** (sélectionner le haut de l'étal, tissu et lanterne compris) :
```
Dans la zone sélectionnée : les mêmes planches de bois clair que l'étal, avec au centre une case en bois vide, exactement identique aux six cases du dessous, mais sans paille, et de la même taille qu'elles. La petite lanterne est posée dans le coin en haut à gauche, à côté de la case. Même style, mêmes contours.
```

**Retouche B — pioche du Magicien** (sélectionner la draperie du haut de la nappe) :
```
Dans la zone sélectionnée : la même nappe violette étoilée, à plat, et au centre une case vide encadrée de bois sombre, exactement identique aux trois cases du dessous, alignée au-dessus d'elles et de la même taille. Même style, mêmes contours.
```

**Retouche C — deux fosses** (sélectionner la fosse et sa terre) :
```
Dans la zone sélectionnée : deux petites fosses rectangulaires côte à côte, de même taille, séparées au milieu par une bande de terre tassée de la largeur d'un doigt, entourées du même bourrelet de terre remuée. Même style, mêmes contours.
```

Si une retouche dérive, la refaire en sélectionnant une zone un peu plus grande. En dernier recours : Photopea (cloner une case existante pour faire la pioche, cloner le bourrelet de terre pour couper la fosse en deux).

Une fois l'image finie, on **relève les vraies coordonnées des cases** sur l'image et on les reporte dans l'interface (et dans `emplacements.svg` si on garde le calque) : les cartes s'y posent, réduites à la taille des cases.

## Assemblage

1. Mettre l'image générée à 1536 × 1024 et vérifier que les étals, le tableau et la tombe tombent sur les formes du guide (calque du guide à 50 % d'opacité par-dessus). Recaler si besoin (déplacer ou étirer un étal).
2. Poser `emplacements.png` par-dessus, en mode normal. Si les creux sont trop marqués, baisser l'opacité du calque (60–80 %) ou le passer en mode Produit.
3. Exporter le fond. Pour l'interface, garder aussi une version **sans** le calque : les emplacements peuvent être dessinés en CSS, ce qui permet de les faire briller (case cliquable, pioche vide).

## Variante plus sûre : en pièces détachées

Si ChatGPT ne tient pas la composition, générer séparément, chacun sur fond blanc uni, vu du dessus : l'herbe seule (texture qui se répète), une plaque de terre battue, le tableau, les deux étals, la tombe. Puis les assembler aux coordonnées ci-dessus. Plus de travail, mais les zones sont exactes et chaque pièce peut servir dans l'interface (l'étal peut être un élément séparé du fond).

## Carrefour : popup du début de tour (24/11)

Image de la popup « Piocher ou aller au marché » : la forêt à gauche (piocher), le village et son marché à droite. Dans l'appli : [`app/client/public/img/carrefour.webp`](../app/client/public/img/carrefour.webp) (1650 × 921, depuis `essai-1`). Originaux : [`da/plateau/carrefour/`](da/plateau/carrefour/) (`essai-1.png` retenu, `essai-2.png` : variante, panneau plus centré).

Générée avec **OpenArt, Nano Banana Pro en image2image, 2K, 16:9** (40 crédits l'image), projet OpenArt « Potion », 5 références jointes : Glaneuse (forêt), Voleur (marché de nuit), Gobelin, Archimage, Herbe. Le centre (le panneau des commandes s'y pose) et les 20 % du bas (les boutons) sont demandés calmes et sombres.

```
The five attached images are finished cards from my board game series: use them only as the style reference (do not copy their frames, ribbons or plaques). Create a wide landscape illustration from the same series, by the same illustrator, at the same level of detail: thick, slightly irregular navy-black brush-ink outlines, flat colour areas with at most one darker flat shadow, large simple angular shapes, no gradients, no 3D rendering, no realistic lighting. Dark fairy-tale night mood, slightly eerie but cosy, never gory. Full bleed, no border, no frame.

Scene: a crossroads at night seen from a dirt path in the foreground, the path splits in two.
- LEFT HALF: a deep, mysterious forest — tall twisted dark trees, ferns, glowing orange mushrooms, roots, a narrow trail disappearing between the trunks. This is where you go to gather ingredients.
- RIGHT HALF: a small medieval village on a gentle hill — crooked half-timbered houses with pointed roofs, warm lit windows, and in front a lively night market: a few wooden stalls with striped cloth awnings, hanging lanterns, jars and potion bottles on the counters, a merchant's cart. This is where you go to shop.
- CENTRE: the fork of the path, kept calm, dark and simple (a wooden signpost with two blank boards pointing left and right, low grass), because an interface panel will be placed over the middle third of the image.
- SKY: deep navy night sky with a large pale full moon above the centre, a few stars.
- BOTTOM 20%: calm dark ground (the path and grass in deep shadow), low detail, because buttons will be placed over it.
No characters, no people, no animals except maybe one small crow on the signpost.

Palette: dark navy, blue-greys, forest greens and dark browns like the references; the forest's vivid accent is the orange of the mushrooms, the village's vivid accent is the warm amber of the lanterns and windows. Both halves equally important and balanced.
No text, no letters, no numbers, no symbols on the signpost or anywhere, no watermark.
```
