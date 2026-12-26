"""Wolborg 4: attack ring (Star Wolf), chip, engine gear and tip (Circle Survivor) and Normal Base, from wolborg-4.json."""
import math

from comum import dobro, fazer_disco, material, plano, uv_de
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave

TERCOS = (0, -120, -240)
polar = lambda r, g: (math.cos(math.radians(g)) * r, math.sin(math.radians(g)) * r)


def fazer_anel(F, M):
    a = F['anel']
    k, (z0, zb, zm, zt) = a['mm_px'], a['z']
    px = lambda p, e=1: [(x * e, y * e) for x, y in plano(p, a['centro'], k)]
    tres = lambda q: [t for g in TERCOS for t in girar(q, g)]
    mat = M['anel']
    p = Peca('anel')
    eixo, rj, ra = F['chip']['eixo'], a['raio_janela'] * k, a['raio_assento'] * k
    janela = circulo(rj, 128)
    p.placa(suave(tres(px(a['terco_base'], 0.997)), 2), z0, zb, mat, [janela], 0.3)
    # Round rib underneath, resting on the disk.
    p.placa(circulo(a['raio_friso'], 112), a['z_friso'], z0 + 0.6, mat, [circulo(a['raio_friso'] - 1.6, 112)], 0.2)
    alto = suave(tres(px(a['terco_alto'], 1.004)), 2)
    furos = [girar(suave(px(s), 2), g) for g in TERCOS for s in a['adesivos'].values()]
    rebaixo = 0.3
    p.placa(alto, zb - 0.4, zm - rebaixo, mat, [janela], 0.05, 1)
    p.placa(alto, zm - rebaixo - 0.05, zm, mat, [janela, *furos], 0.12, 2)
    for s in furos:
        p.adesivo(s, zm - rebaixo + 0.03, M['adesivo_anel'], uv_de(360, k))
    for g in TERCOS:
        p.placa(girar(suave(px(a['lobo'], 1.005), 2), g), z0 + 0.5, zt - 0.6, mat, (), 0.25)
        p.placa(girar(suave(px(a['lobo_alto']), 2, 25), g), zt - 0.9, zt, mat, (), 0.25)
        p.placa(girar(px(a['quina']), g), zb - 0.2, zb + 0.3, mat, (), 0.12, 1)
        for x, y, giro in a['parafusos']:
            c, r = girar(px([[x, y]]), g)[0], a['raio_parafuso'] * k
            aqui = lambda q: [(c[0] + u, c[1] + v) for u, v in girar(q, giro + g)]
            p.placa(circulo(r + 0.42, 40, c), zm - 0.2, zm + 0.14, mat, [circulo(r + 0.14, 40, c)], 0.1, 1)
            for s in (-1, 1):  # slotted head: two halves of a dome
                meia = [(s * u, v) for u, v in ([(0.11, -r * 0.99)] + arco(r, -83, 83, 9) + [(0.11, r * 0.99)])]
                p.placa(aqui(meia), zm - 0.2, zm + 0.5, mat, (), 0.33, 3)
    # Lower tier under the chip: four ears with a post each, and the silver bridges over its arms.
    g0, r1, r2 = a['aba']
    fundo = lambda s: arco(rj, g0, 180 - g0) + [polar(r1 * k, 180 - g0 + 2), polar(r2 * k, 180 - g0)] + arco(ra, 184 - g0, 176 + g0) + [polar(r2 * k, 180 + g0), polar(r1 * k, 178 + g0)]
    p.placa(circulo(rj + 0.6, 128), z0, z0 + 1.0, mat, [girar(dobro(fundo(0)), eixo)], 0.15)
    r0, r3, meia = a['arco']
    pino = girar(px(a['pino']), -eixo)
    for lado in (0, 180):
        p.placa(girar(arco(r3 * k, -meia, meia) + arco(r0 * k, meia, -meia), lado + eixo), F['chip']['z'][1] - 0.45, F['medidas']['total'], mat, (), 0.4, 3)
        p.placa(girar(arco(r3 * k - 0.1, -meia, meia) + arco(rj + 0.05, meia, -meia), lado + eixo), zb - 0.3, F['chip']['z'][1] - 0.4, mat, (), 0.1, 1)
        for s in (-1, 1):
            p.placa(girar([(x, y * s) for x, y in pino], lado + eixo), z0 + 0.5, F['chip']['z'][1] - 0.7, mat, (), 0.2)
    return p.juntar(-eixo)


def fazer_chip(F, M):
    """The arms of this chip slide under the silver bridges of the ring: no hook of its own on top."""
    c = F['chip']
    k, (z0, z1) = c['mm_px'], c['z']
    p, r, rs, w, rb = Peca('chip'), c['raio'] * k, c['raio_adesivo'] * k, c['meia_largura'] * k, c['braco']
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], M['corpo'], 128)
    giro = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(giro) + q[1] * math.sin(giro), q[1] * math.cos(giro) - q[0] * math.sin(giro)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv)
    for lado in (0, 180):
        p.placa(girar(retangulo(4, rb, -w, w), lado), z0 + 0.9, z1 - 0.6, M['corpo'], (), 0.2)
        p.placa(girar(retangulo(rb - 0.75, rb + 0.05, -w * 0.6, w * 0.6), lado), z0 - 1.0, z1 - 1, M['corpo'], (), 0.2)
        for s in (-1, 1):  # shoulders where the arm leaves the ring of the chip
            p.placa(girar([(6.2, s * 3), (8.7, s * (w - 0.3)), (8.2, s * (w + 0.65)), (6.4, s * (w + 0.95)), (5.6, s * (w + 0.9))][::s], lado), z0, z1 - 0.8, M['corpo'], (), 0.2)
    return p.juntar(0)


def fazer_motor(F, M):
    m, azul, cinza = F['motor'], M['motor'], M['corpo']
    p = Peca('motor')
    (c0, c1), (n0, n1), (t0, t1), (s0, s1) = (m[f'z_{n}'] for n in ('colar', 'pescoco', 'tambor', 'tampa'))
    rc, rn, rt, rs, rg = (m[f'raio_{n}'] for n in ('colar', 'pescoco', 'tambor', 'tampa', 'garra'))
    vira = lambda q: girar(q, 65)  # the collar turns freely on the axle
    # Gray plastic collar: two flat sides, a square bite at the foot of each and two lips that lock the tip.
    chato = lambda r, x: [q for g in (0, 180) for q in girar([(x, -math.sqrt(r * r - x * x)), (x, math.sqrt(r * r - x * x))] + arco(r, math.degrees(math.acos(x / r)), 180 - math.degrees(math.acos(x / r)))[1:-1], g)]
    corpo = chato(rc, rc - 0.75)
    boca = [q for g in (0, 180) for q in girar([(rc - 0.75, -1.05), (rc - 2.3, -1.05), (rc - 2.3, 1.05), (rc - 0.75, 1.05)], g)]
    pe = [q for i, g in enumerate((0, 180)) for q in [*boca[i * 4:i * 4 + 4], *girar(corpo[1:len(corpo) // 2 + 1], g)]]
    p.torno([(0, c1 - 1.0), (rc, c1 - 1.0), (rc, c1 - 0.35), (rc - 0.5, c1), (0, c1)], cinza, 48)
    p.placa(vira(corpo), c0 + 2.1, c1 - 0.9, cinza, (), 0.12)
    p.placa(vira(pe), c0 + 0.1, c0 + 2.2, cinza, (), 0.12)
    for s in (-1, 1):
        p.placa(vira([(-2.35, s * 2.4), (2.35, s * 2.4), (2.2, s * 4.0), (1.2, s * 4.5), (-1.2, s * 4.5), (-2.2, s * 4.0)][::s]), c0, c0 + 0.9, cinza, (), 0.2)
    p.torno([(0, c1 - 0.2), (0.45, c1 - 0.2), (0.45, n0 + 1.2), (0, n0 + 1.2)], M['aco'], 24)
    p.torno([(0, n0 + 0.9), (rn - 0.9, n0 + 0.9), (rn - 0.9, n0), (rn - 0.15, n0), (rn, n0 + 0.15), (rn, n1), (0, n1)], azul, 72)
    p.placa(girar(retangulo(rn - 1.2, rn + 0.12, -0.75, 0.75), 90), n0 + 0.25, n0 + 1.25, M['branco'], (), 0.12)
    p.torno([(0, t0), (rt - 0.35, t0), (rt - 0.1, t0 + 0.25), (rt - 0.1, t0 + 2.6), (rt - 0.35, t0 + 2.65), (rt - 0.35, t1), (rt - 0.8, t1 + 0.35), (0, t1 + 0.35)], azul, 96)
    # Stepped guard around half of the drum and the bayonet cap.
    for g0, g1, h in ((20, 74, 6.4), (106, 160, 5.2), (200, 254, 6.4), (286, 340, 5.2)):
        p.placa(arco(rt + 0.12, g0, g1) + arco(rt - 1, g1, g0), t0 + 2.4, t0 + h, azul, (), 0.2)
    garra = lambda r, r2, meia, em: [q for g in em for q in arco(r2, g - 360 / len(em) + meia + 4, g - meia - 4) + arco(r, g - meia, g + meia)]
    p.placa(garra(rs + 0.2, rs - 0.75, 32, (0, 120, 240)), t1 + 0.1, s1 - 0.55, azul, (), 0.2)
    p.placa(garra(rg - 0.7, rs - 0.2, 24, (45, 135, 225, 315)), s1 - 1.25, s1 - 0.12, azul, (), 0.25)
    p.torno([(0, s1 - 0.5), (rs - 0.3, s1 - 0.5), (rs - 0.3, s1 - 0.12), (rs - 0.4, s1), (0, s1)], azul, 96)
    p.adesivo(circulo(rs - 0.45, 72), s1 + 0.02, M['adesivo_motor'], uv_de(128, (rs - 0.45) / 124))
    p.torno([(0, s1), (0.6, s1), (0.6, s1 + 0.05), (0, s1 + 0.06)], cinza, 24)
    asa = m['asa']
    for lado in (0, 180):  # wings that lock in the channel of the base: shelf, tall post and screw
        p.placa(girar(retangulo(rn - 1, rt + 1.4, -3.4, 3.4), lado), t0 - 0.75, t0 + 0.3, azul, (), 0.2)
        p.placa(girar(retangulo(rt - 1.5, asa, -2.7, 2.7), lado), t0 + 0.4, t0 + 1.7, azul, (), 0.25)
        p.placa(girar(retangulo(rt - 1.5, asa - 0.25, -1.55, 1.55), lado), t0 + 1.5, t0 + 6.8, azul, (), 0.45, 3)
        p.placa(girar(retangulo(asa - 1.0, asa + 0.05, -3.0, 3.0), lado), t0 + 1.35, t0 + 2.5, azul, (), 0.25)
        [c] = girar([(asa - 1.35, 0)], lado)
        p.torno([(0, t0 - 0.2), (0.7, t0 - 0.2), (1.05, t0 + 0.05), (1.1, t0 + 0.45), (0, t0 + 0.45)], M['aco'], 28, c)
    return p.juntar(m['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    zq = z1 - 8.4  # the skirt and the boxes are measured from the rim
    f, rf, rl, rd, rc, ra = (b[n] for n in ('furo', 'face', 'ressalto', 'dentes', 'cone', 'aba'))
    p = Peca('base')
    p.torno([(f, z0 + 3.0), (f, z0 + 0.45), (f + 0.13, z0 + 0.13), (f + 0.45, z0), (rf - 0.55, z0), (rf - 0.15, z0 + 0.17), (rf, z0 + 0.6), (rf, z0 + 2.6), (rf - 1.3, z0 + 2.6), (rf - 1.4, z0 + 1.4), (f + 1.2, z0 + 1.4), (f + 1.2, z0 + 3.0)], mat, 128)
    chave = [q for g in (0, 90, 180, 270) for q in girar([(7.35, -1.3), (7.35, 1.3)] + arco(f, 12.5, 77.5), g)]
    p.placa(circulo(f + 1.7, 72), z0 + 2.9, z0 + 4.4, mat, [chave], 0.1, 1)
    # Raised lip above and below; between it and the boxes, blocks with narrow gaps.
    for g in (90, 270):
        p.placa(arco(rl, g - 23.5, g + 23.5) + arco(rf - 0.9, g + 23.5, g - 23.5), z0 + 0.35, z0 + 2.7, mat, (), 0.35, 3)
        for s in (-1, 1):
            for a0, a1 in ((23.8, 31.5), (35, 52.5), (56, 64.5)):
                t = sorted((g + s * a0, g + s * a1))
                p.placa(arco(rd, *t) + arco(rf - 0.8, t[1], t[0]), z0 + 1.55, z0 + 3.2, mat, (), 0.25)
    # Skirt and rim: one turned shell, hollow inside.
    p.torno([(rf - 1.0, z0 + 2.5), (rd - 0.1, z0 + 2.75), (rc - 0.25, zq + 4.75), (rc, zq + 5.2), (rc + 0.12, zq + 5.45), (ra - 0.65, zq + 5.65), (ra - 0.15, zq + 6.1), (ra, zq + 6.6), (ra, z1 - 0.3), (ra - 0.3, z1), (ra - 1.0, z1), (ra - 1.25, z1 - 0.3), (rc - 0.9, zq + 6.1), (rf - 0.6, z0 + 3.9), (rf - 1.4, z0 + 3.8)], mat, 112)
    (xc, yc), (xt, yt), (xr, yr) = b['caixa'], b['tampa'], b['rebites']
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        moldura = [(12.6, -yc), (xc - 0.6, -yc), (xc, -yc + 0.6), (xc, yc - 0.6), (xc - 0.6, yc), (12.6, yc), (12.6, yt + 0.12), (xt + 0.12, yt + 0.12), (xt + 0.12, -yt - 0.12), (12.6, -yt - 0.12)]
        p.placa(g(moldura), z0 + 2.65, zq + 6.9, mat, (), 0.2)
        p.placa(g(retangulo(12.7, xt + 0.4, -yt - 0.4, yt + 0.4)), z0 + 3.4, z0 + 4.4, mat, (), 0.05, 1)
        p.placa(g(retangulo(12.4, xt, -yt, yt)), z0 + 1.75, z0 + 4.0, mat, (), 0.35, 3)
        for s in (-1, 1):
            [c] = g([(xr, s * yr)])
            p.torno([(0, z0 + 1.4), (0.3, z0 + 1.43), (0.5, z0 + 1.6), (0.55, z0 + 1.9), (0, z0 + 1.9)], mat, 24, c)
        p.placa(g(arco(ra + 0.2, -13.5, 13.5) + arco(ra - 1.2, 13.5, -13.5)), zq + 6.2, z1 - 0.05, mat, (), 0.3, 3)
        for s in (-1, 1):  # seams at the sides of the latch
            p.placa(g(arco(ra + 0.1, s * 15 - 0.9, s * 15 + 0.9) + arco(ra - 0.8, s * 15 + 0.9, s * 15 - 0.9)), zq + 5.9, z1 - 0.1, mat, (), 0.15)
    r0, r1 = b['adesivo_anel']
    for a0, a1 in b['arcos']:  # measured from below: mirrored to the view from above
        # The gap between two stickers has parallel sides.
        d = lambda r: math.degrees(math.asin(r1 * math.sin(math.radians(5.5)) / r)) - 5.5
        p.adesivo(arco(r1, -a1, -a0) + arco(r0, -a0 - d(r0), -a1 + d(r0)), z0 - 0.02, M['adesivo_base'], uv_de(13, 1, -1), True)
    # Inside: floor, rails of the engine wings and stops, as in the other bases of the system.
    p.placa(circulo(rf - 0.4, 96), z0 + 2.4, z0 + 3.3, mat, [circulo(9.9, 72)], 0.15)
    for lado in (0, 180):
        for s in (-1, 1):
            p.placa(girar(retangulo(9.8, 15.4, s * 3.6 - 0.45, s * 3.6 + 0.45), lado), z0 + 4.6, z1 - 1.2, mat, (), 0.2)
        p.placa(girar(retangulo(12.6, 15.6, -0.6, 0.6), lado + 90), z0 + 5.6, z1 - 1.2, mat, (), 0.2)
    return p.juntar(b['giro'])


def fazer_ponta(F, M):
    """Circle Survivor: free bowl with three spokes, tip and the clip that locks it to the engine gear."""
    t, mat = F['ponta'], M['corpo']
    p = Peca('ponta')
    zr, zb, (a0, a1), ri, ra, rm = t['z_raios'], t['z_borda'], t['z_aro'], t['abertura'], t['aro'], t['miolo']
    rn = ra - 0.75
    # Turned bowl up to the wall behind the notches; the outer band comes in three stretches.
    p.torno([(ri, zb + 0.35), (ri + 0.3, zb), (ri + 1.6, zb + 0.25), (ra - 0.35, a0 - 0.2), (ra - 0.42, a0 - 0.02), (rn, a0), (rn, a1 - 0.55), (rn - 0.25, a1 - 0.3), (rn - 0.75, a1 - 0.3), (rn - 1.0, a1 - 0.6), (rn - 1.1, a0 + 0.6), (ri + 0.9, zb + 1.7), (ri, zb + 1.5)], mat, 112)
    e = t['entalhe']
    for g in (0, 120, 240):
        p.placa(arco(ra, g - 60 + e, g + 60 - e) + arco(rn - 0.7, g + 60 - e, g - 60 + e), a0 - 0.3, a1, mat, (), 0.38, 3)
    raio = [(x, y) for x, y in t['raio_lado']]
    fim = arco(ri + 0.7, -25.7, -10.6) + [(17.42, -3.25), (17.42, 3.25)] + arco(ri + 0.7, 10.6, 25.7)
    contorno = [(x, -y) for x, y in raio] + fim[1:-1] + raio[::-1]
    comp, (bx, by) = max(x for x, _ in t['azul']), t['rebite']
    sobe = t['desce']
    for g in (0, 120, 240):
        p.placa(girar(contorno, g), zr, zb + 0.7, mat, (), 0.2)
        liso = eixos(g, 0, zr - 0.02)
        p.adesivo(t['vermelho'], 0, M['adesivo_ponta'], uv_ponta, matriz=liso)
        # Facet that takes the blue half down the cone.
        m = eixos(g, 17.42, zr, sobe)
        p.placa([(x * 1.0 - (0.25 if x == 0 else -0.12), y * 1.05) for x, y in t['azul']][::-1], -1.6, 0.0, mat, (), 0.05, 1, matriz=m)
        p.adesivo(t['azul'][::-1], 0.025, M['adesivo_ponta'], lambda q: uv_ponta((q[0] + 17.4, q[1])), matriz=m)
        for s in (-1, 1):
            [c] = girar([(bx, s * by)], g)
            p.torno([(0, zr - 0.33), (0.35, zr - 0.3), (0.55, zr - 0.12), (0.6, zr + 0.1), (0, zr + 0.1)], mat, 24, c)
    # Hub with four windows for the lips of the collar.
    vaga = [arco(5.35, g - 20, g + 20) + arco(3.75, g + 22, g - 22) for g in t['janelas']]
    p.placa(circulo(rm, 96), zr - 0.45, zr + 1.0, mat, vaga, 0.3, 3)
    zn, rb, rh = t['z_bico'], t['raio_bico'], t['raio_haste']
    p.torno([(0, 0), (rb - 0.55, 0.03), (rb - 0.2, 0.14), (rb, 0.42), (rb + 0.02, zn - 0.1), (rb + 0.15, zn), (rh - 0.85, zn + 0.05), (rh - 0.45, zn + 0.17), (rh - 0.15, zn + 0.45), (rh, zn + 0.95), (rh, zr + 1.0), (0, zr + 1.0)], mat, 72)
    g0, zf, zt = t['janelas'][0], zr - 2.3, zr - 0.35
    u = lambda e=0: [(3.3, -3.55), (7.6, -3.55), (8.35, -2.7), (8.6, -1.2), (8.6, 1.2), (8.35, 2.7), (7.6, 3.55), (3.3, 3.55), (3.3, 1.75), (6.5, 1.75), (6.5, -1.75), (3.3, -1.75)]
    p.placa(girar(u(), g0), zf + 0.15, zt, mat, (), 0.35, 3)
    # Loose clip on the other side: the same loop with two horns.
    lado = [(8.6, 1.2), (8.3, 2.8), (7.5, 3.7), (5.6, 4.0), (3.4, 5.0), (1.6, 6.5), (0.3, 8.5), (-0.5, 8.7), (-1.2, 8.2), (-3.0, 3.9), (-2.7, 2.35)]
    clipe = lado + arco(3.58, 139, 29)[1:] + [(6.5, 1.75)]
    clipe += [(x, -y) for x, y in clipe[::-1]]
    p.placa(girar(suave(clipe, 2), g0 + 180), zf, zt - 0.05, mat, (), 0.3, 3)
    return p.juntar(t['giro'])


uv_ponta = lambda q: (((q[0] - 17.6) / 6.9 + 1) / 2, (q[1] / 6.9 + 1) / 2)


def _motor(F, M):
    M['branco'] = material('plastico_branco', '#e6e8e6', 0.4)
    return fazer_motor(F, M)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': _motor, 'base': fazer_base, 'ponta': fazer_ponta}
