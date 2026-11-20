"""Maquette des cartes Rôle : titre dans le ruban, pouvoir et bonus de fin dans la plaque crème.

    python outils/maquette-roles.py                   # les 7 cartes FR/EN + planche-fr.png / planche-en.png
    python outils/maquette-roles.py necromancien      # une seule carte, FR et EN
    python outils/maquette-roles.py radine --comparer # + gros plan des plaques dans rendu/essais/

Entrées :
- docs/da/roles/<role>.png : la carte (ruban à 63–71 % de la hauteur, plaque à 73–94 %).
- regles/cartes.json, section roles : titre, pouvoir et bonus de fin, en FR et en EN.
- docs/da/pastilles/*.png : pastilles réutilisées comme icônes dans le texte.

Sorties : docs/da/roles/rendu/ (ignoré par git)
- <role>-fr.png, <role>-en.png : les cartes validées (ce qu'utilisent l'impression et l'appli) ;
- planche-fr.png, planche-en.png : les 7 cartes sur une planche ;
- essais/ : gros plans de comparaison et variantes de style (avec --comparer, ou dès que
  VARIANTES a plus d'une entrée).

Style validé (19/11) : titre en Pirata One Regular, texte en serif Constantia à 7 pt sur toutes
les cartes, mots-clés en gras. Le pouvoir, puis un filet avec un sceau de score au centre
(sceau de prestige vide marqué d'une étoile), puis le bonus de fin. Pas d'étiquette écrite.
Un texte qui ne tient pas à 7 pt est signalé (DÉBORDE). Pour comparer des styles, ajouter
une entrée dans VARIANTES (la variante A est toujours le style validé).
"""
import json, math, re, sys
from collections import Counter
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

RACINE = Path(__file__).resolve().parent.parent
DA = RACINE / 'docs' / 'da'
ROLES = DA / 'roles'
SORTIE = ROLES / 'rendu'
PASTILLES = DA / 'pastilles'

LARGEUR_MM = 63
ENCRE = (32, 26, 38)
ENCRE_DOUCE = (32, 26, 38, 150)
OR = (227, 178, 60)
OR_FONCE = (160, 112, 30)
SEPIA = (107, 74, 46)
CREME = (246, 234, 206)
PT_MIN, PT_MAX = 7.0, 7.0   # même corps sur les 7 cartes (le Nécromancien, le plus long, tient juste à 7 pt)

FONTS = Path('C:/Windows/Fonts')
def police(nom, taille):
    if isinstance(nom, Path):
        return ImageFont.truetype(str(nom), round(taille))
    if isinstance(nom, tuple):
        return ImageFont.truetype(str(FONTS / nom[0]), round(taille), index=nom[1])
    return ImageFont.truetype(str(FONTS / nom), round(taille))
TEXTE, GRAS, ITALIQUE = 'constan.ttf', 'constanb.ttf', 'constani.ttf'
TITRE = 'constanb.ttf'
# variante -> (police, police grasse, interligne en em)
PIRATA = DA / 'polices' / 'PirataOne-Regular.ttf'   # Google Fonts, une seule graisse : le gras est simulé par un contour
COND = (('RobotoCondensed.ttc', 0), ('RobotoCondensed.ttc', 1))
# variante -> texte, texte gras, interligne (em), contour du titre (fraction de la taille, 0 = aucun), nom
# Titre toujours en Pirata One Regular, sans contour (choix de Vincent, 19/11).
VARIANTES = {   # style validé le 19/11 ; ajouter une variante ici pour comparer
    'A': ('constan.ttf', 'constanb.ttf', 1.10, 0, 'titre Pirata One, texte serif'),
}


# ---------------------------------------------------------------- zones de la carte
def creme(p):
    r, g, b, a = p
    return a > 200 and r > 225 and g > 210 and b > 175 and r - b < 70

def zones(im):
    """Repère le ruban et la plaque sur la colonne centrale (les cartes diffèrent de quelques px)."""
    W, H = im.size
    px = im.load()
    runs, debut = [], None
    for y in range(int(H * .55), H):
        c = creme(px[W // 2, y])
        if c and debut is None:
            debut = y
        if not c and debut is not None:
            if y - debut > 20:
                runs.append((debut, y))
            debut = None
    plaque = max(runs, key=lambda r: r[1] - r[0])
    ruban = [r for r in runs if r[1] <= plaque[0]][-1]
    ym = (plaque[0] + plaque[1]) // 2
    g = W // 2
    while g > 0 and creme(px[g - 1, ym]):
        g -= 1
    d = W // 2
    while d < W - 1 and creme(px[d + 1, ym]):
        d += 1
    return ruban, (g, plaque[0], d, plaque[1])


# ---------------------------------------------------------------- icônes
_cache = {}
def pastille(nom, t):
    k = (nom, t)
    if k not in _cache:
        _cache[k] = Image.open(PASTILLES / f'{nom}.png').convert('RGBA').resize((t, t), Image.LANCZOS)
    return _cache[k]

def jeton(fond, anneau, chiffre_coul, chiffre, t, police_chiffre):
    """Disque à chiffre (pièce ou sceau de prestige), dessiné en 4× puis réduit."""
    s = 4
    T = t * s
    im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    e = max(2, T // 14)
    d.ellipse((0, 0, T - 1, T - 1), fill=ENCRE)
    d.ellipse((e, e, T - 1 - e, T - 1 - e), fill=anneau)
    e2 = e + max(2, T // 11)
    d.ellipse((e2, e2, T - 1 - e2, T - 1 - e2), fill=fond)
    if chiffre:
        f = police(GRAS, T * 0.62)
        d.text((T / 2, T / 2 + T * 0.02), chiffre, font=f, fill=chiffre_coul, anchor='mm')
    return im.resize((t, t), Image.LANCZOS)

def lune(pleine, t):
    s = 4
    T = t * s
    im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    e = max(2, T // 12)
    d.ellipse((0, 0, T - 1, T - 1), fill=ENCRE)
    if pleine:
        d.ellipse((e, e, T - 1 - e, T - 1 - e), fill=(244, 222, 140))
        for (cx, cy, r) in ((.38, .40, .10), (.62, .62, .07), (.60, .33, .05)):
            d.ellipse(((cx - r) * T, (cy - r) * T, (cx + r) * T, (cy + r) * T), fill=(222, 196, 112))
    else:
        d.ellipse((e, e, T - 1 - e, T - 1 - e), fill=(62, 58, 84))
        d.arc((e * 2, e * 2, T - 1 - e * 2, T - 1 - e * 2), 200, 340, fill=(140, 136, 170), width=max(2, T // 24))
    return im.resize((t, t), Image.LANCZOS)

def sceau_score(t):
    """Sceau de prestige vide marqué d'une étoile : sépare le pouvoir du score de fin."""
    s = 4
    T = t * s
    im = jeton(SEPIA, CREME, CREME, '', t * s, None)
    d = ImageDraw.Draw(im)
    c, R, r = T / 2, T * 0.26, T * 0.11
    import math
    pts = [(c + (R if i % 2 == 0 else r) * math.sin(i * math.pi / 5), c - (R if i % 2 == 0 else r) * math.cos(i * math.pi / 5)) for i in range(10)]
    d.polygon(pts, fill=CREME)
    return im.resize((t, t), Image.LANCZOS)

def icone(nom, arg, em):
    t = round(em * 1.18)
    if nom == 'piece':
        return jeton(OR, (250, 222, 140), ENCRE, arg, t, None)
    if nom == 'pts':
        return jeton(SEPIA, CREME, CREME, arg, t, None)
    if nom == 'lune':
        return lune(arg == 'pleine', t)
    return pastille({'occ': 'occulte', 'leg': 'legendaire'}.get(nom, nom), t)


# ---------------------------------------------------------------- texte riche
NBSP = '\u00a0'
def preparer(s, langue):
    s = s.replace("'", '’')   # apostrophe typographique
    s = re.sub(r'(?<![\w:{])(\d+(?:e|er|re|nd|rd|st|th)?) ', r'\1' + NBSP, s)   # « 1 ingrédient », « 2e chaudron » ne se coupent pas
    s = re.sub(r'(?<!\S)(Un|Une|Le|La|Les|A|An|The) ', r'\1' + NBSP, s)   # article de début de phrase collé au mot suivant
    s = re.sub(r' (\{[a-z]+(?::[^}]*)?\}[).,;:!?])', NBSP + r'\1', s)   # « (sauf {leg}). » reste groupé
    if langue == 'fr':
        s = re.sub(r' ([:;!?])', NBSP + r'\1', s)
    s = re.sub(r'([+−-])\{', r'\1' + '\u2060{', s)   # « +{pts:6} » ne se coupe pas
    return s

def unites(s):
    """Découpe en unités insécables : liste de mots, chaque mot = liste de morceaux (texte, gras) ou icône."""
    morceaux = []
    gras = False
    for part in re.split(r'(\*\*|\{[a-z]+(?::[^}]*)?\})', s):
        if part == '**':
            gras = not gras
        elif part.startswith('{'):
            nom, _, arg = part[1:-1].partition(':')
            morceaux.append(('icone', nom, arg))
        elif part:
            morceaux.append(('texte', part, gras))
    mots, cur = [], []
    for m in morceaux:
        if m[0] == 'icone':
            cur.append(m)
            continue
        bouts = m[1].split(' ')
        for i, b in enumerate(bouts):
            if i > 0:
                if cur:
                    mots.append(cur)
                cur = []
            if b:
                cur.append(('texte', b.replace('\u2060', ''), m[2]))
    if cur:
        mots.append(cur)
    return mots

class Mise:
    def __init__(self, em, var):
        self.em = em
        self.f = {False: police(var[0], em), True: police(var[1], em)}
        self.contour_gras = 0   # pas de faux gras : avec Pirata, les mots-clés restent en Regular
        self.esp = self.f[False].getlength(' ')
        self.iconeT = round(em * 1.18)

    def largeur(self, mot):
        w = 0
        for i, m in enumerate(mot):
            if m[0] == 'icone':
                w += self.iconeT + (self.em * 0.06 if i else 0) + (self.em * 0.06 if i < len(mot) - 1 else 0)
            else:
                w += self.f[m[2]].getlength(m[1]) + (2 * self.contour_gras if m[2] else 0)
        return w

    def couper(self, s, largeur_max, retrait=0):
        lignes, ligne, w = [], [], retrait
        for mot in unites(s):
            lw = self.largeur(mot)
            if ligne and w + self.esp + lw > largeur_max:
                lignes.append(ligne)
                ligne, w = [mot], lw
            else:
                w += (self.esp if ligne else 0) + lw
                ligne.append(mot)
        if ligne:
            lignes.append(ligne)
        return lignes

    def dessiner_ligne(self, im, d, x, ybase, ligne):
        for j, mot in enumerate(ligne):
            if j:
                x += self.esp
            for i, m in enumerate(mot):
                if m[0] == 'icone':
                    if i:
                        x += self.em * 0.06
                    ic = icone(m[1], m[2], self.em)
                    im.alpha_composite(ic, (round(x), round(ybase - self.em * 0.36 - ic.height / 2)))
                    x += ic.width + (self.em * 0.06 if i < len(mot) - 1 else 0)
                else:
                    sw = self.contour_gras if m[2] else 0
                    d.text((x, ybase), m[1], font=self.f[m[2]], fill=ENCRE, anchor='ls', stroke_width=sw, stroke_fill=ENCRE)
                    x += self.f[m[2]].getlength(m[1]) + (2 * self.contour_gras if m[2] else 0)
        return x


# ---------------------------------------------------------------- composition d'une plaque
def hauteur_texte(t, langue, largeur, px_par_pt, variante='A'):
    """Hauteur en px du bloc de texte à PT_MIN, sans aération (pour dimensionner une plaque)."""
    em = PT_MIN * px_par_pt
    M = Mise(em, VARIANTES[variante])
    inter = em * VARIANTES[variante][2]
    h = 0
    sections = [t['pouvoir']] + ([t['lune']] if t.get('lune') else []) + ([[t['fin']]] if t.get('fin') else [])
    for i, paras in enumerate(sections):
        if i:
            h += em * 0.95  # filet
        for n, p in enumerate(paras):
            if p.startswith('{ou:'):
                h += em * 0.95
                continue
            h += len(M.couper(preparer(p, langue), largeur * 0.92)) * inter + (em * 0.22 if n else 0)
    return h, em


def composer(im, plaque, t, langue, variante, px_par_pt):
    """Pose pouvoir, filet (sceau de score au centre) et bonus de fin.
    Renvoie (taille en pt, débordement en px). Si ça ne tient pas à PT_MIN, dessine à PT_MIN."""
    g, h, dr, b = plaque
    X0, X1 = g + (dr - g) * 0.04, dr - (dr - g) * 0.04
    Y0, Y1 = h + (b - h) * 0.05, b - (b - h) * 0.05
    pt = PT_MAX
    while True:
        em = pt * px_par_pt
        M = Mise(em, VARIANTES[variante])
        inter = em * VARIANTES[variante][2]
        H_FILET, H_SEP = em * 0.95, em * 0.22
        blocs = []
        # pouvoir, puis (Objets) effet de pleine lune sous un filet à pleine lune, puis (Rôles) fin sous un filet à sceau
        sections = [('pouvoir', t['pouvoir'])] + ([('lune', t['lune'])] if t.get('lune') else [])             + ([('fin', [t['fin']])] if t.get('fin') else [])
        for k, paras in sections:
            if k != 'pouvoir':
                blocs.append(('filet', k))
            n = 0
            for p in paras:
                if p.startswith('{ou:'):  # séparateur avec un mot au centre (« Ou »), entre deux options
                    blocs.append(('filet', ('mot', p[4:-1])))
                    n = 0
                    continue
                blocs.append(('para', (n, M.couper(preparer(p, langue), X1 - X0))))
                n += 1
        haut = sum(H_FILET if ty == 'filet' else len(c[1]) * inter + (H_SEP if c[0] else 0) for ty, c in blocs)
        deborde = haut - (Y1 - Y0)
        if deborde <= 0 or pt - 0.25 < PT_MIN - 1e-9:
            break
        pt = round(pt - 0.25, 2)
    # Place libre : on aère d'abord autour du filet et entre les paragraphes (jusqu'à 1 em par
    # espace), le reste va en marge haute et basse, à parts égales.
    libre = max(0, (Y1 - Y0) - haut)
    n_sep = sum(1 for ty, c in blocs if ty == 'para' and c[0])
    n_filet = sum(1 for ty, c in blocs if ty == 'filet')
    poids = 2 * n_filet + 0.6 * n_sep  # 2 demi-espaces autour du filet, entre paragraphes un peu moins
    par = min(libre * 0.8 / poids, em * 1.0) if poids else 0
    aere_filet, aere_sep = par, par * 0.6
    haut += 2 * n_filet * aere_filet + n_sep * aere_sep
    d = ImageDraw.Draw(im)
    y = Y0 + (Y1 - Y0 - haut) / 2
    for ty, c in blocs:
        if ty == 'filet':
            y += aere_filet
            ym, cx = y + H_FILET / 2, (X0 + X1) / 2
            calque = Image.new('RGBA', im.size, (0, 0, 0, 0))
            dc = ImageDraw.Draw(calque)
            e = max(2, round(em / 16))
            if isinstance(c, tuple):  # mot au centre
                fm = police(ITALIQUE, em)
                demi = fm.getlength(c[1]) / 2 + em * 0.5
            else:
                demi = em * 0.75
            dc.line((X0 + em * 0.8, ym, cx - demi, ym), fill=ENCRE_DOUCE, width=e)
            dc.line((cx + demi, ym, X1 - em * 0.8, ym), fill=ENCRE_DOUCE, width=e)
            im.alpha_composite(calque)
            if isinstance(c, tuple):
                ImageDraw.Draw(im).text((cx, ym), c[1], font=fm, fill=ENCRE, anchor='mm')
            else:
                ic = sceau_score(round(em * 1.05)) if c == 'fin' else lune(True, round(em * 1.05))
                im.alpha_composite(ic, (round(cx - ic.width / 2), round(ym - ic.height / 2)))
            y += H_FILET + aere_filet
        else:
            n, lignes = c
            if n:
                y += H_SEP + aere_sep
            for ligne in lignes:
                M.dessiner_ligne(im, d, X0, y + em * 0.86, ligne)
                y += inter
    return pt, max(0, deborde)


def titre(im, ruban, texte, contour):
    W = im.size[0]
    h, b = ruban
    d = ImageDraw.Draw(im)
    taille = (b - h) * 0.78
    f = police(PIRATA, taille)
    while f.getlength(texte) + 2 * contour * taille > W * 0.6:
        taille *= 0.95
        f = police(PIRATA, taille)
    d.text((W / 2, (h + b) / 2), texte, font=f, fill=ENCRE, anchor='mm',
           stroke_width=round(contour * taille), stroke_fill=ENCRE)



# ---------------------------------------------------------------- main
ESSAIS = SORTIE / 'essais'


def nom_carte(role, langue, v):
    """Carte validée : <role>-<langue>.png ; variante en essai : essais/<role>-<langue>-<v>.png."""
    return SORTIE / f'{role}-{langue}.png' if v == 'A' else ESSAIS / f'{role}-{langue}-{v}.png'


def rogner(im):
    """Coupe ce qui dépasse du cadre (chapeau, plumes, branches au-dessus de la carte).

    Gauche, droite et bas : premier pixel opaque depuis le bord. Haut : la hauteur la plus
    fréquente du premier pixel opaque sur la largeur de la carte (là où rien ne dépasse, c'est le
    haut du cadre). Les coins du haut reprennent l'arrondi mesuré sur le coin bas gauche."""
    W, H = im.size
    a = im.getchannel('A').load()
    op = lambda x, y: a[x, y] > 200
    g = next(x for x in range(W) if op(x, H // 2))
    d = next(x for x in range(W - 1, -1, -1) if op(x, H // 2))
    b = next(y for y in range(H - 1, -1, -1) if op(W // 2, y))
    hauts = [next((y for y in range(H) if op(x, y)), H) for x in range(int(W * .1), int(W * .9))]
    h = Counter(hauts).most_common(1)[0][0]
    i = next(k for k in range(min(W, H) // 4) if op(g + k, b - k))
    r = i / (1 - 1 / math.sqrt(2))  # premier pixel sur la diagonale d'un coin de rayon r
    s = 4  # masque suréchantillonné pour un bord lisse
    m = Image.new('L', (W * s, H * s), 0)
    ImageDraw.Draw(m).rounded_rectangle((g * s, h * s, (d + 1) * s - 1, (b + 1) * s - 1), radius=round(r * s), fill=255)
    out = im.copy()
    out.putalpha(ImageChops.multiply(im.getchannel('A'), m.resize((W, H), Image.LANCZOS)))
    return out.crop((g, h, d + 1, b + 1))


def rendre(role, data, comparer):
    src = rogner(Image.open(ROLES / f'{role}.png').convert('RGBA'))
    W, H = src.size
    px_par_pt = W / LARGEUR_MM * 25.4 / 72
    ruban, plaque = zones(src)
    gros = []
    for langue in ('fr', 'en'):
        for v in VARIANTES:
            im = src.copy()
            titre(im, ruban, data[langue]['titre'], VARIANTES[v][3])
            pt, deborde = composer(im, plaque, data[langue], langue, v, px_par_pt)
            etat = f'{pt:.2f} pt' + (f' — DÉBORDE de {deborde:.0f} px' if deborde else '')
            print(f'{role:13s} {langue} {v} : {etat}')
            im.save(nom_carte(role, langue, v))
            gros.append((im.crop((0, ruban[0] - 30, W, plaque[3] + 40)), f'{langue.upper()} · {v} {VARIANTES[v][4]} · {etat}'))
    if not comparer:
        return
    # gros plans des plaques : une ligne par langue, une colonne par variante
    cw, ch = gros[0][0].size
    lab = 60
    nv = len(VARIANTES)
    planche = Image.new('RGBA', (cw * nv + 30 * (nv - 1), (ch + lab) * 2 + 30), (255, 255, 255, 255))
    d = ImageDraw.Draw(planche)
    f = police(GRAS, 36)
    for i, (c, t) in enumerate(gros):
        col, lig = i % nv, i // nv
        x, y = col * (cw + 30), lig * (ch + lab + 30)
        d.text((x + 10, y + 10), t, font=f, fill=ENCRE)
        planche.alpha_composite(c, (x, y + lab))
    planche.convert('RGB').save(ESSAIS / f'{role}-comparaison.png')


def planches(roles):
    """Planche des cartes validées, une par langue : rendu/planche-fr.png et planche-en.png."""
    for langue in ('fr', 'en'):
        cartes = [Image.open(nom_carte(r, langue, 'A')) for r in roles]
        w, h = 700, round(700 * 1478 / 1047)
        col = 4
        lig = (len(cartes) + col - 1) // col
        pl = Image.new('RGB', (col * w + (col + 1) * 30, lig * h + (lig + 1) * 30), (255, 255, 255))
        for i, c in enumerate(cartes):
            c = c.resize((w, h), Image.LANCZOS)
            pl.paste(c, (30 + (i % col) * (w + 30), 30 + (i // col) * (h + 30)), c)
        pl.save(SORTIE / f'planche-{langue}.png')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    comparer = '--comparer' in sys.argv or len(VARIANTES) > 1
    SORTIE.mkdir(parents=True, exist_ok=True)
    if comparer:
        ESSAIS.mkdir(exist_ok=True)
    textes = json.loads((RACINE / 'regles' / 'cartes.json').read_text(encoding='utf-8'))['roles']
    roles = args or [k for k in textes if not k.startswith('_')]
    for r in roles:
        rendre(r, textes[r], comparer)
    if not args:
        planches(roles)


if __name__ == '__main__':
    main()
