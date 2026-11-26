# Direction artistique des cartes de Potion

Référence de la DA et prompts pour générer les cartes (ChatGPT, puis OpenArt pour les Sorts). État au 19/11 : Rôles, Ingrédients, Objets et les 13 Sorts sont faits ; les Commandes sont en cours.

Cartes finales : [`docs/da/roles/`](da/roles/) (PNG transparents, fond blanc retiré) , [`docs/da/ingredients/`](da/ingredients/) et [`docs/da/objets/`](da/objets/). Les Ingrédients sont les copies envoyées dans la conversation (compressées, fond noir non détouré, sans les retouches Minéral et Occulte proposées) : garder les originaux ChatGPT pour l'impression.

---

## 1. Méthode de travail

- **Un fil ChatGPT par série** (Rôles, Ingrédients…). Le modèle garde mieux le style tant qu'on reste dans le même fil.
- **Joindre 2 ou 3 cartes déjà validées en référence de style** dans chaque nouveau prompt. C'est ce qui tient le mieux la cohérence. Bonnes références : Alchimiste, Voleur, Radine.
- **Une carte par message.** Quand une carte est bonne, la retoucher avec de petites demandes (« même carte exactement, mais… »).
- **Si le rendu dérive** (trop détaillé, trop réaliste), ne pas retoucher : regénérer de zéro avec les références jointes. Une retouche garde le rendu d'origine.
- **Ne jamais laisser l'IA écrire le texte.** On génère des zones vides et on pose le texte soi-même (Figma, Photopea).
- **Cadres identiques** (Ingrédients) : générer un seul cadre, puis recolorer soi-même pour les autres familles. Même avec « garde exactement ce cadre », ChatGPT redessine un peu.
- Les PNG de `docs/da/roles/` sont détourés à partir des copies envoyées dans la conversation, donc compressées. Garder les originaux téléchargés depuis ChatGPT pour l'impression.

## 2. Règles de la série (toutes les cartes)

### Trait et rendu
- Contours épais **noir / bleu nuit**, un peu irréguliers, comme à l'encre au pinceau.
- **Aplats uniquement** : pas de dégradé, pas de rendu 3D, pas de lumière réaliste, au plus une ombre en aplat plus sombre.
- **Grandes formes simples et anguleuses**, tissus découpés en lambeaux, rapiéçages. Peu de détails fins : ni dentelle, ni motifs minutieux.
- Ambiance **conte sombre**, un peu inquiétante mais attachante, jamais gore. Toujours la **nuit**, avec la lune quelque part.

### Personnages
- **Jamais de visage** : une ombre noire avec **deux points jaunes lumineux** pour les yeux, ou deux yeux ronds lumineux derrière un masque. (Exception : le Nécromancien a les yeux verts, sa couleur d'accent.)
- **Mains sombres, longues et osseuses**, jamais couleur chair réaliste.
- Chaque rôle a **une silhouette reconnaissable par sa coiffe ou un accessoire** (capuche, chapeau pointu, masque à bec, tricorne, bonnet à lunettes, chapeau fleuri, panier).
- Un élément **dépasse devant la bordure supérieure** (capuche, chapeau, fleurs, pie, panier) : c'est la signature des Rôles.
- Souvent un **animal compagnon** : corbeau, goule, pies, hibou mécanique.

### Couleur
- **Une teinte dominante par carte**, et **une seule touche vive** (deux au maximum).
- Les teintes et touches vives ne se répètent pas d'un rôle à l'autre (voir le tableau ci-dessous).

## 3. Cartes Rôle (faites)

### Mise en page
- **Full art** : l'illustration remplit toute la carte, d'un bord à l'autre.
- Fine **bordure** de bois clair craquelé, avec un liseré intérieur rouge sombre.
- **Pas de médaillon** (il n'a rien à afficher sur un Rôle).
- Dans le tiers inférieur : un **ruban** pour le nom, puis une grande **plaque** pour la description. Ce sont des zones réservées au texte : aplat crème totalement uni, sans texture ni décor, et rien ne passe devant.

### Les 7 rôles

| Rôle (nom affiché) | Nom interne | Silhouette | Teinte | Touche vive | Ce que l'image raconte |
|---|---|---|---|---|---|
| Nécromancien | `Nécromancien` | capuche, lanterne, corbeau, goule | gris-bleu brumeux | vert pâle | la goule ramène un objet (une couronne) |
| Archimage (sorcière cosmique) | `Archimage` | chapeau pointu, robe étoilée | violet nuit | or pâle et violet | sort d'une main, malédiction de l'autre, cartes de sort qui flottent |
| Alchimiste | `Alchimiste` | masque à bec, capuche de cuir | brun rouille | rouge braise | une feuille qui se change en cristal (transmutation) |
| Glaneuse | `Aventurier` | hag des bois, énorme panier | vert forêt | orange des champignons | panier plein (pioche plus), tend une trouvaille (revend) |
| Voleur | `Voleur` | tricorne à plumes de pie | noir ardoise | ambre doré | les pies chipent des objets sur un étal (Larcin) |
| Ingénieuse | `Crafteur` | bonnet de cuir, lunettes de soudeur, bras mécanique, hibou | laiton doré | bleu électrique | la pince garde un ingrédient de la potion terminée |
| Radine | `Curieux` | chapeau fleuri à voilette, coffre-fort (clin d'œil à Hetty Green) | bordeaux pourpre | or des pièces | empile ses pièces, main posée sur le coffre-fort |

Les noms affichés **Glaneuse**, **Ingénieuse** et **Radine** (au féminin) sont nouveaux (le Voleur, un temps « Chapardeuse », a repris son nom le 20/11) : à reporter dans les règles, la liste des cartes et le simulateur. Les noms internes du code ne changent pas.

### Prompt de base d'une carte Rôle

Joindre 2 ou 3 cartes Rôle en référence, puis :

```
Voici des cartes de ma série, en référence de style. Crée une nouvelle carte Rôle qui respecte exactement leur style : même bordure, même ruban, même plaque de description, mêmes contours épais, grands aplats simples et anguleux, tissus découpés en lambeaux, peu de détails fins. Sans médaillon.
Règle de la série : on ne voit jamais le visage, seulement une ombre noire avec deux points jaunes lumineux pour les yeux. Les mains sont sombres, longues et osseuses.

Personnage : [silhouette, coiffe, tenue, pose, accessoire qui montre le pouvoir]. [Élément] dépasse légèrement devant la bordure supérieure.

Décor : [lieu] la nuit, peu d'objets.

Palette : teinte dominante [teinte] ; la seule touche vive est [couleur] ([sur quels objets]).
```

### Retouches utiles
- Trop détaillé : « simplifie : grands aplats, moins de détails, même rendu que les cartes de référence ».
- Texte masqué : « rien ne doit chevaucher le ruban et la plaque de description, seul le haut de la carte peut être débordé ».
- Zones de texte texturées : « les deux zones de texte doivent être un aplat crème totalement uni, comme une étiquette vierge ».
- Visage visible : « on ne voit plus son visage : ombre noire avec seulement deux petits points jaunes lumineux à la place des yeux ».

## 4. Cartes à faire

### Code couleur des familles d'ingrédients

| Famille | Couleur | Hex indicatif | Icône |
|---|---|---|---|
| Herbe | vert mousse | #6E8B3D | feuille |
| Minéral | bleu ardoise | #4F7C8C | cristal |
| Occulte | violet prune | #6B3F69 | crâne ou œil |
| Légendaire | or ambré | #C9952B | étoile ou flamme |

Couleurs un peu éteintes pour aller avec le bois ; l'icône double la couleur (lisibilité, daltonisme).

### Ingrédient
Bordure épaisse teintée de la couleur de la famille, très grande fenêtre d'illustration, petit bandeau en bas pour le nom de la famille, médaillon d'icône en haut à gauche. Un seul design par famille.

```
Crée un cadre vide de carte à jouer pour un jeu de société de sorcellerie : la carte Ingrédient. Seulement l'habillage, sans illustration ni texte.
Format : carte portrait aux coins arrondis (proportions 63 × 88 mm), vue de face, à plat, sans perspective, sur fond blanc uni.
Même style que les cartes jointes : contours bleu nuit, aplats, bois clair craquelé.
- une bordure épaisse et marquée, en bois teinté vert mousse (#6E8B3D), un peu éteint ;
- une très grande fenêtre d'illustration qui occupe presque toute la carte, remplie d'un aplat blanc uni ;
- en bas, à l'intérieur de la bordure, un bandeau horizontal assez fin pour le nom de la famille, intérieur crème uni ;
- en haut à gauche, un petit médaillon rond vide dans la bordure, pour l'icône de la famille.
Quelques gravures discrètes dans les coins de la bordure. Aucun texte, aucune lettre, aucun chiffre.
```

Puis recolorer la bordure soi-même pour Minéral, Occulte et Légendaire.

#### Illustrations des 4 ingrédients (décor commun : l'étagère)

Les quatre cartes montrent **la même étagère d'apothicaire la nuit**, au même cadrage ; seul l'objet posé au centre change. Ça fait une série qu'on reconnaît d'un coup d'œil, et la couleur de la famille n'apparaît que sur l'objet (la « touche vive » de la carte).

| Famille | Objet au centre | Touche vive |
|---|---|---|
| Herbe | une botte d'herbes séchées liée d'une ficelle, quelques feuilles tombées | vert mousse |
| Minéral | un petit tas de pierres brutes et un cristal pointu | bleu ardoise |
| Occulte | un bocal fermé de cire, une patte d'oiseau griffue flottant dedans | violet prune |
| Légendaire | une énorme écaille de dragon (variante : un croc qui suinte un venin) qui déborde de l'étagère | or ambré |

Premier essai (18/11) raté : bordure verte épaisse, rendu trop simple, façon icône, et herbes géantes posées sur une table. La cause : le prompt disait « aucune texture, peu de détails » et décrivait un cadre différent de celui des Rôles. Le prompt ci-dessous reprend le cadre des Rôles (bois clair, liseré dans la couleur de la famille) et demande le même niveau de détail.

Ordre conseillé : faire **Herbe** d'abord, jusqu'à ce qu'elle soit parfaite. Ensuite, pour chaque autre famille, **nouveau message** avec la carte Herbe validée jointe + 1 carte Rôle, et le prompt « même carte » ci-dessous. Si le cadre ou l'étagère dérivent trop, garder seulement l'objet et le recomposer soi-même sur le cadre et le fond de la carte Herbe (Photopea).

**Prompt 1 — Herbe (joindre Alchimiste + Radine en référence) :**

```
Voici des cartes de ma série. Crée une carte Ingrédient qui semble sortir du même jeu : même dessinateur, même niveau de détail, même rendu que ces cartes. Ce n'est pas une icône simplifiée, c'est une vraie scène illustrée comme sur les cartes jointes (pierres du mur dessinées, bois avec ses veines, objets variés à l'arrière-plan).

Cadre : exactement le même que les cartes jointes — la même fine bordure de bois clair craquelé, le même liseré intérieur, mais le liseré est vert mousse (#6E8B3D) au lieu de rouge. En bas, le même ruban que les cartes jointes (bande crème aux extrémités repliées en queue d'aronde, aplat crème uni, vierge), mais sans la grande plaque de description en dessous : l'illustration continue sous le ruban jusqu'à la bordure. En haut à gauche, un petit médaillon rond vert mousse, vide, cerclé de bois clair, placé à l'intérieur de l'illustration, un peu décalé de la bordure (il ne la touche pas).

Illustration (full art, d'un bord à l'autre comme les cartes jointes) : gros plan sur une étagère d'apothicaire en bois sombre, la nuit, contre un mur de pierre. Plusieurs planches. Sur les planches, en arrière-plan : fioles poussiéreuses, pots fermés de tissu, un vieux livre, une bougie allumée qui donne une lumière chaude. Au fond, une petite fenêtre en ogive avec le croissant de lune.
Au centre, sur la planche du milieu : une botte d'herbes séchées liée par une ficelle, posée à plat, de taille normale (elle tient sur la planche, elle n'envahit pas la carte), quelques feuilles tombées à côté. Pas de personnage.

Palette : les mêmes bruns, gris-bleus et lumière de bougie que les cartes jointes ; la touche vive est le vert mousse des herbes.
Aucun texte, aucune lettre, aucun chiffre.
```

**Prompt 2 — Minéral, Occulte, Légendaire (nouveau message, joindre la carte Herbe validée + Alchimiste) :**

Carte Herbe validée le 18/11 : ruban des Rôles, médaillon en haut à droite avec une feuille, botte d'herbes au centre. Les trois autres cartes partent de celle-ci.

Chaque famille a **sa propre étagère** : on garde la composition (trois planches, bougie à gauche, fenêtre en ogive en haut, objet principal sur la planche du milieu), mais les objets du fond sont ceux de la famille. Comme ChatGPT redessine alors toute la scène, ça ne sert à rien de demander « la même carte exactement » : on demande la même mise en page.

```
Voici la carte Ingrédient Herbe de ma série, et une carte Rôle en référence de style.
Crée la carte Ingrédient [FAMILLE] avec exactement la même mise en page et le même style que la carte Herbe : même cadre en bois clair craquelé, même ruban crème vierge en bas, même médaillon en haut à droite décalé de la bordure, mêmes contours, même niveau de détail.

Même composition : une étagère d'apothicaire à trois planches contre un mur de pierre la nuit, une fenêtre en ogive avec le croissant de lune en haut, une bougie allumée à gauche sur la planche du milieu, l'objet principal au centre de la planche du milieu, à la même taille que la botte d'herbes.

Changements :
- le liseré intérieur et le médaillon sont [COULEUR] ([HEX]) ; dans le médaillon, [ICÔNE] en silhouette crème simple, dessinée comme la feuille de la carte Herbe ;
- objet principal : [OBJET] ;
- les objets des étagères sont ceux d'un [THÈME] : [OBJETS DU FOND]. Plus de pots de confiture, de champignons, de lierre ni de plantes ;
- la touche vive de la carte est le [COULEUR] de l'objet principal ; le reste garde les bruns, gris-bleus et la lumière de bougie de la carte Herbe.

Aucun texte, aucune lettre, aucun chiffre.
```

Valeurs à reporter :

- **Minéral** — bleu ardoise (#4F7C8C) — icône : un cristal
  - Objet : « un petit tas de pierres brutes anguleuses avec un cristal pointu dressé au milieu ».
  - Thème : cabinet de minéralogiste. Objets du fond : « des géodes coupées en deux, des amas de cristaux, des blocs de minerai brut, des galets dans une coupelle, un bocal de sable et de gravier, un petit marteau et un burin, une balance à plateaux, une loupe, le mortier en pierre ».
- **Occulte** — violet prune (#6B3F69) — icône : un œil
  - Objet : « un bocal en verre fermé par un bouchon et de la cire, dans lequel flotte une patte d'oiseau noire et griffue, dans un liquide violet prune ».
  - Thème : réserve de sorcière. Objets du fond : « un crâne d'animal, des bocaux avec des yeux et des racines tordues, des plumes noires, des os, des bougies noires, une chauve-souris séchée suspendue, des fils et des épingles ».
- **Légendaire** — or ambré (#C9952B) — icône : une étoile
  - Objet : « une énorme écaille de dragon, plus grande que l'étagère, posée debout, qui déborde un peu de la planche et passe devant la bordure supérieure ». Variante : « un énorme croc de dragon posé sur la planche, dont la pointe suinte une goutte de venin ». Seul le Légendaire déborde du cadre : ça le distingue des trois autres, comme les coiffes des Rôles.
  - Thème : trésor de chasseur de monstres. Objets du fond : « un coffret entrouvert, une corne torsadée, une plume de phénix sous cloche, un œuf à la coquille écailleuse, une vieille carte roulée, une dague ancienne ».

Retouche du ruban et du médaillon (deuxième essai Herbe, 18/11 : bon rendu, mais bandeau rectangulaire et médaillon collé au coin) : joindre aussi un rognage du ruban d'une carte Rôle, puis :

```
Même carte exactement, avec seulement deux changements :
1. Remplace le bandeau crème du bas par le ruban de l'image jointe : bande crème aux extrémités repliées en queue d'aronde, mêmes proportions, aplat crème uni et vierge. Il est posé par-dessus l'illustration, qui continue derrière et sous le ruban.
2. Le médaillon vert reste en haut à gauche, mais déplace-le vers l'intérieur de l'illustration, un peu décalé de la bordure, pour qu'il ne la touche plus. Garde-le vide, cerclé de bois clair.
```

Retouches utiles : « l'objet doit être plus grand et occuper le centre de la carte » ; « les fioles du fond doivent rester sombres, sans couleur vive » ; « le médaillon et le bandeau doivent être un aplat crème totalement uni ».

### Objet (faits le 18/11)

Les 6 cartes sont dans [`docs/da/objets/`](da/objets/). Ce que ChatGPT a gardé d'une carte à l'autre, et qui sert de référence pour la suite : l'intérieur de la boutique (lanterne suspendue à gauche, fenêtre en ogive en haut à droite, étagères de bocaux, livres et mortier à gauche), l'objet posé au centre du comptoir, et le médaillon noir à la bourse crème. Seules variations voulues : la pleine lune à la fenêtre sur l'Eau de pleine lune, et le Génie qui monte au-dessus du décor.

- Même mise en page que les Rôles : full art, ruban pour le nom, grande plaque crème pour l'effet.
- Cadre : la même bordure « papier » (bois clair craquelé), avec un **liseré intérieur noir** au lieu du rouge des Rôles.
- Médaillon en haut à droite, décalé de la bordure comme sur les Ingrédients : fond noir, **icône d'une bourse** en silhouette crème.
- Décor commun : **le comptoir du commerçant la nuit** (on achète les Objets chez lui). Comptoir en bois sombre, lanterne, étagères de marchandises floues derrière, lune par une fenêtre. L'objet est posé au centre du comptoir, au-dessus du ruban. Pas de personnage, sauf le Génie qui sort de sa bouteille.
- Touche vive : la couleur propre à l'objet. Pas de vert mousse, bleu ardoise, violet prune ni or ambré en grande surface, pour ne pas confondre avec les familles d'ingrédients (l'or des pièces reste permis en petit).

Prompt de base (joindre Radine pour le ruban et la plaque, et la carte Occulte pour le médaillon) :

```
Voici des cartes de ma série, en référence de style. Crée une carte Objet qui sort du même jeu : même dessinateur, même niveau de détail, mêmes contours épais, mêmes aplats.

Mise en page : exactement celle de la carte Rôle jointe (la Radine) — même fine bordure de bois clair craquelé, même ruban crème vierge, même grande plaque de description crème vierge en dessous, illustration full art au-dessus. Seul changement du cadre : le liseré intérieur est noir au lieu de rouge.
En haut à droite, le même médaillon que la carte Ingrédient jointe, décalé de la bordure, mais à fond noir avec une petite bourse en silhouette crème simple.

Illustration : le comptoir en bois sombre d'un commerçant de sorcellerie, la nuit. Derrière, des étagères de marchandises dans la pénombre, une lanterne allumée qui donne une lumière chaude, une petite fenêtre avec le croissant de lune. Au centre du comptoir, grand et bien en évidence : [OBJET]. Pas de personnage.

Palette : bruns sombres, gris-bleus et lumière de lanterne ; la touche vive est [COULEUR] ([sur quoi]).
Les deux zones de texte sont un aplat crème totalement uni, rien ne passe devant. Aucun texte, aucune lettre, aucun chiffre.
```

| Objet | [OBJET] | Touche vive |
|---|---|---|
| Chaudron | un petit chaudron de fonte noire sur trois pieds, une fumée blanche qui s'en échappe en volutes | rouge braise des braises sous le chaudron |
| Ticket promo | un ticket de papier jauni, déchiré d'un côté, fermé d'un sceau de cire, posé sur une pile de cartes de sort | rouge du sceau de cire |
| Eau de pleine lune | une fiole ronde au bouchon de liège, pleine d'une eau argentée qui reflète une pleine lune | blanc argenté lumineux de l'eau |
| Pierre philosophale | une pierre rouge taillée, posée sur un petit coussin, qui rayonne doucement | rouge rubis de la pierre |
| Bourse de composants | une bourse de cuir ouverte qui déborde de cartes et de petits ingrédients | orange cuivré du cuir |
| Génie en bouteille | une bouteille ventrue débouchée, d'où sort une fumée qui forme une silhouette avec deux yeux jaunes lumineux (exception : un personnage) | bleu turquoise de la fumée |

### Sort (générés le 19/11 avec OpenArt)

Les fonds sont dans [`docs/da/sorts/fond/`](da/sorts/fond/) (PNG 1696 × 2528, 2:3, fond non détouré) ; depuis la V2.4, Corneille et Flamme éternelle sont des Objets et leurs fonds sont dans [`docs/da/objets/fonds/`](da/objets/fonds/). Générées avec **OpenArt, modèle Nano Banana Pro en image2image, 2K, 2:3** (40 crédits l'image), avec 5 références jointes à chaque fois : Alchimiste, Archimage, Voleur, Herbe, Minéral (déjà importées sur OpenArt). La formule Starter ne lance que 4 images à la fois : envoyer par vagues de 4.

Choix de Vincent : **ni ruban, ni plaque de description, ni médaillon**. Le nom et l'effet seront posés en texte crème directement sur l'image ; pour ça, **les 40 % du bas de la carte sont une zone sombre et vide** (sol, ombre, brume), et le sujet tient dans les 60 % du haut.

- Cadre : la même fine bordure de bois clair craquelé, coins arrondis. **Liseré intérieur selon la famille** : cramoisi pour les attaques, argent pour les défenses (consommables et permanentes), cuivre pour les utilitaires. C'est le seul indice du type, en plus du texte.
- Touche vive : une par carte, différente d'une carte à l'autre.

Prompt de base (en anglais, Nano Banana le suit mieux) :

```
The five attached images are finished cards from my board game series: use them as the style reference. Create a new card from the same series: a Spell card called "[NOM]". Same illustrator, same level of detail as the references: thick, slightly irregular navy-black brush-ink outlines, flat colour areas with at most one darker flat shadow, large simple angular shapes, rags and fabric cut in angular tatters, dark fairy-tale night mood, the moon visible somewhere.

Frame: exactly the frame of the reference cards — a portrait card with clearly rounded corners, a thin border of pale cream cracked wood with a thick dark outline, and a thin inner pinstripe, here in [deep crimson red / pale silver / burnished copper]. Unlike the references, the card has no ribbon, no name banner, no description plaque and no medallion or badge: only the illustration inside the thin border. The bottom 40% of the card is a calm, dark, low-detail continuation of the scene ([SOL], deep navy night shadow), empty of objects, so that light cream text can later be printed directly on it. The focal subject sits in the upper 60% of the card.

Scene: [SCÈNE]

Palette: dark browns, blue-greys and navy like the references; the single vivid accent is [TOUCHE VIVE].
No text, no letters, no numbers, no symbols, no watermark.
```

La phrase « Frame: exactly the frame… clearly rounded corners… » a été ajoutée après la première vague : sans elle, Gobelin et Allume-feu sont sortis avec des coins carrés et un autre cadre.

| Fichier | Sort | Famille (liseré) | Scène | Touche vive |
|---|---|---|---|---|
| `souffle-glace` | Souffle glacé | Attaque (cramoisi) | un souffle de glace gèle le feu sous un chaudron | bleu glacier |
| `surchauffe` | Surchauffe | Attaque | le chaudron déborde, une feuille et un cristal sont projetés en flammes | orange braise |
| `invisibilite` | Invisibilité | Attaque | un voleur translucide tire une carte d'une sacoche dans une taverne | blanc spectral |
| `gobelin` | Gobelin | Attaque | un gobelin s'enfuit sur les toits avec une bourse | or des pièces |
| `allume-feu` | Allume-feu | Défense (argent) | une main approche une allumette du bois sous un chaudron, le givre des bûches fond | orange des flammes |
| `parchemin` | Parchemin de protection | Défense | un parchemin dresse un bouclier devant une bourse, une griffe de gobelin rebondit | jaune pâle |
| `detection` | Détection des invisibles | Défense | une lanterne à lentille révèle un voleur invisible dans son faisceau | jaune citron |
| `corneille` | Corneille à 3 yeux | Défense permanente | une corneille garde un coffre et une bourse | rouge des 3 yeux |
| `flamme-eternelle` | Flamme éternelle | Défense permanente | un brasero brûle sous la neige dans une chapelle en ruine | or blanc de la flamme |
| `mimic` (V2.4, Objet) | Mimic | Défense permanente | dans une échoppe, parmi des pièces et des ingrédients, une bourse de cuir vivante ouvre une gueule à dents pointues et langue pendante sur une main griffue qui entre par le bord de la carte (1er essai du 26/11 écarté : rebord de tour et gobelin entier, trop proche de la Corneille ; références : Corneille, Troc, Distraction, Invisibilité ; fond rangé dans `docs/da/objets/fonds/mimic.png`) | rouge de la langue |
| `assistant-stagiaire` | Assistant stagiaire | Utilitaire (cuivre) | une apprentie porte une pile d'objets qui menace de tomber | orange de l'écharpe |
| `troc` | Troc | Utilitaire | deux paires de mains échangent des cartes contre une fiole au comptoir | bleu canard |
| `distraction` | Distraction | Utilitaire | un farceur claque des doigts, gerbe d'étincelles ; garde et corneille regardent ailleurs | magenta |
| `fouille` | Fouille | Utilitaire | une main tire une carte intacte d'un tas de rebuts | turquoise |

Reste à faire : poser le nom et l'effet (normal + pleine lune) en texte sur la zone sombre, par script comme les Commandes.

**Mimic (V2.4, Objet au cadre de Sort)** — prompt pour ChatGPT, joindre Corneille (`docs/da/objets/fonds/`), Troc et Distraction (`docs/da/sorts/fond/`) :

```
Voici trois cartes finies de mon jeu de société, en référence de style. Crée une nouvelle carte de la même série, appelée « Mimic » : même dessinateur, même niveau de détail, contours épais bleu nuit-noir un peu irréguliers comme à l'encre au pinceau, aplats de couleur avec au plus une ombre plus sombre en aplat, grandes formes simples et anguleuses, ambiance de conte sombre la nuit.

Cadre : exactement celui de la carte de la corneille — carte verticale aux coins bien arrondis, fine bordure de bois clair crème craquelé avec un contour sombre épais, fin liseré intérieur argent pâle. Pas de ruban, pas de bandeau de nom, pas de plaque de description, pas de médaillon : seulement l'illustration dans la bordure.

Mise en page : le sujet tient dans les 60 % du haut. Les 40 % du bas sont la suite calme et sombre de la scène (le devant du comptoir en planches, dans l'ombre bleu nuit), vides d'objets et peu détaillés, pour qu'on puisse y imprimer du texte crème.

Scène : l'intérieur d'une échoppe de sorcellerie la nuit, vue de près. Sur le comptoir en bois sombre, au milieu de pièces d'or éparpillées et d'ingrédients (une botte d'herbes séchées, des cristaux bruts, des fioles, un bocal fermé de cire), une bourse de cuir rapiécée et cousue s'est réveillée : c'est un mimic. Son rabat s'ouvre comme une énorme gueule, avec deux rangées de dents pointues et une longue langue rouge qui pend, et deux petits yeux jaunes lumineux sous le rabat. Une main sombre, longue et osseuse, aux doigts griffus, entre dans l'image depuis le bord de la carte pour attraper la bourse et recule au moment où les dents claquent ; on ne voit que la main et un bout de manche en lambeaux. Derrière, des étagères de marchandises dans la pénombre, une lanterne allumée, une petite fenêtre avec le croissant de lune.

Palette : bruns sombres, gris-bleus et bleu nuit comme les références ; la seule touche vive est le rouge de la langue du mimic (l'or des pièces seulement en petit).
Aucun texte, aucune lettre, aucun chiffre, aucun symbole.
```

### Commande (en cours, 18/11)

**Principe : un seul fond pour les 35 cartes, tout le reste est collé par script.** La commande est une **feuille de recette** : un vieux papier où quelqu'un a griffonné à l'encre le croquis d'une potion. ChatGPT ne génère que ce fond, vierge ; `outils/cartes-commandes.py` pose dessus les pastilles, le sceau de prestige, le nom et la rareté.

Mise en page (carte 1056 × 1490, comme les Ingrédients) :

| Zone | Hauteur | Contenu | Qui la fait |
|---|---|---|---|
| Croquis | haut, ~15 → 55 % | le dessin griffonné, notes illisibles dans les marges | ChatGPT |
| Sceau de prestige | coin haut droit, Ø ~210 px | cercle à fond de la couleur de rareté, chiffre crème | script |
| Pastilles | ~60 → 75 % | 2 à 5 médaillons en arc, dans l'ordre Herbe, Minéral, Occulte, Légendaire | script |
| Nom + rareté | ~80 → 92 % | texte à l'encre sur le papier | script |

- **Pastilles** : les médaillons des cartes Ingrédient, découpés (`docs/da/commandes/pastilles/`). Ce sont exactement les icônes des Ingrédients, donc la correspondance se voit d'un coup d'œil.
- **Rareté** : couleur du liseré intérieur et du sceau de prestige — Simple sépia, Rare argent, Épique rouge sang, Légendaire or. Un seul fond : le script recolore son liseré orange pour chaque rareté (le liseré du fond doit donc rester orange-brun saturé, bien distinct du papier).
- **Noms** : provisoires (« Commande 1 »…), à remplacer dans le tableau des commandes de `regles/regles.md`, qui donne aussi recette, rareté et prestige.
- **Police** : en attendant mieux, Constantia (Windows). Déposer une police `.ttf` (par exemple une gothique de Google Fonts, comme sur la maquette) dans `docs/da/commandes/polices/` : le script la prend pour le nom.
- Rendu : `python outils/cartes-commandes.py` → `docs/da/commandes/rendu/` (ignoré par git) avec une planche `apercu.png`. Sans `fond.png`, le script dessine un fond provisoire pour caler la mise en page.

**Prompt du fond (joindre une carte Ingrédient pour la bordure + Alchimiste pour le trait) :**

```
Voici des cartes de ma série, en référence de style. Crée le fond des cartes Commande : même bordure de bois clair craquelé que les cartes jointes, avec un liseré intérieur brun sépia. Seulement le fond, il servira pour toutes les commandes.
Format : carte portrait aux coins arrondis (proportions 63 × 88 mm), vue de face, à plat, sans perspective.

À l'intérieur de la bordure, toute la carte est une vieille feuille de papier épais, jaunie, un peu froissée, avec des bords légèrement brûlés ou déchirés, quelques taches d'encre et une auréole de potion renversée. Ce n'est pas une illustration en couleur : c'est une page de carnet d'apothicaire.

Dans la moitié haute, un croquis griffonné à la plume, à l'encre brun-noir, rapide et un peu maladroit, comme une recette notée à la hâte : un chaudron qui fume, une fiole, des flèches qui relient de petits ingrédients dessinés (une feuille, un cristal, un œil, une étoile), un ou deux traits raturés. Dans les marges, des lignes d'écriture illisibles faites de gribouillis (pas de vraies lettres) et une petite lune dessinée.

Zones à laisser vides (papier uni, rien dessiné, sans tache) :
- le coin en haut à droite (environ un quart de la largeur) : papier nu, sans aucun dessin, pas de cercle ni de cadre ;
- toute la bande horizontale sous le croquis, de 60 à 75 % de la hauteur ;
- le bas de la carte, de 78 à 95 % de la hauteur.

Palette : papier ivoire pâle un peu grisé, peu saturé (pas jaune, pas orangé), proche du crème des rubans des cartes jointes ; encre brun-noir, au plus une touche d'aquarelle délavée sur le croquis. Mêmes contours épais que les cartes jointes pour la bordure.
Aucun texte, aucune lettre, aucun chiffre.
```

Retouches utiles : « le croquis doit rester dans la moitié haute, le bas de la feuille est vierge » ; « moins de détails, des traits de plume rapides, comme un brouillon » ; « les gribouillis de la marge ne doivent pas ressembler à des lettres ».

Une fois validé : enregistrer l'image en `docs/da/commandes/fond.png` (le script la redimensionne en 1056 × 1490) et relancer le script.

### Dos (18/11)

Un seul dessin (vignes, lunes, mortier et fioles, généré avec ChatGPT), décliné par script en ne changeant que le fond bleu : [`docs/da/dos/`](da/dos/).

| Paquet | Fichier | Fond |
|---|---|---|
| Items (ingrédients + objets) **et Sorts** | `items.webp` | bleu nuit, l'original |
| Rôles | `roles.png` | noir |

**Items et Sorts ont le même dos, exprès** : ils se mélangent dans la main, et un dos différent dirait à tout le monde combien de sorts (donc de défenses) chacun garde. On ne les trie que par la face, au moment de remettre un sort sous sa pile. Ne mettre aucune marque distinctive au dos, même discrète. Les Rôles peuvent avoir leur dos : ils ne vont jamais dans la main. Le dos des Commandes reste à décider.

## 5. Avatars des joueurs (faits le 18/11)

10 images de profil, découpées en rond (PNG transparents 512 × 512) : [`docs/da/avatars/`](da/avatars/). Elles s'affichent dans un petit rond d'environ 50 px.

- **Cadrage serré** : tête et épaules, yeux au centre exact, la coiffe occupe presque tout le cadre (elle peut être coupée en haut). Fond uni dans la teinte dominante.
- **Mêmes règles que les cartes** : contours épais, aplats, pas de visage, deux points jaunes.
- **Ne doivent pas rappeler un Rôle** (les rôles sont secrets) : archétypes et teintes absents des cartes Rôle.
- **Hommes sans visage** : la barbe ou la moustache sort de l'ombre du visage, épaules larges et carrées.

| Fichier | Teinte | Signe distinctif |
|---|---|---|
| `sorciere-marais` | turquoise | grenouille, nénuphar |
| `sorciere-glaces` | bleu glacier | couronne de glace |
| `sorciere-phalenes` | rose poudré | antennes, ailes de phalène |
| `sorciere-chandelles` | corail | bougies sur le chapeau |
| `sorciere-abeilles` | jaune miel | chapeau-ruche |
| `sorcier-orages` | bleu roi | nuage, éclair, barbe au vent |
| `sorcier-cerf` | ivoire | crâne et bois, barbe tressée |
| `sorcier-citrouille` | orange | tête de citrouille |
| `sorcier-poisons` | vert chartreuse | turban, serpent, moustache |
| `sorcier-champignons` | brun chocolat | chapeau-champignon, barbe moussue |

Testés ensemble à 48 px : aucun ne se confond. Paires les plus proches : marais / poisons, cerf / champignons, abeilles / citrouille / chandelles.

Bloc commun à envoyer en premier (joindre 2 ou 3 cartes Rôle), puis un message par avatar :

```
Voici des cartes de mon jeu, en référence de style. Je veux maintenant des images de profil de joueur, qui seront affichées dans un petit rond (environ 50 pixels). Pour toutes les images de cette conversation :
- format carré 1:1, portrait en gros plan : tête et épaules seulement ;
- les yeux au centre exact de l'image, la tête et le chapeau occupent presque tout le cadre, le chapeau peut être coupé en haut ;
- tout ce qui compte tient dans le cercle central (les coins seront coupés) ;
- même style que les cartes : contours épais noir / bleu nuit, grands aplats simples, peu de détails, silhouette lisible en tout petit ;
- on ne voit jamais le visage : une ombre noire avec deux points jaunes lumineux pour les yeux ;
- fond uni dans la teinte dominante, sans décor, sans cadre, sans texte.
```

Modèle d'un message : « Sorcier des orages, un homme aux épaules larges : grand chapeau pointu dont la pointe se perd dans un petit nuage d'orage, longue barbe blanche en pointe qui sort de l'ombre du visage. Teinte dominante bleu roi profond ; seule touche vive : un petit éclair jaune. »

Point laissé à Vincent : le sorcier des poisons (turban, serpent, poison) peut rappeler le cliché du « vizir empoisonneur » ; variante possible avec une capuche en écailles à la place du turban.

## 6. Points ouverts
- Teinte de cadre par type de carte (Sorts, Objets) et par rareté (Commandes).
- Mise en forme du texte des Sorts (effet normal et effet de pleine lune) sur la zone sombre.
- Report des nouveaux noms de rôles dans les règles, la liste des cartes et le simulateur.
