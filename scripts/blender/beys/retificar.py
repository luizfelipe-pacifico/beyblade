"""Flattens the photo of a part by its own symmetry and prints it on a millimeter grid (D-088).

python3 scripts/blender/beys/retificar.py <foto> <saida.png> --centro cx,cy --raio r0,r1 --mm <mm por px>
    [--ordem 2|4] [--giro graus] [--janela x0,y0,x1,y1] [--escala 40] [--espelho] [--sem-ajuste]
The camera is never straight above: center and perspective come from making the part match itself after a
half turn (or a quarter), only between the two radii (px), so a chip or a shadow in the middle does not
count. With order 4 the aspect is solved too. The grid is in mm, y up, for reading the outlines.
"""
import argparse
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def amostra(a, u, v):
    h, w = a.shape[:2]
    u, v = np.clip(u, 0, w - 1.001), np.clip(v, 0, h - 1.001)
    i, j = u.astype(int), v.astype(int)
    fu, fv = u - i, v - j
    if a.ndim == 3:
        fu, fv = fu[..., None], fv[..., None]
    return (a[j, i] * (1 - fu) + a[j, i + 1] * fu) * (1 - fv) + (a[j + 1, i] * (1 - fu) + a[j + 1, i + 1] * fu) * fv


def para_foto(p, x, y):
    """Flat plane (px, y down) → photo. p = cx, cy, two perspective terms and, for order 4, two of aspect."""
    cx, cy, px, py, a, b = p
    d = 1 - (px * x + py * y) * 1e-4
    x, y = x * (1 + a) + y * b, y * (1 - a) + x * b
    return cx + x / d, cy + y / d


def ajustar(a, centro, raios, ordem):
    r, t = np.meshgrid(np.linspace(*raios, 70), np.radians(np.arange(0, 360, 1.0)))
    x, y = r * np.cos(t), r * np.sin(t)
    passo = 360 // ordem

    def erro(p, img):
        s = amostra(img, *para_foto(p, x, y))
        s = s - s.mean()
        return -sum((s * np.roll(s, k * passo, 0)).sum() for k in range(1, ordem)) / ((ordem - 1) * (s * s).sum())

    p = np.array([*centro, 0, 0, 0, 0], float)
    livres = range(6 if ordem == 4 else 4)
    for borrao, passos in ((9, (raios[1] * 0.04,) * 2 + (2.0,) * 2 + (0.02,) * 2), (3, (raios[1] * 0.012,) * 2 + (0.6,) * 2 + (0.006,) * 2), (1, (raios[1] * 0.004,) * 2 + (0.2,) * 2 + (0.002,) * 2)):
        img = np.asarray(Image.fromarray(a).filter(ImageFilter.GaussianBlur(borrao)), float)
        d, melhor = np.array(passos), erro(p, img)
        while d[0] > passos[0] / 40:  # coordinate search: few unknowns, no extra library
            mudou = False
            for i in livres:
                for s in (1, -1):
                    q = p.copy()
                    q[i] += s * d[i]
                    e = erro(q, img)
                    if e < melhor:
                        p, melhor, mudou = q, e, True
            if not mudou:
                d = d / 2
    return p, -melhor


if __name__ == '__main__':
    o = argparse.ArgumentParser()
    o.add_argument('foto')
    o.add_argument('saida')
    lista = lambda s: [float(v) for v in s.split(',')]
    o.add_argument('--centro', type=lista, required=True)
    o.add_argument('--raio', type=lista, required=True)
    o.add_argument('--mm', type=float, required=True)
    o.add_argument('--ordem', type=int, default=2)
    o.add_argument('--giro', type=float, default=0)
    o.add_argument('--janela', type=lista, default=[-24, -24, 24, 24])
    o.add_argument('--escala', type=float, default=40)
    o.add_argument('--espelho', action='store_true', help='part seen from below: mirrored to be read from above')
    o.add_argument('--sem-ajuste', action='store_true')
    o = o.parse_args()
    foto = Image.open(o.foto).convert('RGB')
    p, nota = (np.array([*o.centro, 0, 0, 0, 0]), 0) if o.sem_ajuste else ajustar(np.asarray(foto.convert('L')), o.centro, o.raio, o.ordem)
    print('centro %.1f,%.1f perspectiva %.2f,%.2f aspecto %.4f,%.4f semelhança %.3f' % (*p, nota))
    x0, y0, x1, y1 = o.janela
    s = o.escala
    X, Y = np.meshgrid(x0 + np.arange(int((x1 - x0) * s)) / s, y1 - np.arange(int((y1 - y0) * s)) / s)
    if o.espelho:
        X = -X
    g = math.radians(-o.giro)
    u, v = X * math.cos(g) - Y * math.sin(g), X * math.sin(g) + Y * math.cos(g)
    im = Image.fromarray(amostra(np.asarray(foto, float), *para_foto(p, u / o.mm, -v / o.mm)).astype(np.uint8))
    d = ImageDraw.Draw(im)
    for i in range(math.ceil(x0), int(x1) + 1):
        d.line(((i - x0) * s, 0, (i - x0) * s, im.height), fill=(255, 0, 255) if i % 5 == 0 else (0, 190, 190))
        d.text(((i - x0) * s + 2, 1), str(i), fill=(255, 0, 0))
    for j in range(math.ceil(y0), int(y1) + 1):
        d.line((0, (y1 - j) * s, im.width, (y1 - j) * s), fill=(255, 0, 255) if j % 5 == 0 else (0, 190, 190))
        d.text((1, (y1 - j) * s + 1), str(j), fill=(255, 0, 0))
    im.save(o.saida)
