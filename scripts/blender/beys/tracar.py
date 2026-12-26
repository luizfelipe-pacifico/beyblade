"""Traces the outlines of a part straight from its photo, by colour (D-088).

python3 scripts/blender/beys/tracar.py <foto> --recorte x0,y0,x1,y1 --cor peca|vazio|verde|vermelho|amarelo|branco
    [--erro 1.2] [--minimo 150] [--limiar 0.35] [--escuro 0.35] [--previa saida.png]
Prints one JSON line per outline (closed, in photo pixels), the largest first. `peca` = everything
that is not the pale background; `vazio` = background enclosed by the part (the holes).
"""
import argparse
import json

import numpy as np
from PIL import Image, ImageDraw


def rotulos(m):
    """Connected regions (4 neighbours), by repeated union of the runs of each row."""
    h, w = m.shape
    pai = [0]

    def raiz(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    r = np.zeros((h, w), int)
    for y in range(h):
        x = 0
        while x < w:
            if not m[y, x]:
                x += 1
                continue
            x1 = x
            while x1 < w and m[y, x1]:
                x1 += 1
            viz = {raiz(v) for v in np.unique(r[y - 1, x:x1]) if v} if y else set()
            if viz:
                a = min(viz)
                for v in viz:
                    pai[v] = a
            else:
                a = len(pai)
                pai.append(a)
            r[y, x:x1] = a
            x = x1
    return np.array([raiz(i) for i in range(len(pai))])[r]


def contorno(m):
    """Outer edge of the region, walking the sides of the pixels."""
    m = np.pad(m, 1)
    y = int(np.argmax(m.any(1)))
    x = int(np.argmax(m[y]))
    inicio, p, d, pts = (x, y), (x, y), (1, 0), []
    while True:
        pts.append((p[0] - 1, p[1] - 1))
        p = (p[0] + d[0], p[1] + d[1])
        # Pixels ahead, left and right of the direction (region kept on the right hand).
        esq = {(1, 0): (0, -1), (0, 1): (0, 0), (-1, 0): (-1, 0), (0, -1): (-1, -1)}[d]
        dir_ = {(1, 0): (0, 0), (0, 1): (-1, 0), (-1, 0): (-1, -1), (0, -1): (0, -1)}[d]
        a, b = m[p[1] + esq[1], p[0] + esq[0]], m[p[1] + dir_[1], p[0] + dir_[0]]
        if not b:
            d = (-d[1], d[0])
        elif a:
            d = (d[1], -d[0])
        if p == inicio:
            return np.array(pts, float)


def simplificar(p, erro):
    """Douglas-Peucker on a closed outline, after a light smoothing of the pixel steps."""
    q = sum(np.roll(p, k, 0) for k in range(-2, 3)) / 5
    a = int(np.argmax(np.hypot(*(q - q.mean(0)).T)))
    q = np.roll(q, -a, 0)
    b = int(np.argmax(np.hypot(*(q - q[0]).T)))

    def dp(s):
        if len(s) < 3:
            return [s[0]]
        d = s[-1] - s[0]
        n = np.hypot(*d) or 1
        dist = np.abs((s[:, 0] - s[0, 0]) * d[1] - (s[:, 1] - s[0, 1]) * d[0]) / n
        i = int(np.argmax(dist))
        return [s[0]] if dist[i] < erro else dp(s[:i + 1]) + dp(s[i:])

    return np.array(dp(q[:b + 1]) + dp(np.vstack([q[b:], q[:1]])))


def tracar(foto, recorte, cor, erro=1.2, minimo=150, limiar=0.35, escuro=0.35):
    x0, y0, x1, y1 = recorte
    a = np.asarray(Image.open(foto).convert('RGB'))[y0:y1, x0:x1].astype(float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(2), a.min(2)
    s = (mx - mn) / np.maximum(mx, 1e-3)
    peca = (s > limiar) | (mx < escuro)
    if cor == 'vazio':
        rot = rotulos(~peca)
        fora = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]])))
        m = ~peca & ~np.isin(rot, list(fora))
    else:
        m = {'peca': peca, 'verde': (g > r * 1.25) & (g > b * 1.15) & (s > 0.3), 'vermelho': (r > b * 1.6) & (r > 0.45) & (g < r * 0.72),
             'amarelo': (r > b * 1.6) & (g > b * 1.5) & (g > r * 0.78) & (r > 0.45), 'branco': (mx > 0.75) & (s < 0.22)}[cor]
    rot = rotulos(m)
    ids, n = np.unique(rot[rot > 0], return_counts=True)
    return [simplificar(contorno(rot == i) + [x0, y0], erro) for n_, i in sorted(zip(-n, ids)) if -n_ >= minimo]


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('foto')
    p.add_argument('--recorte', required=True)
    p.add_argument('--cor', default='peca')
    p.add_argument('--erro', type=float, default=1.2)
    p.add_argument('--minimo', type=int, default=150)
    p.add_argument('--limiar', type=float, default=0.35)
    p.add_argument('--escuro', type=float, default=0.35, help='metal: how dark still counts as the part')
    p.add_argument('--previa')
    o = p.parse_args()
    ls = tracar(o.foto, [int(v) for v in o.recorte.split(',')], o.cor, o.erro, o.minimo, o.limiar, o.escuro)
    for q in ls:
        print(json.dumps([[round(x), round(y)] for x, y in q], separators=(',', ':')))
    if o.previa:
        im = Image.open(o.foto).convert('RGB')
        d = ImageDraw.Draw(im)
        for q in ls:
            d.line([*map(tuple, q), tuple(q[0])], fill=(255, 0, 255), width=1)
            for x, y in q:
                d.ellipse((x - 2, y - 2, x + 2, y + 2), outline=(0, 0, 0))
        im.save(o.previa)
