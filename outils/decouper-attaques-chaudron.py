# Images des animations d'attaque sur un chaudron (Surchauffe, Souffle glacé), depuis docs/da/. Lancer depuis la racine du dépôt.
# - chaudron calme (feu doux dessous), chaudron en feu et chaudron gelé, recalés l'un sur l'autre et coupés en deux calques :
#   arrière (entier) et avant (corps et bord avant sous l'ouverture), pour que les cartes paraissent DANS le chaudron.
#   Pour le chaudron en feu, l'avant garde aussi les flammes de l'ouverture (devant les cartes), sans le bord arrière.
#   Chaudron gelé : docs/da/animations/souffle/chaudron-gele.webp ; tant qu'il manque, le chaudron sans feu teinté de bleu.
# - épées croisées, souffle glacé et jet de feu (défenses), voleur caché et visible (Invisibilité),
#   bourse, pièce et bouclier (Gobelin), génie et livre de prestige (Génie en bouteille), recadrés ; cadre de fumée du Génie.
from PIL import Image, ImageFilter, ImageChops
from collections import deque
import os

OUT = 'app/client/public/img/duel'
os.makedirs(OUT, exist_ok=True)
calme = Image.open('docs/da/plateau/chaudron/chaudron-feu.webp').convert('RGBA')
froid = Image.open('docs/da/plateau/chaudron/chaudron.webp').convert('RGBA')
feu = Image.open('docs/da/animations/surchauffe/chaudron-en-feu.webp').convert('RGBA')

# recalage du chaudron en feu sur le calme (anses : écart intérieur 690 → 728 px, centre x 756, haut y 366 → 303)
S = 728 / 690
feu = feu.resize((round(feu.width * S), round(feu.height * S)), Image.LANCZOS)
fx, fy = round(756 - 756 * S), round(303 - 366 * S)

# toile commune, avec de la marge pour les flammes qui dépassent
PAD = 140
W, H = calme.width + 2 * PAD, calme.height + 2 * PAD
def toile(im, x, y):
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); c.alpha_composite(im, (x + PAD, y + PAD)) if x + PAD >= 0 and y + PAD >= 0 else c.paste(im, (x + PAD, y + PAD), im); return c
calme_t, froid_t, feu_t = toile(calme, 0, 0), toile(froid, 0, 0), toile(feu, fx, fy)

# chaudron gelé, recalé par ses anses sur le calme (anse gauche : bord droit 392 ; anse droite : bord gauche 1120 ; haut 303)
GELE = 'docs/da/animations/souffle/chaudron-gele.webp'
def anses(im):
    import numpy as np
    a = np.array(im).astype(int); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    gold = (al > 200) & (r > 200) & (g > 130) & (g < 200) & (b < 60)
    h = im.height
    L = np.nonzero(gold[int(h * .25):int(h * .7), :im.width // 3]); R = np.nonzero(gold[int(h * .25):int(h * .7), im.width * 2 // 3:])
    return L[1].max(), R[1].min() + im.width * 2 // 3, min(L[0].min(), R[0].min()) + int(h * .25)
if os.path.exists(GELE):
    gele = Image.open(GELE).convert('RGBA')
    l, r_, top = anses(gele)
    Sg = (1120 - 392) / (r_ - l)
    gele = gele.resize((round(gele.width * Sg), round(gele.height * Sg)), Image.LANCZOS)
    gele_t = toile(gele, round(392 - l * Sg), round(303 - top * Sg))
    print('chaudron gelé recalé : échelle %.3f' % Sg)
else:
    # en attendant l'image : chaudron sans feu, teinté de bleu glacé
    gris = froid.convert('L').convert('RGBA')
    teinte = Image.new('RGBA', froid.size, (120, 190, 235, 255))
    bleu = Image.blend(froid, ImageChops.multiply(gris, teinte), .55); bleu.putalpha(froid.getchannel('A'))
    gele_t = toile(bleu, 0, 0)
    print('chaudron gelé absent : provisoire (chaudron sans feu teinté)')

# ouverture : zone sombre reliée au centre, dans le chaudron froid
px = froid_t.load()
dark = lambda p: p[3] > 200 and p[0] + p[1] + p[2] < 90
seed = (760 + PAD, 200 + PAD)
seen = {seed}; q = deque(seen)
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        n = (x + dx, y + dy)
        if n not in seen and 0 <= n[0] < W and 0 <= n[1] < H and dark(px[n]): seen.add(n); q.append(n)
low = {}
for x, y in seen: low[x] = max(low.get(x, 0), y)
CY = 200 + PAD
cut = lambda x: max(low[x], CY) if x in low else CY  # au-dessous : calque avant

below = Image.new('L', (W, H), 0); m = below.load()
for x in range(W):
    for y in range(cut(x) + 1, H): m[x, y] = 255
# bord arrière du chaudron : ce qui est au-dessus de la coupe, hors de l'ouverture (élargi de quelques px)
rim = Image.new('L', (W, H), 0); r = rim.load(); a = calme_t.getchannel('A').load()
for x in range(W):
    for y in range(0, cut(x) + 1):
        if a[x, y] > 16 and (x, y) not in seen: r[x, y] = 255
rim = rim.filter(ImageFilter.MaxFilter(9))
# dans le chaudron en feu, les flammes passent devant le bord arrière : on les garde (pixels chauds et leur contour)
fp = feu_t.load()
chaud = Image.new('L', (W, H), 0); c = chaud.load()
for x in range(W):
    for y in range(0, cut(x) + 1):
        q = fp[x, y]
        if q[3] > 16 and q[0] > 150 and q[0] - q[2] > 70: c[x, y] = 255
chaud = chaud.filter(ImageFilter.MaxFilter(7))
rim_feu = ImageChops.subtract(rim, chaud)

def interieur(im):
    """Intérieur sombre de l'ouverture de ce chaudron (relié au centre), élargi de 2 px : il reste derrière les cartes."""
    p_ = im.load(); vu = {seed}; f = deque(vu)
    while f:
        x, y = f.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in vu and 0 <= n[0] < W and 0 <= n[1] < H and dark(p_[n]): vu.add(n); f.append(n)
    m_ = Image.new('L', (W, H), 0); mm = m_.load()
    for x, y in vu: mm[x, y] = 255
    return m_.filter(ImageFilter.MaxFilter(5))

def masque(im, mask):
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), Image.composite(im.getchannel('A'), Image.new('L', im.size, 0), mask)); return out
calques = {
    'chaudron-arriere': calme_t,
    'chaudron-avant': masque(calme_t, below),
    'feu-arriere': feu_t,
    'feu-avant': masque(feu_t, ImageChops.invert(rim_feu)),
    'gele-arriere': gele_t,
    'gele-avant': masque(gele_t, ImageChops.subtract(below, interieur(gele_t))),
}
bb = None
# cadrage commun sur les chaudrons calme et en feu (le halo du chaudron gelé est coupé au bord)
for name, im in calques.items():
    if name.startswith('gele'): continue
    b = im.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()
    bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
# tailles et qualité : environ 1,5 × la taille affichée dans la scène (net en haute résolution), qualité 80
Q = 80
LARGEUR = 600   # chaudron affiché à 400 px
k = LARGEUR / (bb[2] - bb[0])
for name, im in calques.items():
    l = im.crop(bb); l = l.resize((LARGEUR, round(l.height * k)), Image.LANCZOS)
    l.save(f'{OUT}/{name}.webp', 'WEBP', quality=Q, method=6); print(name, l.size)
# repères utiles au CSS (en % de l'image recadrée) : ouverture et bas de l'ouverture
xs = [x for x in low]; print('ouverture x %.1f%%-%.1f%%' % ((min(xs) - bb[0]) / (bb[2] - bb[0]) * 100, (max(xs) - bb[0]) / (bb[2] - bb[0]) * 100),
      'coupe y %.1f%%' % ((CY - bb[1]) / (bb[3] - bb[1]) * 100), 'bas ouverture y %.1f%%' % ((max(low.values()) - bb[1]) / (bb[3] - bb[1]) * 100))

for src, name, w in (('docs/da/animations/epees.webp', 'epees', 200), ('docs/da/animations/surchauffe/souffle-glace.webp', 'souffle', 760),
                     ('docs/da/animations/souffle/jet-de-feu.webp', 'jet-feu', 760),
                     ('docs/da/animations/vol/voleur-cache.webp', 'voleur-cache', 290),
                     ('docs/da/animations/vol/voleur-visible.webp', 'voleur-visible', 290),
                     ('docs/da/animations/gobelin/bourse.webp', 'bourse', 340),
                     ('docs/da/animations/gobelin/piece.webp', 'piece', 90),
                     ('docs/da/animations/gobelin/bouclier.webp', 'bouclier', 640),
                     ('docs/da/animations/gobelin/main.webp', 'main-gobelin', 420),
                     ('docs/da/animations/genie/genie.webp', 'genie', 460),
                     ('docs/da/animations/genie/prestige.webp', 'prestige', 460)):
    if not os.path.exists(src): print('absent :', src); continue
    im = Image.open(src).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox())
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    if name in ('souffle', 'jet-feu'): im = im.transpose(Image.FLIP_LEFT_RIGHT)  # pointe vers la carte de défense (à droite), volutes sur le chaudron
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=Q, method=6); print(name, im.size)

# ruban des bandeaux cliquables (docs/da/ruban/ruban.png), sans recadrage
im = Image.open('docs/da/ruban/ruban.png').convert('RGBA')
im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS).save(f'{OUT}/ruban.webp', 'WEBP', quality=Q, method=6)
# cadre de fumée du Génie : plein écran, sans recadrage ; l'appli l'anime en direct (CadreAnime.tsx, WebGL)
im = Image.open('docs/da/animations/genie/cadre-genie.webp').convert('RGBA')
im.resize((1440, round(im.height * 1440 / im.width)), Image.LANCZOS).save(f'{OUT}/cadre-genie.webp', 'WEBP', quality=Q, method=6)

# vignettes des protections permanentes (docs/da/sorts/vignettes/<clé>.webp, coins hors du cadre déjà transparents)
for k in ('corneille', 'flamme', 'mimic'):
    src = f'docs/da/sorts/vignettes/{k}.webp'
    if not os.path.exists(src): print('absent :', src); continue
    im = Image.open(src).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 16 else 0).getbbox()).resize((160, 160), Image.LANCZOS)
    os.makedirs('app/client/public/img/vignettes', exist_ok=True)
    im.save(f'app/client/public/img/vignettes/{k}.webp', 'WEBP', quality=Q, method=6); print('vignette', k)
