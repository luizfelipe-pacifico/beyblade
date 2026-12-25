"""Hard surface tools for the machined parts, launcher and bey (D-083).

The body has no corners; these parts are all corners. Everything here is a flat plate, a chamfer or a
gear, and `quinas` marks the edges that must stay sharp in the light. Each part brings its own UVs,
projected from the side each face looks at, so the texture never stretches on the top faces.
"""
import math

import bmesh
from mathutils import Matrix, Vector

# Materials of machined parts: sharp edges and their own UVs. The first ones are equal for every character.
CORES = {'grafite': '#343a47', 'metal': '#b9c0c9'}
DUROS = ('lancador', 'lancador_detalhe', 'bey', 'bey_detalhe', *CORES)
QUINA = math.radians(24)  # two faces that turn more than this meet in a sharp edge
LADRILHO = 0.12  # meters per texture tile: small parts seen from close


def fechar(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def mover(bm, pos=(0, 0, 0), graus=0.0, eixo='Z'):
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)) @ Matrix.Rotation(math.radians(graus), 4, eixo), verts=bm.verts)
    return bm


def pilha(contorno, camadas):
    """Solid through layers of the same outline: [(scale, z)] from the bottom to the top."""
    bm = bmesh.new()
    aneis = [[bm.verts.new((x * k, y * k, z)) for x, y in contorno] for k, z in camadas]
    n = len(contorno)
    for a, b in zip(aneis, aneis[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(aneis[0])
    bm.faces.new(aneis[-1])
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return fechar(bm)


def recuar(contorno, d):
    """Outline moved inward by `d` meters, corners kept: a chamfer of even width."""
    n, area = len(contorno), sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(contorno, contorno[1:] + contorno[:1]))
    s, saida = (1 if area > 0 else -1), []
    for i in range(n):
        p, a, b = Vector(contorno[i]), Vector(contorno[i - 1]), Vector(contorno[(i + 1) % n])
        na, nb = ((lambda t: Vector((-t.y, t.x)) * s)((v - u).normalized()) for u, v in ((a, p), (p, b)))
        m = na + nb
        m = m / max(0.35, m.dot(na)) if m.length > 1e-6 else na
        saida.append(tuple(p + m * d))
    return saida


def placa(contorno, z0, z1, chanfro=0.001, embaixo=None):
    """Flat plate cut in the XY outline, with an even chamfer above and below."""
    embaixo = chanfro if embaixo is None else embaixo
    niveis = []
    if embaixo:
        niveis.append((recuar(contorno, embaixo), z0))
    niveis += [(contorno, z0 + embaixo), (contorno, z1 - chanfro)]
    if chanfro:
        niveis.append((recuar(contorno, chanfro), z1))
    bm, n = bmesh.new(), len(contorno)
    aneis = [[bm.verts.new((x, y, z)) for x, y in c] for c, z in niveis]
    for a, b in zip(aneis, aneis[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    tampas = [bm.faces.new(aneis[0]), bm.faces.new(aneis[-1])]
    bmesh.ops.triangulate(bm, faces=tampas)
    return fechar(bm)


def espelhado(meio):
    """Closed outline from its right half, [(x, y)] from the back to the front."""
    return meio + [(-x, y) for x, y in reversed(meio) if x > 1e-6]


def engrenagem(dentes, fora, dentro, topo=0.5, giro=0.0):
    """Outline with square teeth; `topo` is the share of each step taken by the tooth."""
    pontos = []
    for i in range(dentes):
        for x, r in ((0.0, dentro), (0.12, fora), (topo, fora), (topo + 0.12, dentro)):
            a = 2 * math.pi * (i + x) / dentes + math.radians(giro)
            pontos.append((math.cos(a) * r, math.sin(a) * r))
    return pontos


def poligono(lados, raio, giro=0.0, escala=(1, 1)):
    return [(math.cos(a) * raio * escala[0], math.sin(a) * raio * escala[1]) for a in (2 * math.pi * i / lados + math.radians(giro) for i in range(lados))]


def parafuso(pos, raio=0.0024):
    """[(material, bmesh)]: metal head with a dark hexagonal socket."""
    x, y, z = pos
    return [('metal', mover(placa(poligono(8, raio, 22.5), 0, 0.0011, 0.0004, 0), (x, y, z))),
            ('grafite', mover(placa(poligono(6, raio * 0.55), 0, 0.00125, 0, 0), (x, y, z)))]


def quinas(bm):
    """Sharp where the surface turns, smooth only along a curve of many small steps."""
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < QUINA


def mapear(bm):
    """UVs in meters over the tile, from the side each face looks at, before the part is placed."""
    uv = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap')
    bm.normal_update()
    for f in bm.faces:
        n = [abs(c) for c in f.normal]
        k = n.index(max(n))
        u, v = ((1, 2), (0, 2), (0, 1))[k]
        for l in f.loops:
            l[uv].uv = (l.vert.co[u] / LADRILHO, l.vert.co[v] / LADRILHO)


def vazada(contorno, furos, z0, z1, chanfro=0.001, borda=0.0004):
    """Plate with real holes: [(outline, depth from the top)]. Returns the plate and one floor for each
    hole, so what lies inside (gears, screws, ribs) is seen at the bottom of a well."""
    bm = bmesh.new()
    anel = lambda c, z: [bm.verts.new((x, y, z)) for x, y in c]

    def parede(a, b):
        for i in range(len(a)):
            bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i]))
    pe, meio, topo = anel(contorno, z0), anel(contorno, z1 - chanfro), anel(recuar(contorno, chanfro), z1)
    parede(pe, meio)
    parede(meio, topo)
    bases = [bm.faces.new(pe)]
    laco = lambda a: [bm.edges.get((a[i], a[(i + 1) % len(a)])) or bm.edges.new((a[i], a[(i + 1) % len(a)])) for i in range(len(a))]
    lacos, fundos = laco(topo), []
    for c, fundura in furos:
        boca, quina, chao = anel(recuar(c, -borda), z1), anel(c, z1 - borda), anel(c, z1 - fundura)
        parede(boca, quina)
        parede(quina, chao)
        lacos += laco(boca)
        f = bmesh.new()
        f.faces.new([f.verts.new((x, y, z1 - fundura)) for x, y in c])
        f.normal_update()
        if next(iter(f.faces)).normal.z < 0:
            bmesh.ops.reverse_faces(f, faces=f.faces)
        bmesh.ops.triangulate(f, faces=f.faces)
        fundos.append(f)
    cheio = set(bm.faces)
    bmesh.ops.triangle_fill(bm, edges=lacos, use_beauty=True)
    for f in bm.faces:
        if f not in cheio:
            f.normal_update()
            if f.normal.z < 0:
                f.normal_flip()
    for f in bases:
        f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()
    bmesh.ops.triangulate(bm, faces=bases)
    # Walls: outward around the plate, inward in the holes.
    area = lambda c: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(c, c[1:] + c[:1]))
    bm.normal_update()
    dono = {}
    for c, sinal in [(contorno, 1), *((c, -1) for c, _ in furos)]:
        s = sinal * (1 if area(c) > 0 else -1)
        for a, b in zip(c, c[1:] + c[:1]):
            dono[tuple(round((p + q) / 2, 4) for p, q in zip(a, b))] = Vector((b[1] - a[1], a[0] - b[0], 0)) * s
    chaves = [(Vector((*k, 0)), v) for k, v in dono.items()]
    for f in bm.faces:
        if f in cheio and abs(f.normal.z) < 0.95:
            m = f.calc_center_median()
            m.z = 0
            fora = min(chaves, key=lambda x: (x[0] - m).length_squared + 1e-9 * (abs(x[1].normalized().dot(f.normal)) < 0.3))[1]
            if f.normal.dot(fora) < 0:
                f.normal_flip()
    return bm, fundos


def virar(bm):
    """The same part seen from below: turned half a turn over the Y axis."""
    return mover(bm, graus=180, eixo='Y')


def relevo_polar(n, perfil, R, topo, z_rim, regioes, cor):
    """One face of a bladed disc as a height map in polar steps: {material: bmesh}.

    `perfil`: outline of one blade [(share of its turn, share of R)]; `topo`: section [(share of the
    radius, z)] from the rim in; `regioes`: [(x0, x1, k0, k1, dz, material)], cut in (dz < 0) or raised
    with straight walls. `z_rim`: where the side wall ends."""
    e = 0.004
    xs = sorted({round(x, 5) for x, _ in perfil} | {round(v, 5) for a, b, *_ in regioes for v in (a - e, a, b, b + e)} | {1.0})
    ks = sorted({round(k, 5) for k, _ in topo} | {round(v, 5) for _, _, a, b, *_ in regioes for v in (a - 2 * e, a, b, b + 2 * e) if topo[-1][0] < v < topo[0][0]}, reverse=True)
    pts = [*perfil, (1.0, perfil[0][1])]

    def raio(x):
        for (a, ra), (b, rb) in zip(pts, pts[1:]):
            if a <= x <= b:
                return (ra + (rb - ra) * (x - a) / (b - a)) * R
        return pts[0][1] * R

    def altura(k):
        for (a, za), (b, zb) in zip(topo, topo[1:]):
            if b <= k <= a and a > b:
                return za + (zb - za) * (a - k) / (a - b)
        return topo[-1][1]
    dentro = lambda x, k: next((q for q in regioes if q[0] - 1e-6 <= x <= q[1] + 1e-6 and q[2] - 1e-6 <= k <= q[3] + 1e-6), None)
    partes = {}

    def face(mat, cantos):
        bm, vs = partes.setdefault(mat, (bmesh.new(), {}))
        quem = []
        for p in cantos:
            c = tuple(round(v, 6) for v in p)
            if c not in vs:
                vs[c] = bm.verts.new(p)
            if vs[c] not in quem:
                quem.append(vs[c])
        if len(quem) > 2 and not bm.faces.get(quem):
            bm.faces.new(quem)
    cima = topo[0][1] > z_rim

    def ponto(i, x, k):
        q = dentro(x, k)
        a, r = 2 * math.pi * (i + x) / n, raio(x) * k
        return (math.cos(a) * r, math.sin(a) * r, altura(k) + ((q[4] if q else 0) if cima else -(q[4] if q else 0)))
    for i in range(n):
        for x0, x1 in zip(xs, xs[1:]):
            for k0, k1 in zip(ks, ks[1:]):
                q = dentro((x0 + x1) / 2, (k0 + k1) / 2)
                c = [ponto(i, x0, k0), ponto(i, x1, k0), ponto(i, x1, k1), ponto(i, x0, k1)]
                face(q[5] if q else cor, c if cima else c[::-1])
            a, b = ponto(i, x0, ks[0]), ponto(i, x1, ks[0])
            c = [(a[0], a[1], z_rim), (b[0], b[1], z_rim), b, a]
            face(cor, c if cima else c[::-1])
    for bm, _ in partes.values():  # cells that lie on one plane become one face
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(7), verts=bm.verts, edges=bm.edges)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return {m: bm for m, (bm, _) in partes.items()}
