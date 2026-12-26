"""Painters of the bit beasts (D-095): each returns f(s, ang, p, n) -> (colours, relief) for a tube of the kit."""
import numpy as np
from escultura import rgb, unir

passo = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
tons = lambda paleta: {k: rgb(v) for k, v in paleta.items()}


def mix(a, b, f):
    return a + (b - a) * np.clip(f, 0, 1)[:, None]


def cheio(cor, n):
    return np.tile(cor, (n, 1))


def segmentos(s, n):
    """Overlapping plates along a tube: relief, and the ink line of the drawing between them."""
    f = (s * n) % 1
    return (.35 + .65 * f) * np.clip((1 - f) * 9, 0, 1), np.clip(1 - np.minimum(f, 1 - f) * 16, 0, 1)


def liso(cor, escuro):
    """Flat colour, darker where the surface looks down."""
    def f(s, ang, p, n):
        return mix(cheio(cor, len(s)), escuro, (.35 - n[:, 2]) * .56), None
    return f


def aneis(cor, escuro, n_aneis, tinta=.7):
    """Ribbed limb: rings all around."""
    def f(s, ang, p, n):
        h, t = segmentos(s, n_aneis)
        return mix(cheio(cor, len(s)), escuro, (.35 - n[:, 2]) * .56) * (1 - t[:, None] * tinta), h
    return f


def placas(p, centros, linha=.012):
    """Plates around the given centres (scutes, armour): ink between them, relief rising to the middle."""
    d = np.sort(np.linalg.norm(p[:, None] - np.asarray(centros)[None], axis=2), axis=1)
    folga = d[:, 1] - d[:, 0]
    return np.clip(1 - folga / linha, 0, 1), np.clip(folga / (linha * 4), 0, 1) * .7 + .3 * np.clip(folga / (linha * 14), 0, 1)


def casco(cor, claro, escuro, centros, linha=.012, tinta=.85):
    def f(s, ang, p, n):
        t, h = placas(p, centros, linha)
        c = mix(mix(cheio(cor, len(s)), claro, h - .55), escuro, (.2 - n[:, 2]) * .7)
        return c * (1 - t[:, None] * tinta), h
    return f


def malha_esfera(centro, raios, n, de=-1.0):
    """Even points over an ellipsoid (golden spiral), from the height `de` (-1 to 1) up."""
    z = np.linspace(de, .98, n)
    a = np.arange(n) * 2.399963
    r = np.sqrt(1 - z ** 2)
    return np.asarray(centro) + np.stack([r * np.cos(a), r * np.sin(a), z], 1) * raios
