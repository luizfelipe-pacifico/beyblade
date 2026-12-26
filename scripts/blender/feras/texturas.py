"""Procedural surfaces of the bit beasts (D-095): feather, hair, horn, metal, flesh, wing web and iris as images,
all multiplied by the vertex colours. Drawn here, so nothing depends on third-party textures."""
import bpy
import numpy as np

L = 1024
passo = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)


def ruido(forma, celulas, seed):
    """Smooth value noise in 0..1; tiles in u."""
    r = np.random.default_rng(seed).random((celulas[0] + 1, celulas[1]))
    y, x = np.linspace(0, celulas[0] - 1e-6, forma[0]), np.linspace(0, celulas[1], forma[1], endpoint=False)
    i, j = y.astype(int), x.astype(int)
    f, g = [(t - t.astype(int)) for t in (y, x)]
    f, g = (f * f * (3 - 2 * f))[:, None], (g * g * (3 - 2 * g))[None]
    a, b = r[i], r[i + 1]
    j1 = (j + 1) % celulas[1]
    return (a[:, j] * (1 - g) + a[:, j1] * g) * (1 - f) + (b[:, j] * (1 - g) + b[:, j1] * g) * f


def fractal(forma, celulas, seed, n=4):
    t = sum(ruido(forma, (celulas[0] * 2 ** i, celulas[1] * 2 ** i), seed + i) / 2 ** i for i in range(n))
    return t / sum(1 / 2 ** i for i in range(n))


# Each surface: u across (0..1), v along (0 root, 1 tip) -> grey, height, roughness, alpha.
def pena(u, v):
    x = (u - .5) * 2
    a = np.abs(x)
    lado = (x > 0) * 91
    # Barbs leave the shaft at an angle and lock into groups that split at the edge.
    b = v * 46 - a * 7.5
    grupo = np.floor(b / 3.1 + .35 * np.sin(b * .31 + lado))
    sorte = np.modf(np.abs(np.sin(grupo * 12.9898 + lado) * 43758.5453))[0]
    fina = .5 + .5 * np.cos(b * 2 * np.pi * 2.2)
    racha = passo(a, .55 + .42 * sorte, 1.0 + .1 * sorte) * passo(np.modf(np.abs(b / 3.1))[0], .30, .02)
    raque = np.exp(-(a / (.055 * (1.15 - v))) ** 2)
    cinza = .74 + .16 * fina * (1 - .4 * a) + .10 * (sorte - .5) - .22 * passo(a, .1, 0) * (1 - raque) + .22 * raque
    cinza *= 1 - .16 * passo(a, .7, 1)
    alfa = 1 - passo(racha, .30, .42)
    alfa *= 1 - passo(a, .90 + .09 * sorte, .93 + .09 * sorte) * passo(v, .1, .2)
    return cinza, .35 * fina * (1 - raque) + raque * .9 + .3 * (1 - a), .62 - .18 * raque - .08 * fina, alfa


def cabelo(u, v):
    n = 44
    u = u + .010 * np.sin(u * 40) + .006 * np.sin(u * 97)  # strands of uneven width: even ones shimmer
    x = u * n + .8 * np.sin(v * 5 + u * 9) + .5 * np.sin(v * 13 + u * 31)
    fio = np.floor(x)
    s = [np.modf(np.abs(np.sin(fio * k) * 43758.5453))[0] for k in (12.9898, 78.233, 39.425)]
    perfil = np.clip(1 - np.abs((x - fio) - .5) * 2, 0, 1)
    a = np.abs(u - .5) * 2
    fim = .62 + .40 * s[0] - .22 * a ** 2
    alfa = (1 - passo(v, fim, fim + .02)) * passo(perfil, (v - .25) * .9 * s[2], (v - .25) * .9 * s[2] + .12)
    alfa = np.where(v < .25, 1, alfa)
    cinza = .64 + .30 * perfil + .22 * (s[1] - .4)
    return cinza * (.80 + .20 * passo(v, .0, .5)), perfil, .52 + .15 * s[1], alfa


def chifre(u, v):
    f = u.shape
    aneis = fractal(f, (34, 2), 3, 3)
    estria = fractal(f, (3, 60), 9, 3)
    lasca = fractal(f, (26, 14), 21)
    sujo = passo(fractal(f, (7, 5), 5) + (.55 - v) * .9, .45, .95)
    cinza = .80 + .22 * (estria - .5) + .24 * (aneis - .5) * (1.2 - v) - .30 * sujo + .12 * v
    risco = passo(lasca, .74, .80)
    return cinza - .14 * risco, .55 * aneis * (1.15 - v) + .45 * estria - .35 * risco, .30 + .28 * sujo + .16 * risco + .10 * estria, np.ones(f)


def cristal(u, v):
    """Ice: flat facets that catch the light one by one, white fractures inside, frost at the edges."""
    f = u.shape
    rng = np.random.default_rng(12)
    p, tom = rng.random((46, 2)) * (1, 1.0), rng.random(46)
    d = np.stack([np.hypot((u - a) * 1.0, (v - b) * 2.2) for a, b in p])
    o = np.argsort(d, 0)
    perto, segundo = np.take_along_axis(d, o[:1], 0)[0], np.take_along_axis(d, o[1:2], 0)[0]
    aresta = passo(segundo - perto, .012, .0)
    rampa = np.cos(tom * 6.28)[o[0]] * (u - p[o[0], 0]) + np.sin(tom * 6.28)[o[0]] * (v - p[o[0], 1])
    geada = passo(np.abs(u - .5) * 2 + .5 * (fractal(f, (30, 20), 5) - .5), .72, 1.02)
    trinca = passo(np.abs(fractal(f, (9, 7), 33) - .5), .012, .0)
    return .58 + .22 * tom[o[0]] + .34 * aresta + .34 * geada + .24 * trinca, 9 * rampa + .5 * aresta, .06 + .34 * geada + .10 * trinca, np.ones(f)


def metal(u, v):
    f = u.shape
    martelo = fractal(f, (10, 8), 2, 3)
    risco = passo(fractal(f, (3, 170), 11, 2), .66, .74) * passo(fractal(f, (9, 6), 4), .45, .6) + passo(fractal(f, (150, 4), 17, 2), .68, .76) * passo(fractal(f, (6, 9), 8), .5, .62)
    sujo = passo(fractal(f, (5, 5), 31), .50, .78)
    a = np.abs(u - .5) * 2
    friso = np.exp(-((a - .80) / .035) ** 2)
    gasto = passo(a + .25 * (martelo - .5), .90, 1.0)
    return .84 - .34 * sujo + .20 * gasto - .30 * friso + .10 * (martelo - .5) - .10 * np.clip(risco, 0, 1), .5 * martelo - .9 * friso - .25 * np.clip(risco, 0, 1), .22 + .34 * sujo + .20 * np.clip(risco, 0, 1), np.ones(f)


def carne(u, v):
    f = u.shape
    papila, dobra = fractal(f, (90, 70), 6, 2), fractal(f, (16, 5), 12)
    return .74 + .30 * (dobra - .5) + .22 * (papila - .5), .5 * papila + .7 * dobra, .16 + .16 * papila, np.ones(f)


def membrana(u, v):
    f = u.shape
    d = np.abs(fractal(f, (7, 5), 14, 3) - .5)
    d2 = np.abs(fractal(f, (15, 11), 41, 3) - .5)
    veia = np.maximum(passo(d, .022, .0), .55 * passo(d2, .018, .0))
    couro = fractal(f, (60, 60), 7, 2)
    return .84 - .17 * veia + .22 * (couro - .5) + .14 * (fractal(f, (4, 4), 3) - .5), .8 * veia + .35 * couro, .46 + .12 * couro, np.ones(f)


def _olho(u, v, fenda):
    x, y = (u - .5) * 2, (v - .5) * 2
    r, a = np.hypot(x, y), np.arctan2(y, x)
    f = u.shape
    fibra = .5 + .5 * np.sin(a * 58 + 5 * fractal(f, (5, 5), 8) * 6) * fractal(f, (22, 22), 4)
    cinza = (.62 + .46 * fibra) * (.55 + .75 * passo(r, .10, .34)) * (1 - .82 * passo(r, .52, .70))
    cinza *= 1 - .75 * passo(r, .72, .80)
    p = np.hypot(x / .085, y / .46) if fenda else r / .24
    cinza = cinza * passo(p, .90, 1.10) + .012
    return np.clip(cinza, 0, 1.2), .1 * fibra, np.full(f, .05), np.ones(f)


SUPERFICIES = {'pena': (pena, 3.0), 'cabelo': (cabelo, 3.4), 'chifre': (chifre, 4.5), 'metal': (metal, 3.2), 'cristal': (cristal, 1.6), 'carne': (carne, 4.0), 'membrana': (membrana, 4.5),
               'fenda': (lambda u, v: _olho(u, v, True), .5), 'redondo': (lambda u, v: _olho(u, v, False), .5)}
_prontas = {}


def _imagem(nome, dados, cor):
    img = bpy.data.images.new(nome, dados.shape[1], dados.shape[0], alpha=True)
    if not cor:
        img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(dados.astype(np.float32).ravel())
    img.pack()
    return img


def imagens(tipo):
    """(colour + alpha, normal, occlusion/roughness/metal mask) of one surface."""
    if tipo in _prontas:
        return _prontas[tipo]
    v, u = np.meshgrid((np.arange(L) + .5) / L, (np.arange(L) + .5) / L, indexing='ij')
    cinza, alto, rug, alfa = SUPERFICIES[tipo][0](u, v)
    um = np.ones_like(u)
    cinza = np.clip(cinza, .01, 1)
    gy, gx = np.gradient(alto)
    n = np.stack([-gx * SUPERFICIES[tipo][1] * 4, -gy * SUPERFICIES[tipo][1] * 4, um], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    ocl = np.clip(.72 + .28 * passo(alto, 0, .5), 0, 1)
    _prontas[tipo] = (_imagem(f'{tipo}_cor', np.stack([cinza, cinza, cinza, alfa], -1), True), _imagem(f'{tipo}_relevo', np.dstack([n * .5 + .5, um]), False),
                      _imagem(f'{tipo}_brilho', np.stack([ocl, np.clip(rug, .03, 1), um, um], -1), False))
    return _prontas[tipo]
