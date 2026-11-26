"""Génère les 35 cartes Commande par collage.

    python outils/cartes-commandes.py              # toutes les cartes + planche d'aperçu
    python outils/cartes-commandes.py --pastilles  # ré-extrait seulement les pastilles

Entrées :
- docs/da/commandes/fond.png : le fond « recette griffonnée » généré par ChatGPT
  (même taille que les Ingrédients, 1056 × 1490). S'il manque, un fond provisoire est dessiné.
- regles/regles.md (tableau des 35 commandes, lu via regles/donnees.json) : nom, rareté, recette, prestige.
  Les noms (provisoires) se changent dans regles.md.
- docs/da/commandes/pastilles/<famille>.png : médaillons découpés dans les cartes Ingrédient.
- docs/da/pieces/<n>.png : pièce d'or chiffrée de l'or gagné à la validation (cmdGold, + cmdGoldLeg
  si la recette contient un Légendaire, lus dans regles/donnees.json).

Sorties : docs/da/commandes/rendu/ (ignoré par git) — une PNG par carte et apercu.png.
"""
import json, math, random, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RACINE = Path(__file__).resolve().parent.parent
DA = RACINE / 'docs' / 'da'
DOS = DA / 'commandes'
PIECES = DA / 'pieces'  # pièces d'or chiffrées (1.png … 7.png, vierge.png), comme les prix d'achat
W, H = 1056, 1490

FAMILLES = {  # clé moteur -> (fichier, centre du médaillon dans la carte Ingrédient)
    'H': ('herbe', (924, 141)),
    'M': ('mineral', (923, 140)),
    'O': ('occulte', (923, 139)),
    'L': ('legendaire', (922, 140)),
}
ORDRE = ['H', 'M', 'O', 'L']          # ordre des pastilles de gauche à droite
RAYON_MEDAILLON = 80                  # anneau noir extérieur compris

RARETES = {  # couleur du sceau de prestige
    'Simple': '#7A5A3A',      # sépia
    'Rare': '#7D8A96',        # argent
    'Épique': '#8E2F2F',      # rouge sang
    'Légendaire': '#C9952B',  # or
}
ENCRE = (32, 26, 38)
CREME = (244, 228, 196)

# ---------------------------------------------------------------- polices
def police(noms, taille):
    for n in noms:
        for d in (Path('C:/Windows/Fonts'), Path.home() / 'AppData/Local/Microsoft/Windows/Fonts', DOS / 'polices'):
            if (d / n).exists():
                return ImageFont.truetype(str(d / n), taille)
    return ImageFont.load_default(taille)

# Une police perso (ex. une gothique Google Fonts) déposée dans docs/da/commandes/polices/ passe en premier.
def police_titre(t): return police(sorted(p.name for p in (DOS / 'polices').glob('*.ttf')) + ['constanb.ttf', 'georgiab.ttf'], t)
def police_texte(t): return police(['constani.ttf', 'georgiai.ttf'], t)
def police_chiffre(t): return police(['georgiab.ttf', 'constanb.ttf'], t)

# ---------------------------------------------------------------- pastilles
def extraire_pastilles():
    (DOS / 'pastilles').mkdir(parents=True, exist_ok=True)
    s = 4  # suréchantillonnage du masque pour un bord propre
    r = RAYON_MEDAILLON
    for cle, (nom, (cx, cy)) in FAMILLES.items():
        carte = Image.open(DA / 'ingredients' / f'{nom}.png').convert('RGBA')
        crop = carte.crop((cx - r, cy - r, cx + r, cy + r))
        masque = Image.new('L', (2 * r * s, 2 * r * s), 0)
        ImageDraw.Draw(masque).ellipse((0, 0, 2 * r * s - 1, 2 * r * s - 1), fill=255)
        crop.putalpha(masque.resize((2 * r, 2 * r), Image.LANCZOS))
        crop.save(DOS / 'pastilles' / f'{nom}.png')
    print('pastilles ->', DOS / 'pastilles')

def pastille(cle, diametre):
    im = Image.open(DOS / 'pastilles' / f'{FAMILLES[cle][0]}.png').convert('RGBA')
    return im.resize((diametre, diametre), Image.LANCZOS)

# ---------------------------------------------------------------- fond provisoire
def fond_provisoire():
    """Papier crème, bordure de bois et croquis vite fait : seulement pour caler la mise en page."""
    rnd = random.Random(7)
    im = Image.new('RGB', (W, H), (60, 42, 30))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, W - 1, H - 1), 60, fill=(196, 160, 112), outline=ENCRE, width=8)
    d.rounded_rectangle((34, 34, W - 35, H - 35), 40, fill=(233, 216, 180), outline=ENCRE, width=6)
    bruit = Image.effect_noise((W, H), 18).convert('L').filter(ImageFilter.GaussianBlur(1.2))
    im = Image.composite(im, Image.new('RGB', (W, H), (214, 192, 150)), bruit.point(lambda v: 255 if v > 118 else 225))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, W - 1, H - 1), 60, outline=ENCRE, width=8)
    # croquis : un chaudron et des volutes à l'encre
    def trait(points, w=5):
        pts = [(x + rnd.uniform(-3, 3), y + rnd.uniform(-3, 3)) for x, y in points]
        d.line(pts, fill=(70, 52, 40), width=w, joint='curve')
    cx, cy = W // 2, 520
    arc = [(cx + 190 * math.cos(t), cy + 150 * math.sin(t)) for t in [i * math.pi / 30 for i in range(0, 31)]]
    trait(arc, 6); trait([(cx - 230, cy - 10), (cx + 230, cy - 10)], 6)
    for k in range(3):
        x0 = cx - 80 + k * 80
        trait([(x0 + 25 * math.sin(i / 3), cy - 40 - i * 12) for i in range(20)], 4)
    for k in range(9):
        y = 230 + k * 22
        trait([(110, y), (110 + rnd.randint(60, 150), y + rnd.randint(-4, 4))], 3)
    d.text((W // 2, 1440), 'fond provisoire', fill=(120, 95, 70), font=police_texte(26), anchor='mm')
    return im

# ---------------------------------------------------------------- liseré de rareté
def liseré_rareté(fond, couleur, bande=(25, 75)):
    """Recolore le liseré intérieur (orange-brun saturé, près du bord) dans la couleur de rareté.
    Garde les ombres et le grain : la luminosité d'origine module la nouvelle couleur."""
    import numpy as np
    a = np.asarray(fond.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    Y, X = np.mgrid[0:H, 0:W]
    bord = np.minimum.reduce([X, Y, W - 1 - X, H - 1 - Y])
    # dans les coins arrondis, la distance au bord droit sous-estime : on tolère une bande large
    zone = (bord >= bande[0]) & (bord <= bande[1])
    sature = (g < 0.55 * r) & (r > 90) & (b < 0.4 * r)
    masque = zone & sature
    lum = np.minimum((0.3 * r + 0.59 * g + 0.11 * b) / 93.0, 1.15)  # ~1 au cœur du liseré d'origine
    cible = np.array(tuple(int(couleur[i:i + 2], 16) for i in (1, 3, 5)), float)
    neuf = np.clip(cible[None, None, :] * lum[..., None], 0, 255)
    a[masque] = neuf[masque]
    return Image.fromarray(a.astype('uint8'))

# ---------------------------------------------------------------- mise en page
def positions_arc(n, cx=W / 2, cy=975, rayon=900, ecart=0.2):
    """n points répartis sur un arc de cercle bombé vers le haut, centré en cx."""
    angles = [(i - (n - 1) / 2) * ecart for i in range(n)]
    return [(cx + rayon * math.sin(a), cy - rayon * math.cos(a) + rayon) for a in angles]

def ombre(im, xy, diametre, decal=8):
    d = ImageDraw.Draw(im, 'RGBA')
    x, y = xy
    d.ellipse((x - diametre / 2 + decal, y - diametre / 2 + decal, x + diametre / 2 + decal, y + diametre / 2 + decal), fill=(40, 25, 15, 90))

def sceau_prestige(im, prestige, rarete, cx=880, cy=190, r=105):
    d = ImageDraw.Draw(im, 'RGBA')
    d.ellipse((cx - r + 8, cy - r + 8, cx + r + 8, cy + r + 8), fill=(40, 25, 15, 90))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ENCRE)
    d.ellipse((cx - r + 10, cy - r + 10, cx + r - 10, cy + r - 10), fill=CREME)
    d.ellipse((cx - r + 26, cy - r + 26, cx + r - 26, cy + r - 26), fill=ENCRE)
    d.ellipse((cx - r + 32, cy - r + 32, cx + r - 32, cy + r - 32), fill=RARETES[rarete])
    d.text((cx, cy + 4), str(prestige), fill=CREME, font=police_chiffre(96 if prestige < 10 else 84),
           anchor='mm', stroke_width=4, stroke_fill=ENCRE)

def piece(n, d):
    """Pièce d'or au chiffre n (docs/da/pieces/<n>.png) ; sans image, chiffre noir sur la pièce vierge."""
    f = PIECES / f'{n}.png'
    p = Image.open(f if f.exists() else PIECES / 'vierge.png').convert('RGBA').resize((d, d), Image.LANCZOS)
    if not f.exists():
        ImageDraw.Draw(p).text((d * 0.48, d * 0.49), str(n), font=police_chiffre(round(d * 0.5)), fill=(20, 20, 24), anchor='mm')
    return p

def or_gagne(cmd, D):
    """Pièces gagnées à la validation (regles.md, « Valider ») : cmdGold, + cmdGoldLeg avec un Légendaire."""
    return D['cmdGold'] + (D['cmdGoldLeg'] if cmd['recette']['L'] else 0)

PLACES_OR = {  # emplacement de la pièce : centre et diamètre
    'gauche': (176, 190, 190),   # en haut à gauche, symétrique au sceau de prestige
    'sceau': (790, 290, 120),    # accrochée en bas à gauche du sceau
    'bas': (880, 1295, 150),     # en bas à droite, à côté du nom
}
PLACE_OR = 'sceau'

def sceau_or(im, n, place=None):
    x, y, d = PLACES_OR[place or PLACE_OR]
    ombre(im, (x, y), d * 0.92, decal=8)
    im.alpha_composite(piece(n, d), (round(x - d / 2), round(y - d / 2)))

def carte(fond, cmd, D=None, place=None):
    im = fond.copy().convert('RGBA')
    ings = [f for f in ORDRE for _ in range(cmd['recette'][f])]
    diam = 150
    for (x, y), f in zip(positions_arc(len(ings)), ings):
        ombre(im, (x, y), diam)
        p = pastille(f, diam)
        im.alpha_composite(p, (round(x - diam / 2), round(y - diam / 2)))
    sceau_prestige(im, cmd['prestige'], cmd['rarete'])
    if D is not None:
        sceau_or(im, or_gagne(cmd, D), place)
    d = ImageDraw.Draw(im)
    d.text((W / 2, 1255), cmd['nom'], fill=ENCRE, font=police_titre(72), anchor='mm')
    d.text((W / 2, 1335), cmd['rarete'], fill=ENCRE, font=police_texte(46), anchor='mm')
    return im.convert('RGB')

# ---------------------------------------------------------------- données
def commandes():
    """Les 35 commandes de regles/regles.md (nom, rareté, recette, prestige), lues dans regles/donnees.json."""
    subprocess.check_call(['node', 'outils/regles.js'], cwd=RACINE, stdout=subprocess.DEVNULL)  # donnees.json à jour
    return json.loads((RACINE / 'regles' / 'donnees.json').read_text(encoding='utf-8'))

def main():
    if '--pastilles' in sys.argv or not (DOS / 'pastilles').exists():
        extraire_pastilles()
        if '--pastilles' in sys.argv:
            return
    src = Path(sys.argv[sys.argv.index('--fond') + 1]) if '--fond' in sys.argv else DOS / 'fond.png'
    fond = Image.open(src).convert('RGB').resize((W, H)) if src.exists() else fond_provisoire()
    fonds = {r: liseré_rareté(fond, c) for r, c in RARETES.items()}
    sortie = DOS / 'rendu'
    sortie.mkdir(parents=True, exist_ok=True)
    cartes = []
    D = commandes()
    if '--maquettes' in sys.argv:  # une planche par emplacement, sur 3 cartes types
        for place in PLACES_OR:
            ims = [carte(fonds[D['commandes'][i]['rarete']], D['commandes'][i], D, place) for i in (8, 23, 34)]
            ech = 0.4
            w, h = int(W * ech), int(H * ech)
            pl = Image.new('RGB', (3 * w + 40, h + 20), (30, 30, 30))
            for k, im in enumerate(ims):
                pl.paste(im.resize((w, h), Image.LANCZOS), (10 + k * (w + 10), 10))
            pl.save(sortie / f'maquette-{place}.png')
        print('maquettes ->', sortie)
        return
    for i, cmd in enumerate(D['commandes']):
        im = carte(fonds[cmd['rarete']], cmd, D)
        im.save(sortie / f'{i + 1:02d}.png')
        cartes.append(im)
    # planche d'aperçu : 7 colonnes
    col, ech = 7, 0.25
    w, h = int(W * ech), int(H * ech)
    planche = Image.new('RGB', (col * w + (col + 1) * 10, math.ceil(len(cartes) / col) * (h + 10) + 10), (30, 30, 30))
    for i, im in enumerate(cartes):
        planche.paste(im.resize((w, h), Image.LANCZOS), (10 + (i % col) * (w + 10), 10 + (i // col) * (h + 10)))
    planche.save(sortie / 'apercu.png')
    print(len(cartes), 'cartes ->', sortie)

if __name__ == '__main__':
    main()
