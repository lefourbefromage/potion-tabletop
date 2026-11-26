"""Assemble les cartes Ingrédient, Objet et Sort : détoure les coins, pose la pastille en haut à
gauche, le prix d'achat en haut à droite, le ruban et le titre.

    python outils/assembler-cartes.py                     # toutes les séries, FR et EN
    python outils/assembler-cartes.py objets              # une seule série
    python outils/assembler-cartes.py ingredients herbe   # une seule carte (FR et EN)

Entrées, pour chaque série de SERIES :
- docs/da/<série>/fonds/<carte>.png : l'illustration avec sa bordure, sans pastille ni
  bandeau (générée sur OpenArt). Les cartes sans fond sont ignorées.
- docs/da/pastilles/<pastille>.png (découpées par outils/pastilles.py) et docs/da/pieces/<prix>.png
  (pièces d'or du prix, découpées par outils/pieces.py).
- docs/da/ruban/ruban.png et docs/da/polices/PirataOne-Regular.ttf (titres).
- regles/donnees.json (généré depuis regles/regles.md) : prix d'achat, via la clé "cle" de
  chaque carte dans regles/cartes.json (price[cle], ou sorts[cle][1] pour les Sorts).
- regles/cartes.json, section <série> : titre et texte de plaque ("effet") FR/EN ; le texte
  est posé avec le moteur de outils/maquette-roles.py (serif 7 pt, icônes).

Sorties : docs/da/<série>/rendu/ (ignoré par git) — <carte>-fr.png et <carte>-en.png, coins
transparents (le fond blanc ou noir d'OpenArt est détouré), et apercu-fr.png / apercu-en.png.

Toutes les positions sont en fraction de la largeur de la carte : le placement est le même
sur toutes les cartes quelle que soit la taille de l'image.
"""
import importlib.util, json, math, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

RACINE = Path(__file__).resolve().parent.parent
DA = RACINE / 'docs' / 'da'
PASTILLES = DA / 'pastilles'
PIECES = DA / 'pieces'  # pièces d'or du prix d'achat : 1.png … 7.png, vierge.png
RUBAN = DA / 'ruban' / 'ruban.png'
PLAQUE = DA / 'plaque'  # haut.png, milieu.png, bas.png
POLICE_TITRE = DA / 'polices' / 'PirataOne-Regular.ttf'
ENCRE = (42, 29, 18)

LANGUES = ('fr', 'en')
# série -> {carte: (pastille, {langue: titre})}
SERIES = {
    'ingredients': {
        'herbe': ('herbe', {'fr': 'Herbe', 'en': 'Herb'}),
        'mineral': ('mineral', {'fr': 'Minéral', 'en': 'Mineral'}),
        'occulte': ('occulte', {'fr': 'Occulte', 'en': 'Occult'}),
        'legendaire': ('legendaire', {'fr': 'Légendaire', 'en': 'Legendary'}),
    },
    'objets': {
        'bourse': ('objet', {'fr': 'Bourse de composants', 'en': 'Component Pouch'}),
        'chaudron': ('objet', {'fr': 'Chaudron', 'en': 'Cauldron'}),
        'eaudelune': ('objet', {'fr': 'Eau de lune', 'en': 'Moon Water'}),
        'genie': ('objet', {'fr': 'Génie en bouteille', 'en': 'Genie in a Bottle'}),
        'philosophal': ('objet', {'fr': 'Pierre philosophale', 'en': "Philosopher's Stone"}),
        'ticket': ('objet', {'fr': 'Ticket promo', 'en': 'Discount Ticket'}),
        # V2.4 : les protections permanentes sont des Objets (titres et textes dans regles/cartes.json)
        'corneille': ('objet', {'fr': 'Corneille à 3 yeux', 'en': 'Three-Eyed Crow'}),
        'flamme-eternelle': ('objet', {'fr': 'Flamme éternelle', 'en': 'Eternal Flame'}),
        'mimic': ('objet', {'fr': 'Mimic', 'en': 'Mimic'}),
    },
    # Sorts : les titres viennent de regles/cartes.json ; ici, le nom de fichier du fond.
    'sorts': {s: ('sort', {'fr': s, 'en': s}) for s in [
        'souffle-glace', 'surchauffe', 'invisibilite', 'gobelin', 'allume-feu', 'parchemin',
        'detection', 'assistant-stagiaire', 'troc',
        'distraction', 'fouille']},
}
# Les fonds des Sorts sont dans docs/da/sorts/fond/ (au singulier). Corneille, Flamme et Mimic, Objets
# depuis la V2.4, sont dans docs/da/objets/fonds/ avec une illustration au cadre de Sort.
FONDS = {'sorts': DA / 'sorts' / 'fond'}
# Place du ruban, en fraction de la carte : largeur, et centre vertical. Ingrédients : en bas.
# Objets : comme le ruban des Rôles (63–71 % de la hauteur), la plaque de description viendra
# en dessous.
RUBANS = {'ingredients': (0.86, 0.885), 'objets': (0.90, 0.67), 'sorts': (0.90, 0.67)}
# Ingrédients : le ruban est centré entre le bas de la dernière étagère et le bas intérieur
# du cadre. L'étagère n'est pas à la même hauteur sur toutes les cartes (fraction de la hauteur).
# Mesures sur les fonds au format 63 × 88 (outils/format-fonds.py).
BAS_CADRE = 0.947
BAS_ETAGERE = {'herbe': 0.791, 'mineral': 0.780, 'occulte': 0.827, 'legendaire': 0.831}
CENTRE_RUBAN = {c: (b + BAS_CADRE) / 2 for c, b in BAS_ETAGERE.items()}
# Plaque de description : largeur, haut et bas en fraction de la carte (comme sur les Rôles).
PLAQUES = {'objets': (0.86, 0.725, 0.945), 'sorts': (0.86, 0.725, 0.945)}

TAILLE = 0.20        # diamètre de la pastille (haut gauche)
MARGE = 0.065        # du bord de la carte au bord de la pastille (la bordure fait ~0,045)
OMBRE = 0.012        # décalage et flou de l'ombre portée, 0 pour aucune


def pastille(famille, d):
    p = Image.open(PASTILLES / f'{famille}.png').convert('RGBA')
    return p.resize((d, d), Image.LANCZOS)


def poser(carte, p, x, y, ombre):
    if ombre:
        a = p.getchannel('A').point(lambda v: v * 0.55)
        o = Image.new('RGBA', p.size, (0, 0, 0, 0))
        o.putalpha(a)
        o = o.filter(ImageFilter.GaussianBlur(ombre))
        carte.alpha_composite(o, (x + ombre, y + ombre))
    carte.alpha_composite(p, (x, y))


def bois_colore(im):
    """Masque des pixels du cadre qu'on sait reconnaître : le bois teinté des Ingrédients
    (saturé et assez clair) ou le liseré crème des Objets (clair, un peu saturé). Le fond
    blanc ou noir d'OpenArt, le contour bleu nuit et le bois ébène n'y sont pas."""
    _, s, v = im.convert('HSV').split()
    teinte = ImageChops.multiply(s.point(lambda x: 255 if x > 90 else 0), v.point(lambda x: 255 if x > 70 else 0))
    creme = ImageChops.multiply(s.point(lambda x: 255 if x > 40 else 0), v.point(lambda x: 255 if x > 170 else 0))
    return ImageChops.lighter(teinte, creme).load()


def detourer(im):
    """Rend transparent ce qui dépasse des coins arrondis de la carte.

    OpenArt rend la carte sur un fond blanc ou noir qu'on voit dans les coins. Le fond noir
    est trop proche du contour bleu nuit pour un remplissage par couleur : on mesure donc
    la carte elle-même. Sur les bords droits, la distance au bois teinté donne l'épaisseur
    du contour ; dans chaque coin, la distance au bois le long de la diagonale donne le
    rayon de l'arrondi. On applique ensuite un masque à coins arrondis de ce rayon.
    """
    im = im.convert('RGB')
    W, H = im.size
    px = bois_colore(im)

    def premier(points):
        return next((i for i, p in enumerate(points) if px[p]), None)

    cotes = [premier([(i, H // 2) for i in range(W // 4)]), premier([(W - 1 - i, H // 2) for i in range(W // 4)]),
             premier([(W // 2, i) for i in range(H // 4)]), premier([(W // 2, H - 1 - i) for i in range(H // 4)])]
    t = sorted(c for c in cotes if c is not None)[len(cotes) // 2 - 1]  # épaisseur du contour
    n = min(W, H) // 4
    coins = {
        'hg': [(i, i) for i in range(n)], 'hd': [(W - 1 - i, i) for i in range(n)],
        'bg': [(i, H - 1 - i) for i in range(n)], 'bd': [(W - 1 - i, H - 1 - i) for i in range(n)],
    }
    rayons = {}
    for k, diag in coins.items():
        i = premier(diag)
        # bois sur un arc de rayon r - t centré en (r, r) : i = r - (r - t) / √2
        rayons[k] = (i - t / math.sqrt(2)) / (1 - 1 / math.sqrt(2)) if i else 0
    s = 4  # masque suréchantillonné pour un bord lisse
    m = Image.new('L', (W * s, H * s), 0)
    d = ImageDraw.Draw(m)
    d.rectangle((0, 0, W * s, H * s), fill=255)
    for k, r in rayons.items():
        r = round(r * s) + s  # 1 px de plus pour ne garder aucun liseré du fond
        x0 = 0 if k[1] == 'g' else W * s - r
        y0 = 0 if k[0] == 'h' else H * s - r
        d.rectangle((x0, y0, x0 + r, y0 + r), fill=0)
        cx = x0 + r if k[1] == 'g' else x0
        cy = y0 + r if k[0] == 'h' else y0
        d.pieslice((cx - r, cy - r, cx + r, cy + r), 0, 360, fill=255)
    out = im.convert('RGBA')
    out.putalpha(m.resize((W, H), Image.LANCZOS))
    return out, t, rayons


def bande_creme(r):
    """Haut et bas de la bande crème du ruban, mesurés sur sa colonne centrale (le ruban
    ondule : on ne se fie pas à une position fixe)."""
    px = r.load()
    x = r.width // 2
    ys = [y for y in range(r.height) if px[x, y][3] > 200 and sum(px[x, y][:3]) > 600]
    return (min(ys), max(ys)) if ys else (r.height * 0.22, r.height * 0.72)


def ruban_titre(carte, titre, largeur, centre_y, centre_bande=None):
    """Pose le ruban centré et écrit le titre dans sa bande centrale, à la plus grande taille
    qui y tient (même taille maximale pour tous les titres courts). Le titre est centré sur
    ses lettres réellement dessinées, au milieu de la bande crème mesurée."""
    W, H = carte.size
    r = Image.open(RUBAN).convert('RGBA')
    rw = round(W * largeur)
    r = r.resize((rw, round(r.height * rw / r.width)), Image.LANCZOS)
    b0, b1 = bande_creme(r)
    x, y = (W - rw) // 2, round(H * centre_y - r.height / 2)
    if centre_bande is not None:  # milieu de la bande crème à cette hauteur
        y = round(H * centre_bande - (b0 + b1) / 2)
    carte.alpha_composite(r, (x, y))
    zw, zh = rw * 0.70, (b1 - b0) * 0.62  # bande crème utile, hors queues et contour
    t = round(zh * 1.6)
    while t > 8:
        f = ImageFont.truetype(str(POLICE_TITRE), t)
        bb = f.getbbox(titre, anchor='ls')
        hampe = f.getbbox('Hb', anchor='ls')  # hauteur des capitales et hampes : la même pour
        # tous les titres (les jambages de g, y et les accents peuvent dépasser un peu)
        if bb[2] - bb[0] <= zw and hampe[3] - hampe[1] <= zh:
            break
        t -= 2
    # centre optique : milieu de la hauteur des capitales (les accents et jambages débordent)
    cap = f.getbbox('H', anchor='ls')
    l, _, rr, _ = f.getbbox(titre, anchor='ls')
    xc = W / 2 - (l + rr) / 2
    yb = y + (b0 + b1) / 2 - (cap[1] + cap[3]) / 2
    ImageDraw.Draw(carte).text((xc, yb), titre, font=f, fill=ENCRE, anchor='ls')


def plaque(largeur, hauteur):
    """Plaque crème de largeur × hauteur px, en trois tranches : le haut et le bas (angles
    coupés) gardent leurs proportions, seul le milieu est étiré en hauteur."""
    tranches = [Image.open(PLAQUE / f'{n}.png').convert('RGBA') for n in ('haut', 'milieu', 'bas')]
    k = largeur / tranches[0].width
    haut, _, bas = [t.resize((largeur, max(1, round(t.height * k))), Image.LANCZOS) for t in tranches]
    reste = hauteur - haut.height - bas.height
    if reste < 1:  # plaque très basse : on réduit tout pour garder des angles entiers
        return plaque(round(largeur * hauteur / (haut.height + bas.height + 1)), hauteur)
    milieu = tranches[1].resize((largeur, reste), Image.LANCZOS)
    out = Image.new('RGBA', (largeur, hauteur), (0, 0, 0, 0))
    out.alpha_composite(haut, (0, 0))
    out.alpha_composite(milieu, (0, haut.height))
    out.alpha_composite(bas, (0, haut.height + reste))
    return out


def poser_plaque(carte, largeur, haut, bas):
    W, H = carte.size
    p = plaque(round(W * largeur), round(H * (bas - haut)))
    carte.alpha_composite(p, ((W - p.width) // 2, round(H * haut)))


# Texte des plaques : même moteur que les cartes Rôle (serif 7 pt, icônes, typographie).
_spec = importlib.util.spec_from_file_location('maquette_roles', RACINE / 'outils' / 'maquette-roles.py')
TEXTE = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(TEXTE)
LARGEUR_MM = 63


def zone_plaque_creme(carte, haut, bas):
    """Intérieur crème de la plaque posée (sans son contour), mesuré sur la carte."""
    W, H = carte.size
    px = carte.load()
    creme = TEXTE.creme
    x = W // 2
    ys = [y for y in range(round(H * haut), round(H * bas)) if creme(px[x, y])]
    h0, h1 = min(ys), max(ys)
    ym = (h0 + h1) // 2
    g = x
    while g > 0 and creme(px[g - 1, ym]):
        g -= 1
    d = x
    while d < W - 1 and creme(px[d + 1, ym]):
        d += 1
    return g, h0, d, h1


BORD_PLAQUE = 26      # px : contour haut + bas de la plaque, autour de l'intérieur crème
MARGE_TEXTE = 0.8    # em : marge haute et basse entre le texte et le bord crème
ECART_RUBAN = 0.055  # fraction de H : du centre du ruban au haut de la plaque (comme sur les Rôles)


def plaque_ajustee(W, H, zone_plaque, textes):
    """Plaque à la hauteur du texte, ancrée en bas : renvoie (largeur, haut, bas) et le centre du
    ruban. textes = {langue: [paragraphes]} ; on prend la langue la plus longue, pour que FR et EN
    aient la même mise en page."""
    largeur, _, bas = zone_plaque
    px_par_pt = W / LARGEUR_MM * 25.4 / 72
    l_creme = W * largeur - 2 * BORD_PLAQUE
    h_txt, em = max(TEXTE.hauteur_texte(t, l, l_creme, px_par_pt) for l, t in textes.items())
    h_creme = (h_txt + 2 * MARGE_TEXTE * em) / 0.9   # composer() garde 5 % de marge en haut et en bas
    haut = bas - (h_creme + BORD_PLAQUE) / H
    return (largeur, haut, bas), haut - ECART_RUBAN


def prix_carte(serie_nom, cle, D):
    """Prix d'achat lu dans regles/donnees.json (généré depuis regles.md) : aucun chiffre ici."""
    return D['sorts'][cle][1] if serie_nom == 'sorts' else D['price'][cle]


def piece(prix, d):
    """Pièce d'or au chiffre du prix (docs/da/pieces/<prix>.png, découpées par outils/pieces.py).
    Un prix sans image se dessine en noir sur la pièce vierge."""
    f = PIECES / f'{prix}.png'
    p = Image.open(f if f.exists() else PIECES / 'vierge.png').convert('RGBA').resize((d, d), Image.LANCZOS)
    if not f.exists():
        police = TEXTE.police(TEXTE.GRAS, d * 0.5)
        ImageDraw.Draw(p).text((d * 0.48, d * 0.49), str(prix), font=police, fill=(20, 20, 24), anchor='mm')
    return p


def poser_prix(fond, prix, ombre):
    """Prix d'achat : pièce d'or chiffrée de la taille de la pastille, symétrique à elle (haut droite)."""
    W = fond.width
    d, m = round(TAILLE * W), round(MARGE * W)
    poser(fond, piece(prix, d), W - m - d, m, ombre)


def carte(chemin, nom_pastille, titre, ruban, zone_plaque=None, centre_bande=None, texte=None, langue='fr', textes=None,
          prix=None):
    fond, t, rayons = detourer(Image.open(chemin))
    print(f'{chemin.stem} : contour {t} px, coins ' + ' '.join(f'{k} {round(r)}' for k, r in rayons.items()))
    W = fond.width
    m, ombre, d = round(MARGE * W), round(OMBRE * W), round(TAILLE * W)
    poser(fond, pastille(nom_pastille, d), m, m, ombre)
    if prix is not None:
        poser_prix(fond, prix, ombre)
    if zone_plaque and textes:
        zone_plaque, centre_ruban = plaque_ajustee(W, fond.height, zone_plaque, textes)
        ruban = (ruban[0], centre_ruban)
    if zone_plaque:
        poser_plaque(fond, *zone_plaque)
    ruban_titre(fond, titre, *ruban, centre_bande=centre_bande)
    if zone_plaque and texte:
        px_par_pt = W / LARGEUR_MM * 25.4 / 72
        z = zone_plaque_creme(fond, zone_plaque[1], zone_plaque[2])
        pt, deborde = TEXTE.composer(fond, z, texte, langue, 'A', px_par_pt)
        print(f'   {langue} : {pt:.2f} pt' + (f' — DÉBORDE de {deborde:.0f} px' if deborde else ''))
    return fond


def serie(nom, cartes=None):
    fonds, rendu = FONDS.get(nom, DA / nom / 'fonds'), DA / nom / 'rendu'
    rendu.mkdir(parents=True, exist_ok=True)
    faites = {l: [] for l in LANGUES}
    textes = json.loads((RACINE / 'regles' / 'cartes.json').read_text(encoding='utf-8')).get(nom, {})
    D = json.loads((RACINE / 'regles' / 'donnees.json').read_text(encoding='utf-8'))
    for c_nom, (p_nom, titres) in SERIES[nom].items():
        if cartes and c_nom not in cartes:
            continue
        f_fond = fonds / f'{c_nom}.png'
        if not f_fond.exists():
            print(f'{c_nom} : pas de fond, ignorée')
            continue
        for langue in LANGUES:
            tx = textes.get(c_nom, {}).get(langue, {})
            def bloc(t):  # effet + effet de pleine lune facultatif
                return {'pouvoir': t['effet'], 'lune': t.get('lune')} if t.get('effet') else None
            effets = {l: bloc(textes[c_nom][l]) for l in LANGUES if bloc(textes.get(c_nom, {}).get(l, {}))}
            c = carte(f_fond, p_nom, tx.get('titre', titres[langue]), RUBANS[nom], PLAQUES.get(nom),
                      CENTRE_RUBAN.get(c_nom), bloc(tx), langue, effets or None, prix_carte(nom, textes[c_nom]['cle'], D))
            c.save(rendu / f'{c_nom}-{langue}.png')
            faites[langue].append(c)
    if cartes:
        return
    for langue, liste in faites.items():
        if not liste:
            continue
        w = 500
        h = round(w * liste[0].height / liste[0].width)
        ap = Image.new('RGBA', (len(liste) * (w + 20) + 20, h + 40), (236, 230, 218, 255))
        for i, c in enumerate(liste):
            ap.alpha_composite(c.resize((w, h), Image.LANCZOS), (20 + i * (w + 20), 20))
        ap.save(rendu / f'apercu-{langue}.png')
    print(f'{nom} : {len(faites["fr"])} cartes × {len(LANGUES)} langues dans {rendu}')


if __name__ == '__main__':
    args = sys.argv[1:]
    series = [a for a in args if a in SERIES] or list(SERIES)
    cartes = [a for a in args if a not in SERIES]
    for nom in series:
        serie(nom, cartes)
