# Direction artistique des cartes de Potion

Référence de la DA et prompts pour générer les cartes avec **ChatGPT**, en français. État au 18/11 : les 7 cartes Rôle sont faites ; Ingrédients, Sorts, Objets et Commandes restent à faire.

Cartes Rôle finales, fond blanc retiré : [`docs/da/roles/`](da/roles/) (PNG transparents).

---

## 1. Méthode de travail

- **Un fil ChatGPT par série** (Rôles, Ingrédients…). Le modèle garde mieux le style tant qu'on reste dans le même fil.
- **Joindre 2 ou 3 cartes déjà validées en référence de style** dans chaque nouveau prompt. C'est ce qui tient le mieux la cohérence. Bonnes références : Alchimiste, Chapardeuse, Radine.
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
| Chapardeuse | `Voleur` | tricorne à plumes de pie | noir ardoise | ambre doré | les pies chipent des objets sur un étal (Larcin) |
| Ingénieuse | `Crafteur` | bonnet de cuir, lunettes de soudeur, bras mécanique, hibou | laiton doré | bleu électrique | la pince garde un ingrédient de la potion terminée |
| Radine | `Curieux` | chapeau fleuri à voilette, coffre-fort (clin d'œil à Hetty Green) | bordeaux pourpre | or des pièces | empile ses pièces, main posée sur le coffre-fort |

Les noms affichés **Glaneuse**, **Chapardeuse**, **Ingénieuse** et **Radine** (au féminin) sont nouveaux : à reporter dans les règles, la liste des cartes et le simulateur. Les noms internes du code ne changent pas.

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

### Sort et Objet
Même mise en page que le Rôle (illustration, bandeau du nom, encart d'effet), avec une teinte de cadre propre à chaque type. Pour les Sorts, l'encart d'effet peut être coupé en deux (effet normal / effet de pleine lune, avec une petite lune devant la deuxième ligne). Le médaillon pourrait porter l'icône de la catégorie de sort (attaque, défense, utilitaire) ; inutile sur les Objets.

### Commande
Illustration en haut, 5 emplacements ronds en arc pour les pastilles d'ingrédients, nom et rareté en bas, **grand médaillon de prestige** en haut à droite (le prestige est l'information à lire de loin), bordure plus épaisse en bois plus foncé, éventuellement colorée selon la rareté. Les pastilles reprennent les couleurs des familles (vert, bleu ardoise, prune, or).

## 5. Points ouverts
- Teinte de cadre par type de carte (Sorts, Objets) et par rareté (Commandes).
- Encart des Sorts en deux parties ou non.
- Report des nouveaux noms de rôles dans les règles, la liste des cartes et le simulateur.
