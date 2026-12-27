"""Black Dranzer, A-38: Flame Wing ring, Eight Heavy disk, Right SG with the triple-tip changer and Flame Change
Base (molds of the Dranzer F), from black-dranzer.json. The x axis runs along the chip arms and the base latches."""
import math

import bmesh
import bpy
from mathutils import Matrix

from comum import dobro, plano, uv_de
from dragoon_v import cortar, feijao
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave


def folga(q, k=1.006):
    """A hair wider: two walls on the same outline leave black specks."""
    return [(x * k, y * k) for x, y in q]


def parafuso(p, mat, c, r, z, alto, giro):
    """Slotted screw head: a low dome in two halves around the groove."""
    p.torno([(0, z - 0.3), (r, z - 0.3), (r, z + alto * 0.45), (r - 0.12, z + alto * 0.6), (0, z + alto * 0.6)], mat, 40, c)
    a = math.degrees(math.asin(0.16 / r * 1.7))
    for g in (0, 180):
        meia = lambda s: [(c[0] + x, c[1] + y) for x, y in girar(arco(r * s, a, 180 - a, 8) + [(r * s * t, math.sin(math.radians(a)) * r * s) for t in (-0.5, 0, 0.5)], giro + g)]
        p.placa(meia(0.985), z + alto * 0.5, z + alto, mat, (), min(0.32, alto * 0.24), 2)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    k, c, (z0, zb, zm, zt) = a['mm_px'], a['centro'], a['z']
    px = lambda q: plano(q, c, k)
    fino = lambda q: suave(px(q), 3, 24)
    p = Peca('anel')
    rj, j0, j1 = a['janela']
    vao = dobro(arco(rj * k, j0, j1) + arco(a['assento'] * k, j1 + 2, 180 + j0 - 2))
    bolsos = [fino(a[b]) for b in ('bolso_lamina', 'bolso_asa')]
    bolsos += [girar(b, 180) for b in bolsos]
    x, y, r = a['furo_ponta']
    bolsos += [circulo(r * k, 24, girar(px([[x, y]]), g)[0]) for g in (0, 180)]
    baixo = dobro(fino(a['baixo']))
    p.placa(baixo, z0, zb - 0.1, mat, [vao, *bolsos], 0.18, 1)
    p.placa(folga(baixo, 0.998), zb - 0.4, zb, mat, [folga(vao, 1.004)], 0.08, 1)
    leito = 0.16  # depth of the sticker beds
    ad = a['adesivos']
    uv = uv_de(350, k)
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        faixa, amarelo, seta = (g(suave(px(ad[n]), 2, 24)) for n in ('faixa', 'amarelo', 'vermelho'))
        alto = folga(g(fino(a['alto'])), 1.001)
        p.placa(alto, zb - 0.2, zm - leito, mat, (), 0.04, 1)
        p.placa(folga(alto, 0.9995), zm - leito - 0.04, zm, mat, [faixa, amarelo], 0.05, 1)
        for q in (faixa, amarelo):
            p.adesivo(q, zm - leito + 0.03, st, uv)
        for n in ('beira_lamina', 'beira_asa'):
            p.placa(folga(g(fino(a[n])), 1.002), zb - 0.05, zt, mat, (), 0.24, 2)
        # Balancer: raised arrow with its own sticker bed.
        q, z = g(fino(a['seta'])), a['z_seta']
        p.placa(q, zb - 0.2, z - leito, mat, (), 0.04, 1)
        p.placa(folga(q, 0.9995), z - leito - 0.04, z, mat, [seta], 0.07, 2)
        p.adesivo(seta, z - leito + 0.03, st, uv)
        p.placa(g(suave(px(a['garra']), 2, 20)), zb - 0.2, a['z_garra'], mat, (), 0.2, 2)
        p.placa(g(fino(a['barra'])), zb - 0.2, a['z_barra'], mat, (), 0.3, 2)
        for x, y, larg, alt in a['pinos']:
            for s in (1, -1):  # catches beside the chip arm
                r = px([[x, y], [x + larg, y + alt]])
                q = [(r[0][0], s * r[0][1]), (r[1][0], s * r[0][1]), (r[1][0], s * r[1][1]), (r[0][0], s * r[1][1])]
                p.placa(g(q[::s]), zb - 0.2, zm + 0.35, mat, (), 0.18, 2)
        for x, y, r, giro in a['parafusos']:
            parafuso(p, mat, g(px([[x, y]]))[0], r * k, zm, 0.85, giro + lado)
    return p.juntar(-a['eixo'])


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.12, z1 - 0.1), (r - 0.35, z1), (rs + 0.12, z1), (rs, z1 - 0.1), (rs, z1 - 0.2), (0, z1 - 0.2)], mat, 128)
    g = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 128)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.16, M['adesivo_chip'], uv)
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        p.placa(girar([(6, -w), *arco(rb, -a, a), (6, w)], lado), zb - 1.0, zb, mat, (), 0.2, 2)
        p.placa(girar(retangulo(r - 0.6, r + 0.8, -w - 0.55, w + 0.55), lado), zb - 1.0, zb - 0.1, mat, (), 0.2, 2)
        p.placa(girar(retangulo(rb - 1.6, rb - 0.7, -2.4, 2.4), lado), z0 - 0.8, zb - 0.5, mat, (), 0.15, 1)
    return p.juntar()


def fazer_disco(F, M):
    d = F['disco']
    (z0, z1), r, (fx, fy, fr) = d['z'], d['raio'], d['furos']
    p = Peca('disco')
    fora = [q for i in range(8) for q in arco(r - 0.12, 45 * i - 2.2, 45 * i + 2.2, 1.5)]
    furos = [circulo(fr, 40, (sx * fx, sy * fy)) for sx in (-1, 1) for sy in (-1, 1)]
    p.placa(fora, z0, z1, M['zamac'], [suave(dobro(d['meio_vao']), 3, 32), *furos], 0.38, 2)
    # The 8 stamped beside one of the holes.
    for y, q in ((12.0, 0.46), (12.85, 0.38)):
        p.placa(circulo(q, 24, (2.72, y)), z1 - 0.1, z1 + 0.1, M['zamac'], [circulo(q - 0.2, 20, (2.72, y))], 0.05, 1)
    return p.juntar(d['giro'])


def fazer_nucleo(F, M):
    n, mat, verm = F['nucleo'], M['corpo'], M['ponta']
    (z0, z1, z2), rt, rs, corte = n['z'], n['raio_tambor'], n['raio_tampa'], n['corte']
    p = Peca('nucleo')
    # Shell: two halves with the open slot of the changer between them, metal ring inside.
    p.torno([(8.0, z0 + 1.3), (rt, z0 + 1.3), (rt, z1 - 0.2), (rt - 0.2, z1), (8.0, z1)], mat, 96)
    p.torno([(7.0, z0 + 2.7), (7.9, z0 + 2.7), (7.9, z0 + 3.9), (7.0, z0 + 3.9)], M['zamac'], 72)
    p.torno([(0, z0 + 4.0), (8.1, z0 + 4.0), (8.1, z1 + 0.1), (0, z1 + 0.1)], mat, 72)
    p.torno([(0, z1), (rs, z1), (rs, z2 - 0.2), (rs - 0.2, z2), (0, z2)], mat, 96)
    p.adesivo(circulo(n['adesivo'], 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, n['adesivo'] / 124))
    a0 = math.degrees(math.asin(corte / rt))
    for s in (0, 180):
        rot = lambda q: girar(q, s)
        # Seen from below: long tongue on the left, on the right a shorter one under the raised round lug.
        p.placa(rot(arco(rt - 0.05, a0, 180 - a0)), z0, z0 + 1.5, mat, (), 0.25, 2)
        p.placa(rot(n['aba']), z0 + 0.02, z0 + 2.2, mat, (), 0.3, 2)
        p.placa(rot(n['degrau']), z0 + 0.4, z0 + 2.2, mat, (), 0.2, 2)
        p.placa(rot(n['aba_direita']), z0 + 0.2, z0 + 2.3, mat, (), 0.25, 2)
        p.placa(rot(n['orelha']), z0 - 1.0, z0 + 2.4, mat, (), 0.35, 3)
        # Drum: flat panel beside the middle edge, ramps of the lock (the left one climbs) and the pointed tooth.
        p.placa(rot(arco(rt + 0.28, 99, 138) + arco(rt - 0.4, 139, 98)), z0 + 1.2, z1 - 0.7, mat, (), 0.2, 2)
        p.placa(rot(arco(rt + 0.7, 50, 100) + arco(rt - 0.3, 102, 47)), z1 - 1.5, z1 - 0.1, mat, (), 0.3, 2)
        o = p.placa(rot(arco(rt + 0.6, 122, 163) + arco(rt - 0.3, 166, 120)), z1 - 1.4, z1 - 0.3, mat, (), 0.25, 2)
        for v in o.data.vertices:
            a = (math.degrees(math.atan2(v.co.y, v.co.x)) - s) % 360
            v.co.z -= max(0, a - 120) / 45 * 2.6
        p.placa([(rt - 0.5, z0 + 1.0), (rt + 0.3, z0 + 1.0), (rt + 0.8, z0 + 2.7), (rt - 0.5, z0 + 3.4)], -0.4, 0.4, mat, (), 0.12, 2, matriz=perfil(42 + s))
    # Changer: flange and two ridged posts around the wheel with the three tips.
    rf, zr, (rb, ra), (pl, p0, p1) = n['flange'], n['roda'], n['braco'], n['poste']
    p.torno([(0, z0 - 1.0), (rf - 0.25, z0 - 1.0), (rf, z0 - 0.75), (rf, z0 - 0.1), (rf - 0.2, z0 + 0.1), (0, z0 + 0.1)], verm, 72)
    capsula = lambda e: [(pl * e, z0 - 0.6), (pl * e, zr)] + [(math.cos(math.radians(t)) * pl * e, zr + math.sin(math.radians(t)) * pl * e) for t in range(-10, -180, -10)] + [(-pl * e, zr), (-pl * e, z0 - 0.6)]
    for s in (0, 180):
        for e, y0, y1, b in ((1, p0, p0 + 1.5, 0.15), (0.95, p0 + 1.3, p0 + 2.2, 0.3), (0.82, p0 + 2.0, p0 + 2.95, 0.35), (0.6, p0 + 2.7, p1, 0.35)):
            p.placa(capsula(e)[::-1], y0, y1, verm, (), b, 2, matriz=perfil(s))
        p.placa(girar(retangulo(-0.75, 0.75, rf - 0.6, rf + 2.0), s), z0 - 0.75, z0 + 0.1, verm, (), 0.15, 2)
    cubo = p.placa(circulo(2.6, 48), -1.75, 1.75, verm, (), 0.45, 3)
    cubo.data.transform(Matrix.Translation((0, 0, zr)) @ Matrix.Rotation(math.radians(90), 4, 'X'))
    p.movel('roda', cubo)
    sulcos = [q for i in (1.0, 1.75, 2.5) for q in ((ra, i - 0.12), (ra - 0.22, i), (ra - 0.22, i + 0.06), (ra, i + 0.18))]
    fim = [(ra, 3.1), (ra - 0.3, 3.35), (ra - 0.3, rb), (0, rb)]
    ponta = {'chata': [(0, 0), (ra - 0.25, 0), (ra, 0.22)], 'meia': [(0, 0), (0.7, 0.02), (1.15, 0.2), (1.5, 0.55), (ra, 0.85)], 'fina': [(0, 0), (0.25, 0.04), (0.5, 0.2), (1.5, 0.8), (ra, 0.9)]}
    for giro, tipo in ((0, 'chata'), (120, 'meia'), (240, 'fina')):
        o = p.torno(ponta[tipo] + sulcos + fim, verm, 32)
        o.data.transform(Matrix.Translation((0, 0, zr)) @ Matrix.Rotation(math.radians(giro), 4, 'Y') @ Matrix.Translation((0, 0, -zr)))
        p.movel('roda', o)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    r, (z0, z1), (hx, hy), (fx, fy, gx, gy) = b['raio'], b['z'], b['ponte'], b['furo']
    (cx, cy), (j0, j1, jy), (tx, ty) = b['caixa'], b['janela'], b['trava']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['fora'] + b['dentro']], mat, 120)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(j0, j1, -jy, jy), g), 5, 13.9, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(j1 - 0.5, 20, -ty - 0.1, ty + 0.1), g), 5, 13.9, mat, (), 0.01, 1)
    cortar(corpo, corte)
    # Cross hole: long slot for the wheel, round one for the posts.
    am = math.degrees(math.acos(gx / gy))
    quarto = [(fx, 0), (fx, fy - 0.6), (fx - 0.18, fy - 0.18), (fx - 0.6, fy), (gx + 0.15, fy), (gx, fy + 0.15)]
    cruz = dobro(quarto + arco(gy, am, 180 - am, 6) + [(-x, y) for x, y in quarto[::-1]][:-1])
    p.placa(circulo(8.0, 96), z0 + 0.35, z0 + 1.5, mat, [cruz], 0.1, 1)
    ap = math.degrees(math.asin(hy / 6.45))
    ponte = dobro([(hx, hy - 0.25), (hx - 0.25, hy)] + arco(6.45, ap, 180 - ap, 5) + [(-hx + 0.25, hy), (-hx, hy - 0.25)])
    p.placa(ponte, z0, z0 + 1.6, mat, [folga(cruz, 1.004)], 0.22, 2)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        # The bridge comes down in a step before the latch box.
        p.placa(rot(retangulo(8.0, hx - 0.02, -hy + 0.02, hy - 0.02)), z0 + 0.6, z0 + 4.0, mat, (), 0.15, 1)
        # Screw of the turret, on a round boss.
        p.torno([(0, 7.9), (2.15, 7.9), (2.35, 8.1), (2.4, 11.1), (0, 11.1)], mat, 40, rot([(0, b['parafuso'][0])])[0])
        c, rp = rot([(0, b['parafuso'][0])])[0], b['parafuso'][1]
        antes = len(p.objs)
        parafuso(p, mat, (0, 0), rp, 0, 1.15, 40 + g)
        for o in p.objs[antes:]:
            o.data.transform(Matrix.Translation((*c, 7.95)) @ Matrix.Rotation(math.pi, 4, 'X'))
        # Latch box around the window, spring tongue and rounded button.
        caixa = [(10.4, -cy), (cx - 0.55, -cy), (cx - 0.05, -cy + 0.9), (cx, -ty - 0.12), (j1, -ty - 0.12), (j1, -jy), (j0, -jy), (j0, jy), (j1, jy), (j1, ty + 0.12), (cx, ty + 0.12), (cx - 0.05, cy - 0.9), (cx - 0.55, cy), (10.4, cy)]
        o = p.placa(rot(caixa), 9.1, 14.65, mat, (), 0.22, 2)
        for v in o.data.vertices:  # its face goes down with the cone
            if v.co.z < 11.6:
                v.co.z += (abs(v.co.x) - 10.4) * 0.2
        fenda = [(j0 + 0.2, -0.85), (14.0, -0.85), (14.5, -0.6), (14.8, 0), (14.5, 0.6), (14.0, 0.85), (j0 + 0.2, 0.85)]
        p.placa(rot(retangulo(j0 - 0.6, 16.6, -ty + 0.2, ty - 0.2)), 11.1, 12.4, mat, [rot(fenda)], 0.15, 2)
        p.placa([(15.75, 14.3), (15.75, 10.7), (16.1, 10.25), (16.7, 10.05), (17.4, 10.2), (17.95, 10.75), (tx, 11.6), (tx, 14.3)], -ty, ty, mat, (), 0.2, 2, matriz=perfil(g))
        p.placa(rot(retangulo(tx - 0.5, tx + 0.12, -0.9, 0.9)), 13.3, 13.6, mat, (), 0.05, 1)
        # Panels: divider rib, sunken beans, sticker beds.
        p.placa([(12.3, 10.0), (15.3, 11.2), (15.3, 12.5), (12.3, 11.7)], -0.5, 0.5, mat, (), 0.12, 2, matriz=perfil(90 + g))
        r0, r1, a0, a1 = b['feijao']
        for m in (lambda q: q, lambda q: [(-x, y) for x, y in q][::-1]):
            q = m(feijao(r0, r1, a0, a1))
            borda = m(feijao(r0 - 0.14, r1 + 0.14, a0 - 0.9, a1 + 0.9))
            p.placa(rot(borda), z0 + 0.32, z0 + 1.6, mat, [rot(q)], 0.1, 2)
        for m in (1, -1):
            cone(p, *b['adesivo'], cy + 0.65, b['parafuso'][0], lambda x, y: rot([(m * x, y)])[0], M['adesivo_base'], uv_de(16, 1, -1))
    # Inside: seat of the Spin Gear and the channels of its wings.
    p.placa(circulo(10.4, 96), 9.8, 10.4, mat, [circulo(8.3, 72)], 0.1, 1)
    for g in (0, 180):
        for s in (-1, 1):
            p.placa(girar(retangulo(9.6, 14.9, *sorted((s * 5.9, s * 6.7))), g), 11.3, 14.2, mat, (), 0.15, 1)
    return p.juntar()


def cone(p, r0, r1, ymin, eixo, pos, mat, uv):
    """Sticker of a panel of the base, in strips that follow the slope: cut by the latch box, the rib and the boss."""
    faixas = []
    a0 = math.degrees(math.asin(ymin / r1))
    for i in range(61):
        a = math.radians(a0 + (86.6 - a0) * i / 60)
        d = eixo * math.cos(a)  # distance from the axis of the boss to this ray
        dentro = eixo * math.sin(a) + math.sqrt(2.55 ** 2 - d ** 2) if abs(d) < 2.55 else 0
        faixas.append((a, min(max(r0, ymin / math.sin(a), dentro), r1 - 0.001)))
    bm, z = bmesh.new(), lambda r: 10.2 + (r - 11.2) * 0.4 - 0.07
    pares = [[bm.verts.new((*pos(math.cos(a) * r, math.sin(a) * r), z(r))) for r in (ri, r1)] for a, ri in faixas]
    for (a, b), (c, d) in zip(pares, pares[1:]):
        f = bm.faces.new((a, b, d, c))
        f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat, uv)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
