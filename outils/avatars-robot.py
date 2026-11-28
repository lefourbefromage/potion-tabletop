"""Portraits des IA : le sorcier robotique sur plusieurs fonds de couleur.

Source : docs/da/avatars/robot-source.webp (fond uni gris-bleu). Le fond est repéré par remplissage depuis les bords,
recoloré (les pixels d'anti-crénelage mêlés au contour noir gardent leur proportion), puis l'image est découpée en rond.
Sorties : docs/da/avatars/robot-<couleur>.png (512 px) et app/client/public/img/avatars/robot-<couleur>.webp (160 px).
Lancer : python outils/avatars-robot.py
"""
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / 'docs/da/avatars/robot-source.webp'
# même ordre que ROBOTS dans app/client/src/plateau/texts.ts
COULEURS = {
    'bleu': (47, 104, 184),
    'violet': (122, 75, 176),
    'turquoise': (30, 140, 132),
    'rouge': (176, 52, 60),
    'vert': (78, 143, 58),
}
TOLERANCE = 34   # écart de couleur au fond encore compté comme fond
MARGE = 80       # bord ajouté autour (en haut deux fois) pour que l'ampoule et le chapeau tiennent dans le rond


def masque_fond(px: np.ndarray, fond: np.ndarray) -> np.ndarray:
    h, w, _ = px.shape
    proche = np.abs(px.astype(int) - fond).max(axis=2) <= TOLERANCE
    vu = np.zeros((h, w), bool)
    file = deque()
    for x in range(w):
        for y in (0, h - 1):
            if proche[y, x]: vu[y, x] = True; file.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if proche[y, x] and not vu[y, x]: vu[y, x] = True; file.append((y, x))
    while file:
        y, x = file.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and proche[ny, nx] and not vu[ny, nx]:
                vu[ny, nx] = True; file.append((ny, nx))
    return vu


def main() -> None:
    src = Image.open(SOURCE).convert('RGB')
    px = np.asarray(src)
    h, w, _ = px.shape
    bord = np.concatenate([px[:8].reshape(-1, 3), px[:, :8].reshape(-1, 3), px[:, -8:].reshape(-1, 3)])
    fond = np.median(bord, axis=0)
    m = masque_fond(px, fond)
    # anneau autour du fond : mélange contour noir + fond, on garde la part de fond
    anneau = np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(5))) & ~m
    lum = px.mean(axis=2) / fond.mean()
    sombre = anneau & (lum < 1.0) & (np.abs(px.astype(float) / np.maximum(lum[..., None], 1e-3) - fond).max(axis=2) < 40)
    t = np.clip(lum, 0, 1)

    for nom, rgb in COULEURS.items():
        out = px.astype(float).copy()
        cible = np.array(rgb, float)
        # le fond garde sa légère texture : écart au fond moyen ajouté à la nouvelle couleur
        out[m] = np.clip(cible + (px[m] - fond) * 0.8, 0, 255)
        out[sombre] = cible * t[sombre][:, None]
        img = Image.fromarray(out.astype(np.uint8))
        cote = w + 2 * MARGE
        toile = Image.new('RGB', (cote, cote), tuple(int(c) for c in cible))
        toile.paste(img, (MARGE, cote - h))
        grand = 4 * cote
        rond = Image.new('L', (grand, grand), 0)
        ImageDraw.Draw(rond).ellipse((0, 0, grand - 1, grand - 1), fill=255)
        toile = toile.convert('RGBA')
        toile.putalpha(rond.resize((cote, cote), Image.LANCZOS))
        toile.resize((512, 512), Image.LANCZOS).save(RACINE / f'docs/da/avatars/robot-{nom}.png')
        toile.resize((160, 160), Image.LANCZOS).save(RACINE / f'app/client/public/img/avatars/robot-{nom}.webp', quality=90)
        print('robot-' + nom)


if __name__ == '__main__':
    main()
