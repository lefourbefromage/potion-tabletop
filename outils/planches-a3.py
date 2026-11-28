"""Planches A3 pour un prototype maison : 18 cartes par feuille, sans fond perdu.

    python outils/impression.py          # d'abord : rassemble les 172 cartes dans impression/fr/
    python outils/planches-a3.py         # puis : impression/fr/planches-a3.pdf
    python outils/planches-a3.py en

A3 portrait (297 × 420 mm), cartes poker 63 × 88 mm couchées : 3 colonnes × 6 rangées, collées
les unes aux autres (une seule coupe entre deux cartes), grille centrée, traits de coupe dans la
marge. Les paquets se suivent (Items, Sorts, Commandes, Rôles) : 172 cartes = 10 feuilles. 300 dpi.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

RACINE = Path(__file__).resolve().parent.parent
DPI = 300
MM = DPI / 25.4
PAGE = (round(297 * MM), round(420 * MM))
CARTE = (round(88 * MM), round(63 * MM))  # couchée
COLS, RANGS = 3, 6
PAQUETS = ['items', 'sorts', 'commandes', 'roles']


def main(langue='fr'):
    dossier = RACINE / 'impression' / langue
    cartes = [f for p in PAQUETS for f in sorted((dossier / p).glob('*.*'))]
    if not cartes:
        sys.exit(f'Aucune carte dans {dossier} : lancer d\'abord python outils/impression.py {langue}')
    x0 = (PAGE[0] - COLS * CARTE[0]) // 2
    y0 = (PAGE[1] - RANGS * CARTE[1]) // 2
    par_page = COLS * RANGS
    pages = []
    for debut in range(0, len(cartes), par_page):
        page = Image.new('RGB', PAGE, 'white')
        for i, f in enumerate(cartes[debut:debut + par_page]):
            img = Image.open(f).convert('RGB').rotate(90, expand=True).resize(CARTE, Image.LANCZOS)
            page.paste(img, (x0 + (i % COLS) * CARTE[0], y0 + (i // COLS) * CARTE[1]))
        traits(page, x0, y0)
        pages.append(page)
    sortie = dossier / 'planches-a3.pdf'
    pages[0].save(sortie, save_all=True, append_images=pages[1:], resolution=DPI, quality=92)
    print(f'{len(cartes)} cartes, {len(pages)} feuilles A3 -> {sortie}')


def traits(page, x0, y0):
    """Traits de coupe dans la marge, dans le prolongement de chaque bord de carte."""
    d = ImageDraw.Draw(page)
    long, ecart, ep = round(8 * MM), round(1.5 * MM), 2
    x1, y1 = x0 + COLS * CARTE[0], y0 + RANGS * CARTE[1]
    for c in range(COLS + 1):
        x = x0 + c * CARTE[0]
        d.line([(x, y0 - ecart - long), (x, y0 - ecart)], fill='black', width=ep)
        d.line([(x, y1 + ecart), (x, y1 + ecart + long)], fill='black', width=ep)
    for r in range(RANGS + 1):
        y = y0 + r * CARTE[1]
        d.line([(x0 - ecart - long, y), (x0 - ecart, y)], fill='black', width=ep)
        d.line([(x1 + ecart, y), (x1 + ecart + long, y)], fill='black', width=ep)


if __name__ == '__main__':
    main(*sys.argv[1:2])
