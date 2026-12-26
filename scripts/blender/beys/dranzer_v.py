"""Dranzer V, A-47: Cross Attacker ring, Neo Right SG with the red south magnecore, Ten Balance and the
Volcano Change Base: a low body and a free wheel on a steel shaft with a flat and a sharp end."""
import math

import bmesh
import bpy
from mathutils import Matrix

from comum import dobro, plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

RAD = math.radians
QUARTOS = (0, 90, 180, 270)
R = lambda g: Matrix.Rotation(RAD(g), 4, 'Z')


def crescer(q, d):
    """Offset of a closed outline, outward for d > 0."""
    s = 1 if sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q))) > 0 else -1
    saida = []
    for i, (x, y) in enumerate(q):
        (ax, ay), (bx, by) = q[i - 1], q[(i + 1) % len(q)]
        c = math.hypot(bx - ax, by - ay) or 1
        saida.append((x + s * (by - ay) / c * d, y - s * (bx - ax) / c * d))
    return saida


def interpolar(tabela, s):
    if s <= tabela[0][0]:
        return tabela[0][1]
    for (a, u), (b, v) in zip(tabela, tabela[1:]):
        if s <= b:
            return u + (v - u) * (s - a) / (b - a)
    return tabela[-1][1]


def inclinar(ob, altura, y0, base=None, matriz=None, sobe=None):
    """Bends the flat top along y: `altura(s)` with s = distance from the tip of the claw. Cut in strips first."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    ys = [v.co.y for v in bm.verts]
    for i in range(1, 40):
        y = y0 + i * 0.6
        if min(ys) < y < max(ys):
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], dist=1e-4, plane_co=(0, y, 0), plane_no=(0, 1, 0))
    topo = max(v.co.z for v in bm.verts)
    for v in bm.verts:
        h = altura(v.co.y - y0)
        if base is None:
            v.co.z += h - topo
        else:
            v.co.z = base + (v.co.z - base) * (h - base) / (topo - base)
    if sobe:  # behind y the underside goes up, over the pocket
        y, z = sobe
        for v in bm.verts:
            if v.co.y > y and v.co.z < z:
                v.co.z = z
    bm.to_mesh(me)
    bm.free()
    if matriz:
        me.transform(matriz)
    return ob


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


def gomo(r, a):
    """Half of a slotted screw head."""
    x, y = math.cos(RAD(a)) * r, math.sin(RAD(a)) * r
    return arco(r, a, 180 - a, 8) + [(x * t, y) for t in (-0.6, -0.2, 0.2, 0.6)]


def feijao(r0, r1, a0, a1):
    """Bent slot with round ends."""
    m, h = (r0 + r1) / 2, (r1 - r0) / 2
    ponta = lambda a, s: [(math.cos(RAD(a)) * m + math.cos(RAD(a + t)) * h, math.sin(RAD(a)) * m + math.sin(RAD(a + t)) * h) for t in range(s + 30, s + 180, 30)]
    d = math.degrees(h / m)
    return arco(r1, a0 + d, a1 - d, 5) + ponta(a1 - d, 0) + arco(r0, a1 - d, a0 + d, 5) + ponta(a0 + d, 180)


def gota(p, c, r, z, alto, mat, desce=1):
    """Small round nub standing on the plane z."""
    x, y = c
    s = [(0, z - 0.15 * desce), (r, z - 0.15 * desce), (r, z + alto * 0.35 * desce), (r * 0.8, z + alto * 0.75 * desce), (r * 0.42, z + alto * 0.96 * desce), (0, z + alto * desce)]
    p.torno(s, mat, 20, (x, y))


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.5), (r - 0.95, z0 + 0.5), (r - 0.85, z0), (r - 0.25, z0), (r - 0.05, z0 + 0.2), (r, z1 - 0.5), (r - 0.12, z1 - 0.18), (r - 0.4, z1), (rs + 0.12, z1), (rs, z1 - 0.12), (rs, z1 - 0.22), (0, z1 - 0.22)], mat, 128)
    g = RAD(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.18, M['adesivo_chip'], uv)
    a = math.degrees(math.asin(w / rb))
    eixo = F['anel']['eixo']
    rf, f = c['furo']
    rm, m, off = c['marca']
    for lado in (eixo, eixo + 180):
        furo = girar(circulo(f, 32, (rf, 0)), lado)
        disco = girar(circulo(m, 32, (rm, -off * 3.0)), lado)
        braco = girar([(6, -w), *arco(rb, -a, a, 3), (6, w)], lado)
        p.placa(braco, zb - 0.55, zb, mat, [furo, disco], 0.1, 1)
        p.placa([(x * 0.999, y * 0.999) for x, y in braco], zb - 1.3, zb - 0.45, mat, (), 0.05, 1)
        p.placa(girar(circulo(m - 0.05, 32, (rm, -off * 3.0)), lado), zb - 0.5, zb - 0.05, mat, (), 0.05, 1)
        # Hook that goes down through the slot of the ring.
        p.placa(girar(arco(rb - 0.05, -16, 16) + arco(rb - 0.8, 16, -16), lado), zb - 1.9, zb - 1.2, mat, (), 0.12, 1)
        for s in (-1, 1):  # posts beside the arm
            y0, y1 = sorted((s * (w - 0.1), s * (w + 1.05)))
            p.placa(girar(retangulo(6.6, 9.25, y0, y1), lado), zb - 2.4, zb + 0.55, mat, (), 0.16, 2)
    return p.juntar()


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    k, c, (z0, zc) = a['mm_px'], a['centro'], a['z']
    px = lambda q: plano(q, c, k)
    s_ = lambda nome, n=2, canto=32: suave(px(a[nome]), n, canto)
    uv = uv_de(170, k)  # square around the claw, the frame and the eye of the right quarter
    uvq = lambda co: uv((co[0] - 235 * k, co[1] - 22 * k))
    p = Peca('anel')
    ang = lambda q: math.degrees(math.atan2(q[1], q[0]))
    rc, rm, eixo = a['raio'] * k, a['raio_miolo'] * k, a['eixo']
    y0 = px([[0, a['y_ponta']]])[0][1]

    # Body: a round plate with the two windows; the arms of the chip rest on lower seats.
    janela = px(a['janela'])
    [canto_b] = px([a['ponta_assento']])
    fim = ang(canto_b)
    hub = arco(rm, fim - 4, fim - 83, 4)
    miolo = dobro([*janela, canto_b, *hub])
    # Lower plate, open to the slots; in the seat sectors it starts farther out.
    rs = 197 * k
    aberto = dobro([*janela, *arco(rs, ang(janela[-1]) - 1, ang(girar([janela[0]], -180)[0]) + 1, 3)])
    p.placa(circulo(rc, 144), z0, z0 + 1.6, mat, [aberto], 0.18, 1)
    canal = a['canal'] * k
    t0, t1 = math.degrees(math.asin(canal / rs)), math.degrees(math.asin(canal / (212 * k)))
    # Upper plate: straight walls beside the arm, up to the bar.
    par = lambda g: girar([(math.cos(RAD(t0)) * rs, -canal), *arco(212 * k, -t1, t1, 4), (math.cos(RAD(t0)) * rs, canal)], g)
    # Going clockwise from the top seat: its right wall, the window, the left wall of the bottom seat, its channel.
    inicio, final = girar([(142 * k, -canal)], eixo)[0], girar([(142 * k, canal)], eixo - 180)[0]
    vao_alto = dobro([inicio, *janela, canto_b, final, *par(eixo - 180)[::-1]])
    p.placa(circulo(rc * 0.998, 144), z0 + 1.5, zc, mat, [vao_alto], 0.16, 1)
    # Seats, with the slot where the hook goes down, and the bar around the chip on the underside.
    f0, f1, fa = a['fenda']
    d0, d1 = ang(janela[0]) - eixo, 180 + ang(canto_b) - eixo
    for g in (eixo, eixo + 180):
        fenda = girar(arco(f1 * k, -fa, fa) + arco(f0 * k, fa, -fa), g)
        fora = arco(214 * k, d0 + 6, d1 - 6, 3)
        p.placa(girar([*fora, (math.cos(RAD(d1)) * 190 * k, math.sin(RAD(d1)) * 190 * k), *arco(rm, d1 - 1, d0 + 1, 4), (math.cos(RAD(d0)) * 190 * k, math.sin(RAD(d0)) * 190 * k)], g), z0 + 0.8, z0 + 1.65, mat, [fenda], 0.08, 1)
        p.placa(girar([*arco(160 * k, d0 + 2, d1 - 2), *arco(141 * k, d1 - 2, 20), *arco(rm + 0.02, 19.5, -19.5), *arco(141 * k, -20, d0 + 2)], g), z0 + 0.25, z0 + 0.9, mat, (), 0.12, 1)
        p.placa(girar(px(a['barra']), g - eixo), zc - 1.0, a['z_barra'], mat, (), 0.28, 3)

    (m0, m1), (t_0, t_1) = a['z_moldura'], a['z_tras']
    ver, ama, verm = px(a['verde']), px(a['amarelo']), px(a['vermelho'])
    H, Hs = (lambda s: interpolar(a['rampa'], s)), (lambda s: interpolar(a['rampa_adesivo'], s))
    for i, g in enumerate(QUARTOS):
        m = R(g)
        poe = lambda q, b, t, furos=(), borda=0.14, passos=2: p.placa(q, b, t, mat, furos, borda, passos, matriz=m)
        poe(s_('espinho', 2, 40), z0 + 0.9, zc - 0.45, (), 0.2)
        # Claw: floor of the tip, block of the sticker and outer lip that falls toward the tip.
        x, y, rf, rh, ga = a['cruz']
        [cc] = px([[x, y]])
        dial = g == 90
        chao = s_('chao')
        poe(chao, z0 + 0.04, z0 + 1.4, () if dial else [circulo(rf * k, 40, cc)], 0.16)
        poe([(u * 0.998, v * 0.998) for u, v in chao], z0 + 1.35, z0 + 1.95, (), 0.16)
        if dial:  # date wheel of the mold
            for r in (39, 23):
                p.torno([(r * k, z0 + 0.05), (r * k, z0 - 0.05), (r * k - 0.13, z0 - 0.05), (r * k - 0.13, z0 + 0.05)], mat, 48, girar([cc], g)[0])
            for j in range(12):
                q = [(cc[0] + u, cc[1] + v) for u, v in girar(retangulo(26 * k, 35 * k, -0.07, 0.07), 30 * j)]
                poe(q, z0 - 0.06, z0 + 0.05, (), 0.02, 1)
            seta = girar([(-1.2, -0.16), (0.35, -0.16), (0.35, -0.5), (1.3, 0), (0.35, 0.5), (0.35, 0.16), (-1.2, 0.16)], 35)
            poe([(cc[0] + u, cc[1] + v) for u, v in seta], z0 - 0.08, z0 + 0.05, (), 0.03, 1)
        else:
            poe(circulo(rh * k, 32, cc), z0 + 0.18, z0 + 1.5, (), 0.06, 1)
            for j in range(4):
                q = [(cc[0] + u, cc[1] + v) for u, v in girar(retangulo(rh * k - 0.1, rf * k + 0.1, -0.13, 0.13), ga + 90 * j)]
                poe(q, z0 + 0.4, z0 + 1.5, (), 0.04, 1)
        berco = px(a['berco'])
        frente = [q for q in berco if q[1] < px([[0, 372]])[0][1]]
        poe(suave(frente, 2, 32), z0 + 1.6, 22.0, (), 0.02, 1)
        ob = p.placa(suave(berco, 2, 32), 21.2, 24.85, mat, (), 0.14, 2)
        # Front follows the ramp from the floor; behind, the block stays over the pocket of the sole.
        inclinar(ob, Hs, y0, 21.2, m, (px([[0, 373]])[0][1], 22.8))
        ob = p.adesivo(suave(verm, 2, 32), 0, st, uvq)
        inclinar(ob, lambda s: Hs(s) + 0.035, y0, None, m)
        ob = p.placa(s_('aba'), z0 + 1.0, 25.3, mat, (), 0.3, 3)
        inclinar(ob, H, y0, z0 + 1.0, m)
        # Back of the claw: hollow underneath, with the slotted boss and the small nub.
        poe(s_('sola'), t_0, 23.2, [px(a['bolso'])], 0.16)
        poe([(u * 0.996, v * 0.996) for u, v in s_('sola')], 22.7, 23.3, (), 0.05, 1)
        poe(s_('tras'), 22.9, t_1, (), 0.26, 3)
        x, y, r, gf = a['parafuso']
        [cp] = px([[x, y]])
        r *= k
        poe(circulo(r - 0.02, 48, cp), t_0 + 0.02, t_1 - 0.15, (), 0.12)
        for s in (0, 180):
            poe([(cp[0] + u, cp[1] + v) for u, v in girar(gomo(r, 11), gf + s)], t_1 - 0.6, t_1 + 0.6, (), 0.34, 4)
        x, y, r = a['cravo']
        gota(p, girar(px([[x, y]]), g)[0], r * k, t_1, 0.42, mat)
        # Neck, eye with its yellow sticker, and the finger that cuts the red one.
        poe(s_('pescoco'), 22.8, a['z_pescoco'], (), 0.14)
        poe(s_('dente'), zc - 0.2, zc + 0.75, (), 0.16)
        olho, ze = s_('olho'), a['z_olho']
        poe(olho, z0 + 2.1, ze - 0.14, (), 0.05, 1)
        poe(olho, ze - 0.2, ze, [crescer(ama, 0.1)], 0.13, 2)
        p.adesivo(ama, ze - 0.11, st, uvq, matriz=m)
        poe(s_('dedo'), 24.0, 25.2, (), 0.3, 3)
        # Frame: green sticker beside the windows, empty behind the bar of the chip.
        mol = s_('moldura')
        braco = i % 2 == 1
        cama = suave(px(a['cama_braco']), 2, 32) if braco else crescer(suave(ver, 2, 32), 0.12)
        fundo = m1 - (0.75 if braco else 0.4)
        poe(mol, m0, fundo, (), 0.12, 1)
        poe(mol, fundo - 0.06, m1, [cama], 0.2, 3)
        if not braco:
            p.adesivo(suave(ver, 2, 32), fundo + 0.035, st, uvq, matriz=m)
    return p.juntar()


def fazer_ten_balance(F, M):
    """Ten Balance: sunk only on the face of the ring; the face of the base is flat."""
    d = F['disco']
    c, k, (z0, z1), e = d['centro'], d['mm_px'], d['z'], d['recuo']
    p, px = Peca('disco'), lambda q: plano(q, c, k)
    pinos = [(*px([t[:2]])[0], t[2] * k, t[3] * k) for t in d['meio_pinos']]
    pinos += [(-x, -y, r, rf) for x, y, r, rf in pinos]
    ocos = [circulo(rf, 32, (x, y)) for x, y, _, rf in pinos]
    borda = suave(dobro(px(d['meio_contorno'])), 4, 14)
    # The flat face stands a hair out of the rim, so no two walls share a plane.
    p.placa([(x * 0.975, y * 0.975) for x, y in borda], z0 - 0.02, z1 - e, M['zamac'], [suave(dobro(px(d['meio_vao'])), 3, 30), *ocos], 0.2)
    p.placa(borda, z0, z1, M['zamac'], [circulo(d['raio_rebaixo'] * k, 128)], 0.3)
    for (x, y, r, _), oco in zip(pinos, ocos):
        p.placa(circulo(r, 40, (x, y)), z0 + 0.6, z1 - e + 0.15, M['zamac'], [oco], 0.15)
    return p.juntar(d['giro'])


def fazer_nucleo(F, M):
    """Shell in two halves with the R of right spin, around the red core with the magnet."""
    n, casca, verm = F['nucleo'], M['corpo'], M['motor']
    z0, z1 = n['z']
    ra, rs, rn = n['raio_aba'], n['raio_sulco'], n['raio_nucleo']
    p = Peca('nucleo')
    zc = z0 + 0.85  # foot of the shell
    meia = lambda r, r2: arco(r, 1.2, 178.8, 5) + arco(r2, 178.2, 1.8, 5)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        m = R(g)
        p.placa(rot(meia(ra - 0.25, rn + 0.12)), z1 - 1.25, z1, casca, (), 0.12, 1)
        for a0, a1 in ((118, 178), (2, 68)):  # steps of the edge, where the chip locks
            p.placa(rot(arco(ra + 0.05, a0, a1) + arco(ra - 1, a1, a0)), z1 - 1.27, z1 - 0.02, casca, (), 0.12, 1)
        p.placa(rot(meia(rs, rn + 0.12)), z1 - 2.8, z1 - 1.2, casca, (), 0.05, 1)
        p.placa(rot(arco(ra - 0.3, 2, 67) + arco(ra - 1.5, 67, 2)), z1 - 2.75, z1 - 1.15, casca, (), 0.1, 1)
        corpo = p.placa(rot(meia(ra, rn + 0.12)), zc, z1 - 2.7, casca, (), 0.12, 1)
        # The R is sunk in the wall: one tool per stroke.
        corte = Peca('corte')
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
        # Tall round post and stepped box on one side of the wing, low box on the other.
        p.placa(rot([(ra - 1.2, 0.1), (r1 - 0.6, 0.1), (r1, 0.7), (r1, w - 0.2), (r1 - 0.7, w + 0.5), (ra - 1.2, w + 0.5)]), zc + 2.4, z1 - 1.4, casca, (), 0.3, 3)
        p.placa(rot(retangulo(ra - 1.2, r1 - 0.7, 0.2, w + 0.7)), zc + 0.7, zc + 2.7, casca, (), 0.25, 2)
        p.placa(rot([(ra - 0.4, w + 0.4), (r1 - 2.6, w + 0.4), (r1 - 3.2, w + 2.0), (ra - 1.4, w + 2.2)]), zc + 0.35, zc + 2.6, casca, (), 0.2, 2)
        p.placa(rot(retangulo(-r1 + 0.1, -ra + 1.4, 0.1, w)), zc + 0.7, zc + 3.4, casca, (), 0.22, 2)
        p.placa(rot(arco(ra + 0.2, 86.500, 93.5) + arco(ra - 1.3, 93.5, 86.5)), zc - 0.75, zc + 0.3, casca, (), 0.12, 1)
        # Fin of the core that shows in the gap of the halves.
        p.placa([(rn - 0.5, z1 - 4.7), (ra + 0.5, z1 - 4.7), (ra + 0.5, z1 - 3.5), (rn - 0.5, z1 - 3.5)], -0.14, 0.14, verm, (), 0.05, 1, matriz=perfil(g))
    p.torno([(0, z1 - 3.0), (rn - 0.2, z1 - 3.0), (rn, z1 - 2.8), (rn, z1 - 0.2), (rn - 0.2, z1 - 0.02), (0, z1 - 0.02)], verm, 72)
    p.adesivo(circulo(rn - 0.3, 72), z1 + 0.01, M['adesivo_nucleo'], uv_de(100, (rn - 0.3) / 96))
    p.torno([(1.4, zc - 0.1), (5.0, zc - 0.1), (5.2, zc + 0.1), (5.2, zc + 1.1), (5.0, zc + 1.3), (1.4, zc + 1.3)], verm, 56)
    p.torno([(0, zc + 1.2), (4.2, zc + 1.2), (4.2, z1 - 2.9), (0, z1 - 2.9)], M['aco'], 48)
    for g in (0, 90, 180, 270):
        p.placa(arco(5.2, g + 18, g + 72) + arco(4.1, g + 72, g + 18), zc + 1.0, z1 - 2.8, verm, (), 0.06, 1)
    # Gear seen through the base, around the hole of the shaft.
    dentes = [q for i in range(8) for q in girar([(2.0, -0.86), (2.5, -0.62), (3.6, -0.6), (3.95, -0.3), (3.95, 0.3), (3.6, 0.6), (2.5, 0.62), (2.0, 0.86)], 45 * i)]
    p.placa(dentes, z0 + 0.35, zc + 0.05, verm, [circulo(1.45, 32)], 0.12, 1)
    p.placa(circulo(2.35, 48), z0, zc, verm, [circulo(1.4, 32)], 0.16, 2)
    return p.juntar(n['giro'])


def fazer_base(F, M):
    """Local frame: the clips on 90/270 and the round nubs every 45 degrees."""
    b, mat = F['base'], M['corpo']
    z1, ra = b['topo'], b['aro']
    p = Peca('base')
    # Turned shell: well of the wheel, valley, sticker cone, step and rim.
    casca = p.torno([(4.35, 10.95), (7.0, 10.95), (7.15, 10.8), (7.15, 9.55), (7.3, 9.4), (8.3, 9.4), (8.45, 9.55), (8.5, 11.1), (8.65, 11.25), (10.75, 11.25), (10.9, 11.1), (10.95, 9.55), (11.1, 9.42),
                     (14.95, 12.42), (15.3, 12.75), (15.35, 13.45), (15.5, 13.6), (15.95, 13.62), (ra, 13.8), (ra, z1 - 0.2), (ra - 0.2, z1), (ra - 0.95, z1), (ra - 1.1, z1 - 0.2), (ra - 1.15, 14.2), (14.3, 13.1), (11.7, 12.2), (4.55, 12.0), (4.35, 11.85)], mat, 144)
    corte = Peca('corte')
    for g in (90, 270):
        corte.placa(girar(retangulo(9.05, 19, -5.12, 5.12), g), 8, 11.24, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(11.0, 19, -5.12, 5.12), g), 8, z1 + 1, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(10.45, 14, -3.92, 3.92), g), 8, z1 + 1, mat, (), 0.01, 1)
    cortar(casca, corte)
    for g in (90, 270):
        rot = lambda q: girar(q, g)
        # Frame of the slot: two jambs that end in the outer face, with a lip toward the tab.
        for s in (1, -1):
            fora = [(9.3, 10.9), (15.0, 10.9), (15.8, 11.5), (16.2, 12.3), (16.27, z1 - 0.02), (9.3, z1 - 0.02)]
            p.placa(fora, *sorted((-s * 3.95, -s * 5.1)), mat, (), 0.14, 2, matriz=perfil(g))
            labio = [(15.0, 10.88), (15.82, 11.47), (16.23, 12.3), (16.29, 13.3), (15.0, 13.3)]
            p.placa(labio, *sorted((-s * 2.95, -s * 5.11)), mat, (), 0.12, 2, matriz=perfil(g))
        p.placa(rot(retangulo(15.3, 16.2, -3.8, 3.8)), 12.4, z1 - 0.1, mat, (), 0.05, 1)
        p.placa(rot(retangulo(9.6, 10.5, -4.3, 4.3)), 10.95, 12.3, mat, (), 0.1, 1)
        # Slider: plate with the round notch and two pin marks; the tab bends down outside.
        u = [(10.3, 0.94), (12.75, 0.94), *[(12.75 + x, y) for x, y in arco(0.94, 75, -75, 15)], (12.75, -0.94), (10.3, -0.94)]
        marcas = [circulo(0.5, 24, (13.25, s * 2.05)) for s in (1, -1)]
        p.placa(rot([(10.3, -2.8), (15.2, -2.8), (15.2, 2.8), (10.3, 2.8), *u]), 12.1, 12.7, mat, [rot(q) for q in marcas], 0.07, 1)
        p.placa(rot(retangulo(12.45, 15.0, -2.78, 2.78)), 12.65, 13.3, mat, (), 0.05, 1)
        for q in marcas:
            x, y = rot([(sum(v[0] for v in q) / 24, sum(v[1] for v in q) / 24)])[0]
            p.torno([(0, 12.22), (0.42, 12.22), (0.52, 12.32), (0.52, 12.68), (0, 12.68)], mat, 20, (x, y))
        lingua = [(14.55, 11.0), (14.75, 10.75), (15.6, 10.7), (16.25, 11.0), (16.65, 11.7), (16.8, 12.8), (16.8, z1 - 0.2), (16.6, z1 - 0.05), (14.55, z1 - 0.05)]
        p.placa(lingua, -2.82, 2.82, mat, (), 0.2, 3, matriz=perfil(g))
        # Below the lips the tab widens to the jambs; a floor closes the slots, dark in every photo.
        p.placa([(14.9, 13.4), (16.2, 13.4), (16.2, z1 - 0.2), (16.1, z1 - 0.05), (14.9, z1 - 0.05)], -3.85, 3.85, mat, (), 0.12, 2, matriz=perfil(g))
        p.placa(rot(retangulo(10.2, 15.2, -4.0, 4.0)), 14.9, 15.4, mat, (), 0.05, 1)
        for s in (-1, 1):  # nubs and the two ribs that cross the valley
            gota(p, rot([(9.55, s * 3.4)])[0], 0.4, 11.05, 0.42, mat, -1)
            p.placa(rot(retangulo(8.35, 9.7, *sorted((s * 0.75, s * 2.1)))), 10.2, 11.4, mat, (), 0.12, 1)
    for g in range(0, 360, 45):  # nubs of the rim
        if g % 180 != 90:
            x, y = girar([(ra - 0.05, 0)], g)[0]
            p.torno([(0, 14.35), (0.3, 14.42), (0.5, 14.62), (0.55, 14.9), (0.5, 15.18), (0.3, 15.38), (0, 15.45)], mat, 20, (x, y))
    # Stickers bent over the cone, cut parallel to the clips.
    r0, r1, corte_x, corte_y = b['adesivo']
    alt = lambda r: 9.42 + (r - 11.1) * 3.0 / 3.85 - 0.035
    uv = uv_de(14, 1, -1)
    for esp in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        bm = bmesh.new()
        linhas = []
        for i in range(7):
            t = i / 6
            r = r0 + (r1 - r0) * t
            canto = 0.55 * max(0, abs(t - 0.5) * 2 - 0.55) / 0.45  # round corners
            a0 = math.asin((corte_x + canto * 0.6) / r)
            a1 = math.acos((corte_y + canto * 0.6) / r)
            linhas.append([bm.verts.new((math.cos(a0 + (a1 - a0) * j / 24) * r * esp[0], math.sin(a0 + (a1 - a0) * j / 24) * r * esp[1], alt(r))) for j in range(25)])
        for a, c in zip(linhas, linhas[1:]):
            for j in range(24):
                f = bm.faces.new((a[j], a[j + 1], c[j + 1], c[j]))
                f.normal_update()
                if f.normal.z > 0:
                    f.normal_flip()
        me = bpy.data.meshes.new('base')
        bm.to_mesh(me)
        bm.free()
        p._guardar(me, M['adesivo_base'], uv)
    # Inside: seat of the gear, four catches that show in the hole and the rails of the wings.
    for g in (62, 118, 242, 298):
        p.placa(girar([(3.35, -0.5), (3.6, -0.75), (5.2, -0.75), (5.2, 0.75), (3.6, 0.75), (3.35, 0.5)], g), 11.9, 13.0, mat, (), 0.14, 2)
    p.torno([(9.6, 11.9), (10.3, 11.9), (10.3, 14.6), (10.15, 14.75), (9.75, 14.75), (9.6, 14.6)], mat, 96)
    for g in (90, 270):
        for s in (-1, 1):
            p.placa(girar(retangulo(10.1, 11.0, *sorted((s * 2.4, s * 3.1))), g), 12.2, 15.4, mat, (), 0.12, 1)
    return p.juntar(b['giro'])


def fazer_ponta(F, M):
    """Free wheel, equal on both faces but for the marks, on the steel shaft: flat end down, sharp end up."""
    mat, ra, meio = M['corpo'], F['ponta']['raio'], 6.0
    p = Peca('ponta')
    # Half section from the shaft hole to the rim, mirrored to the other face.
    lado = [(1.75, 0.4), (2.25, 0.8), (2.35, 3.6), (2.5, 3.8), (3.75, 3.8), (3.95, 3.65), (5.75, 1.95), (5.85, 1.62), (6.35, 1.62), (6.45, 1.8), (9.5, 1.8), (9.75, 1.7), (11.0, 0.5), (ra, 0.25)]
    roda = p.torno([(r, meio - h) for r, h in lado] + [(r, meio + h) for r, h in reversed(lado)], mat, 128)
    corte = Peca('corte')
    for desce, desvio in ((-1, 0), (1, 45)):
        z = meio + desce * 1.8
        for q in QUARTOS:
            corte.placa(feijao(6.85, 8.75, q + desvio - 33, q + desvio + 33), z - 0.3, z + 0.3, mat, (), 0.01, 1)
    cortar(roda, corte)
    for g in QUARTOS:  # ejector marks, only on the flat side
        [c] = girar([(7.8, 0)], g + 45)
        p.torno([(0, meio - 1.86), (0.5, meio - 1.86), (0.55, meio - 1.8), (0.55, meio - 1.5), (0, meio - 1.5)], mat, 24, c)
    for g in range(0, 360, 45):
        c = girar([(ra + 0.02, 0)], g + 22.5)[0]
        p.torno([(0, meio - 0.36), (0.22, meio - 0.28), (0.34, meio), (0.22, meio + 0.28), (0, meio + 0.36)], mat, 16, c)
    # Shaft: 12.5 mm, with the rings turned under the sharp end.
    e = 1.3
    p.torno([(0, 0), (e - 0.14, 0), (e, 0.14), (e, 10.0), (e, 10.5), (e - 0.08, 10.6), (e, 10.7), (e, 10.9), (e - 0.08, 11.0), (e, 11.1), (e, 11.4), (0.12, 12.45), (0, 12.5)], M['eixo'], 48)
    return p.juntar(F['ponta']['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_ten_balance, 'nucleo': fazer_nucleo, 'base': fazer_base, 'ponta': fazer_ponta}
