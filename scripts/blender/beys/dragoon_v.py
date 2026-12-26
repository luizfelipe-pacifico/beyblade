"""Dragoon V, A-41: Eight Attacker ring (four claws, four fangs), Neo Left SG with the metal weight core,
Ten Wide and Magne Flat Base with its clear plastic tip."""
import math

import bmesh
import bpy

from comum import plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

Q = (0, -90, -180, -270)  # the four quarters of the ring, clockwise from the top of the photo


def crescer(q, d):
    """Offset of a closed outline, outward for d > 0; two walls on the same line leave black specks."""
    n, s = len(q), 1 if sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q))) > 0 else -1
    saida = []
    for i, (x, y) in enumerate(q):
        (ax, ay), (bx, by) = q[i - 1], q[(i + 1) % n]
        t = (bx - ax, by - ay)
        c = math.hypot(*t) or 1
        saida.append((x + s * t[1] / c * d, y - s * t[0] / c * d))
    return saida


def cortar(ob, corte):
    """Subtracts every solid of the helper part, which disappears afterwards."""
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
        m.operation, m.object, m.solver = 'DIFFERENCE', c, 'EXACT'
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        ob.modifiers.remove(m)
        ob.data = me
        me.materials.clear()
        me.materials.append(mat)
        for f in me.polygons:
            f.material_index = 0
        bpy.data.objects.remove(c)


def feijao(r0, r1, a0, a1):
    """Bent slot with round ends."""
    m, h = (r0 + r1) / 2, (r1 - r0) / 2
    ponta = lambda a, s: [(math.cos(math.radians(a)) * m + math.cos(math.radians(a + t)) * h, math.sin(math.radians(a)) * m + math.sin(math.radians(a + t)) * h) for t in range(s + 30, s + 180, 30)]
    d = math.degrees(h / m)
    return arco(r1, a0 + d, a1 - d) + ponta(a1 - d, 0) + arco(r0, a1 - d, a0 + d) + ponta(a0 + d, 180)


def gomo(r, a):
    """Half of a slotted screw head; without points along the straight side the top face gets a black sliver."""
    x, y = math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r
    return arco(r, a, 180 - a, 8) + [(x * t, y) for t in (-0.6, -0.2, 0.2, 0.6)]


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.5), (r - 0.8, z0 + 0.5), (r - 0.7, z0), (r - 0.2, z0), (r, z0 + 0.2), (r, z1 - 1.5), (r - 0.05, z1 - 1.4), (r - 0.05, z1 - 0.5), (r - 0.2, z1 - 0.15), (r - 0.45, z1), (rs + 0.12, z1), (rs, z1 - 0.12), (rs, z1 - 0.22), (0, z1 - 0.22)], mat, 128)
    g = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.18, M['adesivo_chip'], uv)
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        p.placa(girar([(5, -w), *arco(rb, -a, a, 3), (5, w)], lado), zb - 1.1, zb, mat, (), 0.16, 2)
        p.placa(girar([(5, -w + 0.3), *arco(rb - 0.9, -a, a, 3), (5, w - 0.3)], lado), z0 + 1.6, zb - 1.0, mat, (), 0.1, 1)
        # Hook that goes down through the slot of the ring.
        p.placa(girar(arco(rb - 0.15, -16, 16) + arco(rb - 0.8, 16, -16), lado), z0 + 0.4, zb - 0.9, mat, (), 0.12, 1)
        for s in (-1, 1):  # foot of the disc that turns under the ring
            p.placa(girar(arco(r + 0.95, 90 + s * 6, 90 + s * 24) + arco(r - 0.6, 90 + s * 24, 90 + s * 6), lado), z0, z0 + 0.7, mat, (), 0.1, 1)
    return p.juntar()


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    k, c, (z0, zb, zf), (zg, zt) = a['mm_px'], a['centro'], a['z'], a['z_garra']
    px = lambda q: plano(q, c, k)
    uv = uv_de(430, k)
    fundo = 0.2  # depth of the sticker beds
    p = Peca('anel')
    quatro = lambda q: [v for g in Q for v in girar(q, g)]
    ang = lambda q: math.degrees(math.atan2(q[1], q[0]))
    presa = px(a['presa'])
    rc = a['raio_corpo'] * k
    corpo = quatro(suave(presa, 2, 30)[:-1] + arco(rc, ang(presa[-1]) - 1, ang(girar([presa[0]], -90)[0]) + 1, 4))
    rj, j0, j1 = a['janela']
    furo = lambda q: [v for g in (0, 180) for v in girar(arco(rj * k, j1, j0, 3)[1:-1] + px(q), g)]
    baixo, alto = furo(a['meio_furo_baixo']), furo(a['meio_furo_alto'])
    f0, f1, fa = a['fenda']
    fendas = [girar(arco(f1 * k, -fa, fa) + arco(f0 * k, fa, -fa), g) for g in (0, 180)]
    # Pockets of the mold and the holes of the two screws, on the underside.
    x, y, rp, fenda_p = a['parafuso']
    [pf] = px([[x, y]])
    pinos = [circulo(1.15, 32, girar([pf], g)[0]) for g in (0, 180)]
    bolsos = [girar(feijao(12.3, 14.9, 101, 130), g) for g in Q] + [girar(feijao(12.9, 14.9, 47, 62), g) for g in Q]
    p.placa(corpo, z0, z0 + 1.35, mat, [baixo, *fendas, *pinos, *bolsos], 0.14, 1)
    p.placa([(u * 0.997, v * 0.997) for u, v in corpo], z0 + 1.3, zb, mat, [[(u * 1.003, v * 1.003) for u, v in alto]], 0.16, 1)
    # Seat of the chip arms, lower than the ring.
    s_r, s_h, s_z = a['assento']
    for g in (0, 180):
        t = math.degrees(math.asin(s_h / s_r))
        t2 = math.degrees(math.asin(s_h / 142))
        p.placa(girar(arco((s_r + 26) * k, -t * 1.1, t * 1.1) + arco(143 * k, t2, -t2), g), z0 + 1.2, s_z, mat, [girar(q, -0) for q in fendas[:1]] if g == 0 else [fendas[1]], 0.06, 1)
        p.placa(girar(arco(177 * k, -t2 * 0.75, t2 * 0.75) + arco(144 * k, t2 * 0.97, -t2 * 0.97), g), s_z - 0.1, s_z + 0.35, mat, (), 0.08, 1)
    por_quarto = [[a['azul'], a['verde']] for _ in Q]
    verm = {0: [a['vermelho_1'], a['tarja'], a['creme']], 1: [a['vermelho_2']]}
    faixas = quatro(suave(px(a['faixa']), 2, 30))
    camas = []
    for i, g in enumerate(Q):
        reto = lambda q: suave(px(q), 2, 34)
        gira = 0 if i % 2 == 0 else -90
        for n, q in enumerate(verm[i % 2]):  # traced on the quarter where they are
            camas.append((girar(reto(q), g - gira), i % 2 == 0 and n > 0))
        camas.append((girar(px(a['verde']), g), False))
    # The strip and the bar of the first red sticker share one bed.
    tarja = lambda g: girar(px([[411, 196], [413, 190], [425, 184], [438, 177.5], [462, 221.5], [448, 228], [437, 233], [431, 231]]), g)
    vaos = [q for q, junto in camas if not junto]
    p.placa(faixas, zb - 0.2, zf - fundo, mat, [alto], 0.05, 1)
    unidos = [girar(suave(px([[411, 196], [413, 190], *a['vermelho_1'][:-1], [461, 222], [437, 233], [431, 231]]), 2, 34), g) for g in (0, 180)]
    outros = [q for q in vaos if not any(abs(q[0][0] - u[0]) + abs(q[0][1] - u[1]) < 0.02 for w in unidos for u in w)]
    p.placa([(u * 0.999, v * 0.999) for u, v in faixas], zf - fundo - 0.05, zf, mat, [[(u * 1.002, v * 1.002) for u, v in alto], *unidos, *outros], 0.04, 1)
    for q, _ in camas:
        p.adesivo(q, zf - fundo + 0.03, st, uv)
    for i, g in enumerate(Q):
        rot = lambda q: girar(q, g)
        reto = lambda q, n=2: suave(px(q), n, 30)
        # Step of the fang, claw in two levels, its lip and the tail with the green sticker.
        p.placa(rot(crescer(reto(a['degrau_presa']), -0.06)), zb - 0.1, zb + 0.32, mat, (), 0.2, 2)
        p.placa(rot(crescer(reto(a['garra']), 0.02)), zg, zb + 0.05, mat, (), 0.2, 2)
        p.placa(rot(reto(a['ponta_garra'])), a['z_ponta'], zg + 0.6, mat, (), 0.25, 2)
        lam = crescer(reto(a['lamina'], 3), 0.04)
        azul = reto(a['azul'], 3)
        p.placa(rot(lam), zb - 0.3, zt - fundo, mat, (), 0.05, 1)
        p.placa(rot(lam), zt - fundo - 0.12, zt, mat, [rot(azul)], 0.12, 2)
        p.adesivo(rot(azul), zt - fundo + 0.03, st, uv)
        p.placa(rot(crescer(reto(a['cauda']), 0.03)), zg + 0.2, zf + 0.42, mat, (), 0.2, 2)
        p.placa(rot(crescer(px(a['relevo']), -0.05)), zf - 0.1, zf + 0.2, mat, (), 0.12, 1)
        p.placa(rot(px(a['ressalto'])), zf - 0.1, zf + 0.16, mat, (), 0.1, 1)
        # Two ribs under the claw, along its curve.
        for q in ([[520, 40], [560, 48], [610, 76], [655, 108], [650, 114], [605, 84], [557, 56], [522, 48]], [[540, 92], [575, 112], [600, 134], [595, 140], [570, 119], [538, 100]]):
            p.placa(rot(suave(px(q), 2, 50)), zg - 0.25, zg + 0.2, mat, (), 0.1, 1)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(suave(px(a['barra']), 3, 40)), s_z - 0.2, a['z_barra'], mat, (), 0.42, 4)
        for q in a['batentes']:
            p.placa(rot(px(q)), zb - 0.2, zf + 0.55, mat, (), 0.24, 3)
        cc = rot([pf])[0]
        r = rp * k
        p.placa(circulo(r + 0.12, 48, cc), zf - 0.3, zf + 0.12, mat, (), 0.1, 1)
        parte = lambda s: [(cc[0] + u, cc[1] + v) for u, v in girar(gomo(r, 8), fenda_p + g + (0 if s > 0 else 180))]
        for s in (1, -1):
            p.placa(parte(s), zf - 0.1, zt + 0.32, mat, (), 0.18, 2)
        p.placa(circulo(r - 0.3, 40, cc), zf, zt + 0.12, mat, (), 0.05, 1)
    return p.juntar()


def fazer_disco(F, M):
    """Ten Wide: ten-sided rim with two lobes, two pairs of spokes and two square lugs, flush with the rim only underneath."""
    d, mat = F['disco'], M['disco']
    c, k, (z0, z1), (e0, e1) = d['centro'], d['mm_px'], d['z'], d['recuo']
    px = lambda q: plano(q, c, k)
    p = Peca('disco')
    rl, al, wl = d['lobo']
    fora = []
    for i in range(10):
        a = math.radians(al + 36 * i)
        if i % 5:
            fora.append((math.cos(a) * d['raio'] * k, math.sin(a) * d['raio'] * k))
        else:  # round lobe over the corner
            m = (rl - wl) * k
            fora += [(math.cos(a) * m + math.cos(a + math.radians(t)) * wl * k, math.sin(a) * m + math.sin(a + math.radians(t)) * wl * k) for t in range(-75, 76, 15)]
    p.placa(fora, z0, z1, mat, [circulo(d['raio_aro'] * k, 128)], 0.35, 3)
    x, y, rf, rb = d['furo']
    xa, ya, ra = d['furo_aba']
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        q = px(d['raios'])
        borda = arco((d['raio_aro'] + 12) * k, *[math.degrees(math.atan2(*v[::-1])) for v in (q[-1], q[0])])
        p.placa(rot(suave(q, 3, 25) + borda), z0 + e0, z1 - e1, mat, [rot(suave(px(j), 3, 30)) for j in d['janelas']] + [rot(circulo(rf * k, 32, px([[x, y]])[0]))], 0.25, 2)
        p.placa(rot(circulo(rb * k, 40, px([[x, y]])[0])), z0 + e0 - 0.05, z1 - e1 + 0.15, mat, [rot(circulo((rf + 0.3) * k, 32, px([[x, y]])[0]))], 0.12, 1)
        p.placa(rot(px(d['aba'])), z0 + e0, z1 - 0.15, mat, [rot(circulo(ra * k, 28, px([[xa, ya]])[0]))], 0.2, 2)
    return p.juntar(d['giro'])


def fazer_nucleo(F, M):
    """Neo Left SG: shell in two halves, with the L, the shelves and the two pairs of wings, around the MW core."""
    n, casca = F['nucleo'], M['corpo']
    z0, z1 = n['z']
    ra, rs, rn = n['raio_aba'], n['raio_sulco'], n['raio_nucleo']
    p = Peca('nucleo')
    zc = z0 + 1.45
    meia = lambda r, r2: arco(r, 1.4, 178.6, 5) + arco(r2, 178.2, 1.8, 5)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(meia(ra, rn + 0.12)), z1 - 1.5, z1, casca, (), 0.16, 2)
        for a0, a1 in ((20, 62), (118, 160)):  # steps of the edge, where the chip locks
            p.placa(rot(arco(ra + 0.33, a0, a1) + arco(ra - 0.6, a1, a0)), z1 - 1.45, z1 - 0.08, casca, (), 0.12)
        p.placa(rot(meia(rs, rn + 0.12)), z1 - 3.0, z1 - 1.4, casca, (), 0.05, 1)
        p.placa(rot(meia(ra + 0.2, rn + 0.12)), zc, z1 - 2.6, casca, (), 0.18, 2)
        r, a0, a1 = n['prateleira']
        p.placa(rot(arco(r, a0, a1) + arco(ra - 1, a1, a0)), z1 - 2.75, z1 - 2.0, casca, (), 0.14)
        p.placa(rot(arco(ra + 0.75, a0 + 2, a1 - 2) + arco(ra - 1, a1 - 2, a0 + 2)), zc + 0.2, z1 - 2.7, casca, (), 0.14)
        for alt, b0, b1 in ((0.6, 62, 78), (3.0, 62, 64.5)):  # the L of left spin
            p.placa(rot(arco(ra + 0.4, b0, b1, 2) + arco(ra, b1, b0, 2)), zc + 0.35, zc + 0.35 + alt * 0.95, casca, (), 0.08, 1)
        r1, w = n['asa']
        # Tall post with a round back on one side of the wing, low box on the other.
        p.placa(rot([(ra - 1.4, -w - 0.4), (r1 - 0.8, -w - 0.4), (r1, -w + 0.3), (r1, -0.5), (r1 - 0.7, 0), (ra - 1.4, 0)]), zc + 1.9, z1 - 1.75, casca, (), 0.25, 3)
        p.placa(rot(retangulo(ra - 1.6, r1 - 0.2, -0.4, w + 0.9)), zc + 0.4, zc + 2.3, casca, (), 0.25, 3)
    p.torno([(0, z1 - 3.1), (rn - 0.2, z1 - 3.1), (rn, z1 - 2.9), (rn, z1 - 0.25), (rn - 0.2, z1 - 0.05), (0, z1 - 0.05)], casca, 72)
    p.adesivo(circulo(rn - 0.35, 72), z1 - 0.02, M['adesivo_nucleo'], uv_de(100, (rn - 0.35) / 96))
    p.torno([(0, zc - 0.1), (4.35, zc - 0.1), (4.55, zc + 0.1), (4.55, zc + 1.2), (4.35, zc + 1.4), (0, zc + 1.4)], casca, 56)
    p.torno([(0, zc + 1.2), (5.2, zc + 1.2), (5.2, z1 - 3), (0, z1 - 3)], M['aco'], 48)
    dentes = [q for i in range(8) for q in girar([(1.75, -0.68), (3.55, -0.42), (3.75, -0.2), (3.75, 0.2), (3.55, 0.42), (1.75, 0.68)], 45 * i)]
    p.placa(dentes, z0, zc, casca, [circulo(0.95, 24)], 0.14)
    return p.juntar(n['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    k, c, z1, zb, zp = b['mm_px'], b['centro'], b['topo'], b['z_faixa'], b['z_patamar']
    px = lambda q: [(-(x - c[0]) * k, -(y - c[1]) * k) for x, y in q]  # photo from below, seen from above
    p = Peca('base')
    cl = b['clipe']
    clipes = (cl, cl + 180)
    corpo = p.torno([(4.0, 3.35), (4.06, 3.12), (4.25, 3.04), (4.5, 3.18), (4.95, 3.72), (5.3, 4.32), (5.55, 4.95), (5.66, 5.36), (5.8, 5.46), (5.95, 5.7), (6.25, zp), (8.95, zp), (9.15, zp + 0.15), (9.35, zb), (13.5, zb), (13.75, zb + 0.2), (14.4, 11.0), (14.4, z1 - 0.15), (14.25, z1),
                     (13.6, z1), (13.45, z1 - 0.2), (13.3, zb + 0.75), (9.0, zb + 0.75), (8.75, zp + 0.7), (5.05, zp + 0.7), (5.05, 5.75), (4.0, 4.9)], mat, 144)
    corte = Peca('corte')
    f0, f1, fh = b['feijao'][:3]
    for q in (0, 90, 180, 270):
        g0, g1 = b['feijao'][2:]
        corte.placa([(v[0], v[1]) for v in girar(feijao(f0, f1, g0, g1), cl + q)], zp - 1, zp + 0.22, mat, (), 0.01, 1)
    r0, r1, h = b['fenda']
    for g in clipes:
        corte.placa(girar(retangulo(r0, r1 + 0.4, -h, h), g), zb - 2, z1 + 1, mat, (), 0.01, 1)
    cortar(corpo, corte)
    # Beds of the four stickers, with a thin frame.
    a0, a1, gx, gy = b['adesivo']

    def setor(ri, re, x, y):
        t = lambda r: (math.degrees(math.asin(y / r)), math.degrees(math.acos(x / r)))
        return arco(re, *t(re)) + arco(ri, *t(ri)[::-1])
    espelho = lambda q: [(-x, y) for x, y in reversed(q)]
    todos = lambda s: [girar(q, cl + g) for g in (0, 180) for q in (s, espelho(s))]
    camas, colas = todos(setor(a0 - 0.1, a1 + 0.1, gx - 0.1, gy - 0.1)), todos(setor(a0, a1, gx, gy))
    lado = lambda g: girar(setor(a0 - 0.75, 13.45, -9, gy - 0.22), cl + g)
    for g in (0, 180):
        contorno = girar([*arco(13.45, math.degrees(math.asin((gy - 0.25) / 13.45)), 180 - math.degrees(math.asin((gy - 0.25) / 13.45))), *arco(9.5, 180 - math.degrees(math.asin((gy - 0.25) / 9.5)), math.degrees(math.asin((gy - 0.25) / 9.5)))], cl + g)
        meus = camas[:2] if g == 0 else camas[2:]
        p.placa(contorno, zb - 0.16, zb + 0.2, mat, meus, 0.07, 1)
    for q in colas:
        p.adesivo(q[::-1], zb - 0.03, M['adesivo_base'], uv_de(13.4, 1, -1), True)
    # Wings: thin plate with the raised fang and claw of each quarter.
    placa = suave(px(b['placa']), 2, 34)
    for i, g in enumerate(Q):
        rot = lambda q: girar(q, g)
        p.placa(rot(placa), 11.15, z1, mat, (), 0.15, 1)
        p.placa(rot(crescer(suave(px(b['presa']), 2, 34), 0.02)), 10.35, 11.3, mat, (), 0.2, 2)
        p.placa(rot(crescer(suave(px(b['asa']), 2, 34), 0.02)), 9.95, 11.3, mat, (), 0.25, 2)
        p.placa(rot(crescer(suave(px(b['degrau_asa']), 2, 34), -0.05)), 9.7, 10.2, mat, (), 0.16, 2)
    # Two screws on the shoulder.
    rp, r = b['parafusos']
    for g in clipes:
        p.placa(girar([(5.6, -1.35), (rp, -1.55), *arco(1.55, -85, 85, 17), (5.6, 1.35)][:2] + [(rp + x, y) for x, y in arco(1.55, -85, 85, 17)] + [(5.6, 1.35)], g), zp - 0.4, zp + 0.3, mat, (), 0.16, 2)
        cc = girar([(rp, 0)], g)[0]
        for s in (0, 180):
            q = [(cc[0] + u, cc[1] + v) for u, v in girar(gomo(r, 9), 50 + g + s)]
            p.placa(q, zp - 0.95, zp + 0.1, mat, (), 0.24, 3)
        p.placa(circulo(r - 0.2, 32, cc), zp - 0.8, zp + 0.1, mat, (), 0.05, 1)
    # Clips: frame of the slot, slider with its round notch and the lip outside.
    m0, m1, mh = b['moldura']
    t0, t1, th, tz = b['trava']
    for g in clipes:
        rot = lambda q: girar(q, g)
        p.placa(rot([(m0, -mh), (m1 - 0.7, -mh), (m1, -mh + 0.9), (m1, -th - 0.12), (r1, -th - 0.12), (r1, -h), (r0, -h), (r0, h), (r1, h), (r1, th + 0.12), (m1, th + 0.12), (m1, mh - 0.9), (m1 - 0.7, mh), (m0, mh)]), zb - 0.6, zb + 1.6, mat, (), 0.18, 2)
        u = [(r0 + 0.15, 0.9), (12.4, 0.9), *[(12.4 + x, y) for x, y in arco(0.9, 75, -75, 15)], (12.4, -0.9), (r0 + 0.15, -0.9)]
        p.placa(rot([(r0 + 0.15, -2.85), (r1 + 0.3, -2.85), (r1 + 0.3, 2.85), (r0 + 0.15, 2.85), *u]), zb + 0.55, zb + 1.7, mat, (), 0.12, 2)
        p.placa(rot(retangulo(r0 + 0.95, 13.3, -1.0, 1.0)), zb + 1.0, zb + 1.8, mat, (), 0.1, 1)
        p.placa([(t0, tz + 0.35), (t0 + 0.25, tz), (t0 + 0.7, tz + 0.1), (t1, tz + 1.6), (t1, 11.2), (t0, 11.2)], -th, th, mat, (), 0.22, 3, matriz=perfil(g))
        p.placa(rot(retangulo(r0 + 0.2, t1 - 0.2, -2.9, 2.9)), 10.75, 11.4, mat, (), 0.1, 1)
    # Inside: seat of the core, with the star, and the rails of the wings.
    estrela = [q for i in range(8) for q in girar([(1.95, -0.72), (3.6, -0.78), (4.1, -0.4), (4.1, 0.4), (3.6, 0.78), (1.95, 0.72)], 45 * i)]
    p.placa(circulo(5.3, 64), zp + 0.35, zp + 0.95, mat, [estrela], 0.08, 1)
    for g in (cl + 45, cl + 135, cl + 225, cl + 315):
        p.placa(girar(retangulo(9.6, 13.4, -0.35, 0.35), g), zb + 0.6, z1 - 0.9, mat, (), 0.1, 1)
    for g in clipes:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.6, 13.5, *sorted((s * 4.1, s * 4.7))), g), zb + 0.6, z1 - 0.5, mat, (), 0.12, 1)
    return p.juntar()


def fazer_ponta(F, M):
    """Clear plastic tip: flat rim around a well with a small dome; the magnet sits behind it."""
    mat = M['ponta']
    no = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    no.inputs['Alpha'].default_value = 0.42
    p = Peca('ponta')
    p.torno([(0, 1.05), (2.2, 1.05), (2.25, 0.15), (2.45, 0), (3.25, 0), (3.6, 0.18), (3.78, 0.6), (3.8, 5.95), (4.6, 6.0), (4.72, 6.15), (4.72, 6.95), (4.6, 7.1), (0, 7.1)], mat, 96)
    p.torno([(0, 0.25), (0.5, 0.3), (0.85, 0.5), (1.0, 0.9), (1.9, 0.98), (2.15, 1.1), (2.15, 3.4), (0, 3.4)], M['miolo'], 64)
    p.torno([(0, 3.45), (2.15, 3.45), (2.15, 6.9), (0, 6.9)], M['aco'], 48)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base, 'ponta': fazer_ponta}
