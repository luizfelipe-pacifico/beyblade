"""Zeus, A-129: the Screw Zeus ring spins free around the Holy Despell; Customize Gear with the Light Sharp tip."""
import math

from comum import dobro, fazer_disco, plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave


def _dentro(c, q):
    x, y = c
    return sum((q[i - 1][1] > y) != (q[i][1] > y) and x < (q[i - 1][0] - q[i][0]) * (y - q[i][1]) / (q[i - 1][1] - q[i][1]) + q[i][0] for i in range(len(q))) % 2 == 1


def _domo(p, c, r, z, h, mat, lados=28):
    p.torno([(0, z + h), *[(r * math.sin(a), z + h * math.cos(a)) for a in (0.35, 0.7, 1.05, 1.35)], (r, z), (r, z - 0.3), (0, z - 0.3)], mat, lados, c)


def fazer_chip(F, M):
    """The arms of this chip end in an arc, flush with the opening of the ring."""
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv_de(128, rs / 124))
    fim = math.degrees(math.asin(w / rb))
    for g in (0, 180):
        p.placa(girar([(6.5, -w)] + arco(rb, -fim, fim) + [(6.5, w)], g), z0 + 0.1, z1 - 0.8, mat, (), 0.18)
        p.placa(girar(retangulo(rb - 1.0, rb - 0.2, -w * 0.6, w * 0.6), g), z0 - 1.2, z0 + 1, mat, (), 0.15)
        for s in (-1, 1):  # shoulder where the arm leaves the disc
            p.placa(girar([(7.0, s * (w - 0.3)), (9.0, s * (w - 0.3)), (8.7, s * (w + 0.75)), (7.6, s * (w + 1.0)), (6.6, s * (w + 1.0))][::s], g), z0 - 0.4, z1 - 1.1, mat, (), 0.15)
    return p.juntar()


def fazer_anel(F, M):
    """Holy Despell: drum that holds the free ring, wide flange with the blue arcs and the two green tips."""
    a, mat = F['anel'], M['corpo']
    k, (z0, za, zf, zt) = a['mm_px'], a['z']
    rt, rf = a['raio_tambor'], a['raio_aba']
    px = lambda q: plano(q, a['centro'], k)
    uv = uv_de(340, k)
    p = Peca('anel')
    p.torno([(rt - 1.0, z0), (rt - 0.3, z0), (rt - 0.1, z0 + 0.2), (rt - 0.1, z0 + 1.3), (rt, z0 + 1.4), (rt, za + 0.2), (rt - 1.0, za + 0.2)], mat, 96)
    p.torno([(12.8, za + 0.15), (rt, za), (rf - 0.45, za), (rf, za + 0.35), (rf, zf - 0.35), (rf - 0.1, zf - 0.1), (rf - 0.35, zf), (13.0, zf), (12.8, zf - 0.2)], mat, 144)
    a0, a1 = a['azul']

    def faixa(r0, r1):
        """Arc with round ends."""
        m, c = (r0 + r1) / 2 * k, (r1 - r0) / 2 * k
        ponta = lambda g, v: [(m * math.cos(math.radians(g)) + c * math.cos(math.radians(g + t)), m * math.sin(math.radians(g)) + c * math.sin(math.radians(g + t))) for t in v]
        return arco(r1 * k, a0, a1, 2) + ponta(a1, range(18, 180, 18)) + arco(r0 * k, a1, a0, 2) + ponta(a0, range(198, 360, 18))

    placa, azul = faixa(*a['placa_azul']), faixa(*a['adesivo_azul'])
    braco, verde = suave(px(a['braco']), 2, 50), suave(px(a['verde']), 2, 60)
    centros = [(math.cos(math.radians(g)) * 250 * k, math.sin(math.radians(g)) * 250 * k) for g in (a0, a1)]
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(placa), zf - 0.3, zt, mat, (), 0.22)
        p.adesivo(rot(azul), zt + 0.03, M['adesivo_anel'], uv)
        p.placa(rot(braco), za + 0.6, zt + 0.12, mat, (), 0.32, 3)
        p.adesivo(rot(verde), zt + 0.15, M['adesivo_anel'], uv)
        for c in rot(px(a['domos'])):
            _domo(p, c, a['raio_domo'] * k, zt + 0.1, 0.83, mat)
        # Seat of the chip: floor under its arms, with a square peg and a pin on each side.
        meio = [(8.3, 9.9), (6.9, 7.6), (7.0, 4.6), (7.8, 4.2), (7.8, 2.0), (7.0, 1.6)]
        chao = arco(12.9, -50, 50) + meio + [(x, -y) for x, y in reversed(meio)]
        fenda = retangulo(11.4, 12.3, -2.6, 2.6)
        p.placa(rot(chao), 23.0, 23.85, mat, [rot(fenda)], 0.1, 1)
        for s in (-1, 1):
            p.placa(rot(girar(retangulo(8.6, 10.0, -0.55, 0.55), s * 33)), 23.7, 25.4, mat, (), 0.15)
            [c] = rot(girar([(10.9, 0)], s * 41))
            _domo(p, c, 0.5, 24.3, 0.3, mat, 14)
            p.placa(rot(arco(12.9, s * 36 - 9, s * 36 + 9) + arco(10.3, s * 36 + 9, s * 36 - 9)), 23.7, 24.3, mat, (), 0.12, 1)
    # Knurled grip between the arcs and the tips: small pyramids, turned 45 degrees.
    passo = 0.56
    largo = [(x * 1.0, y * 1.0) for x, y in braco]
    for i in range(-32, 33):
        for j in range(-32, 33):
            x, y = (i + (j % 2) / 2) * passo * 1.25, j * passo * 0.62
            r, g = math.hypot(x, y), math.degrees(math.atan2(y, x)) % 180
            if not 224 * k < r < rf - 0.55 or 60 < g < 124:
                continue
            q = [(x, y), (-x, -y)]
            if any(math.hypot(u - cx, v - cy) < 35.5 * k for u, v in q for cx, cy in centros):
                continue
            if any(_dentro((u + dx, v + dy), largo) for u, v in q for dx, dy in ((0.4, 0), (-0.4, 0), (0, 0.4), (0, -0.4))):
                continue
            p.torno([(0, zf + 0.26), (0.36, zf - 0.02)], mat, 4, (x, y))
    return p.juntar()


def fazer_subanel(F, M):
    """Screw Zeus: two claws, two blades and eight flame points, in one free ring."""
    b, mat = F['subanel'], M['corpo']
    k, (z0, zm, zt) = b['mm_px'], b['z']
    px = lambda q: plano(q, b['centro'], k)
    uv = uv_de(440, k)
    p = Peca('subanel')
    ad = b['adesivos']
    fundos = [suave(px(ad[n]), 1) for n in ('vermelho', 'faixa', 'ponta')]
    fundos += [girar(q, 180) for q in fundos]
    contorno = suave(dobro(px(b['meio_contorno'])), 2, 30)
    furo = circulo(b['furo'], 96)
    zr = zm - 0.28  # floor of the stickers
    p.placa(contorno, z0, zr, mat, [furo], 0.3)
    p.placa([(x * 1.003, y * 1.003) for x, y in contorno], zr - 0.5, zm, mat, [furo, *fundos], 0.26, 3)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        for n in ('vermelho', 'faixa', 'ponta'):
            p.adesivo(rot(suave(px(ad[n]), 1)), zr + 0.04, M['adesivo_subanel'], uv)
        cheio = lambda q, e=1.004: rot([(x * e, y * e) for x, y in suave(px(q), 2, 30)])
        # Claw in two straight stretches; the outer one steps down and ends in a round foot.
        p.placa(cheio(b['garra']), z0 + 0.1, zt, mat, (), 0.4, 3)
        p.placa(cheio(b['garra_fora']), z0 - 0.35, zt - 0.3, mat, (), 0.45, 3)
        x, y, r = b['bola']
        p.torno([(0, z0 - 0.95), (r * k * 0.6, z0 - 0.9), (r * k, z0 - 0.45), (r * k, z0 + 0.5), (0, z0 + 0.5)], mat, 28, rot(px([(x, y)]))[0])
        x, y, r = b['domo_garra']
        c = rot(px([(x, y)]))[0]
        p.torno([(r * k + 0.32, zt - 0.1), (r * k + 0.32, zt + 0.08), (r * k + 0.02, zt + 0.1), (r * k + 0.02, zt - 0.1)], mat, 32, c)
        _domo(p, c, r * k, zt, 0.75, mat, 32)
        for x, y, r in b['pinos']:
            p.torno([(0, z0 + 0.9), (r * k, z0 + 1.0), (r * k, zt - 1.2), (r * k * 0.7, zt - 0.95), (0, zt - 0.85)], mat, 18, rot(px([(x, y)]))[0])
        p.placa(rot(px(b['bloco'])), zr - 0.2, zm + 0.35, mat, (), 0.15)
        # Blade: outer slope with the name, terraces toward the hub and the head with the yellow eye.
        p.placa(cheio(b['lamina'], 0.998), z0 + 0.1, zt - 0.75, mat, (), 0.42, 3)
        p.placa(cheio(b['degrau_1'], 1), zt - 1.2, zt - 0.35, mat, (), 0.24)
        p.placa(cheio(b['degrau_2'], 1), zt - 0.8, zt + 0.05, mat, (), 0.24)
        p.placa(cheio(b['crista'], 1), zt - 0.8, zt - 0.02, mat, (), 0.2)
        saia = px(b['saia'])
        p.placa(rot([(x * 0.993, y * 0.993) for x, y in saia] + arco(21.45, -39, -73)), z0 - 1.6, z0 + 0.4, mat, (), 0.35, 3)
        p.adesivo(rot(px(ad['amarelo'])), zt + 0.02, M['adesivo_subanel'], uv)
        p.adesivo(rot(px(ad['nome'])), zt - 0.71, M['adesivo_subanel'], uv)
        for x, y, r in b['rebites']:
            _domo(p, rot(px([(x, y)]))[0], r * k, zt - 0.36, 0.3, mat, 16)
    return p.juntar()


def fazer_motor(F, M):
    """Right Customize Gear, free shaft: plain drum with the two tall wings and a ball bearing at each end."""
    m, mat = F['motor'], M['motor']
    (n0, n1), (t0, t1), (s0, s1) = m['z_pescoco'], m['z_tambor'], m['z_tampa']
    rn, rt, rs, rg, asa = (m[n] for n in ('raio_pescoco', 'raio_tambor', 'raio_tampa', 'raio_garra', 'asa'))
    p = Peca('motor')
    p.torno([(1.75, n0 + 0.4), (rn - 1.0, n0 + 0.4), (rn - 0.9, n0), (rn - 0.2, n0), (rn, n0 + 0.2), (rn, n1), (1.75, n1)], mat, 72)
    p.torno([(0.75, n0 + 0.55), (1.8, n0 + 0.55), (1.8, n0 + 2.2), (0.75, n0 + 2.2)], M['zamac'], 40)
    p.torno([(0, n0 + 0.2), (0.6, n0 + 0.2), (0.75, n0 + 0.35), (0.75, n0 + 2.4), (0, n0 + 2.4)], M['aco'], 28)
    p.torno([(0, t0), (rt - 0.5, t0), (rt - 0.1, t0 + 0.4), (rt - 0.1, t0 + 5.1), (rt, t0 + 5.25), (rt, t1), (0, t1)], mat, 96)
    garra = lambda r, r2, meia, em: [q for g in em for q in arco(r2, g - 360 / len(em) + meia + 4, g - meia - 4) + arco(r, g - meia, g + meia)]
    p.placa(garra(rg, rt - 0.15, 24, (45, 135, 225, 315)), s0 - 0.1, s0 + 1.2, mat, (), 0.25)
    p.torno([(0, s0 + 0.9), (rs, s0 + 0.9), (rs, s1 - 0.3), (rs - 0.3, s1), (0, s1)], mat, 96)
    p.adesivo(circulo(rs - 0.6, 72), s1 + 0.02, M['adesivo_motor'], uv_de(128, (rs - 0.6) / 124))
    p.torno([(0, s1 - 0.1), (0.85, s1 - 0.1), (0.85, s1 + 0.12), (0, s1 + 0.14)], M['aco'], 28)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot([(rt - 1.5, -2.9), (asa - 0.5, -2.9), (asa, -2.4), (asa, 2.4), (asa - 0.5, 2.9), (rt - 1.5, 2.9)]), t0 - 0.2, t1 + 0.9, mat, (), 0.25)
        p.placa(rot(retangulo(asa - 2.2, asa + 0.05, -3.0, 3.0)), t0 + 0.05, t0 + 3.2, mat, (), 0.2)
        [c] = rot([(asa - 1.6, 0)])
        p.torno([(0, t0 - 0.35), (0.6, t0 - 0.35), (0.95, t0 - 0.1), (0.95, t0 + 0.3), (0, t0 + 0.3)], M['aco'], 24, c)
    return p.juntar(m['giro'])


def fazer_ponta(F, M):
    """Light Sharp: wide shallow tip, cone and the flange with two notches that locks in the gear."""
    t, mat = F['ponta'], M['ponta']
    r, rf = t['raio'], t['raio_flange']
    p = Peca('ponta')
    p.torno([(0, 0), (0.7, 0.03), (1.8, 0.2), (r - 0.35, 0.5), (r - 0.08, 0.58), (r, 0.72), (r, 2.5), (r + 0.35, 2.9), (4.55, 3.75), (4.55, 9.0), (4.2, 9.3), (0, 9.3)], mat, 96)
    (a0, a1), (b0, b1) = [sorted((-u, -v)) for u, v in t['entalhes']]
    b0, b1 = b0 % 360, b1 + (360 if b0 < 0 else 0)
    a0, a1 = a0 % 360, a1 % 360
    for u, v in ((a1, b0 % 360 + (360 if b0 % 360 < a1 else 0)), (b1 % 360, a0 + (360 if a0 < b1 % 360 else 0))):
        p.placa(arco(rf, u, v) + arco(4.1, v + 5, u - 5), 3.55, 9.4, mat, (), 0.4, 3)
        p.placa(arco(rf - 0.55, u + 2, v - 2) + arco(4.0, v, u), 3.1, 4.2, mat, (), 0.3, 2)
    for g in t['linguas']:  # latches beside the tip
        p.placa(girar(retangulo(3.2, 5.0, -1.75, 1.75), -g), 2.65, 3.9, mat, (), 0.18)
    p.torno([(0, 9.2), (1.5, 9.2), (1.5, 9.5), (1.3, 9.6), (0, 9.6)], mat, 32)
    return p.juntar(t['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f, rf, rc, ra = b['furo'], b['face'], b['cone'], b['aba']
    p = Peca('base')
    # Face, chamfer and wall of the dome; the hole has a short collar.
    p.torno([(f, z0 + 3.4), (f, z0 + 0.25), (f + 0.25, z0), (rf - 0.15, z0), (rf + 0.05, z0 + 0.06), (rf + 0.2, z0 + 0.2), (rc - 0.15, z0 + 1.45), (rc, z0 + 1.75), (rc, z0 + 6.4), (rc - 1.1, z0 + 6.4),
             (rc - 1.2, z0 + 2.4), (rf - 0.6, z0 + 1.4), (f + 1.2, z0 + 1.4), (f + 1.2, z0 + 3.4)], mat, 144)
    # Rim: outer wall, sloped foot and an inner step.
    p.torno([(18.2, z0 + 5.35), (18.35, z0 + 5.15), (18.75, z0 + 5.15), (18.85, z0 + 4.95), (19.75, z0 + 4.95), (ra, z0 + 5.3), (ra, z1 - 0.3), (ra - 0.3, z1), (ra - 1.0, z1), (ra - 1.3, z1 - 0.35), (18.35, z1 - 1.6)], mat, 144)
    # Floor between dome and rim, open in four long windows.
    nomes, lados = [-g for g in b['nomes']], [-g for g in b['lados']]
    janela = lambda c, u, v: arco(18.0, c + u, c + v) + arco(15.35, c + v - 1.5, c + u + 1.5)
    furos = [janela(g, 22, 62) for g in nomes] + [janela(g, -62, -22) for g in nomes]
    p.placa(circulo(18.6, 128), z0 + 6.1, z0 + 7.4, mat, [circulo(rc - 0.6, 96), *furos], 0.12, 1)
    # Low wall along the inner side of the windows.
    for g in nomes:
        for s in (-1, 1):
            u, v = sorted((g + s * 21, g + s * 63))
            p.placa(arco(15.3, u, v) + arco(rc - 0.4, v, u), z0 + 3.6, z0 + 6.4, mat, (), 0.25)
    n0, n1, w = b['nome_placa']
    for g in nomes:
        rot = lambda q: girar(q, g)
        abre = lambda r: math.degrees(math.asin(w / r))
        placa = arco(n1, -abre(n1), abre(n1)) + arco(n0 - 0.6, abre(n0), -abre(n0))
        p.placa(rot(placa), z0 + 2.0, z0 + 6.4, mat, (), 0.3, 3)
        q = lambda r, e: arco(r, -math.degrees(math.asin(e / r)), math.degrees(math.asin(e / r)))
        p.adesivo(rot(q(n1 - 0.32, w - 0.38) + q(n0 + 0.12, w - 0.38)[::-1]), z0 + 1.97, M['adesivo_base'], uv_de(17.5, 1, -1), True)
        for s in (-1, 1):  # posts from the dome to the rim
            y0, y1 = sorted((s * 5.25, s * 6.45))
            p.placa([(13.2, z0 + 2.7), (17.4, z0 + 3.4), (18.7, z0 + 4.8), (18.7, z0 + 6.6), (13.2, z0 + 6.6)], -0.6, 0.6, mat, (), 0.18, 2, matriz=perfil(g, (y0 + y1) / 2))
            u, v = sorted((g + s * 21, g + s * 33))
            p.placa(arco(14.9, u, v) + arco(rc - 0.5, v, u), z0 + 2.7, z0 + 4.4, mat, (), 0.2)
    for g in lados:
        rot = lambda q: girar(q, g)
        borda = lambda r, e: arco(r, -math.degrees(math.asin(e / r)), math.degrees(math.asin(e / r)))
        # Stepped box: a lip around a lower plate, then the raised centre.
        p.placa(rot([(12.3, -7.4), *borda(18.55, 7.4), (12.3, 7.4)]), z0 + 3.9, z0 + 6.6, mat, (), 0.3, 3)
        p.placa(rot([(12.4, -6.35), *borda(17.0, 6.35), (12.4, 6.35), (12.4, 5.75), *borda(16.4, 5.75)[::-1], (12.4, -5.75)]), z0 + 2.2, z0 + 4.6, mat, (), 0.2)
        p.placa(rot([(12.4, -5.9), *borda(16.6, 5.9), (12.4, 5.9)]), z0 + 2.75, z0 + 4.6, mat, (), 0.15)
        [c] = rot([(b['rebites'], 0)])
        p.torno([(0, z0 - 0.6), (0.45, z0 - 0.55), (0.85, z0 - 0.35), (1.1, z0), (1.1, z0 + 0.2), (0, z0 + 0.2)], mat, 28, c)
        # Clip of the clutch, a hair wider than the rim.
        p.placa(rot(arco(ra + 0.3, -12, 12) + arco(ra - 1.2, 12, -12)), z0 + 5.4, z1 - 0.05, mat, (), 0.3, 3)
    for i in range(8):  # nubs around the rim
        g, sobra = lados[0] + 45 * i, 0.7 if i % 4 else 0.7
        r = ra + (0.3 if i % 4 == 0 else 0)
        p.placa(girar([(r - 0.8, -1.5), (r - 0.05, -1.0), (r + sobra - 0.35, -0.55), (r + sobra - 0.3 * (i % 4 == 0), 0), (r + sobra - 0.35, 0.55), (r - 0.05, 1.0), (r - 0.8, 1.5)], g), z0 + 6.6, z1 - 0.7, mat, (), 0.25)
    r0, r1 = b['adesivo_anel']
    m, c = (r0 + r1) / 2, (r1 - r0) / 2
    for a0, a1 in b['arcos']:  # measured from below: mirrored to the view from above
        ponta = lambda g, v: [(m * math.cos(math.radians(g)) + c * math.cos(math.radians(g + t)), m * math.sin(math.radians(g)) + c * math.sin(math.radians(g + t))) for t in v]
        folga = math.degrees(c / m)
        u, v = -a1 + folga, -a0 - folga
        p.adesivo(arco(r1, u, v, 2) + ponta(v, range(18, 180, 18)) + arco(r0, v, u, 2) + ponta(u, range(198, 360, 18)), z0 - 0.02, M['adesivo_base'], uv_de(17.5, 1, -1), True)
    # Inside: floor of the gear and the rails of its wings, as in the other bases of the system.
    p.placa(circulo(rc - 0.6, 96), z0 + 3.2, z0 + 4.4, mat, [circulo(f + 0.1, 72)], 0.15, 1)
    for g in nomes:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.8, 14.8, *sorted((s * 3.1, s * 4.0))), g), z0 + 4.2, z1 - 0.9, mat, (), 0.2)
            p.placa(girar(retangulo(10.0, 13.6, *sorted((s * 5.4, s * 6.4))), g), z0 + 4.2, z1 - 1.4, mat, (), 0.2)
    for g in lados:
        p.placa(girar(retangulo(10.4, 15.6, -0.6, 0.6), g), z0 + 4.2, z1 - 1.2, mat, (), 0.2)
        p.placa(girar(retangulo(15.0, 18.6, -4.4, 4.4), g), z0 + 6.8, z1 - 0.4, mat, (), 0.25)
    return p.juntar(b['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'subanel': fazer_subanel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base, 'ponta': fazer_ponta}
