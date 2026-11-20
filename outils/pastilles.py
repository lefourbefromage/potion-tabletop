"""Découpe la planche de pastilles générée sur OpenArt en 6 PNG ronds et transparents.

    python outils/pastilles.py docs/da/pastilles/planche.png

La planche : 3 × 2 pastilles sur fond blanc uni, dans l'ordre de NOMS (ligne du haut puis
ligne du bas, de gauche à droite). Sorties : docs/da/pastilles/<nom>.png, TAILLE × TAILLE px.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'docs' / 'da' / 'pastilles'
NOMS = ['herbe', 'mineral', 'occulte', 'legendaire', 'sort', 'objet']
COLONNES, LIGNES = 3, 2
TAILLE = 512
SEUIL = 40       # écart au blanc à partir duquel un pixel fait partie d'une pastille
ROGNE = 0.004    # on mord un peu dans le bord pour ne garder aucun liseré blanc


def decouper(planche):
    im = Image.open(planche).convert('RGB')
    W, H = im.size
    blanc = Image.new('RGB', im.size, (255, 255, 255))
    ecart = ImageChops.difference(im, blanc).convert('L').point(lambda v: 255 if v > SEUIL else 0)
    SORTIE.mkdir(parents=True, exist_ok=True)
    for i, nom in enumerate(NOMS):
        c, l = i % COLONNES, i // COLONNES
        case = (c * W // COLONNES, l * H // LIGNES, (c + 1) * W // COLONNES, (l + 1) * H // LIGNES)
        bb = ecart.crop(case).getbbox()
        if not bb:
            print(f'{nom} : rien trouvé dans la case {c + 1},{l + 1}')
            continue
        x0, y0, x1, y1 = bb[0] + case[0], bb[1] + case[1], bb[2] + case[0], bb[3] + case[1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        r = max(x1 - x0, y1 - y0) / 2 * (1 - ROGNE)
        p = im.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((TAILLE, TAILLE), Image.LANCZOS)
        s = 4  # masque suréchantillonné pour un bord lisse
        m = Image.new('L', (TAILLE * s, TAILLE * s), 0)
        ImageDraw.Draw(m).ellipse((0, 0, TAILLE * s - 1, TAILLE * s - 1), fill=255)
        p.putalpha(m.resize((TAILLE, TAILLE), Image.LANCZOS))
        p.save(SORTIE / f'{nom}.png')
        print(f'{nom} : {round(2 * r)} px dans la planche -> {SORTIE / (nom + ".png")}')


if __name__ == '__main__':
    decouper(sys.argv[1] if len(sys.argv) > 1 else SORTIE / 'planche.png')
