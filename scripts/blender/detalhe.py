# Surface detail of the 3D characters (D-067), shared by all of them: fabric relief painted as
# tileable height maps (color + normal), folds sculpted in the clothes, and occlusion and tint
# painted per vertex. Runs inside Blender, imported by personagem.py.
import math
import random

import bmesh
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

N = 1024


def _suave(n, celulas, semente, cy=None):
    """Smooth tileable noise, 0 to 1."""
    rng = np.random.default_rng(semente)
    cy = cy or celulas
    g = rng.random((cy, celulas))

    def eixo(c):
        x = np.arange(n) * c / n
        i = x.astype(int)
        f = x - i
        return i % c, (i + 1) % c, f * f * (3 - 2 * f)
    x0, x1, fx = eixo(celulas)
    y0, y1, fy = eixo(cy)
    a = g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx
    b = g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx
    return a * (1 - fy[:, None]) + b * fy[:, None]


def altura(tipo, n=N):
    """Height of the fabric, 0 to 1. The patterns are 5 to 12 mm wide (a tile is 24 cm): any finer
    and they vanish at the size the character has on screen."""
    y, x = np.mgrid[0:n, 0:n] / n
    onda = lambda v, k: 0.5 + 0.5 * np.cos(2 * math.pi * v * k)
    if tipo == 'ripstop':  # windbreaker: fine weave and a grid of thicker threads
        fio = np.maximum(onda(x, 24) ** 14, onda(y, 24) ** 14)
        return 0.15 + 0.34 * onda(x + y, 72) * onda(x - y, 72) + 0.13 * fio + 0.34 * _suave(n, 110, 1, 40)
    if tipo == 'sarja':  # shorts: diagonal twill
        return 0.2 + 0.5 * onda(x + y, 40) + 0.16 * onda(x - y, 80) + 0.2 * _suave(n, 60, 2)
    if tipo == 'canelado':  # leggings and wristband: ribs
        return 0.15 + 0.65 * onda(x, 36) ** 0.7 + 0.14 * onda(y, 72)
    if tipo == 'tela':  # sneakers: mesh with holes
        linha = np.floor(y * 40)
        d = np.hypot(((x * 40 + 0.5 * (linha % 2)) % 1) - 0.5, ((y * 40) % 1) - 0.5)
        return np.clip((d - 0.16) / 0.16, 0, 1) * 0.75 + 0.2 * _suave(n, 30, 3)
    if tipo == 'borracha':
        return 0.4 + 0.35 * (onda(y, 60) > 0.5) + 0.2 * _suave(n, 120, 4)
    if tipo == 'raspado':  # stubble: short strokes
        return 0.55 * _suave(n, 200, 5, 60) + 0.45 * _suave(n, 90, 6, 30)
    if tipo == 'cabelo':  # strands along v
        fios = 0.36 * _suave(n, 14, 7, 1) + 0.32 * _suave(n, 64, 8, 2) + 0.32 * _suave(n, 190, 9, 3)  # tufts, then strands about 1 mm wide
        return (fios - fios.min()) / np.ptp(fios)
    if tipo == 'pele':
        return 0.5 * _suave(n, 14, 10) + 0.3 * _suave(n, 60, 11) + 0.2 * _suave(n, 180, 12)
    raise ValueError(tipo)


# Fabric of each material: pattern, how much the grooves darken the color, relief of the normals.
TECIDO = {
    'jaqueta': ('ripstop', 0.24, 2.0), 'painel': ('ripstop', 0.14, 1.6), 'calca': ('sarja', 0.62, 2.4),
    'legging': ('canelado', 0.7, 2.6), 'faixa': ('canelado', 0.34, 2.2), 'tenis': ('tela', 0.3, 2.2),
    'sola': ('borracha', 0.24, 1.4), 'raspado': ('raspado', 0.85, 1.6), 'cabelo': ('cabelo', 0.62, 1.5),
    'pele': ('pele', 0.14, 0.4),
}


def cor_do_tecido(tipo, forca, base, luz=None, n=N):
    """sRGB image: the base color, darker in the grooves, with slow stains of wear."""
    h = altura(tipo, n)
    f = 1 + (h - h.mean()) * forca + (0.04 if tipo == 'pele' else 0.16) * (_suave(n, 5, 20) - 0.5)
    img = np.tile(np.array(base), (n, n, 1)) * f[..., None]
    if tipo == 'cabelo':
        # Lighter strands and a broken band of shine across the lock.
        v = np.mgrid[0:n, 0:n][0] / n
        brilho = np.clip((h - 0.52) / 0.3, 0, 1) * np.exp(-((v - 0.42 - 0.12 * (_suave(n, 9, 21, 1) - 0.5)) / 0.17) ** 2)
        mistura = np.clip(0.85 * brilho + 0.25 * np.clip((h - 0.7) / 0.3, 0, 1), 0, 1)[..., None]
        img = img * (1 - mistura) + np.array(luz) * mistura
    return np.clip(img, 0, 1)


def normal_do_tecido(tipo, relevo, n=N):
    """Tangent space normal map (OpenGL, as glTF wants) of the height."""
    h = altura(tipo, n) * relevo
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.2
    v = np.dstack((-dx, -dy, np.ones_like(h)))
    return v / np.linalg.norm(v, axis=2, keepdims=True) * 0.5 + 0.5


def dobras(bm, osso, regiao, ctx, ao_longo):
    """Folds sculpted in the clothes, where the cloth is squeezed: elbow, waist, crotch, knee and
    ankle. The cloth is subdivided first: the body mesh is too coarse for a 3 cm fold."""
    pano = [f for f in bm.faces if regiao(f) in ('jaqueta', 'painel', 'contorno', 'calca', 'legging')]
    bmesh.ops.subdivide_edges(bm, edges=list({e for f in pano for e in f.edges if e.calc_length() > 0.009}), cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    macios = [v for v in bm.verts if v.link_faces and all(regiao(f) in ('jaqueta', 'calca', 'legging') for f in v.link_faces) and not v.is_boundary]
    bmesh.ops.smooth_vert(bm, verts=macios, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    crista = lambda x: (1 - abs(math.sin(x))) ** 1.6  # sharp crest, wide valley: how cloth folds
    entre = lambda v, a, b: max(0.0, min(1.0, (v - a) / (b - a)))
    barra, bermuda, quadril = ctx['barra_jaqueta'], ctx['barra_bermuda'], ctx['quadril']
    mover = {}
    for v in bm.verts:
        if not v.link_faces or v.is_boundary:
            continue
        reg, b, co = regiao(v.link_faces[0]), osso(v), v.co
        if reg not in ('jaqueta', 'painel', 'contorno', 'calca', 'legging') or b is None:
            continue
        r = noise.noise(co * 9)
        falha = entre(noise.noise(co * 6 + Vector((7, 3, 1))), -0.35, 0.25)  # folds start and end
        g = math.atan2(co.y, co.x)
        h = 0.0
        if reg == 'legging':
            t = ao_longo(ctx, 'calf_' + ('l' if co.x > 0 else 'r'), co)
            aperto = math.exp(-((t - 0.02) / 0.09) ** 2) + 0.9 * math.exp(-((t - 0.95) / 0.1) ** 2)
            h = 0.005 * aperto * crista(t * 42 + 2 * math.sin(g * 2) + r * 3)
        elif reg == 'calca':
            lado = math.copysign(1.0, co.x)
            dx, dz = abs(co.x) - 0.005, co.z - (quadril - 0.06)
            raio = math.hypot(dx, dz)
            leque = math.exp(-((raio - 0.07) / 0.07) ** 2) * crista(math.atan2(dz, dx + 0.02) * 5.5 + r * 2)
            queda = entre(quadril - co.z, 0.03, quadril - bermuda) * crista(math.atan2(co.y, co.x - lado * 0.1) * 3 + r * 2.5)
            h = 0.011 * leque * falha + 0.009 * queda * entre(co.z, bermuda + 0.004, bermuda + 0.03)
        elif b.startswith(('upperarm_', 'lowerarm_')):
            t = ao_longo(ctx, 'upperarm_' + b[-1], co)
            h = 0.0125 * entre(t, 0.35, 0.9) * falha * crista(t * 17 + 1.6 * math.sin(g * 2 + 1) + r * 2.4)
        else:
            cintura = math.exp(-((co.z - barra - 0.07) / 0.06) ** 2) * entre(co.z, barra + 0.004, barra + 0.03)
            puxa = math.exp(-((co.z - barra - 0.25) / 0.08) ** 2) * entre(abs(co.x), 0.02, 0.09)
            h = (0.0105 * cintura * crista(co.z * 52 + 1.8 * math.sin(g * 3) + r * 3) * falha
                 + 0.0095 * puxa * crista((co.z + 0.9 * abs(co.x)) * 44 + r * 2) * falha)
        if h > 1e-5:
            mover[v] = v.normal * h
    for v, d in mover.items():
        v.co += d
    bm.normal_update()


def pintar_vertices(corpo, rosto, raio=0.11, raios=40):
    """Vertex colors, multiplied by the texture: ambient occlusion in the creases and under the
    parts, blush on the skin and hair that is darker at the root."""
    me = corpo.data
    vs = [v.co.copy() for v in me.vertices]
    bvh = BVHTree.FromPolygons(vs, [p.vertices[:] for p in me.polygons])
    nomes = [m.name.split('.')[0] for m in me.materials]
    mat = [None] * len(vs)
    for p in me.polygons:
        for i in p.vertices:
            mat[i] = nomes[p.material_index]
    rng = random.Random(7)
    esfera = []
    while len(esfera) < raios:
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
        if 0.05 < d.length <= 1:
            esfera.append(d.normalized())
    uv = me.uv_layers['UVMap'].data
    fio = {}
    for l in me.loops:
        if mat[l.vertex_index] == 'cabelo':
            fio[l.vertex_index] = min(fio.get(l.vertex_index, 9), uv[l.index].uv.y)
    c, W = rosto.c, rosto.W
    g = lambda a, b, s: math.exp(-((a - b) / s) ** 2)
    sem = ('gola', 'olho', 'iris_luz', 'contorno', 'olho_sombra')
    fecho = []
    for i, co in enumerate(vs):
        if mat[i] in sem:
            fecho.append(1.0)
            continue
        n = me.vertices[i].normal
        perto = 0.0
        for d in esfera:
            d = d if d.dot(n) > 0 else -d
            hit = bvh.ray_cast(co + n * 0.004, d, raio)
            if hit[0] is not None:
                perto += (1 - hit[3] / raio) ** 0.7
        fecho.append(1 - min(1.0, perto / raios * 1.25))
    # One pass over the edges, so single rays do not leave specks.
    soma, conta = list(fecho), [1] * len(vs)
    for e in me.edges:
        a, b = e.vertices
        soma[a] += fecho[b]
        soma[b] += fecho[a]
        conta[a] += 1
        conta[b] += 1
    # Cavity: the valley of a fold is darker than its crest.
    vale = [0.0] * len(vs)
    for e in me.edges:
        a, b = e.vertices
        d = vs[b] - vs[a]
        if d.length > 1e-6:
            vale[a] += d.dot(me.vertices[a].normal) / d.length
            vale[b] -= d.dot(me.vertices[b].normal) / d.length
    pano = ('jaqueta', 'painel', 'calca', 'legging', 'tenis')
    camada = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
    for i, co in enumerate(vs):
        k = soma[i] / conta[i] if mat[i] not in sem else 1.0
        if mat[i] in pano:
            k = max(0.0, min(1.0, k * 0.93 - 3.2 * vale[i] / max(1, conta[i] - 1)))
        if mat[i] in ('pele', 'pele_sombra'):
            escuro = Vector((0.52, 0.25, 0.2))
        elif mat[i] == 'painel':
            escuro = Vector((0.4, 0.36, 0.4))
        else:
            escuro = Vector((0.24, 0.22, 0.32))
        cor = escuro.lerp(Vector((1, 1, 1)), k)
        if mat[i] == 'pele':
            p = (co - c) / W
            rubor = 0.0
            if p.length < 3:
                x = abs(p.x)
                rubor = (0.75 * g(x, 0.62, 0.26) * g(p.z, -0.52, 0.2) + 0.7 * g(x, 0, 0.17) * g(p.z, -0.55, 0.13)) * (p.y < 0)
                rubor += 0.6 * (x > 1.0) * g(p.z, -0.2, 0.5) + 0.35 * g(x, 0, 0.3) * g(p.z, -1.02, 0.08) * (p.y < 0)
            elif co.z < c.z - 4 * W:
                rubor = 0.3 + 0.3 * noise.noise(co * 60)  # hands: warmer than the arms
            cor = Vector((cor.x, cor.y * (1 - 0.24 * rubor), cor.z * (1 - 0.3 * rubor)))
            if p.length < 3 and p.y < 0:  # the light of the game flattens the face from the front
                f = rosto.afundado(p.x, p.z)
                cor = Vector((cor.x * (1 - 0.2 * f), cor.y * (1 - 0.3 * f), cor.z * (1 - 0.32 * f)))
        elif mat[i] == 'cabelo':
            cor *= 0.62 + 0.38 * min(1.0, fio.get(i, 1) / 0.45)
        camada.data[i].color = (*[max(0.0, min(1.0, x)) for x in cor], 1.0)
    me.color_attributes.active_color = camada
    me.color_attributes.render_color_index = list(me.color_attributes).index(camada)
