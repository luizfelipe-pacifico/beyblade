"""Dragoon, from the project's own drawing (pesquisa-bakuten/feras-bit/dragoon): serpent dragon rising from its coil."""
import numpy as np
from escultura import Corpo, Fios, V, _escama, material, pele, rgb, unir

P = dict(azul='#2a6fd1', azul2='#1a449a', ventre='#43d3c8', ventre2='#2a98a0', juba='#eef7ff', juba2='#a8c4e8',
         chifre='#f4e3b0', chifre2='#c79f55', garra='#eef2f8', boca='#6d1630', olho='#ff2f4a')
C = {k: rgb(v) for k, v in P.items()}


def pinta_corpo(s, ang, p, n):
    """Blue back with darker rows, turquoise belly in plates."""
    lado = np.abs(ang)
    cor = C['azul'] + (C['azul2'] - C['azul']) * np.clip(1 - lado / 0.9, 0, 1)[:, None] * 0.8
    ventre = np.clip((lado - 2.12) / 0.07, 0, 1)
    placa = (s * 34) % 1
    tom = C['ventre2'] + (C['ventre'] - C['ventre2']) * np.clip(placa * 4, 0, 1)[:, None]
    # Scales on the back, one wide plate per ring on the belly.
    alto = _escama(s * 4.4, ang * 0.13, 0.05) * (1 - ventre) * 0.7 + ventre * (0.4 + 0.6 * placa) * np.clip((1 - placa) * 8, 0, 1) * 1.3
    return cor * (1 - ventre[:, None]) + tom * ventre[:, None], alto


def liso(cor, escuro=None, forca=0.5):
    def f(s, ang, p, n):
        c = np.tile(C[cor], (len(s), 1))
        if escuro:
            c = c + (C[escuro] - c) * np.clip(-n[:, 2] * 0.5 + 0.3, 0, 1)[:, None] * forca
        return c, None
    return f


def cabeca(s, ang, p, n):
    """Dark crown, light under the jaw, small scales."""
    c = C['azul'] + (C['azul2'] - C['azul']) * np.clip(n[:, 2] * 1.3 - .25, 0, 1)[:, None] * .75
    baixo = np.clip((-n[:, 2] - .45) / .15, 0, 1) * (p[:, 2] < 1.60)
    c = c + (C['ventre'] - c) * baixo[:, None]
    return c, _escama(p[:, 1] + 2, np.arctan2(p[:, 0], p[:, 2] - 1.62) * .085, .021) * .32 * (1 - baixo)


def fazer(tex=2048):
    c = Corpo(0.0065)
    # Tail behind → coil on the floor → trunk → neck. (x, y, z, half width, half height) and the dorsal direction.
    espinha = [(0.60, 0.42, 1.36, .020, .020), (0.80, 0.42, 1.30, .036, .036), (0.86, 0.40, 1.04, .056, .058), (0.80, 0.34, 0.66, .078, .082),
               (0.60, 0.16, 0.30, .105, .108), (0.24, -0.16, 0.135, .128, .128), (-0.16, -0.22, 0.14, .14, .138), (-0.36, 0.04, 0.17, .148, .145),
               (-0.14, 0.27, 0.27, .150, .152), (0.10, 0.18, 0.50, .148, .150), (0.07, 0.03, 0.80, .152, .145), (0.0, -0.02, 1.06, .178, .150),
               (-0.02, 0.02, 1.28, .128, .120), (-0.02, 0.02, 1.46, .092, .098), (-0.01, -0.06, 1.62, .088, .094)]
    dorso = [(0, 0, 1), (.6, 0, .8), (1, .2, .1), (1, 0, 0), (.7, .1, .7), (.15, -.2, 1), (-.2, -.2, 1), (-.6, 0, .8), (-.2, .8, .6), (.3, 1, .1), (.1, 1, 0), (0, 1, .1), (0, 1, 0), (0, 1, 0), (0, 1, .3)]
    e = c.tubo(espinha, dorso, n=260, k=0.012, pinta=pinta_corpo)

    azul = liso('azul', 'azul2')
    # Head: skull, muzzle, lower jaw hanging open, cheeks and brows.
    c.bola((0, -0.12, 1.70), (.098, .082, .125), k=0.05, pinta=cabeca)
    c.tubo([(0, -0.14, 1.705, .090, .062), (0, -0.25, 1.690, .070, .050), (0, -0.36, 1.672, .062, .043), (0, -0.425, 1.660, .050, .032)], (0, 0, 1), 26, 0.03, cabeca)
    c.tubo([(0, -0.10, 1.640, .075, .035), (0, -0.20, 1.590, .060, .028), (0, -0.31, 1.545, .048, .022), (0, -0.375, 1.525, .036, .017)], (0, 0, 1), 24, 0.018, cabeca)
    c.bola((0, -0.408, 1.692), (.040, .022, .030), k=0.02, pinta=cabeca)
    for x in (-1, 1):
        c.bola((x * .070, -0.10, 1.655), (.040, .050, .060), k=0.03, pinta=cabeca)
        c.tubo([(x * .028, -0.290, 1.722, .012, .012), (x * .062, -0.215, 1.752, .021, .017), (x * .090, -0.13, 1.782, .021, .018), (x * .112, -0.02, 1.815, .008, .009)], (0, 0, 1), 16, 0.012, cabeca)
        c.tubo([(x * .062, -0.245, 1.700, .009, .008), (x * .084, -0.19, 1.700, .011, .009), (x * .090, -0.13, 1.725, .009, .008)], (0, 0, 1), 12, 0.010, cabeca)  # lower lid
        c.tubo([(x * .020, -0.30, 1.722, .010, .008), (x * .026, -0.37, 1.706, .012, .010), (x * .026, -0.42, 1.690, .008, .008)], (0, 0, 1), 12, 0.012, cabeca)
        c.bola((x * .024, -0.432, 1.696), (.009, .008, .012), corte=True, k=0.006)
        c.bola((x * .078, -0.196, 1.728), (.022, .018, .034), corte=True, k=0.006)

    # Arms: shoulder, biceps, elbow, forearm, open hand.
    maos = []
    for x, cot, pun, d in ((-1, (-.40, .02, .90), (-.52, -.25, 1.04), (-.30, -.80, .30)), (1, (.40, .04, .90), (.55, -.20, 1.08), (.35, -.70, .45))):
        cot, pun, d = V(*cot), V(*pun), unir(V(*d))
        omb = V(x * .155, -0.02, 1.13)
        c.bola(omb, (.080, .085, .080), k=0.05, pinta=azul)
        m1, m2 = omb * .5 + cot * .5, cot * .62 + pun * .38
        c.tubo([(*omb, .066, .068), (*(m1 + V(0, -.012, .012)), .062, .066), (*cot, .046, .048), (*m2, .054, .056), (*pun, .034, .032)], (x * .3, .4, 1), 40, 0.02, pinta_braco)
        palma = pun + d * .055
        c.bola(palma, (.050, .028, .050), costas=(x * .2, .5, .8), eixo=d, k=0.018, pinta=azul)
        maos.append((x, pun, d, palma))

    dentes = Fios('marfim', material('marfim', .3))
    azulados = Fios('espinhos', material('espinhos', .38))
    juba = Fios('juba', material('juba', .55))
    olhos = Fios('olhos', material('olhos', .15))
    boca = Fios('boca', material('boca', .35))

    for x, pun, d, palma in maos:
        lado = unir(np.cross(d, V(x * .2, .5, .8)))
        cima = np.cross(lado, d)
        for i, (a, l) in enumerate(((-.75, .085), (-.25, .105), (.25, .105), (.80, .080))):
            r = unir(d * np.cos(a) + lado * np.sin(a))
            q = [palma + r * .030, palma + r * (.030 + l * .5) + cima * .016, palma + r * (.030 + l) - cima * .004]
            c.tubo([(*q[0], .020, .020), (*q[1], .018, .018), (*q[2], .014, .014)], cima, 14, 0.010, azul)
            u = q[2] - r * .008
            dentes.fio([(*u, .0145, .0145), (*(u + r * .035 - cima * .004), .011, .012), (*(u + r * .078 - cima * .034), .0012, .0012)], [P['juba2'], P['garra'], P['garra']], cima)

    for x, cot in ((-1, V(-.40, .02, .90)), (1, V(.40, .04, .90))):
        for i in range(3):
            b0 = cot + V(-x * .035 * (i - 1), .02, .005 * i)
            azulados.fio([(*b0, .010, .026), (*(b0 + V(x * .02, .055, -.035)), .007, .016), (*(b0 + V(x * .05, .125 - .02 * i, -.045)), .001, .001)], [P['ventre2'], P['ventre'], '#9ff2ea'], (0, 0, 1), n=8, lados=8)
    # Teeth along both jaws, fangs in front.
    for x in (-1, 1):
        for i in range(8):
            f = i / 7
            g = .052 if i == 1 else .036 if i == 0 else .027 + .007 * (i % 2)
            y = -.405 + f * .20
            dentes.fio([(x * (.036 + .026 * f), y, 1.642 + .012 * f, .0085, .0095), (x * (.037 + .026 * f), y - .003, 1.642 + .012 * f - g, .0010, .0010)], [P['garra']], n=6, lados=8)
            if i < 7:
                y2 = -.362 + f * .16
                dentes.fio([(x * (.028 + .024 * f), y2, 1.538 + .055 * f, .0075, .0085), (x * (.029 + .024 * f), y2 - .004, 1.538 + .055 * f + g * .8, .0010, .0010)], [P['garra']], n=6, lados=8)
    boca.fio([(0, -.12, 1.625, .040, .010), (0, -.22, 1.600, .032, .010), (0, -.33, 1.562, .022, .008), (0, -.385, 1.572, .008, .004)], ['#4a0d20', '#b03050', '#c84a62'], (0, 0, 1))
    boca.fio([(0, -.10, 1.655, .050, .030), (0, -.17, 1.645, .050, .026), (0, -.24, 1.642, .046, .012)], [P['boca']], (0, 0, 1))

    # Horns with rings, whiskers, eyes.
    for x in (-1, 1):
        dentes.fio([(x * .055, -.055, 1.765, .026, .026), (x * .085, .06, 1.845, .023, .023), (x * .120, .20, 1.895, .017, .017), (x * .130, .36, 1.955, .010, .010), (x * .115, .47, 2.045, .0015, .0015)],
                   [P['chifre2'], P['chifre2'], P['chifre'], P['chifre'], '#fff6da'], n=34, aneis=.07, lados=14)
        juba.fio([(x * .050, -.405, 1.675, .0065, .0065), (x * .130, -.470, 1.690, .0065, .0065), (x * .205, -.470, 1.600, .0055, .0055), (x * .215, -.440, 1.470, .004, .004), (x * .270, -.450, 1.370, .001, .001)], [P['juba2'], P['juba'], P['juba']], n=30, lados=8)
        olhos.olho((x * .0665, -.192, 1.7255), .0215, (x * .55, -.83, 0), P['olho'])
        boca.fio([(x * .0845, -.200, 1.7385, .0015, .003), (x * .0872, -.201, 1.7255, .0025, .0045), (x * .0845, -.200, 1.7125, .0015, .003)], ['#160008'], (0, 1, 0), n=8, lados=8)

    # Mane: flat locks in three layers from the crown and cheeks down the neck.
    r = np.random.default_rng(3)
    for camada, (zb, raio, comp, qtd) in enumerate(((1.755, .070, .40, 15), (1.700, .086, .38, 17), (1.630, .092, .35, 17), (1.550, .090, .30, 17))):
        for i in range(qtd):
            a = np.pi * (-.10 + 1.20 * i / (qtd - 1))  # from one cheek, around the nape, to the other
            fora = V(np.cos(a), np.sin(a), 0)
            b0 = V(0, -.055 + .02 * camada, zb + r.uniform(-.012, .012)) + fora * V(raio, raio * .95, 0)
            l = comp * r.uniform(.70, 1.18)
            a += r.uniform(-.07, .07)
            q = [b0 - fora * .02, b0 + fora * l * .13 + V(0, .015, -l * .07), b0 + fora * l * .27 + V(0, .04, -l * .33), b0 + fora * l * .40 + V(0, .07, -l * .70), b0 + fora * l * (.50 + .24 * (i % 2)) + V(0, .09 + .05 * (i % 3), -l * r.uniform(.80, 1.10))]
            juba.fio([(*q[0], .018, .010), (*q[1], .026, .012), (*q[2], .024, .011), (*q[3], .014, .008), (*q[4], .001, .001)], [P['juba2'], P['juba'], P['juba'], P['juba2']], fora + V(0, 0, .8), n=12, lados=8)

    # Dorsal spines, tallest on the trunk; tuft at the tip of the tail.
    for i in range(36):
        f = .05 + .87 * i / 35
        p, n, b, t, rr = e.em(f)
        h = .050 + .055 * np.sin(np.pi * min(1, f / .9)) ** 2
        azulados.fio([(*(p + n * (rr[1] - .014) + t * .03), .010, .030), (*(p + n * (rr[1] + h * .5) - t * .004), .007, .018), (*(p + n * (rr[1] + h) - t * .055), .001, .001)], [P['ventre2'], P['ventre'], '#9ff2ea'], t, n=8, lados=8)
    p, n, b, t, rr = e.em(0)
    for i in range(7):
        a = 2 * np.pi * i / 7
        g = b * np.cos(a) + n * np.sin(a)
        q = p + g * .008
        juba.fio([(*(q + t * .03), .016, .012), (*(q - t * .07 + g * .055), .028, .012), (*(q - t * .15 + g * .075 + V(0, 0, -.03)), .020, .009), (*(q - t * .25 + g * .050 + V(0, 0, -.09)), .001, .001)], [P['juba2'], P['juba'], P['juba2']], g, n=14)
    return [pele(c, 52000, tex, .0075, tipo='escama'), *[f.objeto() for f in (dentes, azulados, juba, olhos, boca)]]


def pinta_braco(s, ang, p, n):
    lado = np.abs(ang)
    cor = C['azul'] + (C['azul2'] - C['azul']) * np.clip(1 - lado / 1.1, 0, 1)[:, None] * .7
    return cor, _escama(s * .55, ang * .055, .030) * np.clip(1 - (lado - 2.0) / .5, 0, 1) * .8
