---
name: verif-cartes
description: Compare le sens des textes des cartes de Potion (regles/cartes.json) avec les règles (regles/regles.md) et signale tout écart. À lancer après chaque modification de regles/regles.md ou regles/cartes.json (le hook le rappelle), ou quand Vincent demande de vérifier les cartes.
---

# Vérifier que les cartes disent la même chose que les règles

`regles/regles.md` est la référence. Les cartes (`regles/cartes.json`) doivent dire la même chose, en plus court. `node outils/regles.js --verifier` contrôle déjà les noms et les chiffres ; ce skill contrôle **le sens** du texte libre, que le script ne peut pas lire.

## Étapes

1. Lancer `node outils/regles.js --verifier` et noter les écarts de chiffres.
2. Lire `regles/regles.md` en entier, puis `regles/cartes.json`.
3. Pour chaque carte (rôles, objets, sorts), comparer le texte FR de la carte (`pouvoir`, `fin`, `effet`, `lune`, et la précision `livret` s'il y en a une) avec ce que dit regles.md de cette carte : sa ligne de tableau, et les passages du livret qui en parlent (Le tour de jeu, Commandes et décoction, Le marché, Les sorts…). Puis le texte EN avec le FR.
4. Signaler un écart quand un joueur qui ne lirait que la carte jouerait autrement qu'avec regles.md :
   - effet différent (cible, quantité, moment, condition, durée) ;
   - restriction présente d'un côté et pas de l'autre (« sauf Légendaire », « chez le commerçant » vs « du marché », « au début du tour » vs « par tour »…) ;
   - EN qui ne dit pas la même chose que FR.
   Ne pas signaler : une carte plus courte qui laisse le détail au livret sans contredire la règle, le tutoiement / vouvoiement, le style.
5. Rendre un tableau court : carte · ce que dit la carte · ce que dit regles.md · gravité (contradiction / ambigu / EN). Rien d'autre si tout concorde : « Cartes et règles concordent. »
6. Ne rien corriger tout seul : c'est à Vincent de choisir qui a raison. S'il tranche, changer **d'abord regles.md** si la règle change, puis la carte ; le hook régénère les chiffres et réexporte la carte.
