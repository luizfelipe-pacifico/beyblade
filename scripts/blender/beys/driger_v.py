"""Driger V, A-53: Sonic Tiger ring (two tiger heads, two hooks, two long blades), Neo Right SG with the red
south magnecore, Ten Balance and the SG Metal Flat Base, whose steel tip is fixed in a stepped dome."""
import math
from functools import partial

import bmesh
import bpy
from mathutils import Matrix

from comum import dobro, fazer_disco, plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

RAD = math.radians


def crescer(q, d):
    """Offset of a closed outline, outward for d > 0; two walls on the same line leave black specks."""
    s = 1 if sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q))) > 0 else -1
    saida = []
    for i, (x, y) in enumerate(q):
        (ax, ay), (bx, by) = q[i - 1], q[(i + 1) % len(q)]
        c = math.hypot(bx - ax, by - ay) or 1
        saida.append((x + s * (by - ay) / c * d, y - s * (bx - ax) / c * d))
    return saida


def cortar(ob, corte, modo='DIFFERENCE'):
    """Boolean with every solid of the helper part, which disappears afterwards."""
    def soldar(o):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
    soldar(ob)
    mat = ob.data.materials[0]
    for c in corte.objs:
        soldar(c)
        m = ob.modifiers.new('b', 'BOOLEAN')
        m.operation, m.object, m.solver = modo, c, 'EXACT'
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.remove(m)
        ob.data = me
        me.materials.clear()
        me.materials.append(mat)
        for f in me.polygons:
            f.material_index = 0
        bpy.data.objects.remove(c)
    corte.objs = []


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.5), (r - 0.95, z0 + 0.5), (r - 0.85, z0), (r - 0.25, z0), (r - 0.05, z0 + 0.2), (r, z1 - 0.5), (r - 0.12, z1 - 0.18), (r - 0.4, z1), (rs + 0.12, z1), (rs, z1 - 0.12), (rs, z1 - 0.22), (0, z1 - 0.22)], mat, 128)
    g = RAD(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.18, M['adesivo_chip'], uv)
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        p.placa(girar([(6, -w), *arco(rb, -a, a, 3), (6, w)], lado), zb - 1.15, zb, mat, (), 0.14, 2)
        # Hook that goes down through the slot of the ring.
        p.placa(girar(arco(rb - 0.12, -16, 16) + arco(rb - 0.85, 16, -16), lado), z0 + 0.6, zb - 1.0, mat, (), 0.12, 1)
        for s in (-1, 1):  # foot of the disc that turns under the ring
            p.placa(girar(arco(r + 0.5, 90 + s * 6, 90 + s * 24) + arco(r - 0.6, 90 + s * 24, 90 + s * 6), lado), z0, z0 + 0.7, mat, (), 0.1, 1)
    return p.juntar()


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    k, c, (z0, zb, zt) = a['mm_px'], a['centro'], a['z']
    px = lambda q: plano(q, c, k)
    s_ = lambda nome, n=3, canto=26: suave(px(a[nome]), n, canto)
    ang = lambda q: math.degrees(math.atan2(q[1], q[0]))
    rm = a['raio_miolo'] * k
    p = Peca('anel')
    # Lower plate: the whole outline, opened for the core, the two windows and the slots of the chip.
    fora = suave(dobro(px(a['silhueta'])), 2, 26)
    jan = suave(px(a['janela']), 3, 26)[:-3] + [px(a['janela'])[-1]]
    meio = jan + arco(rm, ang(jan[-1]), ang(jan[0]) - 180, 4)[1:-1]
    miolo = dobro(meio)
    f0, f1, fa = a['fenda']
    fendas = [girar(arco(f1 * k, -fa, fa, 2) + arco(f0 * k, fa, -fa, 2), g) for g in (0, 180)]
    x, y, rf = a['furo_fundo']
    [cf] = px([[x, y]])
    lua = lambda s: [(cf[0] + u, cf[1] + v) for u, v in girar(arco(rf * k, 20, 160, 10) + [(-rf * k * 0.55, 0.42), (0, 0.42), (rf * k * 0.55, 0.42)], 30 + s)]
    fundos = [girar(q, g) for g in (0, 180) for q in (suave(px(a['bolso']), 2), lua(0), lua(180))]
    p.placa(fora, z0, z0 + 1.6, mat, [miolo, *fendas, *fundos], 0.2, 2)
    maior = lambda q, e=1.004: [(u * e, v * e) for u, v in q]
    p.placa(maior(fora, 0.998), z0 + 1.55, zb, mat, [maior(miolo), *[crescer(q, 0.03) for q in fendas]], 0.14, 1)
    fundo = 0.22  # depth of the sticker beds
    u0, u1 = (561 - c[0]) * k, (c[1] - 235) * k  # the sheet covers one half of the ring
    uv = lambda q: uv_de(268, k)((q[0] - u0, q[1] - u1))
    cx, cy, r2, r1, rs = a['medalha']
    [cm] = px([[cx, cy]])
    quadro, vermelho, azul = s_('quadro'), s_('vermelho'), s_('azul')
    r_a, r_b, ab = a['arco']
    b0, b1, bb = a['barra']
    # The second half is the finished mesh turned: rebuilding it rotated filled the sharp corners of the bed wrongly.
    for m in (None, Matrix.Rotation(math.pi, 4, 'Z')):
        placa, adesivo = partial(p.placa, matriz=m), partial(p.adesivo, matriz=m)
        placa(crescer(quadro, 0.03), zb - 0.3, zt - fundo, mat, (), 0.04, 1)
        placa(quadro, zt - fundo - 0.1, zt, mat, [vermelho, azul], 0.1, 2)
        for q in (vermelho, azul):
            adesivo(q, zt - fundo + 0.03, st, uv)
        placa(px(a['crista']), zt - 0.3, zt + 0.28, mat, (), 0.08, 2)
        # Medallion: round rim with the green button sunk in it.
        placa(circulo(r2 * k, 72, cm), zb - 0.2, zt + 0.5, mat, [circulo(r1 * k, 64, cm)], 0.28, 3)
        placa(circulo((r1 + 1.5) * k, 48, cm), zb, zt + 0.22, mat, (), 0.04, 1)
        # Both highlights face the same way: the second sticker is the first one moved, not turned.
        adesivo(circulo((r1 - 0.8) * k, 56, cm), zt + 0.25, st, uv if m is None else (lambda q: uv((2 * cm[0] - q[0], 2 * cm[1] - q[1]))))
        placa(crescer(s_('gancho'), -0.03), zb - 0.3, zt - 0.5, mat, (), 0.28, 3)
        # Tiger head: ear and forehead over the snout, the jaw and the fang.
        placa(crescer(s_('queixo'), -0.02), zb - 0.3, zt - 0.55, mat, (), 0.25, 3)
        placa(s_('presa'), zb - 0.3, zt - 0.25, mat, (), 0.22, 2)
        olho = s_('olho', 2)
        placa(crescer(s_('focinho'), -0.02), zb - 0.3, zt + 0.05, mat, (), 0.05, 1)
        placa(crescer(s_('focinho'), -0.04), zt - 0.05, zt + 0.3, mat, [olho], 0.2, 3)
        adesivo(olho, zt + 0.08, st, uv)
        placa(s_('cabeca'), zb - 0.3, zt + 0.95, mat, (), 0.3, 3)
        adesivo(s_('adesivo_cabeca'), zt + 0.975, st, uv)
        for q in a['dentes']:
            placa(px(q), zb - 0.7, zt - 0.3, mat, (), 0.16, 2)
        # Rim around the core, its two square catches and the tall curved bar.
        placa(arco(r_b * k, -ab, ab, 3) + arco(r_a * k, ab, -ab, 3), zb - 0.2, zb + 0.75, mat, (), 0.16, 2)
        for q in a['blocos']:
            placa(suave(px(q), 2, 20), zb - 0.2, F['chip']['z_braco'] - 0.1, mat, (), 0.25, 3)
        placa(suave(arco(b1 * k, -bb, bb, 3) + arco(b0 * k, bb + 5, -bb - 5, 3), 1), zb - 0.3, F['chip']['z'][1] - 0.1, mat, (), 0.42, 4)
    return p.juntar()


def disco(F, M):
    return fazer_disco(F, {**M, 'zamac': M['disco']})


def fazer_nucleo(F, M):
    """Shell in two halves with the R of right spin, around the red core with the magnet (same part as in the Dranzer V)."""
    n, casca, verm = F['nucleo'], M['corpo'], M['motor']
    z0, z1 = n['z']
    ra, rs, rn = n['raio_aba'], n['raio_sulco'], n['raio_nucleo']
    p = Peca('nucleo')
    zc = z0 + 0.85  # foot of the shell
    meia = lambda r, r2: arco(r, 1.2, 178.8, 5) + arco(r2, 178.2, 1.8, 5)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(meia(ra - 0.25, rn + 0.12)), z1 - 1.25, z1, casca, (), 0.12, 1)
        for a0, a1 in ((118, 178), (2, 68)):  # steps of the edge, where the chip locks
            p.placa(rot(arco(ra + 0.05, a0, a1) + arco(ra - 1, a1, a0)), z1 - 1.27, z1 - 0.02, casca, (), 0.12, 1)
        p.placa(rot(meia(rs, rn + 0.12)), z1 - 2.8, z1 - 1.2, casca, (), 0.05, 1)
        p.placa(rot(arco(ra - 0.3, 2, 67) + arco(ra - 1.5, 67, 2)), z1 - 2.75, z1 - 1.15, casca, (), 0.1, 1)
        corpo = p.placa(rot(meia(ra, rn + 0.12)), zc, z1 - 2.7, casca, (), 0.12, 1)
        corte = Peca('corte')  # the R is sunk in the wall: one tool per stroke
        faixa = lambda u0, u1, v0, v1: corte.placa(rot(arco(ra + 1, 100 + u0 * 18, 100 + u1 * 18, 2) + arco(ra - 0.2, 100 + u1 * 18, 100 + u0 * 18, 2)), zc + 0.75 + v0 * 3.5, zc + 0.75 + v1 * 3.5, casca, (), 0.005, 1)
        faixa(0, 0.24, 0, 1)
        faixa(0.2, 0.95, 0.8, 1)
        faixa(0.76, 1, 0.5, 0.96)
        faixa(0.2, 0.95, 0.38, 0.56)
        faixa(0.72, 0.96, 0, 0.42)
        cortar(corpo, corte)
        p.placa(rot(arco(ra + 0.95, 54, 90) + arco(ra - 1, 90, 54)), z1 - 3.35, z1 - 2.65, casca, (), 0.16, 2)
        p.placa(rot(arco(ra + 0.12, 8, 90) + arco(ra - 1, 90, 8)), zc + 0.02, z1 - 3.0, casca, (), 0.08, 1)
        r1, w = n['asa']
        p.placa(rot([(ra - 1.2, 0.1), (r1 - 0.6, 0.1), (r1, 0.7), (r1, w - 0.2), (r1 - 0.7, w + 0.5), (ra - 1.2, w + 0.5)]), zc + 2.4, z1 - 1.4, casca, (), 0.3, 3)
        p.placa(rot(retangulo(ra - 1.2, r1 - 0.7, 0.2, w + 0.7)), zc + 0.7, zc + 2.7, casca, (), 0.25, 2)
        p.placa(rot([(ra - 0.4, w + 0.4), (r1 - 2.6, w + 0.4), (r1 - 3.2, w + 2.0), (ra - 1.4, w + 2.2)]), zc + 0.35, zc + 2.6, casca, (), 0.2, 2)
        p.placa(rot(retangulo(-r1 + 0.1, -ra + 1.4, 0.1, w)), zc + 0.7, zc + 3.4, casca, (), 0.22, 2)
        p.placa([(rn - 0.5, z1 - 4.7), (ra + 0.5, z1 - 4.7), (ra + 0.5, z1 - 3.5), (rn - 0.5, z1 - 3.5)], -0.14, 0.14, verm, (), 0.05, 1, matriz=perfil(g))
    p.torno([(0, z1 - 3.0), (rn - 0.2, z1 - 3.0), (rn, z1 - 2.8), (rn, z1 - 0.2), (rn - 0.2, z1 - 0.02), (0, z1 - 0.02)], verm, 72)
    p.adesivo(circulo(rn - 0.3, 72), z1 + 0.01, M['adesivo_nucleo'], lambda q: uv_de(100, (rn - 0.3) / 96)((-q[1], q[0])))
    p.torno([(1.4, zc - 0.1), (5.0, zc - 0.1), (5.2, zc + 0.1), (5.2, zc + 1.1), (5.0, zc + 1.3), (1.4, zc + 1.3)], verm, 56)
    p.torno([(0, zc + 1.2), (4.2, zc + 1.2), (4.2, z1 - 2.9), (0, z1 - 2.9)], M['aco'], 48)
    dentes = [q for i in range(8) for q in girar([(2.0, -0.86), (2.5, -0.62), (3.6, -0.6), (3.95, -0.3), (3.95, 0.3), (3.6, 0.6), (2.5, 0.62), (2.0, 0.86)], 45 * i)]
    p.placa(dentes, z0, zc + 0.05, verm, [circulo(1.45, 32)], 0.12, 1)
    return p.juntar(n['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z1, ((ra, za), (rb, zb)), fundo = b['topo'], b['cone'], b['rebaixo']
    cone = lambda r: za + (zb - za) * (r - ra) / (rb - ra)
    p = Peca('base')
    # Steel tip: a small flat with a center mark on a wide cone.
    p.torno([(0, 0.18), (0.2, 0.14), (0.3, 0), (0.72, 0), (0.86, 0.08), (1.9, 1.2), (1.95, 1.32), (1.9, 1.5), (1.5, 1.7), (0, 1.7)], M['eixo'], 72)
    # Post, two round steps, flat cone and shoulder: one turned shell, hollow inside.
    corpo = p.torno([(0, 1.5), (2.3, 1.5), (2.6, 1.56), (2.78, 1.8), (2.86, 3.2), (3.05, 4.3), (3.5, 4.65), (4.1, 4.5), (4.5, 3.9), (4.75, 2.95), (4.95, 2.6), (5.2, 2.48), (5.42, 2.62), (5.62, 3.1), (5.75, 4.0), (5.74, 4.6), (5.6, 5.2),
                     (5.58, 6.05), (5.72, 6.25), (6.1, 6.15), (6.8, 5.62), (7.12, 5.52), (7.42, 5.72), (7.78, 6.45), (8.02, 7.45), (8.06, 8.5), (7.93, 9.05), (7.9, 9.35), (ra, za), (rb, zb), (rb + 0.18, zb - 0.16), (rb + 0.45, zb - 0.02), (15.75, 11.9), (16.45, 13.5), (16.95, 15.1), (17.05, z1 - 0.2), (16.9, z1),
                     (15.5, z1), (15.35, z1 - 0.2), (15.2, 14.0), (14.6, 12.45), (13.9, 12.1), (8.9, 11.0), (7.1, 10.75), (6.9, 7.3), (0, 7.3)], mat, 180)
    corte = Peca('corte')
    r0, r1, h, ht = b['clipe']
    for g in (0, 180):
        corte.placa(girar(retangulo(r0, r1, -h, h), g), 8, z1 + 1, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(r1 - 0.6, 19, -3.06, 3.06), g), 8, z1 + 1, mat, (), 0.01, 1)
    rl, re, ab, ae, zl = b['ressalto']
    rp, pino, nicho = b['pino']
    for g in b['ressaltos']:
        corte.placa(circulo(nicho, 32, girar([(rp, 0)], g)[0]), 9.6, zl + 0.05, mat, (), 0.01, 1)
    cortar(corpo, corte)
    # Beds of the two stickers: a prism of the outline, kept only over the cone, cuts the shell.
    metade = b['adesivo']
    forma = suave(metade + [[-x, y] for x, y in metade[-2:0:-1]], 3, 30)
    sede = {}
    for g in (0, 180):
        prisma = Peca('prisma')
        prisma.placa(girar(forma, g), 6.1, 13.5, mat, (), 0.01, 1)
        cunha = Peca('cunha')
        cunha.torno([(7.2, 6.4), (15.2, 6.4), (15.2, cone(15.2) + fundo), (7.2, cone(7.2) + fundo)], mat, 180)
        cortar(prisma.objs[0], cunha, 'INTERSECT')
        cortar(corpo, prisma)
    # The sticker is the floor of the bed itself, lifted by a hair: it follows the cone exactly.
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    chao = lambda v: abs(v.co.z - cone(math.hypot(v.co.x, v.co.y)) - fundo) < 0.012
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not (f.normal.z < -0.8 and all(chao(v) for v in f.verts))], context='FACES')
    for v in bm.verts:
        v.co.z -= 0.03
    me = bpy.data.meshes.new('base')
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, M['adesivo_base'], uv_de(15, 1, -1))
    # Six lugs with a round pin in a niche of the shoulder.
    for g in b['ressaltos']:
        p.placa(girar([(rl - 0.9, -4.75), *[(math.cos(RAD(t)) * re, math.sin(RAD(t)) * re) for t in (-ae, -ae / 2, 0, ae / 2, ae)], (rl - 0.9, 4.75), (15.95, 4.4), (15.95, -4.4)], g), zl, z1 - 0.06, mat, (), 0.3, 3)
        cp = girar([(rp, 0)], g)[0]
        p.torno([(0, zl - 0.62), (pino * 0.8, zl - 0.6), (pino * 0.96, zl - 0.48), (pino, zl - 0.25), (pino, zl + 0.3), (0, zl + 0.3)], mat, 32, cp)
    # Clips: two posts, the lip that turns down over the shoulder and the slider with its notch.
    for i, g in enumerate((0, 180)):
        poste = [(14.35, 11.1), (14.75, 10.78), (15.5, 10.9), (16.2, 11.6), (17.05, 13.6), (17.45, 15.2), (17.45, z1), (14.35, z1)]
        for s in (-1, 1):
            y0, y1 = sorted((s * 3.12, s * 4.45))
            p.placa(poste, y0, y1, mat, (), 0.22, 2, matriz=perfil(g))
        labio = [(14.2, 11.4), (14.45, 10.82), (14.95, 10.52), (15.7, 10.68), (16.35, 11.4), (17.2, 13.5), (17.6, 15.2), (17.6, z1), (16.6, z1), (15.6, 12.9), (14.2, 12.4)]
        p.placa(labio, -3.0, 3.0, mat, (), 0.22, 3, matriz=perfil(g))
        # One slider has a round notch, the other a longer one that ends square.
        u = [(12.0, 0.92), (13.25, 0.92), *[(13.25 + x, y) for x, y in arco(0.92, 72, -72, 18)], (13.25, -0.92), (12.0, -0.92)]
        p.placa(girar(retangulo(r0 - 0.3, r1 + 0.2, -ht, ht), g), 11.6, 12.4, mat, [girar(u, g), girar(circulo(0.3, 20, (12.15, 1.62)), g)], 0.1, 1)
        p.placa(girar(retangulo(r0 - 0.4, r1 + 0.3, -ht + 0.1, ht - 0.1), g), 13.1, 13.5, mat, (), 0.1, 1)
        for s in (-1, 1):
            y0, y1 = sorted((s * 4.2, s * 4.9))
            p.placa(girar(retangulo(9.6, 15.9, y0, y1), g), 11.9, z1 - 0.1, mat, (), 0.12, 1)
    # Inside: seat of the core with the star of its gear.
    estrela = [q for i in range(8) for q in girar([(2.1, -0.8), (3.8, -0.8), (4.25, -0.42), (4.25, 0.42), (3.8, 0.8), (2.1, 0.8)], 45 * i)]
    p.placa(circulo(6.95, 72), 10.2, 10.95, mat, [estrela], 0.08, 1)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
