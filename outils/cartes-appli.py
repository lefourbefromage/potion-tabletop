"""Copie les cartes finies (docs/da/<série>/rendu/, version FR) dans l'appli, en .webp réduit.

    python outils/cartes-appli.py          -> seulement les cartes dont le rendu est plus récent que la copie
    python outils/cartes-appli.py --tout   -> toutes

Noms dans app/client/public/img/cartes/ (lus par app/client/src/plateau/Carte.tsx) :
  ing-<H|M|O|L>, <clé objet>, sort-<clé sort>, role-<clé rôle>, c<N> (commandes).
La clé est le champ « cle » de regles/cartes.json (celle du moteur). Lancé aussi par node outils/cartes.js.
"""
import json
import os
import sys

from PIL import Image

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DA = os.path.join(RACINE, 'docs', 'da')
SORTIE = os.path.join(RACINE, 'app', 'client', 'public', 'img', 'cartes')
LARGEUR = 450  # carte affichée à 150 px de large (jusqu'à x3 en zoom ou sur écran haute densité)

PREFIXE = {'ingredients': 'ing-', 'objets': '', 'sorts': 'sort-', 'roles': 'role-'}


def paires():
    cartes = json.load(open(os.path.join(RACINE, 'regles', 'cartes.json'), encoding='utf8'))
    for serie, pre in PREFIXE.items():
        for nom, c in cartes[serie].items():
            if nom.startswith('_'):
                continue
            yield os.path.join(DA, serie, 'rendu', f'{nom}-fr.png'), f"{pre}{c['cle']}.webp"
    for n in range(1, 36):
        yield os.path.join(DA, 'commandes', 'rendu', f'{n:02d}.png'), f'c{n}.webp'


def main():
    tout = '--tout' in sys.argv
    os.makedirs(SORTIE, exist_ok=True)
    faites, manquantes = [], []
    for src, nom in paires():
        dst = os.path.join(SORTIE, nom)
        if not os.path.exists(src):
            manquantes.append(os.path.relpath(src, RACINE))
            continue
        if not tout and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        im = Image.open(src).convert('RGBA')
        h = round(im.height * LARGEUR / im.width)
        im.resize((LARGEUR, h), Image.LANCZOS).save(dst, 'WEBP', quality=86, method=6)
        faites.append(nom)
    print(f"Appli : {len(faites)} carte(s) copiée(s)" + (f" ({', '.join(faites)})" if faites else ''))
    if manquantes:
        print('Rendus manquants (lancer node outils/cartes.js --tout) : ' + ', '.join(manquantes))


if __name__ == '__main__':
    main()
