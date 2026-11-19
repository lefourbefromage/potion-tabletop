"""Met les fonds OpenArt au format des cartes (63 × 88 mm) sans couper le cadre.

OpenArt rend les cartes en 2:3 (1344 × 2016) alors que la carte poker fait 63 × 88. Un
recadrage couperait le cadre dessiné dans l'image : on retire plutôt des « coutures »
horizontales (seam carving), c'est-à-dire des lignes de pixels qui serpentent là où l'image
est la plus uniforme (mur, sol), jusqu'à atteindre la bonne hauteur. Le haut et le bas du cadre
sont protégés ; ses côtés sont verticaux et ne bougent pas quand on leur retire des pixels.

    python outils/format-fonds.py ingredients                  # tous les fonds de la série
    python outils/format-fonds.py ingredients herbe            # un seul fond
    python outils/format-fonds.py ingredients herbe --repere 0.76 0.95

Fonds lus dans docs/da/<série>/fonds/, ou dans docs/da/<série>/ pour une série sans
assemblage (les Sorts) ; les aperçus (apercu*.png) sont ignorés.

Le fond est remplacé sur place (l'original reste dans l'historique git). Un fond déjà au
format est ignoré. --repere donne, pour des hauteurs de l'original (fraction de la hauteur,
mesurée au centre de la carte), leur nouvelle position : utile pour mettre à jour les réglages
de outils/assembler-cartes.py (BAS_ETAGERE, BAS_CADRE).
Compter environ 1 minute par carte.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
DA = RACINE / 'docs' / 'da'
RAPPORT = 88 / 63      # hauteur / largeur de la carte
BORD_PROTEGE = 0.075   # haut et bas de l'image (fraction de la hauteur) où aucune couture ne passe


def energie(rgb):
    g = rgb.mean(axis=2)
    gx = np.abs(np.diff(g, axis=1, append=g[:, -1:]))
    gy = np.abs(np.diff(g, axis=0, append=g[-1:, :]))
    return gx + gy


def retirer_coutures(a, n, protege):
    """Retire n coutures horizontales de a (H × W × C, les 3 premiers canaux sont la couleur)."""
    a = a.transpose(1, 0, 2).copy()  # W × H : on cherche des coutures « verticales »
    p = protege.T.copy()
    for _ in range(n):
        e = energie(a[..., :3]) + p * 1e6
        lignes, cols = e.shape
        M = e.copy()
        retour = np.zeros(e.shape, dtype=np.int8)
        for i in range(1, lignes):
            prec = M[i - 1]
            choix = np.stack([np.r_[np.inf, prec[:-1]], prec, np.r_[prec[1:], np.inf]])
            k = choix.argmin(axis=0)
            M[i] += choix[k, np.arange(cols)]
            retour[i] = k - 1
        j = int(M[-1].argmin())
        garde = np.ones(e.shape, bool)
        for i in range(lignes - 1, -1, -1):
            garde[i, j] = False
            j += int(retour[i, j])
        a = a[garde].reshape(lignes, cols - 1, a.shape[2])
        p = p[garde].reshape(lignes, cols - 1)
    return a.transpose(1, 0, 2)


def mettre_au_format(chemin, reperes=()):
    im = Image.open(chemin)
    W, H = im.size
    cible = round(W * RAPPORT)
    if H <= cible:
        print(f'{chemin.stem} : déjà au format ({W} × {H}), ignoré')
        return
    mode = 'RGBA' if 'A' in im.getbands() else 'RGB'
    a = np.asarray(im.convert(mode), dtype=np.float32)
    lignes = np.repeat(np.arange(H, dtype=np.float32)[:, None, None], W, axis=1)  # suit chaque ligne d'origine
    a = np.concatenate([a, lignes], axis=2)
    prot = np.zeros((H, W), bool)
    b = round(BORD_PROTEGE * H)
    prot[:b] = prot[-b:] = True
    out = retirer_coutures(a, H - cible, prot)
    Image.fromarray(out[..., :-1].clip(0, 255).astype(np.uint8), mode).save(chemin)
    print(f'{chemin.stem} : {W} × {H} -> {W} × {cible}')
    origine = out[:, W // 2, -1]
    for r in reperes:
        y = int(np.searchsorted(origine, r * H))
        print(f'   repère {r:.3f} -> {y / cible:.3f}')


if __name__ == '__main__':
    args = sys.argv[1:]
    reperes = []
    if '--repere' in args:
        i = args.index('--repere')
        reperes = [float(x) for x in args[i + 1:]]
        args = args[:i]
    serie, cartes = args[0], args[1:]
    fonds = DA / serie / 'fonds'
    if not fonds.is_dir():  # série sans assemblage (Sorts) : les illustrations sont à la racine
        fonds = DA / serie
    for f in sorted(fonds.glob('*.png')):
        if f.stem.startswith('apercu'):
            continue
        if not cartes or f.stem in cartes:
            mettre_au_format(f, reperes)
