"""Dranzer S, A-2: Double Wing ring, Eight Balance disk, Right SG (free shaft) and Spiral Change Base, from
dranzer-s.json. The x axis runs along the chip arms and the base latches."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import delaunay_2d_cdt

import draciel_f
from comum import dobro, uv_de
from draciel_f import horario
from dragoon_v import cortar
from pecas import Peca as PecaBase, arco, circulo, girar, perfil, retangulo, suave

UV_ANEL = uv_de(23, 1)

fino = lambda q: suave(q, 3, 24)


class Peca(PecaBase):
    def placa(self, contorno, z0, z1, mat, furos=(), borda=0.25, passos=2, uv=None, matriz=None):
        """Same plate, but the caps are ours: Blender's curve fill swaps inside and outside on these long outlines."""
        cu = bpy.data.curves.new(self.nome, 'CURVE')
        cu.dimensions, cu.fill_mode = '2D', 'BOTH'
        for c in (contorno, *furos):
            sp = cu.splines.new('POLY')
            sp.points.add(len(c) - 1)
            for p, (x, y) in zip(sp.points, c):
                p.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
        h = (z1 - z0) / 2
        b = min(borda, h * 0.98)
        cu.extrude, cu.bevel_depth, cu.offset, cu.bevel_resolution = h - b, b, -b, passos
        tmp = bpy.data.objects.new('tmp', cu)
        bpy.context.scene.collection.objects.link(tmp)
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(tmp)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(abs(v.co.z - f.verts[0].co.z) < 1e-5 and abs(abs(v.co.z) - h) < 1e-4 for v in f.verts)], context='FACES')
        for cima in (True, False):
            tampar(bm, h if cima else -h, cima)
        bm.normal_update()
        bm.to_mesh(me)
        bm.free()
        me.transform(Matrix.Translation((0, 0, (z0 + z1) / 2)))
        return self._guardar(me, mat, uv, matriz)


def tampar(bm, z, cima):
    """Triangles between the open edges of one side, kept by the even-odd rule."""
    arestas = [e for e in bm.edges if len(e.link_faces) == 1 and all(abs(v.co.z - z) < 1e-4 for v in e.verts)]
    vs = list({v for e in arestas for v in e.verts})
    pos = {v: i for i, v in enumerate(vs)}
    pts = [v.co.xy for v in vs]
    lados = [(pos[e.verts[0]], pos[e.verts[1]]) for e in arestas]
    cos, _, tris, orig, _, _ = delaunay_2d_cdt(pts, lados, [], 0, 1e-6)
    novos = [vs[o[0]] if o else bm.verts.new((*c, z)) for c, o in zip(cos, orig)]
    for t in tris:
        x, y = sum((cos[i] for i in t), Vector((0, 0))) / 3
        dentro = sum((pts[a].y > y) != (pts[b].y > y) and x < (pts[b].x - pts[a].x) * (y - pts[a].y) / (pts[b].y - pts[a].y) + pts[a].x for a, b in lados) % 2
        if dentro:
            f = bm.faces.new([novos[i] for i in t])
            f.smooth = True
            f.normal_update()
            if (f.normal.z > 0) != cima:
                f.normal_flip()


def ranhura(r0, r1, a0, a1, z, n=24):
    """Cutter of a curved slot with round ends whose floor follows the cone: z(r)."""
    rm, w = (r0 + r1) / 2, (r1 - r0) / 2
    pa = math.degrees(w / rm)
    bm, tiras = bmesh.new(), []
    angs = [a0 - pa * math.cos(math.radians(t)) for t in range(0, 90, 15)] + [a0 + (a1 - a0) * i / n for i in range(n + 1)] + [a1 + pa * math.sin(math.radians(t)) for t in range(15, 91, 15)]
    for a in angs:
        d = max(a0 - a, a - a1, 0) / pa
        h = w * math.sqrt(max(1 - d * d, 0.0004))
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        tiras.append([bm.verts.new((x * q, y * q, v)) for q, v in ((rm - h, z(rm - h)), (rm + h, z(rm + h)), (rm + h, -3), (rm - h, -3))])
    for a, b in zip(tiras, tiras[1:]):
        for i in range(4):
            bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(tiras[0])
    bm.faces.new(tiras[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('ranhura')
    bm.to_mesh(me)
    bm.free()
    return me


def crescer(q, k):
    """A hair wider or narrower: two walls on the same outline leave black specks."""
    return [(x * k, y * k) for x, y in q]


def fazer_anel(F, M):
    a, z, mat, st = F['anel'], F['anel']['z'], M['corpo'], M['adesivo_anel']
    p = Peca('anel')
    rv, ra, (v0, v1) = a['raio_vao'], a['assento'], a['vao']
    vao = dobro(arco(rv, v0, v1) + arco(ra, v1, 180 + v0))
    # Lower level: whole outline. The mold mark under one of the long blades is four small pockets.
    rm, gm, r = a['marca_molde']
    [c] = girar([(rm, 0)], gm)
    marca = [[(c[0] + x, c[1] + y) for x, y in arco(r, g + 9, g + 81, 12) + arco(r * 0.45, g + 74, g + 16, 20)] for g in (0, 90, 180, 270)]
    p.placa(dobro(fino(a['fora'])), z['fundo'], z['faceta'], mat, [vao, *marca], 0.15, 2)
    p.placa(circulo(r + 0.05, 32, c), z['faceta'] - 0.45, z['faceta'] - 0.05, mat, (), 0.02, 1)  # bottom of the mark
    # Slot of the chip arms, wider beside the bars.
    hy, hy2, x0, x1 = a['braco']
    lado = [(x0, -hy), (x0, -hy2), (x1, -hy2), (x1, hy2), (x0, hy2), (x0, hy)]
    a0 = math.degrees(math.asin(hy / ra))
    vao2 = dobro(lado + arco(ra, a0, v0) + arco(rv, v0, v1) + arco(ra, v1, 180 - a0))
    chapa = dobro(fino(a['chapa']))
    p.placa(chapa, z['faceta'] - 0.15, z['leito'], mat, [vao2], 0.04, 1)
    fogos = [girar(suave(a['adesivos']['fogo'], 2, 24), g) for g in (0, 180)]
    olhos = [girar(a['olho'], g) for g in (0, 180)]
    p.placa(crescer(chapa, 0.9995), z['leito'] - 0.05, z['chapa'], mat, [crescer(vao2, 1.0015), *fogos], 0.07, 2)
    # The floor of the arm slot closes the ring under the chip.
    for g, fogo, olho in zip((0, 180), fogos, olhos):
        rot = lambda q: girar(q, g)
        p.adesivo(fogo, z['leito'] + 0.03, st, UV_ANEL)
        for n in ('aro_longo', 'aro_curto'):
            p.placa(rot(fino(a[n])), z['faceta'] - 0.1, z['aro'], mat, (), 0.2, 3)
        p.placa(rot(a['vinco']), z['leito'], z['chapa'] + 0.16, mat, (), 0.1, 2)
        p.placa(rot(a['escama']), z['leito'], z['escama'], mat, (), 0.16, 2)
        p.placa(rot(a['pena']), z['leito'], z['pena'], mat, (), 0.2, 2)
        cab = rot(crescer(a['cabeca'], 1.002))
        p.placa(cab, z['faceta'] - 0.1, z['cabeca'] - 0.2, mat, (), 0.04, 1)
        p.placa(crescer(cab, 0.9995), z['cabeca'] - 0.25, z['cabeca'], mat, [olho], 0.12, 2)
        p.adesivo(olho, z['cabeca'] - 0.17, st, UV_ANEL)
        # Bar behind the chip arm, higher than everything else, and the two catches of the arm.
        r0, r1, y0, y1 = a['barra']
        s = lambda y, r: math.degrees(math.asin(y / r))
        p.placa(rot(arco(r1, s(y0, r1), s(y1, r1), 2) + arco(r0, s(y1, r0), s(y0, r0), 2)), z['faceta'] - 0.1, z['barra'], mat, (), 0.25, 3)
        x0p, x1p, yp0, yp1 = a['presilha']
        for q in (retangulo(x0p, x1p, yp0, yp1), retangulo(x0p, x1p, -yp1, -yp0)):
            p.placa(rot(q), z['faceta'] - 0.1, z['presilha'], mat, (), 0.2, 2)
    return p.juntar()


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.3), (r - 0.1, z1 - 0.08), (r - 0.3, z1), (rs + 0.12, z1), (rs, z1 - 0.1), (rs - 0.05, z1 - 0.3), (0, z1 - 0.3)], mat, 128)
    g = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, c['adesivo'] / 126)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(c['adesivo'], 96), z1 - 0.26, M['adesivo_chip'], uv)
    a = math.degrees(math.asin(w / rb))
    fx, fy, fr = c['furo']
    for lado in (0, 180):
        furo = [circulo(fr, 24, (fx, fy))] if lado == 0 else []  # hole of the mold: one arm only
        p.placa(girar([(6, -w), *arco(rb, -a, a), (6, w)], lado), zb - 1.1, zb, mat, furo, 0.15, 2)
        p.placa(girar(retangulo(10.0, 12.4, -3.4, 3.4), lado), zb - 1.3, zb - 1.0, mat, (), 0.05, 1)
        p.placa(girar(retangulo(r - 0.6, r + 0.45, -w - 0.7, w + 0.7), lado), z0 + 0.4, zb - 0.1, mat, (), 0.15, 2)
        # Clips of the chip in the windows of the ring.
        p.placa(girar(arco(r + 0.55, 70, 112) + arco(r - 0.4, 114, 68), lado), z0, z0 + 1.0, mat, (), 0.15, 2)
    return p.juntar()


def fazer_disco(F, M):
    d = F['disco']
    ob = draciel_f.fazer_disco(F, M)
    # Punch marks of the casting, one toward each corner.
    p = Peca('disco')
    p.objs.append(ob)
    r, q = d['puncoes']
    z = d['z'][1] - 0.7
    for i in range(8):
        c = girar([(r, 0)], 45 * i)[0]
        p.placa(circulo(q, 32, c), z - 0.1, z + 0.05, M['zamac'], [circulo(q - 0.18, 28, c)], 0.04, 1)
    return p.juntar()


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2), rt, rs, (gx, gy, lado, quina), (ax, ay) = n['z'], n['raio_tambor'], n['raio_tampa'], n['chapas'], n['asa']
    p = Peca('nucleo')
    p.torno([tuple(q) for q in n['eixo']], M['aco'], 40)
    for r, a, b in n['pescoco']:
        p.placa(circulo(r, 72), a, b + 0.2, mat, (), 0.3, 3)
    q = [(gx, 3.6), (gx, lado), (quina, lado), (lado, quina), (lado, gy), (3.6, gy)]
    for sx in (1, -1):
        for sy in (1, -1):
            p.placa(horario([(sy * y, sx * x) for x, y in q]), z0, z0 + 1.35, mat, (), 0.28, 2)
    p.torno([(0, z0 + 0.5), (6.5, z0 + 0.5), (6.5, z0 + 1.4), (rt, z0 + 1.4), (rt, z1 - 0.2), (rt - 0.2, z1), (0, z1)], mat, 96)
    p.torno([(0, z1), (rs, z1), (rs, z2 - 0.2), (rs - 0.2, z2), (0, z2)], mat, 96)
    p.adesivo(circulo(n['adesivo'], 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, n['adesivo'] / 124))
    for s in (0, 180):
        rot = lambda k: horario(girar(k, s))
        p.placa(rot([(8.4, -ay), (ax - ay, -ay), *[(ax - ay + math.cos(math.radians(t)) * ay, math.sin(math.radians(t)) * ay) for t in range(-75, 76, 15)], (ax - ay, ay), (8.4, ay)]), z0 + 0.6, z0 + 5.4, mat, (), 0.3, 2)
        for l in (-1, 1):  # plate on each side of the wing, as on the clear edition
            p.placa(rot([(8.2, l * 1.6), (11.0, l * 1.6), (11.0, l * 3.6), (8.2, l * 3.6)]), z0 + 1.0, z0 + 3.2, mat, (), 0.25, 2)
        p.placa(rot(arco(rt + 0.75, 212, 262) + arco(rt - 0.3, 264, 208)), z1 - 1.5, z1 - 0.1, mat, (), 0.3, 2)
        p.placa(rot(arco(rt + 0.55, 272, 318) + arco(rt - 0.3, 322, 270)), z1 - 2.6, z1 - 1.2, mat, (), 0.3, 2)
    return p.juntar()


def faixa(p, b, pos, mat):
    """Sticker of one quarter of the base: follows the cone, cut square by the latch box and by the rib."""
    r0, r1, ymin, xmin = b['adesivo']
    rc, zc, k = b['cone']
    a0, a1 = math.asin(ymin / r1) + 1e-4, math.acos(xmin / r1) - 1e-4
    bm, uv = bmesh.new(), uv_de(16, 1, -1)
    pares = []
    # Extra rays right at the inner corners, or the square cut shows a chamfer.
    raios = sorted([a0 + (a1 - a0) * i / 40 for i in range(41)] + [math.asin(ymin / r0), math.acos(xmin / r0)])
    for a in raios:
        ri = max(r0, ymin / math.sin(a), xmin / math.cos(a))
        pares.append([bm.verts.new((*pos(math.cos(a) * r, math.sin(a) * r), zc + (r - rc) * k - 0.05)) for r in (min(ri, r1 - 1e-3), r1)])
    for (a, c), (d, e) in zip(pares, pares[1:]):
        f = bm.faces.new((a, c, e, d))
        f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat, uv)


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['fora'] + b['dentro']], mat, 144)
    corte = Peca('corte')
    j0, j1, jy = b['janela']
    for g in (0, 180):
        corte.placa(girar(retangulo(j0, 18.5, -jy, jy), g), 5, 18, mat, (), 0.01, 1)
    g0, g1, meia = b['entalhes']
    for g in (g0, g1):
        corte.placa(arco(11.05, g - meia, g + meia) + arco(9, g + meia, g - meia), 5, 8.3, mat, (), 0.01, 1)
    cortar(corpo, corte)
    # Turning cap of the spiral: shell with the moat, the tip collar and four sunken slots.
    gc = b['giro_capa']
    capa = p.torno([tuple(q) for q in b['capa']], mat, 128)
    r0, r1, a0, meia, fundo = b['ranhuras']
    corte = Peca('corte')
    (ra, za), (rb, zb) = b['capa'][4], b['capa'][3]
    k = (zb - za) / (rb - ra)
    for i in range(4):
        corte._guardar(ranhura(r0, r1, a0 - meia + 90 * i, a0 + meia + 90 * i, lambda q: za + (q - ra) * k + fundo), mat, None)
    cortar(capa, corte)
    p.movel('capa', capa)  # pushed and turned, it goes up and shows the metal tip
    lat, *q = b['alavanca']
    for g in (gc, gc + 180):
        p.movel('capa', p.placa(q, -lat, lat, mat, (), 0.25, 3, matriz=perfil(g)))
    lat, meia, *trilho = b['trilho']
    l0, l1, ly, lz0, lz1, f0, f1, fy = b['lingua']
    for g in (0, 180):
        rot = lambda k: girar(k, g)
        for s in (-1, 1):
            p.placa(trilho, -meia, meia, mat, (), 0.15, 2, matriz=perfil(g, s * lat))
        fenda = [(f0, -fy), (f1 - fy, -fy), *[(f1 - fy + math.cos(math.radians(t)) * fy, math.sin(math.radians(t)) * fy) for t in range(-60, 61, 30)], (f1 - fy, fy), (f0, fy)]
        p.placa(rot(retangulo(l0, l1, -ly, ly)), lz0, lz1, mat, [rot(fenda)], 0.12, 2)
        p.placa(b['botao'], -3.05, 3.05, mat, (), 0.2, 2, matriz=perfil(g))
        p.placa(b['botao_alto'], -3.3, 3.3, mat, (), 0.2, 2, matriz=perfil(g))
        for m in (1, -1):
            faixa(p, b, lambda x, y: rot([(m * x, y)])[0], M['adesivo_base'])
        # Inside: channel of the Spin Gear wings.
        for s in (-1, 1):
            p.placa(rot(retangulo(10.4, 15.5, *sorted((s * 4.95, s * 5.6)))), 12.6, 15.9, mat, (), 0.12, 1)
    p.placa(circulo(10.6, 96), 10.9, 11.5, mat, [circulo(8.0, 72)], 0.1, 1)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
