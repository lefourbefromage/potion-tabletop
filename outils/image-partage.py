# Image de partage du site (Open Graph / Twitter / Discord), 1200 × 630, dans le style de l'accueil :
# planches, lunes, titre « Potion » en Pirata One, accroche, éventail de cartes.
# Sortie : app/client/public/og.jpg. Lancer depuis la racine : python outils/image-partage.py
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RACINE = Path(__file__).resolve().parent.parent
IMG = RACINE / 'app/client/public/img'
SORTIE = RACINE / 'app/client/public/og.jpg'
W, H = 1200, 630

CREME, OR, NUIT = (241, 232, 212), (227, 194, 126), (14, 22, 38)

def police(nom, taille):
    for p in (RACINE / 'docs/da/polices' / nom, Path('C:/Windows/Fonts') / nom):
        if p.exists():
            return ImageFont.truetype(str(p), taille)
    raise SystemExit(f'Police introuvable : {nom}')

def fond():
    tuile = Image.open(IMG / 'planches.webp').convert('RGB').resize((627, 627), Image.LANCZOS)
    im = Image.new('RGB', (W, H))
    for x in range(0, W, 627):
        for y in range(0, H, 627):
            im.paste(tuile, (x, y))
    # assombrir et un voile nuit à gauche pour lire le texte
    voile = Image.new('L', (W, H))
    d = ImageDraw.Draw(voile)
    for x in range(W):
        d.line([(x, 0), (x, H)], fill=int(170 - 90 * x / W))
    im = Image.composite(Image.new('RGB', (W, H), NUIT), im, voile)
    # vignette
    v = Image.new('L', (W, H), 0)
    ImageDraw.Draw(v).rectangle([40, 40, W - 40, H - 40], fill=255)
    v = v.filter(ImageFilter.GaussianBlur(70))
    return Image.composite(im, Image.new('RGB', (W, H), (5, 8, 15)), v)

def ombre(im, carte, pos, angle):
    c = carte.convert('RGBA').rotate(angle, expand=True, resample=Image.BICUBIC)
    sh = Image.new('RGBA', c.size, (0, 0, 0, 0))
    sh.putalpha(c.getchannel('A').point(lambda a: int(a * 0.55)))
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    x, y = pos[0] - c.width // 2, pos[1] - c.height // 2
    im.alpha_composite(sh, (x + 6, y + 14))
    im.alpha_composite(c, (x, y))

def arrondi(carte, r=22):
    carte = carte.convert('RGBA')
    m = Image.new('L', carte.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, carte.width - 1, carte.height - 1], r, fill=255)
    carte.putalpha(Image.composite(carte.getchannel('A'), m, m))
    return carte

def main():
    im = fond().convert('RGBA')
    d = ImageDraw.Draw(im)

    # lunes
    x = 84
    for i in range(1, 9):
        t = 52 if i == 4 else 34
        lune = Image.open(IMG / f'lune/{i}.webp').convert('RGBA').resize((t, t), Image.LANCZOS)
        im.alpha_composite(lune, (x, 120 - t // 2))
        x += t + 10

    # titre et accroche
    titre = police('PirataOne-Regular.ttf', 196)
    d.text((86, 160 + 8), 'Potion', font=titre, fill=NUIT)
    d.text((80, 160), 'Potion', font=titre, fill=CREME)
    acc = police('georgia.ttf', 31)
    for k, ligne in enumerate(['Réunissez les ingrédients, brassez en secret,', 'sabotez vos rivaux.']):
        d.text((84, 400 + k * 44), ligne, font=acc, fill=(228, 220, 200))
    d.text((84, 510), 'Jeu de société de 2 à 5 joueurs · à jouer en ligne', font=police('georgiab.ttf', 25), fill=OR)

    # éventail de cartes
    h = 300
    def carte(nom):
        c = Image.open(IMG / f'cartes/{nom}.webp')
        return arrondi(c.resize((round(c.width * h / c.height), h), Image.LANCZOS))
    ombre(im, carte('ing-O'), (840, 330), -13)
    ombre(im, carte('sort-gobelin'), (1060, 330), 13)
    ombre(im, carte('role-archimage'), (950, 305), 0)

    im.convert('RGB').save(SORTIE, quality=88, optimize=True, progressive=True)
    print(f'{SORTIE.relative_to(RACINE)} ({SORTIE.stat().st_size // 1024} Ko)')

if __name__ == '__main__':
    main()
