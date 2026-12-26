"""Face that moves: bones for the jaw, the corners of the mouth, the brows and the lids, and a mouth that opens.

Nothing is animated here. The game poses these bones (src/render/expressao.js), with one expression for each
clip, so speech, a shout or a smile go over any animation. Coordinates in W (half the face), from the eyes.
"""
import math

import bmesh
from mathutils import Vector

import soltos

BOCA = -0.94  # height of the line of the mouth
CANTO = 0.215

g = lambda v, m, s: math.exp(-((v - m) / s) ** 2)
entre = lambda v, a, b: soltos.suave((v - a) / (b - a))


def lente(x, meia=0.235):
    """How much the mouth opens at x: all in the middle, nothing at the corners."""
    return math.sqrt(max(0.0, 1 - (abs(x) / meia) ** 2))


def pesos(rosto):
    """Weights of the skin of the head: what goes with the jaw and with the corners of the mouth."""
    L, alto = rosto.boca, BOCA + rosto.sobe

    def de(co):
        x, y, z = (co - rosto.c) / rosto.W
        if y > -0.05:
            return None
        frente = entre(-y, 0.05, 0.6)
        cheio = entre(-z, -alto + 0.06, -alto + 0.26)
        # Lower down more of the face goes along: cut at the width of the mouth, the cheek folded beside it.
        vai = lente(x / (L * (1 + 2.6 * entre(-z, -alto + 0.02, -alto + 0.34))))
        abre = entre(-z, -alto, -alto + 0.03) * (vai + (1 - vai) * cheio)
        # The lip comes all the way down, the chin only part of it: an open mouth in the anime takes the
        # place of the chin, and with the whole jaw turning the face grew a third longer.
        queixo = 1 - rosto.queixo_fica * entre(-z, -alto + 0.04, rosto.baixo * 0.97)
        m = abre * frente * (1 - entre(abs(x), 0.5, 0.95) * 0.7) * queixo
        w = {'face_mandibula': m}
        for s, l in ((1, 'l'), (-1, 'r')):
            w[f'face_canto_{l}'] = 0.75 * g(x, s * CANTO * L, 0.13) * g(z, alto + 0.02, 0.13) * (1 - 0.6 * m)
        return w
    return de


def boca(rosto, por, pecas, canto=0.0):
    """The line of the mouth is a flat opening, closed at rest; teeth and tongue wait folded inside of it."""
    L = rosto.boca
    linha = [(x * L, z + rosto.sobe) for x, z in ((-0.215, -0.932 + canto), (-0.07, -0.949), (0.09, -0.947), (0.222, -0.925 + canto))]  # `canto`: corners up (+) or down (-)

    def meio(x):
        for (a, za), (b, zb) in zip(linha, linha[1:]):
            if x <= b:
                return za + (zb - za) * max(0.0, (x - a) / (b - a))
        return linha[-1][1]

    def cortina(nome, x0, x1, fatias, camada, mat, espessura):
        """Rows of points (share of the opening) that the jaw spreads apart."""
        bm, n = bmesh.new(), 20
        x0, x1 = x0 * L, x1 * L
        linhas = []
        for k, f in enumerate(fatias):
            alto = espessura * (0.5 - k / (len(fatias) - 1))
            linhas.append([bm.verts.new(rosto._camada(x, meio(x) + alto * max(0.35, lente(x, 0.24 * L)), camada)) for x in (x0 + (x1 - x0) * i / n for i in range(n + 1))])
        for a, b in zip(linhas, linhas[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bm.normal_update()
        if sum(f.normal.y for f in bm.faces) > 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        por(nome, bm, mat)
        obj = pecas[-1]
        # The points know their row by index: at rest they all share one place.
        nomes = {b: obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b) for b in ('head', 'face_mandibula', 'face_canto_l', 'face_canto_r')}
        for v in obj.data.vertices:
            f, x = fatias[v.index // (n + 1)], (v.co.x - rosto.c.x) / rosto.W
            m = f * lente(x / L)
            w = {'face_mandibula': m, **{f'face_canto_{l}': 0.75 * g(x, s * CANTO * L, 0.13) * (1 - 0.6 * m) for s, l in ((1, 'l'), (-1, 'r'))}}
            for b, k in w.items():
                nomes[b].add([v.index], k, 'REPLACE')
            nomes['head'].add([v.index], max(0.0, 1 - sum(w.values())), 'REPLACE')
    cortina('boca', -0.215, 0.222, (0.0, 0.33, 0.67, 1.0), 1, 'boca', 0.026)
    cortina('dentes', -0.17, 0.175, (0.02, 0.02 + 0.11 * rosto.dentes, 0.02 + 0.22 * rosto.dentes), 1.3, 'dentes', 0.0004)
    cortina('lingua', -0.12 - 0.05 * (1 - rosto.dentes), 0.125 + 0.05 * (1 - rosto.dentes), (0.68 - 0.1 * (1 - rosto.dentes), 0.8 - 0.05 * (1 - rosto.dentes), 0.95), 1.2, 'lingua', 0.0004)


def palpebra(rosto, por, pecas, s, l, cima, baixo):
    """Upper lid: rolled up over the eye, it comes down as far as the lower one. `cima`, `baixo`: the two outlines."""
    def em(linha, x):
        linha = sorted(linha)
        for (a, za), (b, zb) in zip(linha, linha[1:]):
            if x <= b:
                return za + (zb - za) * max(0.0, (x - a) / (b - a))
        return linha[-1][1]
    x0, x1 = min(p[0] for p in cima), max(p[0] for p in cima)
    n, bm, linhas = 14, bmesh.new(), []
    xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
    vao = [max(0.0, em(cima, x) - em(baixo, x)) for x in xs]
    maior = max(vao)
    for f in (0.0, 0.34, 0.67, 1.0):
        linhas.append([bm.verts.new(rosto._camada(x, em(cima, x) + 0.012 - 0.006 * f, 7.4)) for x in xs])
    for a, b in zip(linhas, linhas[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    por(f'palpebra{s}', bm, 'palpebra')
    obj, osso = pecas[-1], f'face_palpebra_{l}'
    grupo = obj.vertex_groups.new(name=osso)
    for v in obj.data.vertices:
        w = (0.0, 0.34, 0.67, 1.0)[v.index // (n + 1)] * vao[v.index % (n + 1)] / maior
        grupo.add([v.index], w, 'REPLACE')
        obj.vertex_groups['head'].add([v.index], 1 - w, 'REPLACE')
    c, W = rosto.c, rosto.W
    meio = rosto.frente((x0 + x1) / 2, em(cima, (x0 + x1) / 2))
    soltos.osso(osso, 'head', meio, meio + Vector((0, 0, -maior * W)))  # as long as it has to come down
    return lambda co: {osso: vao[max(0, min(n, round(((co.x - c.x) / W - x0) / (x1 - x0) * n)))] / maior}


def ossos(rosto):
    c, W = rosto.c, rosto.W
    p = lambda x, y, z: c + Vector((x, y, z)) * W
    soltos.osso('face_mandibula', 'head', p(0, 0.05, -0.5), p(0, rosto.frente_y * 0.85, -1.05))
    for s, l in ((1, 'l'), (-1, 'r')):
        canto, sobr = rosto.frente(s * CANTO * rosto.boca, BOCA + rosto.sobe), rosto.frente(s * (rosto.olho_x + 0.02), 0.4)
        olho = rosto.frente(s * (rosto.olho_x - 0.01), -0.02)
        soltos.osso(f'face_olhar_{l}', 'head', olho, olho + Vector((0, 0, 0.1 * W)))
        soltos.osso(f'face_canto_{l}', 'head', canto, canto + Vector((0, 0, 0.1 * W)))
        soltos.osso(f'face_sobrancelha_{l}', 'head', sobr, sobr + Vector((0, 0, 0.1 * W)))
