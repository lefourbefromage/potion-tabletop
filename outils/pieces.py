"""Découpe la planche de pièces d'or générée sur OpenArt en PNG transparents.

    python outils/pieces.py [docs/da/pieces/planche.png]

La planche : 4 × 2 pièces sur fond blanc uni, ligne du haut puis ligne du bas, de gauche à
droite : 1, 2, 3, 4, 5, 6, 7, puis une pièce vierge (sans chiffre). Sorties :
docs/da/pieces/<1…7>.png et vierge.png, TAILLE px de large, détourées (le blanc qui touche le
bord de la case devient transparent ; les reflets blancs à l'intérieur de la pièce restent).

Ces images portent le prix d'achat des cartes Ingrédient, Objet et Sort (outils/assembler-cartes.py).
Le prix lui-même est lu dans regles/donnees.json : un prix sans image (au-delà de 7) se dessine
sur la pièce vierge.
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'docs' / 'da' / 'pieces'
NOMS = ['1', '2', '3', '4', '5', '6', '7', 'vierge']
COLONNES, LIGNES = 4, 2
TAILLE = 512
SEUIL = 40   # écart au blanc à partir duquel un pixel fait partie d'une pièce


def decouper(planche):
    im = Image.open(planche).convert('RGB')
    W, H = im.size
    for i, nom in enumerate(NOMS):
        c, l = i % COLONNES, i // COLONNES
        case = im.crop((c * W // COLONNES, l * H // LIGNES, (c + 1) * W // COLONNES, (l + 1) * H // LIGNES))
        # fond = blanc relié au bord de la case (remplissage depuis les 4 coins)
        ecart = ImageChops.difference(case, Image.new('RGB', case.size, (255, 255, 255))).convert('L')
        m = ecart.point(lambda v: 255 if v > SEUIL else 0).convert('RGB')
        for coin in ((0, 0), (m.width - 1, 0), (0, m.height - 1), (m.width - 1, m.height - 1)):
            ImageDraw.floodfill(m, coin, (128, 0, 0))
        # le masque ne contient que du noir, du blanc et le rouge du remplissage : rouge = fond
        piece = m.getchannel('R').point(lambda v: 0 if v == 128 else 255)
        # on rogne 1 px (aucun liseré blanc) et on adoucit le bord
        alpha = piece.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
        bb = alpha.point(lambda v: 255 if v > 128 else 0).getbbox()
        p = case.convert('RGBA')
        p.putalpha(alpha)
        p = p.crop(bb)
        cote = max(p.size)  # carré, pièce centrée
        out = Image.new('RGBA', (cote, cote), (0, 0, 0, 0))
        out.alpha_composite(p, ((cote - p.width) // 2, (cote - p.height) // 2))
        out = out.resize((TAILLE, TAILLE), Image.LANCZOS)
        out.save(SORTIE / f'{nom}.png')
        print(f'{nom} : {p.width} × {p.height} px dans la planche -> {SORTIE / (nom + ".png")}')


if __name__ == '__main__':
    decouper(sys.argv[1] if len(sys.argv) > 1 else SORTIE / 'planche.png')
