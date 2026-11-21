---
name: version-regles
description: Ouvre ou enregistre une version des règles de Potion (V2.25, V2.3, V3…) avec son entrée dans regles/CHANGELOG.md, ses mesures d'équilibre et son tag git. À lancer quand Vincent commence une session de version (« on attaque la V2.3 ») ou dit qu'une version est terminée (« enregistre la version », « on clôt la V2.3 »).
---

# Versions des règles

Une version = une session (un worktree, branche `regles/vX.Y`) où l'on change les règles et l'équilibrage. Quand Vincent la juge terminée, on l'enregistre dans `regles/CHANGELOG.md` et on la fusionne sur `main`. Numéros choisis par Vincent : petits pas (V2.25, V2.3…), V3 pour un gros changement.

## Ouvrir une version

1. Demander le numéro à Vincent s'il ne l'a pas donné (la version actuelle est la ligne `<!-- version: … -->` de `regles/regles.md`).
2. Travailler dans un worktree sur la branche `regles/vX.Y`, partie de `main`.
3. Dans `regles/regles.md`, changer la ligne en `<!-- version: VX.Y | <date du jour> -->`.
4. En haut de `regles/CHANGELOG.md` (au-dessus de la version précédente), ajouter :
   ```
   ## VX.Y — en cours

   **Objectif** : <ce que Vincent veut régler, en une phrase>

   **Changements par rapport à la V…**
   ```
5. Le hook régénère `donnees.json` et vérifie (la vérification exige l'entrée du changelog).

## Pendant la version

- Chaque règle validée par Vincent : regles.md d'abord, puis le moteur (`app/rules`) si le comportement change. **Pas les cartes** : ne toucher ni à `regles/cartes.json` ni aux images tant que Vincent n'a pas fini de décider (une règle peut encore changer plusieurs fois, réécrire et réexporter les cartes à chaque fois coûte pour rien). La vérification liste les écarts de cartes « en attente » sans bloquer ; le hook ne réexporte rien et ne lance pas `verif-cartes`.
- Noter aussitôt le changement dans l'entrée « en cours » du changelog, en une ligne du point de vue du joueur (« Voleur : +4 pts s'il finit avec 3 Objets volés »). Les essais abandonnés n'y vont pas ; une variante mesurée puis rejetée peut y figurer en une ligne sous « Essayé, non retenu » si le chiffre sert plus tard.

## Enregistrer la version (Vincent dit qu'elle est terminée)

1. Mettre les cartes à jour, en une fois : textes FR et EN dans `regles/cartes.json` pour chaque règle de la version (la liste « Cartes en attente » de `node outils/regles.js --verifier` aide, mais ne voit que les chiffres), puis le skill `verif-cartes`.
2. Mesurer : `node outils/roles.js 3000` (en arrière-plan, c'est long) et `node outils/empreinte.js`.
3. Compléter l'entrée du changelog :
   - titre `## VX.Y — <date du jour>` (remplace « en cours ») ; même date dans la ligne `version` de regles.md. Dès lors, `node outils/regles.js --verifier` bloque sur tout écart de cartes ;
   - réexporter les images des cartes touchées : `node outils/cartes.js` ;
   - relire la liste des changements contre `git diff main -- regles/regles.md` : rien d'oublié, rien de trop ;
   - tableau d'équilibre (même format que la V2.2), score moyen et bonus, avec l'écart à la version précédente quand il est parlant ;
   - empreinte complète.
4. Dans CLAUDE.md : tableau « Rôles : équilibre mesuré », empreinte actuelle, « Où on en est ».
5. Commiter sur la branche, puis — avec l'accord de Vincent — fusionner sur `main` et poser le tag `regles-vX.Y` sur le commit de fusion (`git tag -a regles-vX.Y -m "Règles VX.Y"`). Ne pas pousser sans qu'il le demande.
6. Une fois sur `main` : republier le doc des règles et la liste des cartes (liens dans CLAUDE.md, section « En ligne »).

## Comparer deux versions

`git diff regles-v2.2 regles-v2.3 -- regles/regles.md` montre le texte exact ; le changelog donne le résumé et les mesures.
