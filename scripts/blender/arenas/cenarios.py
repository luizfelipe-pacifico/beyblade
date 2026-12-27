"""The ten scenarios of the anime around the base arena (D-129). What each place has: docs/jogo/ESBOCOS_CENARIOS_3D.md.
In all of them the bladers stand at the left and the right of the arena, on the x axis, and that axis stays free."""
import math
import numpy as np
import base
from mathutils import noise
import kit as K

BEIRA, R = base.BEIRA, base.R


def disco(cor_fundo, cor_borda, n=1024, manchas=.12, seed=3, aneis=()):
    """Floor of the bowl seen from above: from the centre to the wall, with painted rings (radius 0 to 1, width, colour)."""
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    r = np.hypot(x, y)
    t = K.suave(r, 0, 1)[..., None]
    img = K.rgb(cor_fundo) * (1 - t) + K.rgb(cor_borda) * t
    img = img * (1 - manchas + 2 * manchas * K.ruido(n, 1.6, seed)[..., None])
    for raio, larg, cor in aneis:
        a = (1 - K.suave(np.abs(r - raio), larg * .4, larg * .6))[..., None]
        img = img * (1 - a) + K.rgb(cor) * a
    return np.clip(img, 0, 1)


def anel(c, mat, r0, r1, altura, n=72, k=8, a0=0, a1=360):
    """Ground around the place, from radius r0 to r1: `altura(angle, 0 to 1)`. Closes the horizon."""
    pts, inteiro = [], a1 - a0 >= 360
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        for j in range(k + 1):
            r = r0 + (r1 - r0) * j / k
            pts.append((r * math.cos(a), r * math.sin(a), altura(a if i < n or not inteiro else math.radians(a0), j / k)))
    c.faces(mat, pts, [(i * (k + 1) + j, i * (k + 1) + j + 1, (i + 1) * (k + 1) + j + 1, (i + 1) * (k + 1) + j) for i in range(n) for j in range(k)])


def ondas(a, seed, f=1.6):
    return K.noise.noise((math.cos(a) * f + seed, math.sin(a) * f, seed * .7))


def caixote(c, mat, x, y, z, s, giro=0):
    c.caixa(mat, (x, y, z + s[2] / 2), (s[0] * .94, s[1] * .94, s[2] * .96), giro)
    a = math.radians(giro)
    for sx in (-1, 1):
        for sy in (-1, 1):
            dx, dy = sx * s[0] * .46, sy * s[1] * .46
            c.caixa(mat, (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), z + s[2] / 2), (.07, .07, s[2]), giro)


def estadio_cinza(c, z):
    """The portable grey stadium of season 1, over crates."""
    c.mat('est_piso', img=disco('#8f97a3', '#c3c9d1'), rug=.6)
    c.mat('est_claro', '#d3d7dc', rug=.6)
    c.mat('est_medio', '#9aa1ab', rug=.65)
    c.mat('est_escuro', '#5a616c', rug=.7)
    c.estadio(dict(linhas=c.mat('est_linha', '#3f6fb8', rug=.5), piso='est_piso', parede='est_claro', borda='est_medio', saidas='est_escuro', base='est_medio'), lados=8, casco='reto', z=z)


def piscina_publica(c):
    c.cupula(K.ceu('#2f7fd0', '#7cbcf0', '#dcefff', '#ffffff', '#b9d3ea', silhuetas=[('#5f9a6a', 7, 1.2), ('#3f7d4c', 4, 1)], seed=2))
    c.mat('piso_barro', img=K.juntas(K.pintado('#a8602c', '#b9713a', '#c98347', seed=1), 2, 2, '#8d4f24', .008, .5), metros=2.4, rug=.45)
    c.mat('azulejo', img=K.juntas(K.pintado('#5fb4dc', '#7cc8ea', seed=2, n=256), 8, 8, '#d9f2fb', .008, .8), metros=1.6, rug=.4)
    c.mat('beira', '#eef3f6', rug=.5)
    c.mat('agua', '#2f9fdc', alfa=.72, rug=.08)
    c.mat('lilas', img=K.pintado('#8f86bd', '#a79fd0', '#b8b1dc', seed=4, n=256), metros=3)
    c.mat('lilas_escuro', '#6d6599')
    c.mat('aco', '#4f86b8', rug=.5)
    c.mat('vidro', '#a9d9f2', alfa=.22, rug=.1)
    c.mat('folha', img=K.pintado('#2f7a3a', '#3f9448', '#63b45a', seed=5, n=256, p=1.1, calma=.25), metros=.8)
    c.mat('menta', '#a6dcc8')
    c.mat('amarelo', '#ecd98a')
    c.mat('azul_banco', '#3f6fae')
    c.mat('branco', '#f3f4f2')
    c.mat('vaso', '#8a5a3c')
    c.mat('boia', '#2fb23c', rug=.25)
    c.mat('boia_escura', '#1f8f34', rug=.3)
    # Deck around a recess of the pool, where the float is moored.
    X, Y0, Y1, F = 12, -8, 14, 5
    for x0, x1, y0, y1 in ((-X, -1.66, -1.75, 2.4), (1.66, X, -1.75, 2.4), (-X, X, Y0, -1.75), (-X, -10, 2.4, 11), (10, X, 2.4, 11), (-X, X, 11, Y1)):
        c.bloco('piso_barro', x0, x1, y0, y1, -.02, 0)
    fundo = -1.4
    c.faces('azulejo', [(-10, 2.4, fundo), (10, 2.4, fundo), (10, 11, fundo), (-10, 11, fundo)], [(0, 1, 2, 3)])
    c.faces('azulejo', [(-1.66, -1.75, fundo), (1.66, -1.75, fundo), (1.66, 2.4, fundo), (-1.66, 2.4, fundo)], [(0, 1, 2, 3)])
    borda = [(-1.66, 2.4), (-10, 2.4), (-10, 11), (10, 11), (10, 2.4), (1.66, 2.4), (1.66, -1.75), (-1.66, -1.75)]
    for (ax, ay), (bx, by) in zip(borda, borda[1:] + borda[:1]):
        c.faces('azulejo', [(ax, ay, fundo), (bx, by, fundo), (bx, by, 0), (ax, ay, 0)], [(0, 1, 2, 3)])
        dx, dy = (.09, 0) if ax == bx else (0, .09)
        c.bloco('beira', min(ax, bx) - dx - .001, max(ax, bx) + dx + .001, min(ay, by) - dy, max(ay, by) + dy, -.05, .012)
    c.faces('agua', [(-10, 2.4, -.12), (10, 2.4, -.12), (10, 11, -.12), (-10, 11, -.12)], [(0, 1, 2, 3)])
    c.faces('agua', [(-1.66, -1.75, -.12), (1.66, -1.75, -.12), (1.66, 2.4, -.12), (-1.66, 2.4, -.12)], [(0, 1, 2, 3)])
    for i, y in enumerate((4.6, 6.8, 9)):
        for k in range(40):
            c.cilindro(('beira', 'azul_banco')[k % 2], (-10 + k * .5, y, -.1), (-9.55 + k * .5, y, -.1), .05, n=6)
    # Columns, big windows and the slanted glass roof with the blue truss.
    for x in range(-10, 11, 4):
        c.cilindro('lilas', (x, 13.4, 0), (x, 13.4, F), .38, n=16)
        c.cilindro('lilas_escuro', (x, 13.4, F - .3), (x, 13.4, F), .5, n=16)
    c.bloco('lilas', -X, X, 13.7, 14, F, F + 1)
    c.bloco('lilas', -X, X, 13.7, 14, 0, .5)
    c.faces('vidro', [(-X, 13.85, .5), (X, 13.85, .5), (X, 13.85, F), (-X, 13.85, F)], [(0, 1, 2, 3)])
    for x in np.arange(-X, X + .1, 2):
        c.bloco('aco', x - .04, x + .04, 13.8, 13.9, .5, F)
    c.bloco('aco', -X, X, 13.8, 13.9, 2.7, 2.78)
    for s in (-1, 1):
        c.bloco('lilas', s * X - .15, s * X + .15, Y0, Y1, 0, 1.1)
        c.bloco('lilas', s * X - .15, s * X + .15, Y0, Y1, F - .4, F + .2)
        c.faces('vidro', [(s * X, Y0, 1.1), (s * X, Y1, 1.1), (s * X, Y1, F), (s * X, Y0, F)], [(0, 1, 2, 3)])
        for y in np.arange(Y0, Y1 + .1, 2):
            c.bloco('aco', s * X - .06, s * X + .06, y - .04, y + .04, 1.1, F)
    alto = lambda y: F + .9 + 2.6 * math.sin((y - Y0) / (Y1 - Y0) * math.pi * .55 + .5)
    ys = np.linspace(Y0, Y1, 12)
    for a, b in zip(ys, ys[1:]):
        c.faces('vidro', [(-X, a, alto(a)), (X, a, alto(a)), (X, b, alto(b)), (-X, b, alto(b))], [(0, 1, 2, 3)])
        c.cilindro('aco', (-X, a, alto(a)), (X, a, alto(a)), .05, n=6)
        for x in range(-X, X, 4):
            c.cilindro('aco', (x, a, alto(a) - .05), (x + 4, b, alto(b) - .05), .025, n=5)
            c.cilindro('aco', (x + 4, a, alto(a) - .05), (x, b, alto(b) - .05), .025, n=5)
    for x in range(-X, X + 1, 4):
        c.tubo('aco', [(x, y, alto(y)) for y in ys], .07)
        c.tubo('aco', [(x, y, alto(y) - .5) for y in ys], .05)
        for y, y2 in zip(ys, ys[1:]):
            c.cilindro('aco', (x, y, alto(y)), (x, y2, alto(y2) - .5), .025, n=5)
    c.bloco('lilas', -X, X, Y0 - .3, Y0, 0, F + 1.6)
    for x in (-6, 0, 6):
        c.bloco('lilas_escuro', x - 1.1, x + 1.1, Y0, Y0 + .08, 0, 2.5)
        c.bloco('vidro', x - .95, x + .95, Y0 + .05, Y0 + .12, .1, 2.35)
        c.bloco('aco', x - .03, x + .03, Y0 + .1, Y0 + .16, 0, 2.5)
    for x, m in ((-9, 'azul_banco'), (-3, 'amarelo'), (3, 'menta'), (9, 'azul_banco')):
        c.bloco(m, x - .7, x + .7, Y0 + .02, Y0 + .06, 2.1, 4.6)
    g = np.random.default_rng(2)
    for i in range(46):  # the garden behind the glass
        lado = i % 3
        x, y = (g.uniform(-15, 15), g.uniform(16, 21)) if lado == 0 else ((1 if lado == 1 else -1) * g.uniform(14.5, 19), g.uniform(-8, 18))
        c.arvore('vaso', 'folha', (x, y, -.4), g.uniform(4, 7), i)
    for i in range(24):
        c.moita('folha', (-13 + i * 1.13, 14.9, 0), .8, i)
    c.girado('folha', [(12, -.4), (34, -.4)], n=32)
    for x in (-8, 8):  # lifeguard chairs and tables with parasols
        c.bloco('branco', x - .35, x + .35, 1.2, 1.25, 1.5, 2.3)
        for dx in (-.33, .33):
            c.cilindro('branco', (x + dx, 1.25, 0), (x + dx, 1.25, 2.3), .04, n=6)
    for x, y, m in ((-9.5, -5.6, 'amarelo'), (-4.8, -5.8, 'menta'), (5, -5.8, 'amarelo'), (9.4, -5.4, 'menta'), (-10.9, 6, 'menta'), (10.9, 8, 'amarelo')):
        c.cilindro('branco', (x, y, .7), (x, y, .74), .5, n=18)
        c.cilindro('branco', (x, y, 0), (x, y, 2.3), .03, n=6)
        c.girado(m, [(1.15, 2), (.6, 2.25), (.01, 2.4)][::-1], (x, y, 0), 10)
        for a in (0, 2.1, 4.2):
            c.cilindro('azul_banco', (x + .8 * math.cos(a), y + .8 * math.sin(a), 0), (x + .8 * math.cos(a), y + .8 * math.sin(a), .42), .18, n=10)
    # Lounge chairs, bench and plants by the windows and at the sides.
    for i, x in enumerate((-8.6, -6.6, -4.6, 4.4, 6.4, 8.4)):
        m = ('menta', 'amarelo')[i % 2]
        c.caixa(m, (x, 12, .36), (.62, 1.25, .06))
        c.caixa(m, (x, 12.85, .62), (.62, .8, .06), tomba=42)
        for dx in (-.28, .28):
            for y in (11.5, 12.5):
                c.cilindro('branco', (x + dx, y, 0), (x + dx, y, .34), .02, n=6)
    for x, y in ((-9.5, 1.9), (9.5, 1.9), (-3, 12.6), (2.6, 12.6), (-8, -4), (8, -4)):
        c.cilindro('vaso', (x, y, 0), (x, y, .5), .24, .32, n=14)
        for i in range(9):
            a = i * 2.4
            c.cilindro('folha', (x, y, .45), (x + .5 * math.cos(a), y + .5 * math.sin(a), 1.1 + .25 * (i % 3)), .05, .012, n=5)
            c.rocha('folha', (x + .42 * math.cos(a), y + .42 * math.sin(a), 1.15 + .2 * (i % 3)), (.2, .2, .1), i, 1)
    c.bloco('azul_banco', -7.6, -5.4, 1.55, 2, .38, .46)
    c.bloco('azul_banco', 5.4, 7.6, 1.55, 2, .38, .46)
    for x in (-7.4, -5.6, 5.6, 7.4):
        c.bloco('branco', x - .04, x + .04, 1.6, 1.95, 0, .38)
    for x, y, m in ((-5, 5.6, 'amarelo'), (4.5, 7.6, 'menta'), (1.5, 9.8, 'boia')):
        c.girado(m, [(.32 + .1 * math.cos(t), -.06 + .1 * math.sin(t)) for t in np.linspace(0, math.tau, 9)][::-1], (x, y, 0), 20)
    # The stadium: a green float with two rings and a cushioned rim.
    c.mat('boia_piso', img=disco('#49c851', '#8fe67e', manchas=.06), rug=.25)
    z = -.1
    c.estadio(dict(linhas=c.mat('est_linha', '#0f6b2c', rug=.5), piso='boia_piso', parede='boia_escura', borda='boia', saidas='boia_escura', base='boia_escura'), z=z)
    for zz, r in ((z + .05, 1.06), (z + .17, 1.05)):
        c.girado('boia', [(r + .11 * math.cos(t), zz + .085 * math.sin(t)) for t in np.linspace(0, -math.tau, 11)], n=60)
    c.mat('placar_pe', '#2f6fb0', rug=.6)
    c.placar((0, 12.45, 3.5), 5.2, 'placar_pe')
    c.bladers(x=2.08)  # the front foot stays on the deck


def parque_lago_cachoeira(c):
    c.cupula(K.ceu('#1f6fc4', '#5fb0ee', '#d3ecfb', '#ffffff', '#b5d2ea', cobre=.5, silhuetas=[('#8fb9cf', 5, 1.3), ('#6fa77a', 3, 1.1)], predios=(['#b4c8d8', '#a3bacd', '#c6d2da'], 4), seed=4))
    c.mat('grama', img=K.pintado('#3f8a35', '#57a444', '#74bb52', '#4c983c', seed=1, p=1.3, calma=.25), metros=3)
    c.mat('terra', img=K.pintado('#a97e4c', '#c09661', '#d2ac78', seed=2, p=1.3), metros=2.5)
    c.mat('agua', img=K.pintado('#1f6fb8', '#2f8ad0', '#56aee6', '#b9e2f7', seed=3, p=1.5, calma=.25), metros=5, rug=.15)
    c.mat('pedra', img=K.pintado('#7f8186', '#a3a4a6', '#c9c8c4', seed=4, p=1.2, n=256), metros=1)
    c.mat('concreto', img=K.juntas(K.pintado('#a4b0b5', '#b9c3c6', '#ccd4d5', seed=5), 2, 2, '#7d898e', .008, .7), metros=3)
    c.mat('folha', img=K.pintado('#2c6e2e', '#43903b', '#6bb34d', seed=6, p=1.1, n=256, calma=.25), metros=1.2)
    c.mat('tronco', img=K.tabuas('#6e4a2a', '#8b6238', '#a37a4a', k=8, seed=2, n=256), metros=1)
    c.mat('corte', '#e0c088')
    c.mat('espuma', '#f4fbff')

    def chao(x, y):
        h = 3.8 * float(K.suave(-y, 3.2, 11)) + 3.2 * float(K.suave(-x, 8, 17)) + 1.2 * float(K.suave(x, 14, 22))
        h -= 1.6 * float(K.suave(y, 3.6, 6.4))
        return h + (.12 * K.noise.noise((x * .5, y * .5, 0)) if abs(y) > 1 else 0) * float(K.suave(abs(y), 1, 2))
    c.terreno('grama', -30, 30, -26, 9, .75, lambda x, y: chao(x, y) - (.03 if -1.6 < y < 2.8 and x > -9 else 0))
    c.terreno('terra', -9, 24, -1.6 - .3, 3.1, .5, lambda x, y: chao(x, y) + (.012 if -1.4 + .25 * math.sin(x) < y < 2.7 + .3 * math.sin(x * 1.3) else -.07))
    c.faces('agua', [(-45, 4.4, -.75), (45, 4.4, -.75), (45, 60, -.75), (-45, 60, -.75)], [(0, 1, 2, 3)])
    g = np.random.default_rng(3)
    for i in range(90):
        x, y = g.uniform(-16, 16), g.uniform(3.7, 5.4)
        s = g.uniform(.12, .42)
        c.rocha('pedra', (x, y, chao(x, y) + s * .2), (s, s * .8, s * .6), i, 1, .5)
    for i in range(26):
        x, y = g.uniform(-15, 12), g.uniform(-9, -3.4)
        c.moita('folha', (x, y, chao(x, y)), g.uniform(.35, .8), i)
    for i, (x, y) in enumerate(((-12, -5), (-10.5, 3), (-14, 0), (-6, -9.5), (3, -10), (9, -8.5), (-15, -10), (13.5, -5))):
        c.arvore('tronco', 'folha', (x, y, chao(x, y) - .1), 4.4 + i % 3 * .7, i)
    for x in (-3.4, 3.8, 6.6):
        c.moita('folha', (x, 3.2, chao(x, 3.2)), .42, int(x * 3) + 20)
    for i in range(46):
        lado = i % 3
        x, y = (g.uniform(-27, -13), g.uniform(-16, 3)) if lado == 0 else (g.uniform(15, 27), g.uniform(-16, 3)) if lado == 1 else (g.uniform(-14, 27), g.uniform(-24, -10.5))
        if 6.5 < x < 14.5 and y > -13:
            continue
        c.arvore('tronco', 'folha', (x, y, chao(x, y) - .2), g.uniform(4.2, 7), i + 30)
    margem = lambda x, y: -1 + 2.6 * float(K.suave(y, 23, 27)) + 5 * float(K.suave(abs(x), 20, 40)) + .5 * K.noise.noise((x * .2, y * .2, 4))
    c.terreno('grama', -46, 46, 22, 46, 2, margem)
    for s in (-1, 1):  # the river turns behind the hills
        c.terreno('grama', *sorted((s * 24, s * 48)), 3, 30, 2, lambda x, y: -1.4 + 6.5 * float(K.suave(abs(x), 25, 36)) + .6 * K.noise.noise((x * .2, y * .2, 8)))
        for i in range(16):
            x, y = s * g.uniform(29, 42), g.uniform(5, 28)
            c.arvore('tronco', 'folha', (x, y, -1.8 + 6.5 * float(K.suave(abs(x), 25, 36))), g.uniform(4, 7), i + 80)
    for i in range(24):
        x = -34 + i * 2.9 + g.uniform(-.6, .6)
        if not 6.5 < x < 14.5:
            c.arvore('tronco', 'folha', (x, 27 + g.uniform(-1, 2), 1.2), g.uniform(3, 5), i + 120)
    c.mat('predio', img=K.janelas('#c3d0d8', '#7f9db4', '#f4f0d8', 6, 8, 2, .04), metros=8)
    c.mat('predio_2', img=K.janelas('#d8cdbb', '#86a0ae', '#f4f0d8', 5, 7, 3, .04), metros=8)
    for i in range(17):
        x, w, h = -42 + i * 5.2, g.uniform(3.4, 5), g.uniform(5, 15)
        if not 5 < x < 15:
            c.bloco(('predio', 'predio_2')[i % 2], x - w / 2, x + w / 2, 33 + i % 3 * 2, 37 + i % 3 * 2, 0, h)
    # Bridge with its pillar and the concrete slope.
    for y in (3.2, 16, 29):
        c.bloco('concreto', 9.4, 11.6, y - .7, y + .7, -2, 6.4)
        c.bloco('concreto', 8.4, 12.6, y - .8, y + .8, 5.8, 6.6)
    c.bloco('concreto', 8, 13, -22, 45, 6.6, 7.2)
    for x in (8.1, 12.9):
        c.bloco('concreto', x - .08, x + .08, -22, 45, 7.2, 7.9)
    c.faces('concreto', [(7.6, -3, 0), (14, -3, 0), (14, -11, 5.2), (7.6, -11, 5.2)], [(0, 1, 2, 3)])
    # The log going down the river and the small weir.
    c.cilindro('tronco', (-3.4, 8.2, -.62), (-.6, 9, -.62), .32, n=14, tampas=False)
    c.cilindro('corte', (-3.41, 8.2, -.62), (-3.4, 8.2, -.62), .32, n=14)
    c.cilindro('corte', (-.6, 9, -.62), (-.59, 9, -.62), .32, n=14)
    c.girado('espuma', [(.34, 0), (.6, .01)], (-3.4, 8.2, -.74), 14)
    c.bloco('concreto', -26, -13, 14, 15.4, -1.5, .7)
    c.mat('madeira', img=K.tabuas('#8a6236', '#a87c48', '#bd9159', k=5, seed=8), metros=.9)
    caixote(c, 'madeira', -.57, 0, 0, (1.08, 1.6, .3), 4)
    caixote(c, 'madeira', .57, .02, 0, (1.08, 1.5, .3), -3)
    estadio_cinza(c, .3)
    c.mat('placar_pe', '#4a5a66', rug=.6)
    c.placar((-3.4, 3.1, 1.95), 2.5, 'placar_pe', pes=chao(-3.4, 3.1) - .05)
    c.bladers(entrada=6.5)


def terraco_blade_sharks(c):
    c.cupula(K.ceu('#0f4fae', '#2f86d6', '#a9d6f2', '#f4fbff', '#9fc4e8', cobre=.47, silhuetas=[('#6f93b5', 4, 1.3), ('#5d8a72', 2.2, 1.1)], predios=(['#9fb2c4', '#b9c6d2', '#8ea3b8', '#c9ccd0'], 6), seed=7))
    c.mat('laje', img=K.juntas(K.pintado('#a9b8c6', '#bccad6', '#d3dde4', seed=1), 2, 2, '#7f909f', .007, .8), metros=4)
    c.mat('degrau', img=K.pintado('#6f86a6', '#8399b6', '#97abc4', seed=2, n=256), metros=2)
    c.mat('costela', '#25407e', rug=.6)  # the render gives no shadow to this name
    c.mat('mureta', img=K.pintado('#8d9aa6', '#a3b0ba', '#b4c0c8', seed=3, n=256), metros=2)
    c.mat('salmao', img=K.pintado('#c98f6c', '#dba583', '#e9ba98', seed=4), metros=3)
    c.mat('laje_casa', '#6d6a78')
    c.mat('porta', '#8e2b2b', rug=.6)
    c.mat('porta_dentro', '#1b1a26')
    c.mat('vidro_porta', '#3a2030', rug=.3)
    c.mat('verde', '#1f6a4e', rug=.6)
    c.mat('recorte_tela', img=K.alambrado('#2c7a5c'), metros=1)
    c.mat('tanque', img=K.ondulado('#d9c08a', '#a98d58', 18, 3, 256), metros=2)
    c.mat('madeira', img=K.tabuas('#7a5530', '#96703f', '#ab8450', k=5, seed=8), metros=.9)
    c.mat('predio', img=K.janelas('#aab4bf', '#5a7590', '#e6d9a8', 6, 8, 1), metros=9)
    X, Y = 8, 6.5
    c.bloco('laje', -X, X, -Y, Y, -.3, 0)
    c.bloco('predio', -X + .1, X - .1, -Y + .1, Y - .1, -18, -.3)
    for x0, x1, y0, y1 in ((-X, X, Y - .25, Y), (-X, X, -Y, -Y + .25), (-X, -X + .25, -Y, Y), (X - .25, X, -Y, Y)):
        c.bloco('mureta', x0, x1, y0, y1, 0, .32)
    cantos = [(-X + .12, -Y + .12), (X - .12, -Y + .12), (X - .12, Y - .12), (-X + .12, Y - .12)]
    for (ax, ay), (bx, by) in zip(cantos, cantos[1:] + cantos[:1]):
        L = math.hypot(bx - ax, by - ay)
        c.chapa('recorte_tela', [(ax, ay, .32), (bx, by, .32), (bx, by, 2.9), (ax, ay, 2.9)], (L, 2.58))
        for i in range(int(L / 2.2) + 1):
            t = i / int(L / 2.2)
            x, y = ax + (bx - ax) * t, ay + (by - ay) * t
            c.cilindro('verde', (x, y, .2), (x, y, 2.95), .04, n=8)
        for z in (.36, 1.62, 2.92):
            c.cilindro('verde', (ax, ay, z), (bx, by, z), .03, n=6)
    # Two steps along the fence, where the kids sit, and the crates.
    c.bloco('degrau', -3.4, X - .3, Y - 1.5, Y - .3, 0, .36)
    c.bloco('degrau', -3.4, X - .3, Y - .85, Y - .3, .36, .72)
    caixote(c, 'madeira', 6.4, 4, 0, (.85, .85, .7), 12)
    caixote(c, 'madeira', 5.4, 4.35, 0, (.6, .6, .5), -20)
    caixote(c, 'madeira', -6.6, -4.4, 0, (.8, .8, .65), 24)
    # Stair house with the open red doors and the water tank on top.
    hx, hy = -5.4, 4.4
    c.bloco('salmao', hx - 1.8, hx + 1.8, hy - 1, hy + 1.6, 0, 2.7)
    c.bloco('laje_casa', hx - 2.1, hx + 2.1, hy - 1.45, hy + 1.8, 2.7, 2.95)
    c.bloco('porta_dentro', hx - .85, hx + .85, hy - 1.02, hy - .98, 0, 2.15)
    for s in (-1, 1):
        c.bloco('porta', hx + s * .85 - .04, hx + s * .85 + .04, hy - 1.86, hy - 1.02, .02, 2.12)
        c.bloco('vidro_porta', hx + s * .85 - .05, hx + s * .85 + .05, hy - 1.65, hy - 1.25, 1.3, 1.85)
    for dx in (-1, 1):
        for dy in (-.7, 1.1):
            c.cilindro('laje_casa', (hx + dx, hy + dy, 2.95), (hx + dx, hy + dy, 4.1), .07, n=8)
    c.bloco('laje_casa', hx - 1.3, hx + 1.3, hy - 1, hy + 1.4, 4.1, 4.22)
    c.cilindro('tanque', (hx, hy + .2, 4.22), (hx, hy + .2, 5.8), 1.05, n=24)
    c.cilindro('laje_casa', (hx, hy + .2, 5.8), (hx, hy + .2, 6.05), 1.1, .2, n=24)
    g = np.random.default_rng(5)
    c.mat('predio_2', img=K.janelas('#c9b49c', '#5f7484', '#f0dfa8', 5, 7, 2), metros=8)
    c.mat('predio_3', img=K.janelas('#8fa0b4', '#46607c', '#f0dfa8', 7, 9, 3), metros=9)
    c.mat('metal', '#8b949c', rug=.6)
    c.mat('pano', '#f2f4f6')
    c.mat('pano_2', '#d98a7a')
    for i, (f, t) in enumerate((('#c8402f', '#fff2d0'), ('#1f5fa8', '#ffffff'), ('#e8c040', '#3a2a20'))):
        c.mat(f'placa_{i}', img=K.letreiro(f, t, i + 20), rug=.7)
    predios = ('predio', 'predio_2', 'predio_3')
    for i in range(15):  # near blocks, a little above the fence
        t = i / 15 * math.tau + .1
        d, w, alto = 19 + i % 3 * 1.6, 7.2, (4.2, 1.2, 6.4, 2.6, 5.2)[i % 5]
        x, y = d * math.cos(t), d * math.sin(t)
        c.caixa(predios[i % 3], (x, y, alto / 2 - 9), (6, w, alto + 18), math.degrees(t))
        c.caixa('laje_casa', (x, y, alto + .15), (6.3, w + .3, .35), math.degrees(t))
        if i % 2:
            c.cilindro('tanque', (x, y, alto + .3), (x, y, alto + 1.9), .9, n=14)
        elif i % 4 == 0:
            q = K.Matrix.Rotation(t, 3, 'Z')
            cantos = [K.Vector((x, y, alto + .4)) + q @ K.Vector((-2.8, u, v)) for u, v in ((2.6, 0), (-2.6, 0), (-2.6, 2.6), (2.6, 2.6))]
            c.chapa(f'placa_{i // 4 % 3}', cantos)
    for i in range(22):  # and the towers behind
        t = i / 22 * math.tau
        d = 33 + i % 4 * 2.4
        c.caixa(predios[(i + 1) % 3], (d * math.cos(t), d * math.sin(t), -2), (8.6, 8.6, 20 + 2 * (i * 7 % 9)), math.degrees(t) + 8)
    # Things of a real roof: air conditioners, ducts, antenna and the washing.
    for x, y in ((-7, -.9 - 1), (-7, 1.9), (7, -2.4), (2.6, -5.6), (3.8, -5.6), (5, -5.6)):
        c.bloco('metal', x - .45, x + .45, y - .35, y + .35, .08, .85)
        c.cilindro('laje_casa', (x, y, .85), (x, y, .9), .3, n=14)
    c.tubo('metal', [(-7.4, -5.8, .3), (1.8, -5.8, .3)], .12, 8)
    c.cilindro('metal', (7.2, 5.6, .7), (7.2, 5.6, 5.2), .035, n=6)
    for z in (4, 4.5, 5):
        c.cilindro('metal', (6.6, 5.6, z), (7.8, 5.6, z), .02, n=5)
    for x in (3, 7.8):
        c.cilindro('metal', (x, -4.6, 0), (x, -4.6, 2), .04, n=6)
    c.cilindro('metal', (3, -4.6, 1.95), (7.8, -4.6, 1.95), .012, n=4)
    for i in range(5):
        x = 3.4 + i * .9
        c.bloco(('pano', 'pano_2')[i % 2], x, x + .75, -4.61, -4.59, .8 + .15 * (i % 2), 1.95)
    caixote(c, 'madeira', -.57, 0, 0, (1.08, 1.6, .3), 4)
    caixote(c, 'madeira', .57, .02, 0, (1.08, 1.5, .3), -3)
    estadio_cinza(c, .3)
    c.mat('placar_pe', '#2c7a5c', rug=.6)
    c.placar((1.2, 6.05, 2.35), 3.2, 'placar_pe')
    c.bladers(entrada=6.8)


def bb_shop(c):
    c.mat('painel', img=K.juntas(K.pintado('#bcc6c8', '#ccd5d6', '#dbe2e2', '#c6cfd0', seed=1, n=1024), 2, 2, '#8a979b', .006, .8, True), metros=4.4, dupla=False)
    c.mat('chao', img=K.juntas(K.pintado('#c4cecd', '#d3dbda', '#e0e6e4', seed=2), 2, 2, '#98a5a6', .006, .7), metros=3.4, rug=.5)
    c.mat('teto', '#aebabd', dupla=False)
    c.mat('viga', img=K.pintado('#a3b0b4', '#b5c0c3', seed=3, n=256), metros=2)
    c.mat('cano', '#7fbfb4', rug=.45)
    c.mat('aco', '#6f8790', rug=.45, metal=.3)
    c.mat('escada', img=K.pintado('#8fa2ab', '#a3b4bb', seed=4, n=256), metros=2)
    c.mat('escuro', '#22303e')
    c.mat('luz', '#fffbe8', brilho=3)
    c.mat('madeira', img=K.tabuas('#a8824f', '#c09a63', '#d2b07b', k=5, seed=8), metros=1.2)
    c.mat('tela_pc', '#58d0e8', brilho=1.2)
    c.mat('laranja', '#e07a34')
    X, Y0, Y1, H = 7.5, -6, 5.5, 4.4
    c.bloco('chao', -X, X, Y0, Y1, -.2, 0)
    p = [(-X, Y0), (X, Y0), (X, Y1), (-X, Y1)]
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):  # seen only from the inside
        c.faces('painel', [(ax, ay, 0), (bx, by, 0), (bx, by, H), (ax, ay, H)], [(3, 2, 1, 0)])
    c.faces('teto', [(-X, Y0, H), (X, Y0, H), (X, Y1, H), (-X, Y1, H)], [(3, 2, 1, 0)])
    for x in (-3.7, 0, 3.7):
        c.bloco('viga', x - .22, x + .22, Y1 - .32, Y1, 0, H)
        c.bloco('viga', x - .18, x + .18, Y0 + .1, Y1, H - .35, H)
    c.bloco('viga', -X, X, Y1 - .1, Y1, 0, .22)
    for x in (-5.4, -1.85, 1.85, 5.4):
        for y in (-3, 1.5):
            c.bloco('luz', x - .8, x + .8, y - .12, y + .12, H - .08, H - .03)
    # Stairs that come down from the shop.
    for i in range(12):
        c.bloco('escada', -X, -X + 1.7, Y1 - .3 - .3 * (i + 1) - .1, Y1 - .3 - .3 * i, 0, H - .32 * (i + 1) - .1)
    for z in (.5, .95):
        c.cilindro('aco', (-X + 1.75, Y1 - .3, H - .4 + z), (-X + 1.75, Y1 - 3.9, .15 + z), .03, n=8)
    for i in range(0, 12, 3):
        y = Y1 - .45 - .3 * i
        c.cilindro('aco', (-X + 1.75, y, H - .32 * (i + 1) - .1), (-X + 1.75, y, H - .32 * (i + 1) + .95), .025, n=8)
    c.bloco('escuro', -X + .1, -X + 1.6, Y1 - .06, Y1 - .02, H - 1.9, H - .1)
    # Pipes, with the big curve that shows up behind the arena.
    for z in (3.5, 3.75):
        c.tubo('cano', [(-X + 1.9, Y1 - .45, z), (4.6, Y1 - .45, z)] + [(4.6 + 1.6 * math.sin(t), Y1 - .45, z - 1.6 + 1.6 * math.cos(t)) for t in np.linspace(.2, math.pi / 2, 8)] + [(6.2, Y1 - .45, 0)], .09, 10)
    for x in (X - .4, X - .75):
        c.cilindro('cano', (x, -3.6, 0), (x, -3.6, H), .1, n=12)
    # Workbench with the computer and the shelves with parts.
    c.bloco('madeira', 1.2, 3.3, Y1 - 1.15, Y1 - .4, .78, .86)
    for x in (1.3, 3.2):
        for y in (Y1 - 1.1, Y1 - .5):
            c.bloco('aco', x - .03, x + .03, y - .03, y + .03, 0, .78)
    c.bloco('escuro', 1.9, 2.5, Y1 - .75, Y1 - .7, .92, 1.36)
    c.bloco('tela_pc', 1.95, 2.45, Y1 - .76, Y1 - .755, .97, 1.31)
    c.bloco('escuro', 1.95, 2.45, Y1 - 1.05, Y1 - .85, .86, .89)
    for z in (.5, 1.1, 1.7):
        c.bloco('aco', -3.4, -.5, Y1 - .7, Y1 - .35, z, z + .04)
        for i in range(7):
            c.caixa(('laranja', 'cano', 'madeira', 'escuro')[(i + int(z * 5)) % 4], (-3.15 + i * .4, Y1 - .52, z + .15), (.28, .24, .2))
    for x in (-3.4, -.5):
        c.bloco('aco', x - .02, x + .02, Y1 - .7, Y1 - .35, 0, 2)
    c.mat('rosa', '#c0608e', rug=.5)
    for i, (f, t) in enumerate((('#d8502c', '#fff2c8'), ('#2a62b8', '#f4f8ff'), ('#2f8a58', '#fff2c8'))):
        c.mat(f'placa_{i}', img=K.letreiro(f, t, i + 40), rug=.7)
    for i, x in enumerate((-5, -2.2)):
        c.chapa(f'placa_{i}', [(x - .6, Y1 - .02, 2.35), (x + .6, Y1 - .02, 2.35), (x + .6, Y1 - .02, 3.1), (x - .6, Y1 - .02, 3.1)])
    for y in (-4.4, -1.9, 1.9, 4):  # shelves full of boxes at the right, lockers at the left
        for z in (.35, 1, 1.65, 2.3):
            c.bloco('aco', X - .6, X - .05, y - .95, y + .95, z, z + .04)
            for i in range(5):
                c.caixa(('laranja', 'cano', 'madeira', 'escuro', 'rosa')[(i * 3 + int(z * 7 + y)) % 5], (X - .32, y - .74 + i * .37, z + .17), (.34, .28, .24 + .06 * (i % 3)))
        for dy in (-.95, .95):
            c.bloco('aco', X - .6, X - .55, y + dy - .025, y + dy + .025, 0, 2.6)
    for i in range(5):
        c.bloco('aco', -X + .02, -X + .5, -5.2 + i * .72, -5.2 + i * .72 + .68, 0, 2.05)
        c.bloco('escuro', -X + .5, -X + .52, -5.05 + i * .72, -4.7 + i * .72, 1.6, 1.8)
    for i, x in enumerate((-4.6, 0, 4.6)):  # wall behind the camera
        c.bloco('viga', x - .22, x + .22, Y0, Y0 + .32, 0, H)
        c.chapa(f'placa_{i}', [(x + 1.7, Y0 + .02, 1.5), (x + .7, Y0 + .02, 1.5), (x + .7, Y0 + .02, 2.6), (x + 1.7, Y0 + .02, 2.6)])
    c.bloco('madeira', -3, 3, Y0 + .4, Y0 + .85, .4, .47)
    for x in (-2.8, 2.8):
        c.bloco('aco', x - .04, x + .04, Y0 + .45, Y0 + .8, 0, .4)
    for x, y, a in ((5.9, 4.6, 10), (5.2, 4.8, -8), (-4.4, -5.1, 15)):
        c.caixa('madeira', (x, y, .28), (.6, .5, .56), a)
    # White stadium with the slanted body and the pink rim in stretches.
    c.mat('est_piso', img=disco('#e9edf0', '#cfd6dc', manchas=.04), rug=.35)
    c.mat('est_branco', '#e6eaec', rug=.4)
    c.mat('est_cinza', '#b6bfc4', rug=.5)
    c.mat('est_rosa', '#c0608e', rug=.4)
    z = .28
    c.estadio(dict(linhas=c.mat('est_linha', '#c0608e', rug=.5), piso='est_piso', parede='est_branco', borda='est_branco', base='est_cinza'), medidas=dict(parede=.13), aberta=False, lados=12, z=z)
    topo = z + .03 + base.FUNDO
    for a0, a1 in ((18, 74), (106, 162), (198, 254), (286, 342)):
        c.girado('est_rosa', [(.846, topo + .05), (.842, topo + .19), (.9, topo + .19), (.93, topo + .1), (.93, topo + .02)], n=20, a0=a0, a1=a1)
        for a in (a0, a1):
            q = math.radians(a)
            c.faces('est_rosa', [(r * math.cos(q), r * math.sin(q), h) for r, h in ((.846, topo + .05), (.842, topo + .19), (.9, topo + .19), (.93, topo + .1), (.93, topo + .02))], [(0, 1, 2, 3, 4)])
    c.girado('est_cinza', [(.95, z + .01), (1.12, .1), (1.14, 0)], n=48, lados=12)
    c.mat('placar_pe', '#5c6b74', rug=.6)
    c.placar((1.85, 5.08, 2.62), 2.6, 'placar_pe')
    c.bladers(entrada=6.2)


def becos_hong_kong(c):
    c.cupula(K.ceu('#3a2438', '#b8432c', '#f59a3c', '#ffb861', '#a83a30', cobre=.5, predios=(['#3d2b36', '#4b3238', '#2d2230'], 26), seed=9))
    c.mat('calcada', img=K.pedras(['#83706f', '#978280', '#a89290'], '#4e4044', 34, 2), metros=3.2)
    c.mat('chapa', img=K.juntas(K.pintado('#5d4640', '#7d5f54', '#957468', '#6b5149', seed=3, n=1024, p=1.4), 2, 2, '#2a1a18', .007, .9, True), metros=4, dupla=False)
    c.mat('porta_rolo', img=K.ondulado('#7c7480', '#484250', 20, 4), metros=2.2)
    c.mat('tijolo', img=K.juntas(K.pintado('#4d3a3c', '#604849', '#6f5553', seed=5), 6, 14, '#2f2326', .004, .8), metros=2.4, dupla=False)
    c.mat('predio', img=K.janelas('#4c3a40', '#20202c', '#f2b45a', 5, 7, 4, .16), metros=8)
    c.mat('metal', '#77747e', rug=.6)
    c.mat('escuro', '#221a22')
    c.mat('fio', '#120d12')
    c.mat('madeira', img=K.tabuas('#8a6a2e', '#b08a3c', '#caa550', k=5, seed=6), metros=.9)
    c.mat('caixa_v', img=K.tabuas('#4c3a2c', '#64503c', '#75604a', k=5, seed=7), metros=.9)
    c.mat('lampada', '#ffd890', brilho=4)
    c.mat('janela', '#f6b45c', brilho=1.3)
    c.mat('lanterna', '#d8402c', brilho=.7)
    c.mat('pano', '#cfc4c0')
    c.mat('pano_2', '#7f95ae')
    for i, (f, t) in enumerate((('#b52a22', '#f7e08a'), ('#f0e6d0', '#b52a22'), ('#1f5a44', '#f2e6b0'), ('#274a86', '#f4f0e0'))):
        c.mat(f'placa_{i}', img=K.letreiro(f, t, i + 3), rug=.7)
    X0, X1, Y0, Y1, H = -9, 9, -4.6, 3.1, 7.4
    c.bloco('calcada', X0 - 8, X1 + 14, Y0, Y1, -.2, 0)
    # Back wall in metal plates, front wall seen only from the inside.
    c.faces('chapa', [(X0 - 8, Y1, 0), (X1, Y1, 0), (X1, Y1, H), (X0 - 8, Y1, H)], [(0, 1, 2, 3)])
    c.faces('tijolo', [(X0 - 8, Y0, 0), (X1, Y0, 0), (X1, Y0, H), (X0 - 8, Y0, H)], [(3, 2, 1, 0)])
    c.faces('tijolo', [(X0 - 8, Y0, 0), (X0 - 8, Y1, 0), (X0 - 8, Y1, H), (X0 - 8, Y0, H)], [(0, 1, 2, 3)])
    for x0, x1 in ((-6.6, -3.6), (1.6, 4.8)):
        c.bloco('porta_rolo', x0, x1, Y1 - .12, Y1, 0, 2.7)
        c.bloco('metal', x0 - .1, x1 + .1, Y1 - .3, Y1, 2.7, 3.05)
    for x in (-2.6, 5.6):
        c.bloco('escuro', x - .5, x + .5, Y1 - .06, Y1, 0, 2.1)
        c.bloco('metal', x - .6, x + .6, Y1 - .1, Y1, 2.1, 2.22)
    for x, z in ((-7.6, 4.2), (-1, 3.7), (.7, 4.6), (6.6, 3.9), (-4.2, 5.2)):
        c.bloco('metal', x - .45, x + .45, Y1 - .45, Y1, z, z + .62)
        c.cilindro('escuro', (x - .1, Y1 - .47, z + .31), (x - .1, Y1 - .44, z + .31), .22, n=14)
    for x in (-3.1, .35, 7.4):
        c.cilindro('metal', (x, Y1 - .12, 0), (x, Y1 - .12, H), .07, n=8)
    for i, (x, z) in enumerate(((-6, 3.5), (-1.2, 2.55), (3.4, 3.5), (7, 3))):  # signs that stick out
        c.bloco('metal', x - .03, x + .03, Y1 - 1.05, Y1, z + 1.02, z + 1.06)
        for s in (0, 1):
            y = [(x, Y1 - .15, z), (x, Y1 - 1, z), (x, Y1 - 1, z + 1), (x, Y1 - .15, z + 1)]
            c.chapa(f'placa_{i}', y if s else [y[1], y[0], y[3], y[2]])
    for i, x in enumerate((-.3, .15, 5.05)):
        c.chapa(f'placa_{(i + 1) % 4}', [(x - .2, Y1 - .02, 1.2), (x + .2, Y1 - .02, 1.2), (x + .2, Y1 - .02, 1.75), (x - .2, Y1 - .02, 1.75)])
    # What is left on the floor by the walls.
    for x, y, r in ((-4.9, 2.55, .3), (-4.2, 2.65, .26), (5.9, 2.5, .3)):
        c.cilindro('metal', (x, y, 0), (x, y, .78), r * .85, r, n=16)
        c.cilindro('metal', (x, y, .78), (x, y, .86), r * 1.08, r * .5, n=16)
    caixote(c, 'caixa_v', 2.3, 2.5, 0, (.8, .7, .6), 8)
    caixote(c, 'caixa_v', 3.1, 2.55, 0, (.7, .7, .5), -10)
    caixote(c, 'caixa_v', 2.55, 2.5, .6, (.6, .6, .45), 20)
    caixote(c, 'caixa_v', -7.4, 2.4, 0, (.9, .8, .8), 5)
    c.bloco('metal', .5, 1.3, 2.4, 3, 0, .95)
    for i in range(8):  # wires between the walls
        x, z = -7 + i * 2 + (i % 3) * .4, 4.4 + (i * 7 % 5) * .42
        c.tubo('fio', [(x + 1.2 * t, Y0 + (Y1 - Y0) * t, z - 1.6 * t * (1 - t)) for t in np.linspace(0, 1, 8)], .014, 4)
    for x in (-3, 4.4):
        c.cilindro('fio', (x, 0.6, 4.2), (x, .6, 7), .012, n=4)
        c.cilindro('metal', (x, .6, 3.95), (x, .6, 4.2), .3, .05, n=14, tampas=False)
        c.rocha('lampada', (x, .6, 3.98), (.09, .09, .09), 1, 1, 0)
    for x0, x1 in ((-5.6, -2.4), (3, 6.2)):  # the other side of the alley
        c.bloco('porta_rolo', x0, x1, Y0, Y0 + .12, 0, 2.7)
        c.bloco('metal', x0 - .1, x1 + .1, Y0, Y0 + .3, 2.7, 3.05)
    for x in (-.6, 7.6):
        c.bloco('escuro', x - .5, x + .5, Y0, Y0 + .06, 0, 2.1)
    for x, z in ((-7, 4), (-1.6, 4.4), (1.6, 3.6), (6.8, 4.5)):
        c.bloco('metal', x - .45, x + .45, Y0, Y0 + .45, z, z + .62)
    for lado, y, dy in ((0, Y1, -1), (1, Y0, 1)):  # balconies, lit windows and awnings
        for x in ((-5.2, 3.2) if lado == 0 else (-4, 4.6)):
            c.bloco('metal', x - 1.3, x + 1.3, min(y, y + dy * .9), max(y, y + dy * .9), 5, 5.1)
            for i in range(9):
                c.cilindro('metal', (x - 1.3 + i * .325, y + dy * .88, 5.1), (x - 1.3 + i * .325, y + dy * .88, 5.9), .018, n=4)
            c.cilindro('metal', (x - 1.3, y + dy * .88, 5.9), (x + 1.3, y + dy * .88, 5.9), .03, n=5)
            c.bloco('janela', x - .8, x + .8, min(y, y + dy * .05), max(y, y + dy * .05), 5.3, 6.7)
        for i, x in enumerate((-8, -1.9, .9, 7.9)):
            c.bloco('janela' if (i + lado) % 2 else 'escuro', x - .5, x + .5, min(y, y + dy * .05), max(y, y + dy * .05), 5.4, 6.5)
    for i in range(6):  # paper lanterns across the alley
        t = (i + .5) / 6
        z = 4.05 - 1.1 * t * (1 - t) * 2
        x, y = -3.2 + i * .1, Y0 + (Y1 - Y0) * t
        c.girado('lanterna', [(.05, z - .4), (.17, z - .3), (.2, z - .18), (.17, z - .06), (.05, z)][::-1], (x, y, 0), 10)
    c.tubo('fio', [(-3.2, Y0 + (Y1 - Y0) * t, 4.07 - 2.2 * t * (1 - t)) for t in np.linspace(0, 1, 8)], .014, 4)
    for i in range(6):
        x = 5.3 + (i % 2) * .05
        c.bloco(('pano', 'pano_2')[i % 2], x, x + .02, Y0 + 1 + i * 1.02, Y0 + 1.7 + i * 1.02, 4.7, 5.8)
    c.cilindro('fio', (5.33, Y0, 5.82), (5.33, Y1, 5.82), .012, n=4)
    for x, y, m in ((-8.2, -4, 'caixa_v'), (-7.2, -4.1, 'caixa_v'), (1, -4.1, 'caixa_v'), (8.3, -3.9, 'caixa_v')):
        caixote(c, m, x, y, 0, (.8, .7, .7), x * 7)
    for x, y in ((-1.7, -4.2), (2.2, -4.2), (8.2, 2.6)):
        c.cilindro('metal', (x, y, 0), (x, y, .8), .26, .3, n=14)
    c.bloco('predio', 24, 31, -9, 9, 0, 9)  # closes the street, under the sunset
    c.bloco('porta_rolo', X0 - 7.98, X0 - 7.9, -1.6, 1.6, 0, 2.8)
    # The open end, with the buildings against the orange sky.
    for x, y, w, h in ((13, 6.5, 7, 14), (14, -6.3, 7, 11), (22, 7, 7, 20), (23, -7, 8, 17), (33, 3.5, 9, 23), (-2, 7.4, 8, 12), (6, 7.6, 7, 15), (-11, 7.4, 8, 14)):
        c.bloco('predio', x - w / 2, x + w / 2, y - 3.4, y + 3.4, 0, h)
    for x in (13, 16, 19):
        c.bloco('predio', x, x + .7, Y1 - .4, Y1 + .2, 4 + x % 3, 5 + x % 3)
    # The stadium is a wok with two handles, over a yellow pallet.
    c.mat('ferro', '#3c444b', rug=.42, metal=.55)
    c.mat('ferro_claro', '#5d676e', rug=.4, metal=.5)
    c.mat('ferro_piso', img=disco('#2d343a', '#5f6a70', manchas=.12, aneis=[(r / 14, .006, '#3a4248') for r in range(2, 14)]), rug=.4, metal=.45)
    z = .24
    for y in (-.55, 0, .55):
        c.bloco('madeira', -.75, .75, y - .06, y + .06, 0, .12)
    for x in (-.62, -.31, 0, .31, .62):
        c.bloco('madeira', x - .12, x + .12, -.72, .72, .12, .17)
    c.girado('madeira', [(.36, .17), (.36, z + .02)][::-1], n=20)
    c.estadio(dict(linhas=c.mat('est_linha', '#e0a83c', rug=.5), piso='ferro_piso', parede='ferro_claro', borda='ferro', saidas='ferro', base='ferro'), casco='panela', z=z)
    for s in (-1, 1):
        h = z + BEIRA - .05
        c.tubo('ferro_claro', [(s * (.99 + .16 * math.sin(t)), -.2 * math.cos(t), h + .05 * math.sin(t)) for t in np.linspace(0, math.pi, 9)], .024, 8)
    c.mat('placar_pe', '#8a3a24', rug=.6)
    c.placar((1, 2.62, 3.35), 2.3, 'placar_pe')
    for x in (.2, 1.8):
        c.bloco('metal', x - .03, x + .03, 2.66, 3.1, 3.3, 3.36)
    c.bladers(entrada=7)


def ginasio(c, piso, parede, degrau, gente, r0, fileiras, teto, vazio=(), lados=8, z0=1.1, dupla_teto=False):
    fora = r0 + fileiras * .8
    c.girado(piso, [(.001, 0), (r0 + .3, 0)], n=lados * 6, lados=lados)
    c.arquibancada(degrau, gente, r0, fileiras, z0, lados, vazio=vazio, n=lados * 9)
    alto = z0 + fileiras * .42
    c.girado(parede, [(fora, alto - .42), (fora, alto + 3.2)], n=lados * 6, lados=lados)
    c.girado(teto, [(fora, alto + 3.2), (fora * .82, alto + 5), (fora * .45, alto + 6.3), (.01, alto + 6.7)], n=lados * 6, lados=lados)
    return fora, alto


def torres_da_china(c):
    camisas = ['#c0504a', '#4a70b0', '#e0b050', '#5a9a68', '#a05a9a', '#e8e0d0', '#50809a']
    gente = [c.mat(f'recorte_gente{i}', img=K.plateia(camisas, i)) for i in range(3)]
    c.mat('piso', img=K.juntas(K.pintado('#b9aed0', '#cbc1de', '#dcd5ea', seed=1), 2, 2, '#9a8fb8', .006, .6), metros=5, rug=.4)
    c.mat('degrau', '#6a5f86')
    c.mat('parede', img=K.pintado('#3d3454', '#4d4368', seed=2, n=256), metros=4, dupla=False)
    c.mat('teto', img=K.pintado('#1d1a2b', '#29253a', seed=3, n=256), metros=5, dupla=False)
    c.mat('estrela', '#fff8e0', brilho=5)
    c.mat('palco', img=K.pintado('#c46a5c', '#d47d6c', '#e0917f', seed=4), metros=4, rug=.5)
    c.mat('palco_lado', '#8e3f3a')
    c.mat('palco_verde', img=K.pintado('#8fbf6a', '#a6cf7e', seed=5, n=256), metros=3)
    c.mat('areia', img=K.pintado('#b59a62', '#cdb47c', '#dfca98', seed=6, p=1.3, calma=.25), metros=2)
    c.mat('rocha', img=K.pintado('#4d4a34', '#6d6846', '#8d8660', '#5c5a3c', '#a29a72', seed=7, p=1.25, n=1024, calma=.25), metros=2.2)
    c.mat('musgo', img=K.pintado('#3f6a3a', '#558547', seed=8, n=256), metros=1)
    c.mat('agua', img=K.pintado('#3a9aa0', '#5fbcbc', '#a9e2dc', seed=9, p=1.4, n=256, calma=.25), metros=2, rug=.12)
    c.mat('queda', img=K.pintado('#a9dfe2', '#e4f7f6', seed=10, n=256)[:, ::4].repeat(4, 1), metros=1)
    c.mat('telha', img=K.ondulado('#2f7a78', '#1c4f54', 14, 2, 256), metros=1)
    c.mat('vermelho', '#a8342c')
    c.mat('ouro', '#d9a83e', rug=.4, metal=.3)
    fora, alto = ginasio(c, 'piso', 'parede', 'degrau', gente, 9.4, 9, 'teto')
    for k in range(8):
        for t in np.linspace(.1, .92, 9):
            a = k * math.tau / 8 + .39
            r = fora * (1 - t)
            c.rocha('estrela', (r * math.cos(a), r * math.sin(a), alto + 3 + 3.3 * math.sin(t * math.pi / 2)), (.1, .1, .1), 1, 1, 0)
    c.bloco('ouro', -5.4, .2, fora - 1.3, fora - 1.1, alto + .7, alto + 3.5)
    c.placar((-2.6, fora - 1.3, alto + 2.1), 5.3)
    # Octagonal stage with steps at the entrance of each blader.
    P, h = 4.4, .45
    c.girado('palco_lado', [(P, h), (P + .05, h - .06), (P + .05, 0)], n=48, lados=8)
    c.girado('palco', [(.001, h), (P, h)], n=48, lados=8)
    c.girado('palco_verde', [(.001, h + .004), (2.75, h + .004)], n=48, lados=8)
    pe = c.escada('palco_lado', P, h)
    # Jagged Rocks: karst towers around the sand bowl, open at the two sides.
    g = np.random.default_rng(4)
    for i, (x, y, r, a) in enumerate(((-1.5, 1.75, .42, 2.6), (-.75, 2.2, .5, 3.7), (.2, 2.45, .46, 2.9), (1.0, 2.05, .5, 4.1), (1.75, 1.6, .38, 2.3), (-2.2, 1.5, .34, 1.7), (2.35, 1.9, .4, 2.8), (-2.2, 2.6, .48, 3.2), (2.0, 2.8, .45, 3.4), (-1.35, 3.05, .42, 2.5), (1.3, 3.1, .45, 2.6), (-2.5, -2.3, .3, .55), (2.6, -2.2, .32, .7))):
        c.pico('rocha', (x, y, h - .05), r, a, i + 1)
        for k in range(3):
            q = k * 2.1 + i
            c.moita('musgo', (x + r * 1.05 * math.cos(q), y + r * 1.05 * math.sin(q), h - .04), .13, i * 3 + k)
    c.girado('agua', [(.001, h + .02), (.85, h + .02)], (-.1, 1.62, 0), 24)
    c.faces('queda', [(-.35, 1.9, h + .02), (.05, 1.98, h + .02), (.02, 2.1, h + 2.1), (-.28, 2.05, h + 2.1)], [(0, 1, 2, 3)])
    # Temple roofs, as the floors of the tower.
    for x, y, z, w in ((-3.1, 3.0, h, 1), (3.15, 3.0, h, 1)):
        for k in (0, 1):
            zz, ww = z + k * 1.15, w * (1 - .25 * k)
            c.girado('ouro', [(ww * .55, zz), (ww * .55, zz + .75)][::-1], (x, y, 0), 6, lados=6)
            for i in range(6):
                q = math.radians(60 * i)
                c.cilindro('vermelho', (x + ww * .62 * math.cos(q), y + ww * .62 * math.sin(q), zz), (x + ww * .62 * math.cos(q), y + ww * .62 * math.sin(q), zz + .8), .045, n=8)
            c.girado('telha', [(ww * 1.05, zz + .84), (ww * .98, zz + .78), (ww * .6, zz + .92), (ww * .18, zz + 1.25), (.01, zz + 1.3)][::-1], (x, y, 0), 6, lados=6)
        c.cilindro('ouro', (x, y, z + 2.4), (x, y, z + 2.8), .05, .01, n=8)
    c.mat('est_piso', img=disco('#c7ad74', '#e0cd9c', manchas=.16, seed=8), rug=.95)
    c.estadio(dict(linhas=c.mat('est_linha', '#a8342c', rug=.5), piso='est_piso', parede='rocha', borda='areia', saidas='rocha', base='rocha'), z=h + .12)
    c.girado('rocha', [(1.0, h + .22), (1.12, h + .1), (1.2, h)], n=40)
    c.bladers(pontos=[(6.6, 0), (pe, 0), (P, h), (1.9, h)])


def pedra_polar(cores, junta, aneis, bloco, larg, n=1024, seed=0):
    """Floor of dressed stone seen from above, in rings (episode 35, 13:05). `aneis`: how many rings to the edge; `bloco`: length of
    one block and `larg` width of the joint, in radii."""
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x) / math.tau + .5
    r2 = r * aneis + (K.ruido(n, 1.5, seed + 1) - .5) * .05
    i = np.floor(r2)
    quantos = np.maximum(4, np.round(math.tau * (i + .5) / aneis / bloco))
    u = a * quantos + (i * .37) % 1
    k = np.floor(u) % quantos
    tom = np.abs(np.sin(i * 12.9898 + k * 78.233 + seed) * 43758.5453) % 1
    img = K.paleta(np.clip(.62 * tom + .38 * K.ruido(n, 1.35, seed), 0, 1), cores, .35)
    dr = np.minimum(r2 - i, 1 - (r2 - i)) / aneis
    du = np.minimum(u % 1, 1 - u % 1) / quantos * math.tau * r
    f = (1 - K.suave(np.minimum(dr, du), larg * .35, larg))[..., None] * .75
    return np.clip(img * (1 - f) + K.rgb(junta) * f, 0, 1)


def tijolos(cores, junta, nx, ny, seed=0, n=512, larg=.05):
    """Wall of blocks in running bond, with worn faces."""
    y, x = np.mgrid[0:n, 0:n] / n
    i = np.floor(y * ny)
    u = x * nx + (i % 2) * .5
    k = np.floor(u) % nx
    tom = np.abs(np.sin(i * 12.9898 + k * 78.233 + seed) * 43758.5453) % 1
    img = K.paleta(np.clip(.4 * tom + .6 * K.ruido(n, 1.3, seed), 0, 1), cores, .35)
    d = np.minimum(np.minimum(u % 1, 1 - u % 1) * ny / nx, np.minimum(y * ny % 1, 1 - y * ny % 1))
    f = (1 - K.suave(d + (K.ruido(n, 1.2, seed + 2) - .5) * larg, larg * .3, larg))[..., None] * .7
    return np.clip(img * (1 - f) + K.rgb(junta) * f, 0, 1)


def coliseu_de_enrique(c):
    """Enrique's private stadium, a copy of the Colosseum (season 1, episode 35, 12:16 to 18:24): empty stands of warm stone,
    a tall wall, one storey of arches on top, stairs that cut the stands and dark tunnels."""
    c.cupula(K.ceu('#2f7fd0', '#62abe4', '#cfe6f2', '#ffffff', '#bcd4e6', cobre=.5, seed=21))
    quente = ['#8f4f2c', '#b06c3e', '#c98650', '#dda268']
    # Dirt where the stone meets: at the foot of the wall and of the podium.
    y, x = np.mgrid[0:2048, 0:2048] / 2048 * 2 - 1
    q = np.hypot(x, y) * 8.5 + (K.ruido(2048, 1.4, 31) - .5) * .5
    suja = np.clip(K.suave(q, 7.3, 8.5) * .55 + (1 - K.suave(q, 3.5, 4.3)) * .4, 0, 1)[..., None]
    chao = pedra_polar(['#9a683e', '#b28352', '#c69c68', '#d6b282'], '#5c3a22', 8, .2, .004, 2048, 3)
    c.mat('areia', img=chao * (1 - suja) + chao * K.rgb('#6a4630') * suja, rug=.95)
    c.mat('parede', img=tijolos(quente, '#7a4526', 8, 8, 4, 1024), rug=.95)
    c.mat('muro', img=tijolos(quente, '#7a4526', 8, 8, 4, 1024), rug=.95)  # the render gives no shadow to the name `parede`
    c.mat('degrau', img=K.pintado('#b87c48', '#d09a60', '#e6ba80', seed=5, p=1.4), metros=2.4, rug=.95)
    c.mat('espelho', img=K.pintado('#7a4526', '#96592f', '#ad6d3e', seed=12, n=256), metros=1.6, rug=.95)
    c.mat('degrau_claro', img=K.pintado('#d8a868', '#ecc88e', seed=6, n=256), metros=2, rug=.95)
    c.mat('cornija', img=K.pintado('#c89058', '#e0b478', '#eecb96', seed=7, n=256), metros=1.5, rug=.9)
    c.mat('mancha', '#5a3a24', rug=1)
    c.mat('tunel', '#1c120c', rug=1)
    c.mat('tunel_borda', img=K.pintado('#9a5e34', '#b87a48', seed=8, n=256), metros=1, rug=.95)
    c.mat('placa', '#6a3f22', rug=.8)

    c.mat('parede_pe', img=tijolos(['#5c3420', '#744428', '#8c5433', '#a0663e'], '#3c2214', 2, 8, 4, 512), rug=1)

    def volta(mat, r, z0, z1, r1=None, tijolo=3.2, n=96):
        """Wall around the place looking at the centre, with the image going around it."""
        r1 = r if r1 is None else r1
        rep = round(math.tau * r / tijolo)
        pts, fs, uv = [], [], []
        for i in range(n + 1):
            a = i / n * math.tau
            for q, z, v in ((r, z0, 0), (r1, z1, (z1 - z0) / tijolo)):
                pts.append((q * math.cos(a), q * math.sin(a), z))
                uv.append((-i / n * rep, v))
        c.faces(mat, pts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], uv)

    def arco(mat, r, graus, larg, z, alto, folga=.02, n=10):
        """Arched opening painted on the wall of radius r."""
        a0 = math.radians(graus)
        q = r - folga
        perfil = [(-larg / 2, z)] + [(-larg / 2 * math.cos(t), z + alto - larg / 2 + larg / 2 * math.sin(t)) for t in np.linspace(0, math.pi, n)] + [(larg / 2, z)]
        c.faces(mat, [(q * math.cos(a0 + d / r), q * math.sin(a0 + d / r), h) for d, h in perfil], [tuple(range(len(perfil)))])

    RP, H, FILAS, FUNDO, SOBE = 8.4, 2.6, 7, .95, .5
    # Floor in rings of blocks: one image over the whole circle.
    n = 96
    def laje(mat, r, z, vezes=1):
        """Round slab with the rings of blocks over it."""
        borda = [(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z) for i in range(n)]
        c.faces(mat, [(0, 0, z)] + borda, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], [(.5, .5)] + [(.5 + x / (2 * r) * vezes, .5 + y / (2 * r) * vezes) for x, y, _ in borda])

    laje('areia', RP + .1, 0)
    volta('parede_pe', RP, 0, .55, tijolo=2.2)
    c.girado('espelho', [(RP - .06, 0), (RP - .06, .16), (RP, .16)][::1], n=96)
    volta('parede', RP, .55, H)
    c.girado('cornija', [(RP - .12, H - .22), (RP - .12, H + .06), (RP + .3, H + .06)], n=96)
    for g, l, h in ((0, 1.9, 2.3), (180, 1.9, 2.3), (62, 1.4, 1.9), (118, 1.4, 1.9), (242, 1.4, 1.9), (298, 1.4, 1.9)):
        arco('tunel_borda', RP, g, l + .5, 0, h + .25, .12)
        arco('tunel', RP, g, l, 0, h, .16)
    # Stands of bare stone, cut by stairs.
    for i in range(FILAS):
        r, z = RP + .3 + i * FUNDO, H + .06 + i * SOBE
        if i:
            c.girado('espelho', [(r, z - SOBE), (r, z - .13)], n=96)
            c.girado('degrau', [(r, z - .13), (r - .05, z - .13), (r - .05, z), (r, z)], n=96)  # lip: from below the steps read as steps
        c.girado('degrau', [(r, z), (r + FUNDO, z)], n=96)
        for k in range(12):
            g = 15 + 30 * k
            larg = math.degrees(.5 / r)
            for j in range(2):
                c.girado('degrau_claro', [(r - .3 + .3 * j, z - SOBE), (r - .3 + .3 * j, z - SOBE + (j + 1) * SOBE / 2 + .01), (r + .3 * j + .02, z - SOBE + (j + 1) * SOBE / 2 + .01)] if i else [(r, z), (r, z + .02), (r + FUNDO, z + .02)], n=1, a0=g - larg, a1=g + larg)
    # The top: wall, one storey of arches and the cornice, with a broken stretch.
    r, z = RP + .3 + FILAS * FUNDO, H + .06 + (FILAS - 1) * SOBE
    volta('muro', r, z, z + 3.1)
    c.girado('cornija', [(r - .18, z + .5), (r - .18, z + .68), (r + .1, z + .68)], n=96)
    c.girado('cornija', [(r - .25, z + 2.85), (r - .25, z + 3.15), (r + .7, z + 3.15)], n=96)
    for k in range(48):
        g = 360 * (k + .5) / 48
        arco('tunel_borda', r, g, 1.25, z + .68, 1.85, .04)
        arco('tunel', r, g, .9, z + .68, 1.65, .07)
        a = math.radians(360 * k / 48)
        c.caixa('cornija', ((r - .1) * math.cos(a), (r - .1) * math.sin(a), z + 1.76), (.22, .26, 2.2), math.degrees(a))
    for k in range(60):  # battlements, some of them fallen
        if k % 13 in (4, 5):
            continue
        a = math.radians(6 * k + 1)
        c.caixa('degrau', ((r + .25) * math.cos(a), (r + .25) * math.sin(a), z + 3.4), (.5, .8, .5), math.degrees(a), chanfro=.05)
    # Fallen blocks on the floor (18:24).
    for i, (x, y, s, g) in enumerate(((4.6, 4.9, .5, 20), (5.3, 4.5, .36, 60), (4.9, 5.4, .3, 110), (-5.4, 4.6, .42, 35), (-4.9, 5.2, .3, 80), (5.6, -4.4, .4, 10), (-5.6, -4.3, .36, 50), (3.7, 6.5, .75, 25), (4.6, 6.2, .5, 70), (-3.6, 6.6, .8, 15), (-4.5, 6.3, .55, 50), (-6.4, 3.7, .7, 65), (6.5, 3.6, .65, 5))):
        s *= .8
        c.girado('mancha', [(.001, .006), (s * 1.15, .006)], (x, y, 0), 16)
        c.caixa('degrau', (x, y, s * .22), (s * 1.5, s, s * .7), g, tomba=6 * (i % 3), chanfro=.05)
    # Bronze-coloured board of ours on two stone posts: the anime has none.
    c.placar((0, 7.2, 3.15), 3.6, 'placa')
    for x in (-1.45, 1.45):
        c.bloco('cornija', x - .2, x + .2, 7.3, 7.7, 0, 3.9)
    # Round podium of blocks, and the bowl carved in the same stone.
    c.mat('est_piso', img=pedra_polar(['#d6c6a8', '#e2d5ba', '#ece2cc', '#f4eddc'], '#a8957a', 7, .2, .005, 1024, 9), rug=.55)
    P, h = 2.75, .32
    c.girado('degrau', [(P, h), (P + .04, h - .05), (P + .04, 0)], n=72)
    c.mat('estrado', img=pedra_polar(['#94603a', '#ac7648', '#c08a58', '#cf9e6c'], '#5c3a22', 7, .2, .006, 1024, 9), rug=.95)
    laje('estrado', P, h, .98)
    pe = c.escada('degrau_claro', P, h, 2, .85, .3)
    c.mat('est_parede', img=K.pintado('#a86a3c', '#c48850', '#d8a468', seed=10, n=256), metros=.6, rug=.9)
    c.mat('est_borda', img=K.pintado('#cdb890', '#e6d6b6', seed=11, n=256), metros=.8, rug=.85)
    c.mat('est_escuro', '#4a2c18', rug=.95)
    c.mat('est_corpo', img=tijolos(['#b88254', '#c69262', '#d2a272'], '#966640', 2, 3, 6, 256), rug=.95)
    z = h + .08
    c.estadio(dict(linhas=c.mat('est_linha', '#8c3a24', rug=.7), piso='est_piso', parede='est_parede', borda='est_borda', saidas='est_escuro', base='est_parede'), casco=None, z=z)
    pts, uv, k = [], [], 72
    for i in range(k + 1):
        a = i / k * math.tau
        for q, zz, v in ((1.012, z + BEIRA - .012, 1), (1.07, h, 0)):
            pts.append((q * math.cos(a), q * math.sin(a), zz))
            uv.append((i / k * 14, v))
    c.faces('est_corpo', pts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k)], uv)
    c.bladers(pontos=[(7.2, 0), (pe, 0), (P, h), (1.9, h)])


def helicoptero(c, x, y, giro):
    a = math.radians(giro)
    p = lambda u, v, z: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a), z)
    t = K.bmesh.new()
    K.bmesh.ops.create_icosphere(t, subdivisions=3, radius=1)
    for v in t.verts:
        v.co.x *= 1.15 if v.co.x > 0 else 1
        v.co.z = max(v.co.z, -.75)
    c.juntar('heli', t, K.Matrix.Translation(p(0, 0, 1.75)) @ K.Matrix.Rotation(a, 4, 'Z') @ K.Matrix.Diagonal((2.7, 1.15, 1.2, 1)))
    c.caixa('heli_vidro', p(2.1, 0, 2.05), (1.5, 1.7, .75), giro, chanfro=.2)
    for s in (-1, 1):
        for u in (-.9, .4):
            c.caixa('heli_vidro', p(u, s * 1.1, 2), (.85, .12, .6), giro)
        c.cilindro('escuro', p(-1.5, s * .95, .12), p(1.8, s * .95, .12), .07, n=8)
        for u in (-.8, 1.1):
            c.cilindro('escuro', p(u, s * .95, .12), p(u, s * .6, 1), .05, n=6)
    c.cilindro('heli', p(-2, 0, 2.1), p(-6.4, 0, 2.6), .5, .16, n=12)
    c.caixa('heli', p(-6.4, 0, 3.15), (.7, .1, 1.3), giro)
    c.cilindro('escuro', p(0, 0, 2.8), p(0, 0, 3.4), .14, n=8)
    for k in range(4):
        q = a + .4 + k * math.pi / 2
        c.caixa('escuro', (x + 2.6 * math.cos(q), y + 2.6 * math.sin(q), 3.42), (5, .26, .04), math.degrees(q))


def lago_baikal(c):
    c.cupula(K.ceu('#1c5fae', '#4f9ddb', '#cfe8f6', '#ffffff', '#b3cfe6', cobre=.52, silhuetas=[('#8fb0cc', 9, 1.5), ('#6c8fb0', 6, 1.3)], seed=11))
    d1, d2, _ = K.celulas(1024, 26, 5)
    gelo = K.pintado('#4f8db4', '#74abcb', '#9cc8de', '#c4e0ec', n=1024, seed=1, p=1.6)
    racha = (1 - K.suave(d2 - d1 + (K.ruido(1024, 1.1, 2) - .5) * .012, .001, .006))[..., None]
    c.mat('gelo', img=gelo * (1 - .75 * racha) + K.rgb('#e9f7fc') * .75 * racha, metros=9, rug=.22)
    c.mat('neve', img=K.pintado('#c9dcea', '#e2eef6', '#f8fcff', seed=3, p=1.5), metros=5)
    c.mat('montanha', img=K.pintado('#6f8fae', '#a9c2d8', '#eef5fb', '#ffffff', seed=15, p=1.4, calma=.15), metros=14)
    c.mat('gelo_bloco', img=K.pintado('#7fb8d6', '#a9d6e8', '#d9f0f7', seed=4, p=1.3, n=256), metros=2, rug=.25)
    c.mat('agua_escura', '#12303f', rug=.08)
    c.mat('tronco', '#4a3a30')
    c.mat('pinho', img=K.pintado('#2c5560', '#3f7078', '#cfe4ea', '#f2fafc', seed=5, p=1, n=256, calma=.25), metros=.9)
    c.mat('heli', '#3f5a4c', rug=.6)
    c.mat('heli_vidro', '#8fc4da', rug=.15)
    c.mat('escuro', '#23292c')
    # The frozen lake, with a gap of dark water behind the arena, and the snowy shore.
    c.faces('agua_escura', [(-40, -40, -.45), (40, -40, -.45), (40, 40, -.45), (-40, 40, -.45)], [(0, 1, 2, 3)])
    buraco = [(-5.6 + 2.6 * math.cos(t) * (1 + .22 * math.sin(3 * t)), 5.6 + 1.7 * math.sin(t) * (1 + .18 * math.cos(5 * t))) for t in np.linspace(0, math.tau, 25)[:-1]]
    fora = [(34 * math.cos(t) - 0, 34 * math.sin(t)) for t in np.linspace(0, math.tau, 25)[:-1]]
    pts = [(x, y, 0) for x, y in buraco] + [(x, y, 0) for x, y in fora] + [(x, y, -.45) for x, y in buraco]
    n = len(buraco)
    c.faces('gelo', pts, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
    c.faces('gelo_bloco', pts, [(i, (i + 1) % n, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)])
    g = np.random.default_rng(6)
    for i in range(26):  # broken slabs around the hole
        t = g.uniform(0, math.tau)
        d = g.uniform(1, 1.3)
        s = g.uniform(.25, .8)
        c.caixa('gelo_bloco', (-5.6 + 2.8 * d * math.cos(t), 5.6 + 1.95 * d * math.sin(t), s * .15), (s, s * .8, s * .5), g.uniform(0, 90), g.uniform(-30, 30), .04)
    margem = lambda a: 15 + 2.2 * ondas(a, 3)
    sobe = lambda a, t: .12 + (6.5 + 3 * ondas(a, 5)) * float(K.suave(t, 0, .8)) * t
    anel(c, 'neve', 14.5, 44, lambda a, t: sobe(a, t) - .5 * (t == 0) + .35 * ondas(a, 9 + t * 4, 5) * t)
    for i in range(190):
        a, d = g.uniform(0, math.tau), 16.5 + 24 * g.uniform(0, 1) ** 1.3
        c.pinheiro('tronco', 'pinho', (d * math.cos(a), d * math.sin(a), sobe(a, (d - 14.5) / 29.5) - .6), g.uniform(3.6, 6.4), i, 6)
    for i in range(46):  # blocks of ice on the shore
        a = i / 46 * math.tau
        if ondas(a, 12, 2.2) < -.12:
            continue
        h = 1.2 + 1.8 * abs(ondas(a, 14, 4)) * 2
        c.caixa('gelo_bloco', (margem(a) * math.cos(a), margem(a) * math.sin(a), h / 2 - .2), (1.5, 2.2, h), math.degrees(a) + g.uniform(-14, 14), g.uniform(-7, 7), .12)
    for i in range(18):
        a = i / 18 * math.tau + .1
        c.rocha('montanha', (49 * math.cos(a), 49 * math.sin(a), 1), (9, 9, 10 + 7 * abs(ondas(a, 20, 3)) * 2), i, 3, .5)
    for i in range(16):
        t = i / 16 * math.tau + .2
        if abs(math.sin(t)) < .35:
            continue
        s = g.uniform(.4, 1)
        c.rocha('neve', (5.6 * math.cos(t) + (3 if math.cos(t) > 0 else -.6), 4.4 * math.sin(t), -.05), (s, s * .8, s * .4), i, 2, .3)
    helicoptero(c, 11.5, 7.8, 200)
    # Arena carved in a block of ice.
    c.mat('est_piso', img=disco('#5fa3c8', '#cfeaf4', manchas=.14, seed=9), rug=.18)
    c.mat('est_gelo', '#d4edf6', rug=.2)
    c.estadio(dict(linhas=c.mat('est_linha', '#1c5fae', rug=.5), piso='est_piso', parede='est_gelo', borda='neve', saidas='gelo_bloco', base='gelo_bloco'), lados=8, casco='reto', z=.12)
    for i in range(20):
        t = i / 20 * math.tau + .1
        if abs(math.sin(t)) < .3:
            continue
        s = g.uniform(.16, .3)
        c.caixa('gelo_bloco', (1.16 * math.cos(t), 1.16 * math.sin(t), .1), (s, s, s * 1.1), g.uniform(0, 90), g.uniform(-25, 25), .03)
    c.girado('neve', [(1.0, .22), (1.12, .13), (1.26, 0)], n=40)
    c.mat('placar_pe', '#2f4a3a', rug=.6)
    c.placar((-3, 4.4, 2), 2.8, 'placar_pe', pes=0)
    c.bladers(entrada=7)


def prato_de_gelo_final(c):
    camisas = ['#7a58b0', '#8f6cc4', '#5f4a96', '#c0504a', '#4a8a70', '#d0a050']
    gente = [c.mat(f'recorte_gente{i}', img=K.plateia(camisas, i + 5)) for i in range(3)]
    c.mat('piso', img=K.juntas(K.pintado('#1f3d44', '#28505a', seed=1, n=256), 2, 2, '#142a30', .008, .7), metros=4, rug=.35)
    c.mat('degrau', '#7c2f35')
    c.mat('parede', img=K.juntas(K.pintado('#17464a', '#1f585c', '#276a6c', seed=2), 3, 1, '#0d2c30', .012, .9), metros=5, dupla=False)
    c.mat('teto', img=K.pintado('#0a1218', '#111d25', seed=3, n=256), metros=5, dupla=False)
    c.mat('luz', '#eaf6ff', brilho=6)
    c.mat('moldura', '#2f7a78', rug=.5)
    c.mat('palco', img=K.juntas(K.pintado('#e2cf90', '#eeddA4', '#f6eabc', seed=4), 2, 2, '#c0a865', .005, .7), metros=4, rug=.4)
    c.mat('palco_lado', '#9c8448')
    c.mat('octogono', img=K.pintado('#1c6ea8', '#2783bf', '#3093cf', seed=5, n=256), metros=4, rug=.35)
    c.mat('verde', '#1f7a56', rug=.4)
    c.mat('neve', img=K.pintado('#cfdcf0', '#e6eefa', '#ffffff', seed=6, p=1.4), metros=1.6)
    c.mat('tronco', '#3a3040')
    c.mat('pinho', img=K.pintado('#34406e', '#4c5c92', '#dfe8fa', '#ffffff', seed=7, p=1, n=256, calma=.25), metros=.3)
    c.mat('cristal', img=K.pintado('#2a4fae', '#5c8ee0', '#a9cdf8', '#eef8ff', seed=8, p=1.5, n=256, calma=.25), metros=1.6, rug=.12)
    fora, alto = ginasio(c, 'piso', 'parede', 'degrau', gente, 9.6, 10, 'teto')
    for k in range(10):  # the rows of lights of the dome
        a = k * math.tau / 10 + .2
        for t in np.linspace(.1, .8, 8):
            r = fora * (1 - t) * .97
            c.rocha('luz', (r * math.cos(a), r * math.sin(a), alto + 2.9 + 3.3 * math.sin(t * math.pi / 2)), (.11, .11, .11), 1, 1, 0)
    c.bloco('moldura', -6.4, .8, fora - 1.5, fora - 1.2, alto - .5, alto + 3)
    c.placar((-2.8, fora - 1.5, alto + 1.25), 6.6)
    for x in (-3, -1, 1, 3):
        c.caixa('luz', (x - 2.8, fora - 2, alto + 3.2), (1, .2, .3))
    P, h = 4.6, .5
    c.girado('palco_lado', [(P, h), (P + .05, h - .08), (P + .05, 0)], n=48, lados=8)
    c.girado('palco', [(.001, h), (P, h)], n=48, lados=8)
    c.girado('octogono', [(.001, h + .004), (2.5, h + .004)], n=48, lados=8)
    pe = c.escada('palco_lado', P, h)
    # The mountain of crystals behind the stage.
    g = np.random.default_rng(7)
    for i in range(64):
        t, d = g.uniform(0, math.tau), g.uniform(0, 1) ** .7
        x, y = 2.5 * d * math.cos(t), 6.6 + 1 * d * math.sin(t)
        L = (4.6 - 3 * d) * g.uniform(.75, 1.1)
        topo = (x + x * .3 + g.uniform(-.3, .3), y + g.uniform(-.4, .4), L)
        r = g.uniform(.16, .32)
        meio = tuple(np.array((x, y, 0)) * .28 + np.array(topo) * .72)
        c.cilindro('cristal', (x, y, 0), meio, r * .8, r, n=6, tampas=False)
        c.cilindro('cristal', meio, topo, r, .005, n=6, tampas=False)
    # Blizzard Bowl: snow, a green octagon and tiny pines on the deck.
    c.mat('est_piso', img=disco('#f2f6ff', '#c3d2ee', manchas=.1, seed=12), rug=.6)
    c.mat('est_gelo', '#dbe7fa', rug=.3)
    z = h + .06
    c.estadio(dict(linhas=c.mat('est_linha', '#2f62c0', rug=.5), piso='est_piso', parede='est_gelo', borda='neve', saidas='est_gelo', base='verde'), lados=8, casco='reto', z=z)
    c.girado('verde', [(1.02, z + BEIRA - .05), (1.02, z + BEIRA + .025), (1.07, z + BEIRA + .025), (1.09, z), (1.09, h)], n=48, lados=8)
    for i in range(84):
        t = g.uniform(0, math.tau)
        if min(abs((t - s + math.pi) % math.tau - math.pi) for s in base.SAIDAS) < base.MEIA + .05:
            continue
        r = g.uniform(.93, .985)
        c.pinheiro('tronco', 'pinho', (r * math.cos(t), r * math.sin(t), z + BEIRA - .004), g.uniform(.1, .2), i, 5)
    c.bladers(pontos=[(6.8, 0), (pe, 0), (P, h), (1.9, h)])


def praia_de_treino(c):
    c.cupula(K.ceu('#0d47a8', '#2a7fd6', '#a5d9f4', '#ffffff', '#9ec6ea', cobre=.45, silhuetas=[('#5f9a86', 3.2, 1.6)], seed=14))
    c.mat('areia', img=K.pintado('#b87f45', '#cf9a58', '#e0b273', '#c58f50', seed=1, p=1.4, n=1024, calma=.25), metros=6)
    c.mat('areia_molhada', img=K.pintado('#94683c', '#a97c4a', seed=2, n=256), metros=4, rug=.4)
    c.mat('mar', img=K.pintado('#0b4a9c', '#1561b8', '#2f83d2', '#5aa8e4', seed=3, p=1.6, calma=.25), metros=9, rug=.15)
    c.mat('espuma', '#f3fbff')
    c.mat('pedra', img=K.pintado('#6d675c', '#8f887a', '#b3aa98', seed=9, p=1.2, n=256), metros=2)
    c.mat('branco', '#f6f4ee')
    c.mat('vermelho', '#d8483a')
    c.mat('azul', '#2f78c0')
    c.mat('escuro', '#33261c')
    c.mat('palha', img=K.tabuas('#a8823c', '#c8a254', '#dcbc70', k=14, seed=3), metros=2)
    c.mat('madeira', img=K.tabuas('#8a6236', '#a87c48', '#bd9159', k=6, seed=8), metros=1.4)
    c.mat('muro', img=K.juntas(K.pintado('#6c7a66', '#93997f', '#b3b598', '#7f8b70', '#c4c4a8', seed=4, p=1.35, n=1024), 2, 1, '#59624f', .005, .7), metros=6)
    c.mat('grama', img=K.pintado('#2f6e34', '#458a40', '#66a94e', seed=5, p=1.2, n=256, calma=.25), metros=4)
    c.mat('folha', img=K.pintado('#245c2c', '#3a7a38', '#5a9a48', seed=6, p=1.1, n=256, calma=.25), metros=1.4)
    c.mat('tronco', '#6a4a30')
    c.mat('predio', img=K.janelas('#d5dce0', '#8fa8ba', '#ffffff', 6, 6, 2, 0), metros=7)

    def chao(x, y):
        h = -.9 * float(K.suave(y, 5, 12))
        return h + .1 * K.noise.noise((x * .4, y * .4, 0)) * float(K.suave(abs(y), .9, 2.2))
    c.terreno('areia', -34, 34, -9, 8.2, .85, chao)
    c.terreno('areia_molhada', -34, 34, 7.2, 13, 1.45, lambda x, y: chao(x, y) + .012)
    c.faces('mar', [(-58, 8.4, -.42), (58, 8.4, -.42), (58, 58, -.42), (-58, 58, -.42)], [(0, 1, 2, 3)])
    for k, y in enumerate((8.5, 10.2, 13)):
        pts, fs = [], []
        for i in range(81):
            x = -40 + i
            f = y + .4 * math.sin(x * .5 + k) + .22 * math.sin(x * 1.3 + 2 * k)
            pts += [(x, f, -.4 + .01), (x, f + .22 + .16 * math.sin(x * .9 + k), -.4 + .01)]
            if i:
                fs.append((2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 1))
        c.faces('espuma', pts, fs)
    # Sea wall with the buttress, the stairs and the green hill over it (left side and behind the camera).
    c.bloco('muro', -10.4, -9.4, -9, 6.5, -.5, 3.2)
    c.bloco('muro', -10.6, -9.2, -9, 6.6, 3.2, 3.45)
    for y in (-6, 4.2):
        c.faces('muro', [(-9.4, y - .5, 0), (-9.4, y + .5, 0), (-9.4, y + .5, 3.1), (-9.4, y - .5, 3.1), (-6.9, y - .5, -.1), (-6.9, y + .5, -.1)], [(4, 5, 2, 3), (0, 4, 3), (1, 2, 5)])
    c.bloco('muro', -10, 34, -9.6, -9, -.5, 3.2)
    c.bloco('muro', -10, 34, -9.7, -8.9, 3.2, 3.45)
    for i in range(14):
        c.bloco('muro', 4, 7, -9 + .26 * i, -9 + .26 * (i + 1), -.3, 3.2 - .23 * i)
    for x in (3.8, 7.2):
        c.faces('muro', [(x + s, y, z) for s in (-.2, .2) for y, z in ((-9, -.2), (-5.2, -.2), (-5.2, .5), (-9, 3.7))], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 5, 6, 2)])
    c.terreno('grama', -48, -10.2, -40, 24, 2.4, lambda x, y: 3.1 + 5.5 * float(K.suave(-x, 11, 30)) * (1 - .8 * float(K.suave(y, 8, 24))) - 4.5 * float(K.suave(y, 7, 14)) + K.noise.noise((x * .13, y * .13, 1)))
    c.terreno('grama', -10.2, 48, -44, -9.4, 2.4, lambda x, y: 3.1 + 5 * float(K.suave(-y, 13, 34)) + K.noise.noise((x * .13, y * .13, 5)))
    for s in (-1, 1):  # headlands that close the bay
        ponta = lambda x, y: -1.6 + 9 * float(K.suave(abs(x), 17 if s > 0 else 14, 36)) * (1 - .75 * float(K.suave(y, 16, 46))) + K.noise.noise((x * .16, y * .16, 12))
        c.terreno('grama', *sorted((s * 15, s * 50)), 4 if s < 0 else -10, 48, 2.2, ponta)
        r = np.random.default_rng(30 + s)
        for i in range(26):
            x, y = s * r.uniform(24, 42), r.uniform(-6, 40)
            c.arvore('tronco', 'folha', (x, y, ponta(x, y) - .4), r.uniform(3, 5.5), i + 60)
        for i in range(22):
            x, y = s * r.uniform(15.5, 20), r.uniform(6, 34)
            t = r.uniform(.5, 1.5)
            c.rocha('pedra', (x, y, -.4), (t, t * .8, t * .8), i, 2, .5)
    for x, y, t in ((-7, 47, 3.4), (-3, 49, 2.4), (6, 50, 4)):
        c.rocha('pedra', (x, y, -.5), (t, t * .7, t * 1.1), int(t * 9), 3, .5)
        c.moita('folha', (x, y, t * .7), t * .5, int(t * 5))
    for i, (x, y) in enumerate(((-6.6, 3.1), (5.6, 3.4), (8.6, 2.2), (-4.8, -5), (9.6, -4.4))):  # parasols and towels
        c.cilindro('branco', (x, y, -.1), (x + .12, y, 2.2), .03, n=6)
        for k in range(8):
            c.girado(('vermelho', 'branco')[k % 2], [(1.25, 1.85), (.7, 2.15), (.01, 2.32)][::-1], (x + .12, y, 0), 2, k * 45, k * 45 + 45)
        c.bloco(('vermelho', 'azul')[i % 2], x - 1.2, x - .4, y - 1, y + .8, .03, .06)
    c.bloco('madeira', 9.4, 13, -8.2, -5.6, 0, 2.3)  # beach hut
    c.bloco('escuro', 9.9, 12.5, -5.62, -5.56, 1, 2)
    c.faces('palha', [(9, -5, 2.2), (13.4, -5, 2.2), (13.4, -6.9, 3.3), (9, -6.9, 3.3), (13.4, -8.8, 2.2), (9, -8.8, 2.2)], [(0, 1, 2, 3), (3, 2, 4, 5)])
    c.girado('madeira', [(.01, 0), (.45, .08), (.62, .4)], (-8, 6.4, -.25), 14)
    g = np.random.default_rng(8)
    for i in range(34):
        if i % 2:
            x, y = g.uniform(-30, -12), g.uniform(-24, 6)
            z = 3 + 5.5 * float(K.suave(-x, 11, 30))
        else:
            x, y = g.uniform(-8, 32), g.uniform(-30, -11.5)
            z = 3 + 5 * float(K.suave(-y, 13, 34))
        c.arvore('tronco', 'folha', (x, y, z - .4), g.uniform(3, 5), i)
    for x, y, h in ((-30, -6, 10), (-36, 2, 13), (-28, -16, 8), (18, -36, 13), (26, -38, 10), (5, -38, 11), (36, -14, 11)):
        c.bloco('predio', x - 3, x + 3, y - 2.5, y + 2.5, 0, 3 + h)
    # Low green stadium with straight corners.
    c.mat('est_piso', img=disco('#1f8a5c', '#3fb07a', manchas=.07), rug=.35)
    c.mat('est_verde', '#1f8a62', rug=.35)
    c.mat('est_escuro', '#12604a', rug=.4)
    c.mat('est_luz', '#4fc090', rug=.35)
    z = .16
    c.estadio(dict(linhas=c.mat('est_linha', '#d8f6e4', rug=.5), piso='est_piso', parede='est_luz', borda='est_verde', saidas='est_escuro', base='est_escuro'), lados=8, casco='reto', z=z)
    for i in range(8):  # raised corners
        t = math.radians(45 * i + 22.5)
        c.caixa('est_verde', (1.06 * math.cos(t), 1.06 * math.sin(t), z + .12), (.16, .42, .3), 45 * i + 22.5, chanfro=.03)
    c.girado('est_escuro', [(1.0, z + .02), (1.08, z), (1.1, -.05)], n=48, lados=8)
    c.mat('placar_pe', '#8a6236', rug=.6)
    c.placar((-3.4, 4.2, 1.95), 2.6, 'placar_pe', pes=chao(-3.4, 4.2) - .05)
    c.bladers(entrada=7)


def estadio_bega(c):
    camisas = ['#d8574e', '#4f86d0', '#f0c850', '#64b070', '#e88a48', '#f4f0e8', '#9a6ac0', '#58b8c0']
    gente = [c.mat(f'recorte_gente{i}', img=K.plateia(camisas, i + 11)) for i in range(4)]
    c.mat('piso', img=K.pintado('#8fa39f', '#9db1ac', '#abbdb8', seed=1, n=256), metros=6, rug=.4)
    c.mat('degrau', '#4f7fa8')
    c.mat('parede', img=K.juntas(K.pintado('#cfcbe6', '#dedbf0', '#ebe9f8', seed=2), 2, 4, '#a49fca', .006, .8), metros=6, dupla=False)
    c.mat('teto', img=K.pintado('#37423f', '#434f4c', seed=3, n=256), metros=5, dupla=False)
    c.mat('costela', '#c8cbe4', rug=.5)
    c.mat('luz', '#fffbe0', brilho=4)
    c.mat('lilas', img=K.pintado('#a9a2d2', '#bcb6e0', seed=4, n=256), metros=3)
    c.mat('escuro', '#23263a')
    c.mat('palco', img=K.pintado('#e6dfa2', '#f0eab4', '#f7f3cb', seed=5), metros=4, rug=.35)
    c.mat('palco_lado', img=K.juntas(K.pintado('#7a9c90', '#8badA0', seed=6, n=256), 2, 1, '#5f8074', .01, .7), metros=2)
    c.mat('escada', '#b8c4c8')
    portal = (83, 97)
    fora, alto = ginasio(c, 'piso', 'parede', 'degrau', gente, 10.5, 10, 'teto', vazio=(portal,), lados=24, z0=1.6)
    for k in range(16):  # white ribs and light strips of the roof
        a = k * math.tau / 16
        c.tubo('costela', [(fora * f * math.cos(a), fora * f * math.sin(a), alto + z) for f, z in ((.985, 0), (.98, 3.1), (.81, 4.9), (.45, 6.15), (.05, 6.55))], .13, 6)
    for f, z in ((.8, 4.7), (.47, 5.95)):
        c.girado('luz', [(fora * f, alto + z), (fora * f - .16, alto + z)], n=72)
    # Lilac tower with the entrance, the balcony and the big screen.
    y0 = 9.9
    for x in (-2, 2):
        c.bloco('lilas', x - .45, x + .45, y0, y0 + 3, 0, 4.6)
    c.bloco('lilas', -2.45, 2.45, y0, y0 + 3, 3.4, 4.3)
    c.bloco('escuro', -1.55, 1.55, y0 + 1.6, y0 + 1.7, 0, 3.4)
    c.bloco('lilas', -1.6, 1.6, y0 + 1.2, y0 + 3, 4.3, 7)
    c.bloco('escuro', -1.1, 1.1, y0 + 1.15, y0 + 1.2, 4.6, 6.5)
    c.bloco('costela', -3.5, 3.5, y0 + 1, y0 + 1.5, 7, 10.6)
    c.placar((0, y0 + 1, 8.8), 6.4)
    # Square stage with stairs at both sides.
    P, h = 3.6, .6
    c.bloco('palco_lado', -P, P, -P, P, 0, h - .03)
    c.bloco('palco', -P - .06, P + .06, -P - .06, P + .06, h - .03, h)
    pe = c.escada('escada', P, h, 4, .95, .28)
    for s in (-1, 1):
        for y in (-1, 1):
            c.faces('palco_lado', [(s * P, y + d, z) for d in (-.05, .05) for z in (0, h)] + [(s * (P + 1.25), y + d, 0) for d in (-.05, .05)], [(0, 4, 1), (2, 3, 5), (1, 4, 5, 3)])
    # Fountain of Fate: rings, light blue centre, golden body and the cage.
    c.mat('est_piso', img=disco('#eef6fb', '#e4e2da', manchas=.03, aneis=[(.14, .28, '#bfe4f4'), (.74, .03, '#c9c5b8')]), rug=.25)
    c.mat('est_branco', '#f2f1ea', rug=.3)
    c.mat('est_ouro', '#d9c48e', rug=.3, metal=.35)
    c.mat('grade', '#dfe6f2', rug=.3, metal=.4)
    z = h + .1
    c.estadio(dict(linhas=c.mat('est_linha', '#5a9cc4', rug=.5), piso='est_piso', parede='est_branco', borda='est_ouro', base='est_ouro'), medidas=dict(parede=.09), aberta=False, z=z)
    c.girado('est_ouro', [(.97, z + .08), (1.12, z + .06), (1.14, z + .02), (1.14, h)], n=60)
    t0, t1 = z + BEIRA - .01, z + BEIRA + .62
    for i in range(48):
        a = i / 48 * math.tau
        c.cilindro('grade', (.96 * math.cos(a), .96 * math.sin(a), t0), (.96 * math.cos(a), .96 * math.sin(a), t1), .008, n=5, tampas=False)
    for zz in (t0 + .02, (t0 + t1) / 2, t1):
        c.girado('grade', [(.96 + .018 * math.cos(t), zz + .018 * math.sin(t)) for t in np.linspace(0, -math.tau, 7)], n=60)
    c.bladers(pontos=[(6.8, 0), (pe, 0), (P, h), (1.9, h)])


def arena_champions(c):
    """World Championship final of V-Force: red metal dish on a green stage, with a platform and a walkway for each blader."""
    camisas = ['#b8483f', '#3f6fb8', '#c9a83f', '#4f9060', '#c4703a', '#c8ccd8', '#6f5aa0', '#3f8fa0']
    gente = [c.mat(f'recorte_gente{i}', img=K.plateia(camisas, i + 31)) for i in range(4)]
    c.mat('piso', img=K.pintado('#7fb6dc', '#93c6e8', '#a9d5f0', seed=1, n=256), metros=9, rug=.3)
    c.mat('degrau', '#1f4796')
    c.mat('parede', img=K.pintado('#101a38', '#16234a', seed=2, n=256), metros=5, dupla=False)
    c.mat('teto', img=K.pintado('#080d1e', '#0d1530', seed=3, n=256), metros=5, dupla=False)
    c.mat('pilar', '#25407e', rug=.6)
    c.mat('costela', '#25407e', rug=.6)  # the render gives no shadow to this name
    c.mat('mureta', img=K.pintado('#8a8cc8', '#9c9ed6', seed=4, n=256), metros=4, rug=.5)
    c.mat('mureta_topo', '#c6c8ee', rug=.5)
    c.mat('moldura', '#d4dcf0', rug=.4)
    c.mat('luz', '#f4fbff', brilho=5)
    c.mat('palco', img=K.pintado('#6fae34', '#7dbd3f', '#8fcb52', seed=5), metros=6, rug=.45)
    c.mat('palco_beira', '#c4ec92', rug=.5)
    c.mat('palco_lado', img=K.juntas(K.pintado('#1b3a72', '#234887', seed=6, n=256), 2, 1, '#10244a', .01, .8), metros=2)
    # Skylight and slanted light panels: white fading into blue.
    t = np.linspace(0, 1, 128)[:, None, None]
    c.mat('tela_claraboia', img=np.broadcast_to(K.rgb('#2f7fd8') * (1 - t) + K.rgb('#f2fbff') * t, (128, 32, 3)).copy(), brilho=1)
    c.mat('tela_painel', img=np.broadcast_to(K.rgb('#c4ecc0') * (1 - t) + K.rgb('#a8d8ff') * t, (128, 32, 3)).copy(), brilho=1)

    R0 = 11.5
    fora, alto = ginasio(c, 'piso', 'parede', 'degrau', gente, R0, 9, 'teto', lados=8, z0=1.6)
    c.girado('mureta', [(R0 - .9, 0), (R0 - .9, 1.45)], n=48, lados=8)
    c.girado('mureta_topo', [(R0 - .98, 1.4), (R0 - .98, 1.62), (R0 + .1, 1.62)], n=48, lados=8)
    for k in range(24):
        a = (k + .5) * math.tau / 24
        d = (fora - .25) / math.cos((a + math.pi / 8) % (math.pi / 4) - math.pi / 8)
        c.caixa('pilar', (d * math.cos(a), d * math.sin(a), alto + 1.5), (.5, .7, 3.6), math.degrees(a))
        if k % 2:
            c.cilindro('luz', ((d - .3) * math.cos(a), (d - .3) * math.sin(a), alto + 2.9), ((d - .45) * math.cos(a), (d - .45) * math.sin(a), alto + 2.8), .2, n=12)
    for k in range(8):  # panels over the aisles
        a = math.radians(2.5 + 45 * k)
        if abs(math.sin(a) - 1) < .1:
            continue
        s = 1 / math.cos((a + math.pi / 8) % (math.pi / 4) - math.pi / 8)
        lado, frente = K.Vector((-math.sin(a), math.cos(a), 0)) * .5, K.Vector((math.cos(a), math.sin(a), 0))
        b, t1 = frente * ((R0 + 3.4) * s) + K.Vector((0, 0, 1.6 + 4 * .42 + .9)), frente * ((R0 + 6.9) * s) + K.Vector((0, 0, 1.6 + 8 * .42 + 1.1))
        c.chapa('tela_painel', [b + lado, b - lado, t1 - lado, t1 + lado])
    for r0, z0, r1, z1 in ((6.6, 6.0, 3, 6.3),):
        for i in range(8):
            a0, a1 = math.radians(45 * i - 22.5), math.radians(45 * i + 22.5)
            c.chapa('tela_claraboia', [(r * math.cos(a), r * math.sin(a), alto + z) for r, a, z in ((r0, a0, z0), (r0, a1, z0), (r1, a1, z1), (r1, a0, z1))])
            c.tubo('costela', [(r0 * math.cos(a0), r0 * math.sin(a0), alto + z0 - .05), (r1 * math.cos(a0), r1 * math.sin(a0), alto + z1 - .05)], .07, 5)
        for f in (0, .33, .66, 1):
            r, z = r0 + (r1 - r0) * f, z0 + (z1 - z0) * f - .05
            c.tubo('costela', [(r * math.cos(math.radians(45 * i - 22.5)), r * math.sin(math.radians(45 * i - 22.5)), alto + z) for i in range(9)], .05, 5)
    c.girado('luz', [(3, alto + 6.28), (.01, alto + 6.28)], n=48, lados=8)

    # The big screen of the anime, which leans over the crowd, is the scoreboard.
    c.placar((0, 14.3, 7.6), 9, 'moldura', tomba=8)
    for x in (-2.6, 2.6):
        c.bloco('pilar', x - .2, x + .2, 15, 15.4, 1.6, 6)

    # Stage: the square, a platform for each blader and the walkway between them.
    PX, PY, h, A, B = 3.4, 2.8, .5, 7, 8.7
    c.bloco('palco_lado', -PX, PX, -PY, PY, 0, h - .03)
    c.bloco('palco_beira', -PX - .05, PX + .05, -PY - .05, PY + .05, h - .03, h)
    c.bloco('palco', -PX + .14, PX - .14, -PY + .14, PY - .14, h, h + .004)
    for s in (-1, 1):
        a, b = sorted((s * PX, s * A))
        c.bloco('palco_lado', a, b, -.6, .6, 0, h)
        a, b = sorted((s * A, s * B))
        c.bloco('palco_lado', a, b, -.95, .95, 0, h - .03)
        c.bloco('palco_beira', a - .04, b + .04, -.99, .99, h - .03, h)
        c.bloco('palco', a + .1, b - .1, -.85, .85, h, h + .004)
    pe = c.escada('palco_lado', B, h, 4, .8, .28)
    c.bloco('moldura', -1.9, 1.9, 7.4, 8, .74, .8)  # table of the judges
    c.bloco('palco_lado', -1.8, 1.8, 7.45, 7.5, 0, .74)
    for x in (-1.35, -.45, .45, 1.35):
        c.bloco('degrau', x - .22, x + .22, 8.2, 8.6, .4, .46)
        c.bloco('degrau', x - .22, x + .22, 8.56, 8.62, .46, 1)

    # The dish: polished red metal, with the light opening in fans from the centre.
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    a, r = np.arctan2(y, x), np.hypot(x, y)
    leque = sum(f * np.exp(-((np.angle(np.exp(1j * (a - math.radians(g)))) / math.radians(w)) ** 2)) for g, w, f in ((128, 26, 1), (38, 17, .55), (-62, 30, .62), (-160, 16, .34)))
    leque = leque * (.55 + .45 * K.suave(r, 0, .75)) * (.93 + .07 * np.sin(r * 190 + 3 * np.sin(r * 31)))
    c.mat('est_piso', img=K.paleta(np.clip(leque, 0, 1), ['#6d0d12', '#a81a16', '#cf3a1a', '#ee7a2c', '#ffc468'], 0), rug=.28, metal=.15)
    c.mat('est_vermelho', '#a3241a', rug=.35, metal=.2)
    c.mat('est_ouro', '#eda03a', rug=.3, metal=.3)
    c.mat('est_escuro', '#4a1010', rug=.6)
    c.mat('est_corpo', '#b8481f', rug=.45, metal=.15)
    z = h + .06
    c.estadio(dict(linhas=c.mat('est_linha', '#ffe6a8', rug=.5), piso='est_piso', parede='est_vermelho', borda='est_ouro', saidas='est_escuro'), casco=None, z=z)
    c.girado('est_corpo', [(1.0, z + BEIRA - .012), (1.05, z + BEIRA - .03), (1.09, h)], n=72)
    for i in range(18):
        a = i / 18 * math.tau
        c.caixa('est_escuro', (1.072 * math.cos(a), 1.072 * math.sin(a), h + .13), (.035, .022, .25), math.degrees(a))
    c.bladers(pontos=[(10.4, 0), (pe, 0), (B, h), (1.9, h)])


def estadio_ayers_rock(c):
    """Ayers Rock Stadium (G-Revolution, episode 25, 12:25 to 12:37): an indoor arena full of people, lilac roof with yellow
    trusses and a row of blue spotlights, a pale blue platform with a dark blue edge and a lacquered red dish with a rust rock."""
    camisas = ['#a08a52', '#4a705c', '#8c564c', '#4c6690', '#9a968c', '#665e84', '#4c7478', '#a07452']  # muted: the dish is the only strong colour
    gente = [c.mat(f'recorte_gente{i}', img=K.plateia(camisas, i + 51)) for i in range(4)]
    c.mat('piso', img=K.pintado('#2c4a58', '#35586a', '#41697c', seed=1, n=256), metros=6, rug=.6)
    c.mat('degrau', '#6a6c98')
    c.mat('parede', img=K.juntas(K.pintado('#4a4a80', '#58588f', '#66669e', seed=2), 1, 10, '#33335c', .02, .8), metros=5, dupla=False)
    c.mat('teto', img=K.juntas(K.pintado('#3a3468', '#4a427c', '#5a5090', seed=3), 6, 1, '#28244c', .03, .8), metros=4, dupla=False)
    c.mat('costela', '#ecd860', rug=.5, brilho=.35)  # the render gives no shadow to this name
    c.mat('luz', '#e4f0ff', brilho=6)
    c.mat('halo', '#8fb8f0', alfa=.22, brilho=1.5)
    c.mat('mureta', img=K.juntas(K.pintado('#b4b8d4', '#c4c8e0', seed=4, n=256), 1, 1, '#8488a8', .012, .8), metros=2, rug=.6)
    c.mat('mureta_topo', '#dfe2f0', rug=.5)
    c.mat('escuro', '#20243c')
    # The platform goes from pale blue in the middle to a stronger blue at the edge, as the light of the anime.
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    q = np.clip(np.hypot(x, y) / 1.25 + (K.ruido(n, 1.8, 8) - .5) * .1, 0, 1)
    c.mat('palco', img=K.paleta(q, ['#c6d8e2', '#a6c2d6', '#749cbe', '#416a9a'], .1), rug=.35)
    c.mat('palco_beira', '#1c3c98', rug=.5)
    c.mat('palco_lado', img=K.juntas(K.pintado('#16306e', '#1e3c86', seed=6, n=256), 2, 1, '#0c1c48', .01, .8), metros=2)
    c.mat('escada', '#8ea6cc', rug=.6)

    R0 = 10.5
    fora, alto = ginasio(c, 'piso', 'parede', 'degrau', gente, R0, 10, 'teto', vazio=((84, 96),), lados=8, z0=1.6)
    c.girado('mureta', [(R0 - .7, 0), (R0 - .7, 1.35)], n=48, lados=8)
    c.girado('mureta_topo', [(R0 - .78, 1.3), (R0 - .78, 1.5), (R0 + .1, 1.5)], n=48, lados=8)

    def canto(r, k, z):
        a = math.radians(45 * k - 22.5)
        return K.Vector((r * math.cos(a), r * math.sin(a), z))

    def trelica(a, b, alt, vaos):
        """Two rails and the zigzag between them."""
        cima = K.Vector((0, 0, alt))
        c.tubo('costela', [a, b], .09, 5)
        c.tubo('costela', [a + cima, b + cima], .09, 5)
        pts = [a.lerp(b, i / vaos) + (cima if i % 2 else cima * 0) for i in range(vaos + 1)]
        for p, q in zip(pts, pts[1:]):
            c.tubo('costela', [p, q], .05, 4)

    for r, z, vaos in ((10.6, alto + 3.6, 8), (5.2, alto + 5.2, 4)):  # rings of yellow truss under the roof, and the spokes
        for k in range(8):
            trelica(canto(r, k, z), canto(r, k + 1, z), .7, vaos)
    for k in range(8):
        trelica(canto(10.6, k, alto + 3.6), canto(5.2, k, alto + 5.2), .7, 6)
    for k in range(8):  # row of spotlights over the last seats
        a, b = canto(fora - .5, k, alto + 1.7), canto(fora - .5, k + 1, alto + 1.7)
        for i in range(5):
            p = a.lerp(b, (i + .5) / 5)
            d = K.Vector((-p.x, -p.y, -2)).normalized()
            c.cilindro('escuro', p - d * .3, p, .2, .34, n=10)
            c.cilindro('luz', p + d * .01, p + d * .03, .31, n=12)
            c.cilindro('halo', p + d * .04, p + d * .05, .62, n=16)
    # Gate at the back, with the scoreboard over it.
    c.bloco('mureta', -1.8, 1.8, R0 + .2, R0 + 8, 0, 4.4)
    c.bloco('escuro', -1.2, 1.2, R0 + .12, R0 + .2, 0, 3)
    c.placar((0, R0 + 2.5, 7.4), 7, 'escuro', tomba=8)
    for x in (-2, 2):
        c.bloco('mureta', x - .2, x + .2, R0 + 3.1, R0 + 3.5, 1.6, 6)

    P, h = 4.6, .6
    c.bloco('palco_lado', -P, P, -P, P, 0, h - .06)
    c.bloco('palco_beira', -P - .06, P + .06, -P - .06, P + .06, h - .06, h)
    d = P - .3
    c.faces('palco', [(-d, -d, h + .005), (d, -d, h + .005), (d, d, h + .005), (-d, d, h + .005)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    pe = c.escada('escada', P, h, 4, 1, .28)

    # The dish: dark red lacquer, two thin rings, a golden line on the rim and the raised bumpers of the wall.
    n = 1024
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1
    a, r = np.arctan2(y, x), np.hypot(x, y)
    brilho = sum(f * np.exp(-((np.angle(np.exp(1j * (a - math.radians(g)))) / math.radians(w)) ** 2)) for g, w, f in ((120, 38, 1), (-40, 26, .5), (-150, 20, .3)))
    brilho = brilho * K.suave(r, .2, .9) + (K.ruido(n, 1.7, 9) - .5) * .16
    c.mat('est_piso', img=K.paleta(np.clip(.22 + brilho * .7, 0, 1), ['#6e0c10', '#9c1616', '#c42a1e', '#e2543a'], 0), rug=.3, metal=.05)
    c.mat('est_parede', '#94161a', rug=.3, metal=.05)
    c.mat('est_borda', '#7c1014', rug=.35, metal=.05)
    c.mat('est_ouro', '#d8a050', rug=.35, metal=.3)
    c.mat('est_escuro', '#3a080a', rug=.6)
    z = h + .06
    c.estadio(dict(linhas=c.mat('est_linha', '#4a0a0c', rug=.6), piso='est_piso', parede='est_parede', borda='est_borda', saidas='est_escuro', base='est_borda'), medidas=dict(parede=.075), casco=None, z=z)
    c.girado('est_ouro', [(1.0, z + BEIRA - .02), (1.012, z + BEIRA - .02), (1.018, z + BEIRA - .03)], n=96)
    c.girado('est_borda', [(1.005, z + BEIRA - .015), (1.05, z + BEIRA - .05), (1.09, z + .1), (1.05, h)], n=96)

    for g in base.SAIDAS:  # golden line over each stretch of the wall
        a0 = math.degrees(g + base.MEIA)
        c.girado('est_ouro', [(.851, z + .03 + base.FUNDO + .072), (.851, z + .03 + base.FUNDO + .078), (.862, z + .03 + base.FUNDO + .078)], n=40, a0=a0, a1=a0 + 120 - math.degrees(2 * base.MEIA))
    # The rock: the height the bey stands at is the one of the game (src/content/arenas-3d.js, alturaDaRocha), with the folds under it.
    E = 1  # app measures: the kit makes them grow with the stadium
    RR, HR = .37 * .85 * E, .072 * E
    fundo = z + .03 * E
    n = 1024
    t, r = np.arctan2(y, x), np.hypot(x, y)
    # Plates with a crack between them, pulled down along the slope; three dry tones, as cel paint.
    rng = np.random.default_rng(5)
    placas = [(q * math.cos(k * math.tau / m + d), q * math.sin(k * math.tau / m + d), q) for q, m, d in ((.0, 1, 0), (.24, 6, .3), (.47, 11, .1), (.72, 17, .5), (.94, 23, .2)) for k in range(m)]
    centros = np.array([(px + rng.normal(0, .035), py + rng.normal(0, .035)) for px, py, _ in placas])
    torto = (K.ruido(n, 1.6, 15) - .5) * .16
    qx, qy = x + torto, y + (K.ruido(n, 1.6, 16) - .5) * .16
    d1, d2, dono = np.full((n, n), 9.), np.full((n, n), 9.), np.zeros((n, n), int)
    for k, (px, py) in enumerate(centros):
        ang = math.atan2(py, px)
        u, v = (qx - px) * math.cos(ang) + (qy - py) * math.sin(ang), -(qx - px) * math.sin(ang) + (qy - py) * math.cos(ang)
        dd = np.hypot(u * (.62 if k else 1), v * 1.25)
        perto = dd < d1
        d2 = np.where(perto, d1, np.minimum(d2, dd))
        dono, d1 = np.where(perto, k, dono), np.where(perto, dd, d1)
    fresta = 1 - K.suave(d2 - d1, .004, .032)
    tom = .56 + rng.uniform(-.2, .2, len(centros))[dono] + (K.ruido(n, 1.3, 17) - .5) * .5 + .12 * np.sin(24 * r + 3 * torto * 20) * K.suave(r, .5, .8) - .25 * K.suave(r, .7, 1)
    c.mat('rocha', img=K.paleta(np.clip(tom - .6 * fresta, 0, 1), ['#24100b', '#542317', '#823c24', '#a85c38', '#c88c60'], .85), rug=.95)
    aneis, voltas = 18, 120
    pts, uv = [(0, 0, fundo + HR)], [(.5, .5)]
    for i in range(1, aneis + 1):
        q = i / aneis * 1.06
        for k in range(voltas):
            a = k / voltas * math.tau
            irregular = 1 + .16 * noise.noise(K.Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, 4))) * K.suave(q, .5, 1)
            rr = q * irregular
            u = min(1, max(0, (1 - q) / .26))
            alto_ = HR * u * u * (3 - 2 * u)
            dobra = abs(noise.noise(K.Vector((math.cos(a) * 5, math.sin(a) * 5, q * 1.2)))) + .5 * abs(noise.noise(K.Vector((math.cos(a) * 11, math.sin(a) * 11, q * 2))))
            alto_ -= HR * .6 * dobra * K.suave(q, .25, .85) * (1 if q < 1 else 0)
            piso_ = .1785 * E * (rr * .37) ** 2
            pts.append((rr * RR * math.cos(a), rr * RR * math.sin(a), fundo + piso_ + (max(alto_, .004) if q < 1 else -.01)))
            uv.append((.5 + .5 * q / 1.06 * math.cos(a), .5 + .5 * q / 1.06 * math.sin(a)))
    fs = [(0, 1 + k, 1 + (k + 1) % voltas) for k in range(voltas)]
    for i in range(aneis - 1):
        for k in range(voltas):
            m = (k + 1) % voltas
            fs.append((1 + i * voltas + k, 1 + (i + 1) * voltas + k, 1 + (i + 1) * voltas + m, 1 + i * voltas + m))
    c.faces('rocha', pts, fs, uv)
    c.bladers(pontos=[(9.2, 0), (pe, 0), (P, h), (1.9, h)])
