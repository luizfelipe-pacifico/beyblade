"""The bey the character carries (D-083): own design, in the three layers of a real one.

Energy layer with hooked blades on top, metal disc in the middle and driver with the tip below.
`bey` in personagens-3d.json changes the number and the shape of the blades; colors are `bey`
(blades), `bey_detalhe` (plates and driver), `metal` and `grafite`. Meters, axis on Z, in the frame of
the launcher; no wider than RAIO, so it fits the pouch and clears the hand.
"""
import math

from mecanica import engrenagem, mover, parafuso, pilha, placa, poligono, relevo_polar, vazada, virar

RAIO = 0.043
# One blade, in shares of its turn and of the radius: it climbs, hooks at the point and falls at once.
LAMINA = ((0.0, 0.62), (0.14, 0.68), (0.36, 0.84), (0.60, 1.0), (0.625, 0.90), (0.635, 0.78), (0.72, 0.80), (0.745, 0.67), (0.88, 0.635))
# Section of the layer: share of the radius, then height. A step near the rim and another at the core.
CAMADA = ((1.0, -0.0272), (0.95, -0.0254), (0.80, -0.0247), (0.77, -0.0229), (0.53, -0.0216), (0.525, -0.0256), (0.36, -0.0256))
# What is cut into each blade or raised on it: (from, to) of its turn, (from, to) of the radius, depth, material.
CORTES = (  # few different borders: each one is a line of the mesh all the way around
    (0.04, 0.07, 0.58, 0.92, -0.0022, 'grafite'), (0.10, 0.13, 0.58, 0.92, -0.0022, 'grafite'),
    (0.17, 0.31, 0.58, 0.75, -0.0052, 'grafite'),  # deep window down to the disc
    (0.17, 0.31, 0.82, 0.92, 0.0008, 'bey_detalhe'),
    (0.36, 0.53, 0.58, 0.75, -0.0030, 'bey_detalhe'), (0.36, 0.53, 0.82, 0.92, -0.0018, 'grafite'),
    (0.565, 0.605, 0.58, 0.985, 0.0010, 'metal'),  # blade edge
    (0.66, 0.71, 0.58, 0.92, -0.0026, 'grafite'), (0.80, 0.93, 0.58, 0.82, -0.0014, 'bey_detalhe'),
)
DENTE = ((0.0, 0.87), (0.10, 1.0), (0.58, 1.0), (0.68, 0.87))


def pecas(cfg=None):
    """[(name, material, bmesh)] of the whole bey, centered on its axis."""
    cfg = cfg or {}
    n, perfil = cfg.get('laminas', 3), [tuple(p) for p in cfg.get('lamina', LAMINA)]
    itens = [(f'bey_camada_{m}', m, bm) for m, bm in relevo_polar(n, perfil, RAIO, CAMADA, -0.0312, CORTES, 'bey').items()]
    # Under the blades: hollow, with ribs.
    itens += [(f'bey_avesso_{m}', m, bm) for m, bm in relevo_polar(n, perfil, RAIO, ((1.0, -0.0312), (0.93, -0.0318), (0.45, -0.0318)), -0.0300, (
        (0.10, 0.24, 0.80, 0.90, -0.0020, 'grafite'), (0.30, 0.44, 0.80, 0.90, -0.0020, 'grafite')), 'bey').items()]
    passo, meio = 2 * math.pi / n, lambda x, k: next(r + (rb - r) * (x - a) / (b - a) for (a, r), (b, rb) in zip(perfil, perfil[1:]) if a <= x <= b) * k * RAIO
    for i in range(n):  # screws at the bottom of the windows, a stud on each plate
        for x, k, z, r in ((0.24, 0.655, -0.0278, 0.0022), (0.445, 0.665, -0.0254, 0.0018), (0.445, 0.875, -0.0270, 0.0012)):
            a = (i + x) * passo
            itens += [(f'bey_parafuso{i}{x}{k}{m}', m, bm) for m, bm in parafuso((math.cos(a) * meio(x, k), math.sin(a) * meio(x, k), z), r)]
    # Core: a deep well with the slots of the launcher prongs around the chip and its gem.
    anel, fundos = vazada(engrenagem(6, 0.0212, 0.0188, 0.6), [(poligono(12, 0.0158, 15), 0.0042)], -0.0250, -0.0202, 0.0009)
    itens += [('bey_anel', 'grafite', anel), ('bey_poco', 'metal', fundos[0])]
    chip, fundos = vazada(poligono(6, 0.0112), [(poligono(6, 0.0082, 0), 0.0016)], -0.0245, -0.0192, 0.0008)
    itens += [('bey_chip', 'bey_detalhe', chip), ('bey_chip_fundo', 'grafite', fundos[0]),
              ('bey_gema', 'bey', pilha(poligono(6, 0.0066), ((1, -0.0209), (1, -0.0196), (0.5, -0.0182))))]
    for i in range(6):  # studs of the ring
        a = math.radians(60 * i + 18)
        itens.append((f'bey_pino{i}', 'metal', mover(placa(poligono(6, 0.0012), -0.0204, -0.0195, 0.0003, 0), (math.cos(a) * 0.0184, math.sin(a) * 0.0184, 0))))
    # Metal disc: toothed, heavy at the rim, with windows on the side that is seen from below.
    itens.append(('bey_disco', 'metal', pilha(engrenagem(9, 0.0352, 0.0306, 0.58), ((1, -0.0356), (1, -0.0338), (0.94, -0.0326), (0.6, -0.0320)))))
    itens += [(f'bey_disco_{m}', m, bm) for m, bm in relevo_polar(9, DENTE, 0.0352, ((1.0, -0.0380), (0.94, -0.0394), (0.62, -0.0406), (0.40, -0.0406)), -0.0352, (
        (0.18, 0.50, 0.72, 0.86, -0.0030, 'grafite'), (0.74, 0.92, 0.72, 0.86, 0.0006, 'metal')), 'metal').items()]
    # Driver: toothed collar, stepped faceted cone with cut slots and a small tip.
    colar, fundos = vazada(engrenagem(12, 0.0200, 0.0176, 0.5), [(poligono(18, 0.0158), 0.0024)], 0.0398, 0.0442, 0.0009)
    itens += [('bey_colar', 'bey_detalhe', virar(colar)), ('bey_colar_fundo', 'grafite', virar(fundos[0]))]
    itens += [(f'bey_cone_{m}', m, bm) for m, bm in relevo_polar(6, ((0.0, 1.0), (0.5, 0.94)), 0.0142, ((1.0, -0.0452), (0.86, -0.0470), (0.80, -0.0470), (0.56, -0.0504), (0.50, -0.0504), (0.30, -0.0524)), -0.0416, (
        (0.14, 0.36, 0.58, 0.78, -0.0022, 'metal'),), 'grafite').items()]
    itens.append(('bey_ponta', 'metal', pilha(poligono(10, 0.0048), ((0.45, -0.0560), (0.8, -0.0549), (1, -0.0540), (1, -0.0512)))))
    for i in range(3):  # ribs that hold the driver
        aleta = placa([(0.0045, -0.0013), (0.0140, -0.0013), (0.0166, 0.0), (0.0140, 0.0013), (0.0045, 0.0013)], -0.0496, -0.0425, 0.0005)
        for v in aleta.verts:  # it narrows with the cone
            if v.co.z < -0.046 and v.co.x > 0.01:
                v.co.x -= 0.0056
        itens.append((f'bey_aleta{i}', 'bey_detalhe', mover(aleta, graus=120 * i + 45)))
    return itens
