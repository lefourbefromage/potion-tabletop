"""Regroupe toutes les cartes du jeu dans impression/, prêtes à envoyer à l'imprimeur.

    python outils/impression.py          # version française
    python outils/impression.py en       # version anglaise

Chaque carte est copiée autant de fois qu'elle apparaît dans le jeu : les quantités des
Items et des Sorts sont lues dans regles/donnees.json (généré depuis regles.md), les Commandes et les Rôles
sont en un exemplaire. Un sous-dossier par dos de carte :

    impression/<langue>/items/       Ingrédients et Objets (même dos)
    impression/<langue>/sorts/
    impression/<langue>/commandes/
    impression/<langue>/roles/
    impression/<langue>/dos/         un dos par paquet, quand il existe

Les cartes viennent des rendus (docs/da/<série>/rendu/, à régénérer avant avec
outils/assembler-cartes.py et outils/maquette-roles.py). Le dossier est vidé puis recréé.
"""
import json, shutil, subprocess, sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DA = RACINE / 'docs' / 'da'
SORTIE = RACINE / 'impression'

# clé du moteur -> fichier (sans langue)
ITEMS = {
    'H': 'ingredients/rendu/herbe', 'O': 'ingredients/rendu/occulte', 'M': 'ingredients/rendu/mineral',
    'L': 'ingredients/rendu/legendaire', 'ticket': 'objets/rendu/ticket', 'chaudron': 'objets/rendu/chaudron',
    'eau': 'objets/rendu/eaudelune', 'pierre': 'objets/rendu/philosophal', 'bourse': 'objets/rendu/bourse',
    'genie': 'objets/rendu/genie', 'corneille': 'objets/rendu/corneille', 'flamme': 'objets/rendu/flamme-eternelle',
    'mimic': 'objets/rendu/mimic',
}
SORTS = {
    'souffle': 'souffle-glace', 'surchauffe': 'surchauffe', 'invisibilite': 'invisibilite', 'gobelin': 'gobelin',
    'parefeu': 'allume-feu', 'parchemin': 'parchemin', 'detection': 'detection',
    'stagiaire': 'assistant-stagiaire', 'troc': 'troc', 'distraction': 'distraction',
    'fouille': 'fouille',
}
DOS = {'items': DA / 'dos' / 'items.webp', 'roles': DA / 'dos' / 'roles.png'}


def config():
    subprocess.run(['node', 'outils/regles.js'], cwd=RACINE, check=True, capture_output=True)  # donnees.json à jour
    return json.loads((RACINE / 'regles' / 'donnees.json').read_text(encoding='utf-8'))


def fichier(base, langue):
    """<base>-<langue>.png s'il existe, sinon <base>.png (carte sans texte traduit)."""
    for f in (DA / f'{base}-{langue}.png', DA / f'{base}.png'):
        if f.exists():
            return f
    raise FileNotFoundError(f'{base} ({langue}) introuvable dans {DA}')


def main(langue='fr'):
    C = config()
    dest = SORTIE / langue
    if dest.exists():
        shutil.rmtree(dest)
    paquets = {
        'items': [(k, fichier(b, langue), C['deck'].get(k, 0)) for k, b in ITEMS.items()],
        'sorts': [(k, fichier(f'sorts/rendu/{b}', langue), C['sorts'][k][0]) for k, b in SORTS.items()],
        'commandes': [(f.stem, f, 1) for f in sorted((DA / 'commandes' / 'rendu').glob('[0-9][0-9].png'))],
        'roles': [(f.stem.rsplit('-', 1)[0], f, 1) for f in sorted((DA / 'roles' / 'rendu').glob(f'*-{langue}.png'))
                  if not f.stem.startswith('planche')],
    }
    oublis = set(C['deck']) - set(ITEMS) | set(C['sorts']) - set(SORTS)
    oublis = {k for k in oublis if C['deck'].get(k) or k in C['sorts']}
    if oublis:
        sys.exit(f'Cartes du moteur sans fichier : {", ".join(sorted(oublis))}')
    total = 0
    for nom, cartes in paquets.items():
        d = dest / nom
        d.mkdir(parents=True)
        n = 0
        for cle, src, qte in cartes:
            for i in range(qte):
                n += 1
                shutil.copy2(src, d / f'{n:03d}-{src.stem.removesuffix("-" + langue)}{"-" + str(i + 1) if qte > 1 else ""}{src.suffix}')
        print(f'{nom:10s} {n:3d} cartes ({len(cartes)} différentes)')
        total += n
    (dest / 'dos').mkdir()
    for nom, f in DOS.items():
        shutil.copy2(f, dest / 'dos' / f'{nom}{f.suffix}')
    manquants = [p for p in paquets if p not in DOS]
    print(f'total      {total} cartes dans {dest}')
    print(f'dos        {", ".join(DOS)}' + (f' — pas encore de dos pour : {", ".join(manquants)}' if manquants else ''))


if __name__ == '__main__':
    main(*sys.argv[1:2])
