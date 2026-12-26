"""Gaia Dragoon V, A-78: Dragon Breaker (two dragon heads and two screw plates over a free four-blade
Sub-AR), Ten Wide, Neo Right SG with the south magnet and SG Metal Flat 2."""
import math

from mathutils import Matrix

import driger_v
from comum import plano, uv_de
from dragoon_v import cortar, crescer, gomo
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave


def capsula(comp, larg):
    r, m = larg / 2, (comp - larg) / 2
    return [(m + x, y) for x, y in arco(r, -90, 90, 15)] + [(x - m, y) for x, y in arco(r, 90, 270, 15)]


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.5), (r - 0.8, z0 + 0.5), (r - 0.7, z0), (r + 0.2, z0), (r + 0.4, z0 + 0.2), (r + 0.4, z0 + 1.5), (r + 0.25, z0 + 1.65), (r, z0 + 1.7), (r, z1 - 0.5), (r - 0.15, z1 - 0.15), (r - 0.4, z1), (rs + 0.12, z1), (rs, z1 - 0.12), (rs, z1 - 0.22), (0, z1 - 0.22)], mat, 128)
    g = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(g) + q[1] * math.sin(g), q[1] * math.cos(g) - q[0] * math.sin(g)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.18, M['adesivo_chip'], uv)
    t = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        rot = lambda q: girar(q, lado)
        # Hole of the mold on one arm; on the other, the round mark of the ejector.
        marca = circulo(0.42, 24, (11.6, -0.75))
        p.placa(rot([(5, -w), *arco(rb, -t, t, 3), (5, w)]), zb - 1.1, zb, mat, [] if lado else [marca], 0.2, 3)
        if lado:
            p.placa(rot(circulo(0.55, 28, (11.6, 0.75))), zb - 0.3, zb + 0.07, mat, [rot(circulo(0.4, 24, (11.6, 0.75)))], 0.05, 1)
        p.placa(rot([(5, -w + 0.3), *arco(11.15, -t, t, 3), (5, w - 0.3)]), z0 + 1.6, zb - 1.0, mat, (), 0.1, 1)
        p.placa(rot(arco(11.9, -11, 11) + arco(11.25, 11, -11)), z0 + 0.4, zb - 0.9, mat, (), 0.12, 1)
        for s in (-1, 1):  # catches beside the arm
            p.placa(rot(retangulo(8.7, 9.7, *sorted((s * (w - 0.3), s * (w + 0.62))))), z0 + 1.2, zb - 0.35, mat, (), 0.18, 2)
    return p.juntar(c['giro'])


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    k, c, (z0, zc, zp, zt) = a['mm_px'], a['centro'], a['z']
    px = lambda q: plano(q, c, k)
    uv = uv_de(560, k)
    reto = lambda n, d=0.0: crescer(suave(px(a[n]), 2, 24), d)
    p = Peca('anel')
    zb, r0, r1 = a['barril']
    p.torno([(r0, zb), (r1 - 0.15, zb), (r1, zb + 0.15), (r1, zc - 0.3), (r0, zc - 0.3)], mat, 128)
    chip = F['chip']['giro']
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        poe = lambda q, z, z1, furos=(), borda=0.15, passos=2: p.placa(rot(q), z, z1, mat, [rot(f) for f in furos], borda, passos)
        cola = lambda n, z: p.adesivo(rot(px(a[n])), z, st, uv)
        # Seat of the chip arm, inside the barrel, with the slot of its hook.
        h = 3.3
        assento = [(math.sqrt(8.95**2 - h * h), -h), (math.sqrt(12.6**2 - h * h), -h), (math.sqrt(12.6**2 - h * h), h), (math.sqrt(8.95**2 - h * h), h), *arco(8.95, 18, -18, 6)]
        fenda = arco(12.05, -12, 12) + arco(11.1, 12, -12)
        p.placa(girar(assento, g + chip), zb + 0.4, 18.45, mat, [girar(fenda, g + chip)], 0.12, 1)
        # One wall from the floor to the sticker, hollow under it as in the molds of this generation, and
        # the thin rim that frames the sticker.
        def bloco(contorno, arte, topo, cama, borda=0.15, passos=2, oco=0.3):
            poe(crescer(contorno, -0.02), z0, cama, [crescer(arte, -oco)] if oco else (), 0.12, 1)
            if oco:
                poe(crescer(arte, -0.1), z0 + 2.8, cama - 0.01, (), 0.02, 1)
            poe(contorno, cama - 0.05, topo, [arte], borda, passos)
        # The jaw is cut in two levels: the high rim and the yellow step.
        jaw = suave(px(a['mandibula']), 2, 24)
        bloco(jaw, px(a['vermelho']), zt, zt - 0.32)
        cola('vermelho', zt - 0.29)
        deg = suave(px(a['degrau_amarelo']), 2, 24)
        bloco(crescer(deg, -0.03), px(a['amarelo']), zp + 0.02, zp - 0.17, 0.08, 1)
        cola('amarelo', zp - 0.14)
        poe(crescer(suave(px(a['beiral']), 2, 24), 0.12), z0 + 2.6, zp - 0.75, (), 0.14, 2)
        x, y, r = a['bola']
        [m] = px([[x, y]])
        p.torno([(r * k * math.cos(t), zp - 0.8 + r * k * math.sin(t) * 1.3) for t in [i * math.pi / 10 for i in range(5)]] + [(0, zp - 0.8 + r * k * 1.3), (0, zp - 1)], mat, 20, rot([m])[0])
        # Blue claw, the head with its brow, and the eye.
        gar = suave(px(a['garra']), 2, 24)
        bloco(crescer(gar, -0.03), px(a['azul']), zt - 0.28, zt - 0.5, 0.1, 2)
        cola('azul', zt - 0.47)
        cab = suave(px(a['cabeca']), 2, 24)
        olho = suave(px(a['olho']), 3, 60)
        bloco(crescer(cab, 0.01), olho, zt - 0.2, zt - 0.55, 0.14, 2, 0)
        p.adesivo(rot(olho), zt - 0.52, st, uv)
        poe(reto('testa', 0.03), zt - 0.5, zt + 0.0, (), 0.2, 3)
        # Snout: jaw line, horn and teeth over the lower body.
        poe(reto('focinho'), z0 + 2, zp - 0.15, (), 0.22, 3)
        for q, alto in (([[776,338],[820,322],[826,332],[784,350]], zp + 0.02),):
            poe(px(q), zc - 0.5, alto, (), 0.14, 2)
        poe(reto('chifre'), z0, zp + 0.1, (), 0.3, 3)
        poe(px([[906,300],[922,290],[926,340],[912,340]]), zp - 0.2, zp + 0.25, (), 0.12, 2)
        for q, alto in zip(a['dentes'], (zc + 1.0, zc + 0.8)):
            poe(suave(px(q), 2, 60), zc - 0.4, alto, (), 0.25, 3)
        x, y, r = a['presilha']
        poe(circulo(r * k, 24, px([[x, y]])[0]), zc - 0.3, zc + 0.75, (), 0.22, 3)
        # Lower body between the blocks.
        poe(reto('corpo_direito', -0.02), z0 + 1.0, zc, [suave(px(q), 2, 60) for q in a['bocas']], 0.25, 3)
        poe(reto('corpo_esquerdo', -0.02), z0 + 0.02, zc, (), 0.25, 3)
        # Screw plate, with the raised bar that holds the chip and the three dimples.
        pla = suave(px(a['placa']), 2, 24)
        furos = [circulo(r * k, 24, px([[x, y]])[0]) for x, y, r in a['furinhos']]
        x, y, r, ang = a['parafuso']
        [m] = px([[x, y]])
        ze = 18.9  # the fang is thinner than the block under the screw
        poe(pla, ze, zp, furos, 0.17, 3)
        for f in furos:
            poe(crescer(f, 0.15), ze + 0.1, zp - 0.55, (), 0.03, 1)
        rp = r * k
        poe(suave(px(a['bloco_placa']), 2, 24), z0, ze + 0.3, [circulo(rp - 0.3, 40, m)], 0.16, 2)
        poe(reto('barra', 0.02), zc - 1, zt, (), 0.28, 3)
        poe(circulo(rp + 0.12, 48, m), z0 + 2.6, zp + 0.1, (), 0.12, 2)
        for s in (0, 180):
            poe([(m[0] + u, m[1] + v) for u, v in girar(gomo(rp, 7), ang + s)], zp - 0.1, zt + 0.0, (), 0.2, 3)
        poe(circulo(rp - 0.25, 40, m), zp, zt - 0.32, (), 0.05, 1)
        poe(crescer(suave(px(a['corpo_direito']), 1, 24), -0.02), z0, z0 + 1.1, [px(a['vao_direito'])], 0.16, 1)
    return p.juntar()


def fazer_subanel(F, M):
    """Sub-AR: flat band that turns free around the barrel, with four blades."""
    a, mat = F['subanel'], M['corpo']
    k, c, (z0, z1, z2) = a['mm_px'], a['centro'], a['z']
    px = lambda q: plano(q, c, k)
    p = Peca('subanel')
    rf, rb = a['raio_furo'] * k, a['raio_faixa'] * k
    ang = lambda q: math.degrees(math.atan2(q[1], q[0]))
    lam = suave(px(a['lamina']), 4, 62)
    fim, ini = ang(lam[-1]), ang(lam[0]) + 90
    # One plate per blade over the ring: the four in one outline left holes in the mesh.
    p.placa(circulo(rb, 128), z0, z1, mat, [circulo(rf, 128)], 0.2, 2)
    for g in (0, 90, 180, 270):
        p.placa(girar(lam + arco(rb - 0.6, fim, ini - 90, 3), g), z0 + 0.01, z1 - 0.01, mat, (), 0.2, 2)
    p.torno([(rf + 0.55, z1 - 0.1), (rb - 0.25, z1 - 0.1), (rb - 0.3, z1 + 0.14), (rb - 0.45, z1 + 0.2), (rf + 0.75, z1 + 0.2), (rf + 0.6, z1 + 0.14)], mat, 128)
    for g in (0, 90, 180, 270):
        rot = lambda q: girar(q, g)
        p.placa(rot(suave(px(a['faixa']), 3, 50)), z0 + 0.03, z2, mat, (), 0.12, 2)
        p.adesivo(rot(suave(px(a['adesivo']), 3, 50)), z2 + 0.02, M['adesivo_anel2'], uv_de(420, k))
        # Two steps between the band and the blade.
        for r, a0, a1, z in ((18.3, 93, 117, z1 + 0.34), (19.0, 97, 115, z1 + 0.2)):
            p.placa(rot(arco(r, a0, a1, 2) + arco(r - 0.42, a1, a0, 2)), z1 - 0.1, z, mat, (), 0.12, 1)
    return p.juntar(a['giro'])


def fazer_disco(F, M):
    """Ten Wide: ten-sided rim with two lobes, spokes and square lugs; the rim opens around the hole of each lug."""
    d, mat = F['disco'], M['disco']
    c, k, (z0, z1), (e0, e1) = d['centro'], d['mm_px'], d['z'], d['recuo']
    px = lambda q: plano(q, c, k)
    p = Peca('disco')
    rl, al, wl = d['lobo']
    fora = []
    for i in range(10):
        a = math.radians(al + 36 * i)
        r, w = ((d['raio'], 0) if i % 5 else (rl - wl, wl))
        volta = range(-75, 76, 15) if w else (0,)
        fora += [((math.cos(a) * r + math.cos(a + math.radians(t)) * w) * k, (math.sin(a) * r + math.sin(a + math.radians(t)) * w) * k) for t in volta]
    xa, ya, ra = d['furo_aba']
    [(x, y)], folga, aro = px([[xa, ya]]), (ra + 1.5) * k, d['raio_aro'] * k
    dist, dire = math.hypot(x, y), math.degrees(math.atan2(y, x))
    dentro = []
    for i in range(360):
        u = math.radians((i - dire + 90) % 180 - 90)  # both lugs at once
        corda = folga**2 - (dist * math.sin(u))**2
        r = max(aro, dist * math.cos(u) + math.sqrt(corda)) if corda > 0 else aro
        dentro.append((r * math.cos(math.radians(i)), r * math.sin(math.radians(i))))
    p.placa(fora, z0, z1, mat, [dentro], 0.35, 3)
    x, y, rf, rb = d['furo']
    q = px(d['raios'])
    borda = arco((d['raio_aro'] + 12) * k, *[math.degrees(math.atan2(*v[::-1])) for v in (q[-1], q[0])])
    [m] = px([[x, y]])
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(suave(q, 3, 25) + borda), z0 + e0, z1 - e1, mat, [rot(suave(px(j), 3, 30)) for j in d['janelas']] + [rot(circulo(rf * k, 32, m))], 0.25, 2)
        p.placa(rot(circulo(rb * k, 40, m)), z0 + e0 - 0.05, z1 - e1 + 0.15, mat, [rot(circulo((rf + 0.3) * k, 32, m))], 0.12, 1)
        p.placa(rot(px(d['aba'])), z0 + e0, z1 - 0.15, mat, [rot(circulo(ra * k, 28, px([[xa, ya]])[0]))], 0.2, 2)
    return p.juntar(d['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z1, R, rp, rg, giro = b['topo'], b['raio'], b['raio_ponta'], b['raio_gola'], b['giro']
    p = Peca('base')
    e = 0.42  # depth of the six windows of the cone
    cone = lambda r: 4.15 + (r - 4.4) * 0.36
    corpo = p.torno([(1.0, 2.5), (rg - 0.3, 2.5), (rg - 0.08, 2.58), (rg, 2.8), (rg, 3.75), (4.2, cone(4.4) - 0.12), (4.4, cone(4.4)), (5.45, cone(5.45)), (5.5, cone(5.5) + e), (8.75, cone(8.75) + e), (8.8, cone(8.8)), (10.0, cone(10.0)), (10.3, cone(10.3) + 0.12), (10.5, 6.55),
                     (R - 1.7, 6.85), (R - 0.9, 7.05), (R - 0.35, 7.5), (R - 0.1, 8.2), (R, 8.9), (R, z1 - 0.15), (R - 0.15, z1), (R - 1.0, z1), (R - 1.15, z1 - 0.2), (R - 1.2, 8.2), (R - 1.9, 7.8), (10.2, 7.5), (9.2, 6.9), (4.6, 5.3), (1.0, 5.1)], mat, 144)
    corte = Peca('corte')
    f0, f1, fh = b['fenda']
    for g in (0, 180):
        corte.placa(girar(retangulo(f0, R + 1, -fh, fh), g), 2, z1 + 1, mat, (), 0.01, 1)
    cortar(corpo, corte)
    p.torno([(0, 0), (rp - 0.28, 0), (rp - 0.06, 0.07), (rp, 0.28), (rp, 4.9), (0, 4.9)], M['aco'], 64)
    for g in b['nervuras']:
        p.placa([(5.3, cone(5.3) - 0.01), (8.95, cone(8.95) - 0.01), (8.95, cone(8.95) + 0.6), (5.3, cone(5.3) + 0.6)], -0.36, 0.36, mat, (), 0.06, 1, matriz=perfil(g))
    rb, comp, larg = b['barras']
    for g in (45, 135, 225, 315):  # raised bars of the flat rim
        q = girar([(rb + y, x) for x, y in capsula(comp, larg)], g)
        p.placa(q, 6.02, 7.2, mat, (), 0.55, 5)
    # Two pads with a round boss in a dish.
    c0, c1, w0, w1 = b['coxim']
    ombro = lambda r0, r1, h0, h1: [(r0, -h0), (r1 - 0.9, -h1), (r1, -h1 + 0.8), (r1, h1 - 0.8), (r1 - 0.9, h1), (r0, h0)]
    for g in (90, 270):
        cc = girar([(13.4, 0)], g)[0]
        p.placa(girar(ombro(c0, c1, w0, w1), g), 6.02, 6.75, mat, [circulo(2.35, 40, cc)], 0.22, 3)
        p.placa(girar(ombro(14.6, c1 - 0.02, w1 - 0.06, w1 - 0.02), g), 6.5, z1 - 0.25, mat, (), 0.25, 2)
        p.torno([(0, 5.95), (0.55, 6.02), (1.05, 6.25), (1.4, 6.6), (1.5, 7.0), (0, 7.0)], mat, 32, cc)
    # Two release slots: frame, slider with its lip and the dark floor with the screw.
    m0, m1, mh = b['moldura']
    t0, t1, th = b['trava']
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot([(m0, -mh + 0.3), (m1 - 0.9, -mh), (m1, -mh + 0.8), (m1, -th - 0.16), (f1, -th - 0.16), (f1, -fh), (f0, -fh), (f0, fh), (f1, fh), (f1, th + 0.16), (m1, th + 0.16), (m1, mh - 0.8), (m1 - 0.9, mh), (m0, mh - 0.3)]), 6.0, 6.95, mat, (), 0.2, 3)
        for s in (-1, 1):
            y0, y1 = sorted((s * (th + 0.17), s * (mh - 0.02)))
            p.placa(rot(retangulo(14.4, m1 - 0.03, y0, y1)), 6.5, z1 - 0.25, mat, (), 0.22, 2)
            y0, y1 = sorted((s * fh, s * (fh + 0.6)))
            p.placa(rot(retangulo(f0, 15, y0, y1)), 6.6, z1 - 0.6, mat, (), 0.05, 1)
        p.placa(rot(retangulo(f0 - 0.5, f0, -fh - 0.5, fh + 0.5)), 6.6, z1 - 0.6, mat, (), 0.05, 1)
        p.placa([(t0, 7.3), (t0 + 0.35, 6.6), (t0 + 0.9, 6.35), (t1 - 1.0, 6.55), (t1 - 0.15, 7.3), (t1, 8.1), (t1 - 0.05, z1 - 0.15), (t0, z1 - 0.15)], -th, th, mat, (), 0.2, 3, matriz=perfil(g))
        p.placa(rot(retangulo(f0 - 0.1, t0 + 0.3, -fh - 0.1, fh + 0.1)), 8.2, 8.7, mat, [rot(circulo(0.6, 24, (12.0, 0)))], 0.05, 1)
    # Inside: seat of the gear, with the star, and the rails of its wings.
    estrela = [q for i in range(8) for q in girar([(1.95, -0.95), (3.8, -0.8), (4.2, -0.4), (4.2, 0.4), (3.8, 0.8), (1.95, 0.95)], 45 * i)]
    p.placa(circulo(6.4, 64), 6.0, 6.85, mat, [estrela], 0.08, 1)
    for g in (30, 60, 120, 150, 210, 240, 300, 330):
        p.placa(girar(retangulo(10.3, 16.3, -0.35, 0.35), g), 7.6, z1 - 0.9, mat, (), 0.1, 1)
    return p.juntar(giro)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'subanel': fazer_subanel, 'disco': fazer_disco, 'nucleo': driger_v.fazer_nucleo, 'base': fazer_base}
