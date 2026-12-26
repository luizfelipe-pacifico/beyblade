"""Draciel V, A-67: Ten Spike ring (five heads and five claws), Neo Right SG with the north magnet and Viper Metal Ball Base."""
import math

import bmesh
import bpy
from mathutils import Matrix

from comum import fazer_disco, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo


class PecaV(Peca):
    """Same part, but the faceted blocks keep a hard line between planes that turn little."""

    def __init__(self, nome):
        super().__init__(nome)
        self.secos = set()

    def juntar(self, giro=0.0):
        for ob in self.objs:
            limite = math.radians(9 if ob in self.secos else 35)
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
            bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.001)
            for q in bm.faces:
                q.smooth = True
            for e in bm.edges:
                e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < limite
            bm.to_mesh(ob.data)
            bm.free()
        bpy.ops.object.select_all(action='DESELECT')
        for ob in self.objs:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = self.objs[0]
        bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        ob.name = ob.data.name = self.nome
        ob.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = True
        bpy.ops.object.modifier_apply(modifier='n')
        ob.data.transform(Matrix.Rotation(math.radians(giro), 4, 'Z'))
        return ob


espelho = lambda q: q + [(x, -y) for x, y in reversed(q)]


def _solido(p, bm, mat, borda, passos, uv=None):
    """Keeps the faces flat: only the edges are rounded, as in the mold."""
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
    if borda:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=borda, segments=passos, affect='EDGES', profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    ob = p._guardar(me, mat, uv)
    p.secos.add(ob)
    return ob


def facetas(p, pontos, mat, borda=0.1, passos=1):
    """Faceted block: the convex solid around the points (x, y, z)."""
    bm = bmesh.new()
    vs = [bm.verts.new(q) for q in pontos]
    r = bmesh.ops.convex_hull(bm, input=vs)
    bmesh.ops.delete(bm, geom=list({v for v in r['geom_interior'] + r['geom_unused'] if isinstance(v, bmesh.types.BMVert)}), context='VERTS')
    return _solido(p, bm, mat, borda, passos)


def remendo(p, pontos, mat, uvs):
    """Flat piece of a sticker that folds over an edge."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new(q) for q in pontos])
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
    pares = {tuple(round(c, 4) for c in v.co): t for v, t in zip(bm.verts, uvs)}
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    return p._guardar(me, mat, lambda co: pares[tuple(round(c, 4) for c in co)])


def cortar(p, ob, corte, modo='DIFFERENCE'):
    """Boolean with every solid of the helper part `corte`, which disappears afterwards."""
    def soldar(o):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
    soldar(ob)
    for c in corte.objs:
        soldar(c)
        m = ob.modifiers.new('b', 'BOOLEAN')
        m.operation, m.object, m.solver = modo, c, 'EXACT'
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.remove(m)
        mat = ob.data.materials[0]
        ob.data = me
        me.materials.clear()
        me.materials.append(mat)
        for f in me.polygons:
            f.material_index = 0
    for c in corte.objs:
        bpy.data.objects.remove(c)
    corte.objs = []
    return ob


def bola(p, c, r, mat, lados=20, meia=False):
    x, y, z = c
    n = 5 if meia else 9
    fim = 90 if meia else 180
    p.torno([(max(0, r * math.sin(math.radians(fim * i / n))) if 0 < i else 0, z - r * math.cos(math.radians(fim * i / n))) for i in range(n)]
            + ([(r, z), (r, z + 0.2), (0, z + 0.2)] if meia else [(0, z + r)]), mat, lados, (x, y))


def cantos(q, d, curva=True):
    """Molded corner: each corner of the outline becomes a short curve that starts at the distance d."""
    s = []
    for i, (x, y) in enumerate(q):
        a, b = q[i - 1], q[(i + 1) % len(q)]
        na, nb = math.hypot(a[0] - x, a[1] - y), math.hypot(b[0] - x, b[1] - y)
        da, db = min(d, na * 0.4) / na, min(d, nb * 0.4) / nb
        pa, pb = (x + (a[0] - x) * da, y + (a[1] - y) * da), (x + (b[0] - x) * db, y + (b[1] - y) * db)
        s += [pa, tuple(0.25 * pa[j] + 0.5 * (x, y)[j] + 0.25 * pb[j] for j in (0, 1)), pb] if curva else [pa, pb]
    return s


def fazer_chip(F, M):
    """Disc, two arms and the two bars that hold the ring; everything lifts out in one part."""
    c, mat = F['chip'], M['corpo']
    k, (z0, z1), r, rs = F['anel']['mm_px'], c['z'], c['raio'], c['raio_adesivo']
    p = PecaV('chip')
    p.torno([(0, z0 + 0.6), (r - 0.7, z0 + 0.6), (r - 0.55, z0), (r - 0.2, z0), (r, z0 + 0.2), (r, z1 - 0.3), (r - 0.1, z1 - 0.09), (r - 0.3, z1), (rs + 0.2, z1), (rs + 0.04, z1 - 0.08), (rs, z1 - 0.28), (0, z1 - 0.28)], mat, 80)
    g = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 80), z1 - 0.24, M['adesivo_chip'], uv)
    w, wo, wb, (b0, b1) = (c[n] for n in ('meia_largura', 'meio_ombro', 'meia_barra', 'barra'))
    zb, zt = c['z_braco'], c['z_barra']
    curva = lambda raio, e: [(x * k, y * k) for x, y in arco(raio, -math.degrees(math.asin(e / raio)), math.degrees(math.asin(e / raio)), 4)]
    for lado in (90, 270):
        rot = lambda q: girar(q, lado)
        mm = lambda *q: retangulo(*[v * k for v in q])
        p.placa(rot(mm(120, b0 + 6, -w, w)), z0 + 1.8, zb, mat, (), 0.16)
        p.placa(rot(mm(120, b0 + 6, -w - 6, w + 6)), z0 + 1.72, zb - 0.45, mat, (), 0.14)
        p.placa(rot([(100 * k, -wo * k), *curva(196, wo), (100 * k, wo * k)]), z0 + 1.64, zb - 0.95, mat, (), 0.16)
        # Straight ends, parallel to the arm; the long sides follow the window.
        p.placa(rot(cantos(curva(b1, wb) + curva(b0, wb)[::-1], 0.12)), z0 + 2.2, zt, mat, (), 0.22, 2)
        p.placa(rot(mm(164, 190, -66, 66)), z0 + 0.1, z0 + 1.9, mat, (), 0.15)
        p.placa(rot(mm(238, 258, -78, 78)), z0 + 1.5, z0 + 1.9, mat, (), 0.1)
    return p.juntar()


def fazer_anel(F, M):
    a, mat = F['anel'], M['corpo']
    k, (z0, zf, zp) = a['mm_px'], a['z']
    rj = a['janela'] * k
    p = PecaV('anel')
    mm = lambda q: [(x * k, y * k) for x, y in q]
    cabecas, patas = [180 + 72 * i for i in range(5)], [72 * i for i in range(5)]

    # Serrated plate of the underside, with the pockets of the mold and the four crossed holes.
    contorno = []
    for g in patas:
        pata = mm(a['meia_pata'])
        cab = mm(a['meia_cabeca'])
        contorno += girar([(x, -y) for x, y in pata] + pata[::-1], g)
        contorno += girar([(x, -y) for x, y in cab] + cab[::-1], g + 36)
    fino = cantos(contorno, 0.12, False)
    bolsos = [girar(cantos(mm(espelho(a['bolso_cabeca'])), 0.55), g) for g in cabecas] + [girar(cantos(mm(retangulo(*a['bolso_pata'])), 0.9), g) for g in patas]
    rc, rf, abre = a['cruzes']
    centros = [girar([(rc * k, 0)], g)[0] for g in abre]
    redondos = [circulo(rf * k, 28, c) for c in centros]
    p.placa(fino, z0, z0 + 1.15, mat, [circulo(rj, 90), *bolsos, *redondos], 0.12, 0)
    p.placa([(x * 0.996, y * 0.996) for x, y in fino], z0 + 1.1, zf, mat, [circulo(rj * 1.002, 90)], 0.12, 0)
    for g in cabecas:  # mark of the ejector pin
        [c] = girar([(365 * k, 0)], g)
        p.torno([(0, z0 + 1.02), (1.05, z0 + 1.02), (1.15, z0 + 1.2), (0, z0 + 1.2)], mat, 28, c)
    for g, (x, y) in zip(abre, centros):
        for t in (45, 135):
            q = girar(retangulo(-rf * k - 0.05, rf * k + 0.05, -0.3, 0.3), g + t)
            p.placa([(u + x, v + y) for u, v in q], z0 + 0.3, z0 + 1.2, mat, (), 0.06, 0)
        p.torno([(0, z0 + 0.28), (0.5, z0 + 0.28), (0.5, z0 + 1.2), (0, z0 + 1.2)], mat, 20, (x, y))

    def bloco(pontos, g, borda=0.1, passos=1):
        """[(r, half width, z)] in photo pixels and mm, mirrored to both sides, down to the plate."""
        v = []
        for r, h, z in pontos:
            for s in ((-1, 1) if h else (1,)):
                [(x, y)] = girar([(r * k, h * s * k)], g)
                v += [(x, y, z), (x, y, zf - 0.12)]
        return facetas(p, v, mat, borda, passos)

    uvk = uv_de(a['uv_meio'], k)
    ad = a['adesivo']
    for g in cabecas:
        pesco = bloco(a['pescoco'], g, 0.06, 2)
        corte = PecaV('corte')
        r0, r1, h = a['rebaixo']
        zt = a['pescoco'][0][2]
        corte.placa(girar(mm(retangulo(r0, r1, -h, h)), g), zt - 0.42, zt + 1, mat, (), 0.02, 1)
        cortar(p, pesco, corte)
        bloco(a['cabeca'], g, 0.07, 1)
        # The sticker folds over the two slopes of the head.
        zc, dz = a['cabeca'][0][2], a['queda']
        alto = lambda h: zc + 0.035 - max(0, abs(h) - ad['dobra']) * dz

        def tira(q):
            v = [(*girar([(r * k, h * k)], g)[0], alto(h)) for r, h in q]
            remendo(p, v, M['adesivo_anel'], [uvk(((r - a['uv_centro']) * k, h * k)) for r, h in q])
        topo = ad['topo']
        tira(topo + [(r, -h) for r, h in reversed(topo)])
        for s in (1, -1):
            tira([(r, h * s) for r, h in ad['lado']])
    for g in patas:
        rot = lambda q: girar(mm(q), g)
        chao = arco(a['janela'] + 1, -15.8, 15.8) + [(350, 72), (350, -72)]
        p.placa(rot(chao), zf - 0.2, zp, mat, (), 0.08, 1)
        bloco(a['mao'], g, 0.08, 1)
        for s in (-1, 1):
            for (r0, r1, h0, h1), z, fim in a['trilhos']:
                v = [(r, h, u) for h in (h0, h1) for r, u in ((r0, zp - 0.1), (r0, z), (r1, z), (r1 + fim, zp - 0.1))]
                pts = [(*rot([(r, s * h)])[0], u) for r, h, u in v]
                facetas(p, pts, mat, 0.08, 1)
        for q, z in a['divisas']:
            p.placa(rot(espelho(q) if q[0][1] else [q[0]] + q[1:] + [(x, -y) for x, y in reversed(q[1:]) if y]), zp - 0.1, z, mat, (), 0.09, 0)
        r, raio = a['pentagono']
        q = [(r + math.cos(math.radians(180 + 72 * i)) * raio, math.sin(math.radians(180 + 72 * i)) * raio) for i in range(5)]
        p.adesivo(rot(q), a['divisas'][-1][1] + 0.025, M['adesivo_anel'], lambda co: (0.5, 0.95))
    # Seats of the chip: two shelves under the arms, with a pin and a small wedge on each side.
    s = a['assento']
    for lado in (90, 270):
        rot = lambda q: girar(mm(q), lado)
        fora = arco(a['janela'] + 3, -44.5, 44.5, 4)
        contorno = fora + s['lateral'] + [(x, -y) for x, y in reversed(s['lateral'])]
        contorno = cantos(contorno, 5, False)
        poco = [circulo(15.6, 28, (x, y * u)) for x, y in [s['pino']] for u in (-1, 1)]
        p.placa(rot(contorno), z0 + 0.95, s['z'], mat, [rot(retangulo(232, 262, -87, 87)), *[rot(q) for q in poco]], 0.09, 0)
        p.placa(rot(contorno), z0 + 0.9, s['z'] - 0.4, mat, [rot(retangulo(232, 262, -87, 87))], 0.05, 0)
        p.placa(rot(arco(a['janela'] + 3, -44, 44, 4) + arco(216, 41, -41, 4)), z0 + 0.35, z0 + 1.0, mat, [rot(arco(262, -19.5, 19.5) + arco(234, 19.5, -19.5))], 0.09, 0)
        for u in (-1, 1):
            [(x, y)] = rot([(s['pino'][0], s['pino'][1] * u)])
            h = s['z'] - 0.45
            p.torno([(0, h + 0.95), (0.22, h + 0.92), (0.43, h + 0.78), (0.57, h + 0.55), (0.62, h + 0.25), (0.62, h), (0, h)], mat, 24, (x, y))
            p.placa(rot([(q[0], q[1] * u) for q in s['cunha']][::u]), s['z'] - 0.1, s['z'] + 0.4, mat, (), 0.08, 1)
    return p.juntar()


def fazer_nucleo(F, M):
    """Shell in two halves around the blue core; the eight teeth fit the star of the base."""
    n, casca, azul = F['nucleo'], M['corpo'], M['motor']
    z0, z1 = n['z']
    ra, rs, rn = n['raio_aba'], n['raio_sulco'], n['raio_nucleo']
    p = PecaV('nucleo')
    zc = z0 + 1.9  # foot of the shell
    fenda = 1.6
    def meia(r, r2, ini=0):
        return arco(r, fenda + ini, 180 - fenda - ini, 7) + arco(r2, 180 - fenda, fenda, 7)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(meia(ra, rn + 0.12)), z1 - 1.5, z1, casca, (), 0.14, 1)
        p.placa(rot(arco(ra + 0.3, 62, 118) + arco(ra - 0.6, 118, 62)), z1 - 1.45, z1 - 0.25, casca, (), 0.14)
        p.placa(rot(meia(rs, rn + 0.12)), z1 - 3.0, z1 - 1.4, casca, (), 0.05, 1)
        p.placa(rot(meia(ra + 0.25, rn + 0.12)), zc, z1 - 2.9, casca, (), 0.15, 1)
        for q in n['letra_r']:  # the R of right spin, standing on the wall
            pts = [girar([(ra + 0.17, 0)], 113 + 8 * u)[0] + (zc + 0.4 + 2.55 * v,) for u, v in q]
            (x0, y0, a0), (x1, y1, a1) = pts
            fora = lambda x, y, e: (x * e, y * e)
            t = 0.17
            dx, dy, dz = x1 - x0, y1 - y0, a1 - a0
            L = math.sqrt(dx * dx + dy * dy + dz * dz)
            nx, ny, nz = (0, 0, t) if abs(dz) < 0.3 * L else (dy / L * 0 - y0 / ra * t, x0 / ra * t, 0)
            v = [(*fora(x + nx * s, y + ny * s, e), a + nz * s) for x, y, a in ((x0, y0, a0), (x1, y1, a1)) for s in (-1, 1) for e in (0.97, 1.022)]
            v = [(rot([(x, y)])[0] + (a,)) for x, y, a in v]
            facetas(p, v, casca, 0.03, 1)
        # Wings: the tall one on one side, the stepped one on the other.
        r1, w = n['asa']
        p.placa(rot(cantos([(ra - 1, -w), (r1, -w), (r1, w), (ra - 1, w)], 0.4)), *((zc + 2.3, zc + 5.5) if g else (zc + 0.5, zc + 3.1)), casca, (), 0.22, 2)
        if g:  # step below the tall wing
            p.placa(rot(cantos([(ra - 1.6, w - 2.4), (r1 - 1.1, w - 2.4), (r1 - 1.1, w + 0.8), (ra - 1.6, w + 0.8)], 0.3)), zc + 0.4, zc + 2.5, casca, (), 0.18)
        p.torno([(0, zc - 0.45), (0.45, zc - 0.45), (0.5, zc - 0.35), (0.5, zc + 0.3), (0, zc + 0.3)], casca, 16, rot([(0, ra - 1.0)])[0])
    p.torno([(0, z1 - 3.1), (rn - 0.2, z1 - 3.1), (rn, z1 - 2.9), (rn, z1 - 0.25), (rn - 0.2, z1 - 0.05), (0, z1 - 0.05)], azul, 72)
    p.torno([(0, zc - 0.1), (4.35, zc - 0.1), (4.55, zc + 0.1), (4.55, zc + 1.2), (4.35, zc + 1.4), (0, zc + 1.4)], azul, 56)
    p.torno([(0, zc + 1.2), (3.3, zc + 1.2), (3.3, z1 - 3), (0, z1 - 3)], M['aco'], 40)
    for g in (0, 90, 180, 270):
        p.placa(arco(4.3, g + 14, g + 76) + arco(2.9, g + 76, g + 14), zc + 1.2, z1 - 3, azul, (), 0.08, 1)
    dentes = [q for i in range(8) for q in girar([(1.75, -0.68), (3.55, -0.42), (3.75, -0.2), (3.75, 0.2), (3.55, 0.42), (1.75, 0.68)], 45 * i)]
    p.placa(dentes, z0, zc, azul, [circulo(0.95, 24)], 0.12, 1)
    return p.juntar(n['giro'])


def fazer_base(F, M):
    """Local frame: the clips on 0/180, the two steel balls on 90/270."""
    b, mat = F['base'], M['corpo']
    k, z1 = b['mm_px'], b['topo']
    mm = lambda q: [(x * k, y * k) for x, y in q]
    p = PecaV('base')
    clipes, orelhas = (0, 180), (45, 90, 135, 225, 270, 315)
    rr = b['aro'] * k

    def aberturas(c, z=20):
        for g in clipes:
            c.placa(girar(mm(b['abertura']), g), 8, z, mat, (), 0.01, 1)

    # Body: wall of the rim, slope and floor under the plates.
    corpo = p.torno([(5.0, 12.9), (11.0, 13.7), (13.95, 13.72), (rr, 14.95), (rr, z1 - 0.2), (rr - 0.2, z1), (rr - 0.8, z1), (rr - 0.95, z1 - 0.15), (rr - 0.95, 15.1), (13.6, 14.4), (5.0, 14.05)], mat, 80)
    # Upper plate: a turned dome cut by the outline with the six lugs and the arms of the two clips.
    aranha = p.torno([(3.7, 11.7), (9.0, 11.85), (16.0, 13.45), (18.05, 15.55), (18.05, z1 - 0.18), (17.9, z1 - 0.06), (15.2, z1 - 0.06), (15.2, 14.6), (13.4, 13.9), (4.9, 13.2), (4.9, 12.1), (3.7, 12.1)], mat, 96)
    volta = []
    for g in range(0, 360, 45):
        if g in clipes:
            volta += girar(mm([(268, -b['braco'][1]), (b['braco'][0], -b['braco'][1]), (b['braco'][0] + 6, -40), (b['braco'][0] + 6, 40), (b['braco'][0], b['braco'][1]), (268, b['braco'][1])]), g)
        else:
            volta += girar(mm([(x, -y) for x, y in b['meia_orelha']] + b['meia_orelha'][::-1]), g)
    volta = cantos(volta, 0.12)
    molde = PecaV('corte')
    molde.placa(volta, 9, 20, mat, (), 0.01, 1)
    cortar(p, aranha, molde, 'INTERSECT')
    corte = PecaV('corte')
    aberturas(corte)
    for g in orelhas:
        corte.torno([(0, 10), (b['poco'][1] * k + 0.1, 10), (b['poco'][1] * k, 13.0), (b['poco'][1] * k - 0.06, 14.4), (0, 14.4)], mat, 28, girar([(b['poco'][0] * k, 0)], g)[0])
        corte.placa(girar([(15.4, -2.4), (16.8, -2.1), (16.8, 2.1), (15.4, 2.4)], g), 14.6, 19, mat, (), 0.01, 1)  # hollow lug
    cortar(p, aranha, corte)
    corte = PecaV('corte')
    aberturas(corte)
    for g in orelhas:
        corte.torno([(0, 10), (b['poco'][1] * k + 0.02, 10), (b['poco'][1] * k + 0.02, 14.4), (0, 14.4)], mat, 28, girar([(b['poco'][0] * k, 0)], g)[0])
    cortar(p, corpo, corte)
    for g in orelhas:
        x, y = girar([(b['poco'][0] * k, 0)], g)[0]
        p.torno([(0, 14.32), (2.2, 14.32), (2.2, 14.9), (0, 14.9)], mat, 32, (x, y))
        bola(p, (x, y, 14.2), b['poco'][2] * k, mat, 22, True)
    # Rib between the inner plate and each pit.
    for g in range(0, 360, 45):
        fim = 10.0 if g in clipes else 11.4
        pts = [(r, s * 0.52, z) for s in (-1, 1) for r, z in ((8.9, 11.68), (fim, 11.68 + (fim - 8.9) * 0.2286), (fim, 13), (8.9, 13))]
        facetas(p, [(*girar([(r, h)], g)[0], z) for r, h, z in pts], mat, 0.06, 1)
    # Inner plate: eight small domes in their pits, cut lines and the four legs.
    rp = b['miolo'] * k
    placa = p.torno([(5.0, 10.75), (rp - 0.15, 10.8), (rp, 10.95), (rp, 12.0), (5.0, 12.0)], mat, 80)
    corte = PecaV('corte')
    r, rf, rd = (v * k for v in b['poco_pequeno'])
    pequenos = [girar([(r, 0)], g)[0] for q in range(0, 360, 90) for g in (q + 30, q + 60)]
    for c in pequenos:
        corte.torno([(0, 10), (rf, 10), (rf - 0.05, 11.75), (0, 11.75)], mat, 20, c)
    for q in range(0, 360, 90):
        corte.placa(girar(retangulo(5.6, 10, -0.09, 0.09), q + 45), 10, 11.15, mat, (), 0.01, 1)
        for d in (-19, -15, 15, 19):
            corte.placa(girar(retangulo(5.6, 10, -0.08, 0.08), q + d), 10, 11.1, mat, (), 0.01, 1)
    cortar(p, placa, corte)
    for x, y in pequenos:
        bola(p, (x, y, 11.72), rd, mat, 14, True)
    p.torno([(5.2, 9.85), (5.3, 9.7), (5.8, 9.7), (5.95, 9.85), (5.95, 11), (5.2, 11)], mat, 72)
    for g in clipes:  # tall ones, that rise beside the shaft
        p.placa([(5.0, 11.3), (5.15, 7.5), (5.45, 7.2), (6.0, 7.2), (6.3, 7.4), (8.1, 10.9), (8.2, 11.3)], -1.15, 1.15, mat, (), 0.14, 1, matriz=perfil(g))
    for g in (90, 270):
        p.placa([(5.9, 11.3), (6.05, 9.65), (6.3, 9.4), (8.15, 9.4), (8.4, 9.6), (8.95, 11.3)], -1.12, 1.12, mat, (), 0.14, 1, matriz=perfil(g))
    # Shaft: two windows with the steel balls, cone, step and the metal ball of the tip.
    eixo = p.torno([(0, 0.95), (1.5, 0.95), (1.6, 0.84), (2.2, 0.84), (2.4, 0.95), (3.5, 2.75), (3.62, 2.8), (4.3, 3.75), (4.3, 5.95), (4.15, 6.1), (3.85, 6.15), (3.85, 11.95), (0, 11.95)], mat, 56)
    corte = PecaV('corte')
    for s in (-1, 1):
        corte.placa(retangulo(-1.85, 1.85, *sorted((s * 1.9, s * 6))), 6.05, 10.1, mat, (), 0.01, 1)
    cortar(p, eixo, corte)
    rb, ze = b['esferas']
    for s in (-1, 1):
        bola(p, (0, s * rb, ze), 1.6, M['bola'], 28)
        p.placa([(3.7, 3.2), (4.35, 3.65), (6.45, 5.3), (6.62, 5.6), (6.62, 6.9), (6.4, 7.1), (6.0, 7.1), (4.4, 6.05), (3.7, 6.05)], -1.02, 1.02, mat, (), 0.3, 3, matriz=perfil(90 * s))
    bola(p, (0, 0, b['raio_ponta']), b['raio_ponta'], M['bola'], 32)
    # Clips: slab with a slot and the head, wider than the disc.
    for g in clipes:
        rot = lambda q: girar(q, g)
        fora = [(9.9, 2.55), (9.9, 0.88)] + [(13.0 + x, -y) for x, y in arco(0.88, -90, 90, 15)] + [(9.9, -0.88), (9.9, -2.55), (16.8, -2.55), (16.8, 2.55)]
        p.placa(rot(fora), 13.7, 14.6, mat, (), 0.09, 0)
        w = 2.72
        cab = [(16.25, w, 12.0), (17.7, w, 11.95), (19.6, w * 0.94, 14.6), (20.35, w * 0.76, 15.7), (20.35, w * 0.76, z1 - 0.1), (19.2, w, 15.0), (19.2, w, z1 - 0.1), (16.25, w, z1 - 0.1)]
        facetas(p, [(*rot([(r, s * h)])[0], z) for r, h, z in cab for s in (-1, 1)], mat, 0.18, 2)
        p.placa(rot(cantos([(14.75, -3.05), (17.6, -3.05), (18.3, -2.6), (18.3, 2.6), (17.6, 3.05), (14.75, 3.05)], 0.2)), 15.0, z1 - 0.05, mat, (), 0.14)
    # Inside: two raised half floors with their windows, the star of the core and the pins of the clips.
    corda = 3.15
    a0 = math.degrees(math.asin(corda / 14.7))
    lado_ = arco(14.72, a0, 180 - a0, 4) + [(-8.0, corda), (-3.6, corda), (-2.9, 4.1), (2.9, 4.1), (3.6, corda), (8.0, corda)]
    buracos = [[(2.0, 5.6), (5.4, 5.0), (7.2, 5.4), (6.6, 7.2), (3.0, 9.6), (2.0, 9.2)]]
    buracos += [[(-x, y) for x, y in reversed(buracos[0])]]
    oval = lambda g: [girar([(11.4 + x, y)], g)[0] for x, y in [(0.62 * math.cos(t), 1.4 + 0.62 * math.sin(t)) for t in (0, 0.8, 1.57, 2.35, 3.14)] + [(0.62 * math.cos(t), -1.4 + 0.62 * math.sin(t)) for t in (3.14, 3.93, 4.71, 5.5, 6.28)]]
    canal = retangulo(-0.75, 0.75, 4.6, 8.4)
    for g in (0, 180):
        furos = [cantos(q, 0.5) for q in buracos] + [oval(67), oval(113), canal]
        p.placa(girar(lado_, g), 14.45, 15.3, mat, [girar(q, g) for q in furos], 0.1, 0)
        x, y = girar([(7.7, 0)], g)[0]
        p.torno([(0, 13.5), (0.8, 13.5), (0.8, 15.7), (0.65, 15.9), (0, 15.9)], mat, 24, (x, y))
        p.placa(girar(retangulo(10.0, 11.9, -4.5, 4.5), g), 15.1, 16.2, mat, (), 0.15, 1)
        p.placa(girar(retangulo(9.95, 14.75, -4.4, 4.4), g), 14.75, 15.3, mat, (), 0.09, 0)
    estrela = [q for i in range(8) for q in girar([(1.5, -0.62), (3.5, -0.72), (4.0, -0.4), (4.0, 0.4), (3.5, 0.72), (1.5, 0.62)], 45 * i)]
    p.placa(circulo(9.5, 72), 13.3, 14.12, mat, [estrela], 0.08, 0)
    p.torno([(0, 12.4), (0.85, 12.4), (0.85, 15.6), (0.7, 15.75), (0, 15.75)], M['aco'], 28)
    return p.juntar(b['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
