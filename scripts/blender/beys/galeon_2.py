"""Galeon 2: Howling Leo ring and chip (same parts as in the Galeon 2 EG), Ten Wide disk (Dragoon V), Neo Right SG
with the metal weight core and SG Semi-Flat Base, from galeon-2.json."""
import math

from comum import uv_de
from dragoon_v import cortar, fazer_disco, feijao
from galeon_2_eg import fazer_anel, fazer_chip
from pecas import Peca, arco, circulo, girar, perfil, retangulo


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2, z3, z4, z5), rt, rn, (ax, ay), (lx, ly) = n['z'], n['raio_tambor'], n['raio_pescoco'], n['asa'], n['lingua']
    rg, rs, rf, ri = n['garra'], n['tampa'], n['furo'], n['miolo']
    p = Peca('nucleo')
    # Shell: drum, neck where the disk goes and the cap with the locks of the chip.
    p.torno([(rf, z0), (rt - 0.3, z0), (rt, z0 + 0.3), (rt, z3 - 0.2), (rt - 0.2, z3), (rn, z3), (rn, z4 + 0.1), (rf, z4 + 0.1)], mat, 96)
    p.placa(circulo(rs, 112), z4, z5, mat, [circulo(rf, 96)], 0.25, 3)
    dente = lambda r, a0, a1, z, y: p.placa(arco(r, a0, a1) + arco(rf + 0.6, a1, a0), z, y, mat, (), 0.18, 2)
    a_esp, r_esp = n['espinho']
    for s in (0, 180):
        rot = lambda q: girar(q, s)
        dente(rs + 0.75, 66 + s, 112 + s, z4 + 0.05, z5 - 0.04)
        dente(rs + 0.35, 112 + s, 165 + s, z4 + 0.02, z5 - 0.07)
        dente(rt + 0.9, 58 + s, 122 + s, z3 - 0.8, z3 + 0.02)
        # Wing: square box, round tongue in the middle of it.
        p.placa(rot([(rt - 1, -ay), (ax - 0.5, -ay), (ax, -ay + 0.5), (ax, ay - 0.5), (ax - 0.5, ay), (rt - 1, ay)]), z0, z1, mat, (), 0.25)
        p.placa(rot([(rt - 2, -ly), (lx - 1.0, -ly), (lx - 0.25, -ly + 0.55), (lx, 0), (lx - 0.25, ly - 0.55), (lx - 1.0, ly), (rt - 2, ly)]), z0 + 0.2, z2, mat, (), 0.4, 3)
        p.placa(rot(girar([(rt - 0.5, -0.75), (r_esp - 0.5, -0.45), (r_esp, 0), (r_esp - 0.5, 0.3), (rt - 0.5, 0.5)], a_esp)), z1 + 0.6, z3 - 0.6, mat, (), 0.15, 2)
        p.placa(rot(retangulo(rf + 0.4, rs - 0.3, -0.04, 0.04)), z5 - 0.02, z5 + 0.03, mat, (), 0.01, 1)
        # R of right spin, raised on the drum.
        faixa = lambda u0, u1, v0, v1: p.placa(rot(arco(rt + 0.22, 105 - u1 * 26, 105 - u0 * 26, 2) + arco(rt - 0.2, 105 - u0 * 26, 105 - u1 * 26, 2)), z0 + 0.8 + v0 * 3.3, z0 + 0.8 + v1 * 3.3, mat, (), 0.05, 1)
        for t in ((0, 0.24, 0, 1), (0.2, 0.95, 0.8, 1), (0.76, 1, 0.5, 0.96), (0.2, 0.95, 0.38, 0.56), (0.72, 0.96, 0, 0.42)):
            faixa(*t)
    # Core: weight inside, sticker on top, pinion that fits the base.
    ra, (y0, y1), rp = n['adesivo'], n['z_pinhao'], n['raio_pinhao']
    p.torno([(0, z0 + 0.4), (ri, z0 + 0.4), (ri, z5 - 0.3), (ri - 0.2, z5 - 0.12), (ra + 0.12, z5 - 0.12), (ra + 0.05, z5 - 0.25), (0, z5 - 0.25)], mat, 96)
    p.adesivo(circulo(ra, 96), z5 - 0.21, M['adesivo_nucleo'], uv_de(128, ra / 124))
    p.torno([(1.5, y1 - 0.05), (5.1, y1 - 0.05), (5.3, y1 + 0.15), (5.3, z0 + 0.5), (1.5, z0 + 0.5)], mat, 72)
    dentes = [q for i in range(8) for q in girar([(2.7, -1.03), (3.0, -0.7), (rp - 0.3, -0.62), (rp, -0.3), (rp, 0.3), (rp - 0.3, 0.62), (3.0, 0.7), (2.7, 1.03)], 45 * i)]
    p.placa(dentes, y0, y1, mat, [circulo(2.35, 40)], 0.12, 1)
    return p.juntar(n['giro'])


def fazer_base(F, M):
    """SG Semi-Flat Base: latches on the x axis before the final turn."""
    b, mat = F['base'], M['corpo']
    r = b['raio']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['fora'] + b['dentro']], mat, 160)
    j0, j1, jh = b['janela']
    t, tl, zl = b['trava']
    fr, fraio = b['furo_trava']
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(j0, j1, -jh, jh), g), 5, 13.0, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(j1 - 0.6, r + 2, -t - 0.09, t + 0.09), g), 5, zl + 0.05, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(j1 - 0.6, r + 2, -tl - 0.09, tl + 0.09), g), zl - 0.07, 17, mat, (), 0.01, 1)
    cortar(corpo, corte)
    fm, fx = b['fenda_mola']
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        # Latch: rolled block with a round hole, wider foot, spring of two strips seen through the window.
        bloco = p.placa(b['perfil_trava'], -t, t, mat, (), 0.12, 2, matriz=perfil(g))
        furo = Peca('corte')
        furo.placa(circulo(fraio, 32, rot([(fr, 0)])[0]), 5, 12.0, mat, (), 0.01, 1)
        cortar(bloco, furo)
        p.placa(rot(arco(r + 0.13, -12, 12) + [(15.2, tl), (15.2, -tl)]), zl, 15.05, mat, (), 0.12, 2)
        mola = [(10.6, fm), (10.6, 3.15), (15.2, 3.15), (15.2, -3.15), (10.6, -3.15), (10.6, -fm)] + [(fx - fm + x, y) for x, y in arco(fm, -90, 90, 15)]
        p.placa(rot(mola[::-1]), *b['z_mola'], mat, (), 0.18, 2)
        for s in (-1, 1):  # the strips go on, round, to the socket of the pinion
            p.placa([(6.1, 6.9), (7.0, 6.9), (10.8, 9.3), (10.8, 10.25), (6.1, 10.15)], -1, 1, mat, (), 0.5, 3, matriz=perfil(g, s * 2.0))
        p.torno([(0, 7.95), (0.85, 7.95), (0.85, 9.5), (0.7, 9.65), (0, 9.65)], mat, 24, rot([(8.6, 0)])[0])
        # Pad inside the rim, with the round seat of the tongue of the Spin Gear.
        seio = [(12.3 + x * 0.75, y) for x, y in arco(1.9, 90, -90, 15)][::-1]
        p.placa(rot([(12.3, -5.2), (14.6, -5.2), (14.6, 5.2), (12.3, 5.2), *seio[::-1]]), 11.75, 14.0, mat, (), 0.2, 2)
        p.placa(rot(retangulo(10.9, 14.3, -2.1, 2.1)), 12.2, 12.45, mat, (), 0.05, 1)  # seat of the tongue
        for s in (-1, 1):  # floor beside the spring
            p.placa(rot(retangulo(11.0, 14.8, *sorted((s * 2.0, s * 4.4)))), 11.5, 11.85, mat, (), 0.05, 1)
    # Inside: socket of the pinion with its post, half moons with ribs.
    flor = [q for i in range(8) for q in [(math.cos(math.radians(45 * i)) * 3.7 + math.cos(math.radians(45 * i + a)) * 0.95, math.sin(math.radians(45 * i)) * 3.7 + math.sin(math.radians(45 * i + a)) * 0.95) for a in (-100, -65, -30, 0, 30, 65, 100)]]
    p.placa(circulo(6.1, 72), 6.5, 9.0, mat, [flor], 0.15, 2)
    p.torno([(0, 6.5), (2.05, 6.5), (2.05, 8.5), (1.85, 8.7), (1.5, 8.7), (1.3, 8.4), (0, 8.2)], mat, 48)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(feijao(10.75, 11.85, 31, 149)), 9.5, 11.6, mat, (), 0.3, 3)
        for s in (1, -1):
            # Bent rib in short pieces, each one standing on the slope of the cone.
            eixo = [(2.7, 5.7), (4.6, 5.25), (6.4, 4.8), (7.5, 5.15), (8.6, 5.5), (9.7, 5.85)]
            for (x0, y0), (x1, y1) in zip(eixo, eixo[1:]):
                q = [(s * x0, y0 - 0.45), (s * x1, y1 - 0.45), (s * x1, y1 + 0.45), (s * x0, y0 + 0.45)]
                alto = 6.17 + 0.63 * max(0, math.hypot(x1, y1 + 0.45) - 6.85) + 0.25
                p.placa(rot(q[::s]), alto, 10.3, mat, (), 0.03, 1)
            p.placa([(5.3, 6.9), (7.0, 6.9), (11.2, 9.4), (11.2, 10.3), (5.3, 10.3)], -0.4, 0.4, mat, (), 0.12, 1, matriz=perfil(90 + g, s * 1.45))
        p.placa(rot(retangulo(-1.8, 1.8, 9.3, 11.0)), 9.0, 10.32, mat, (), 0.12, 1)
        p.placa(rot(circulo(0.8, 28, (0, 10.1))), 10.2, 10.4, mat, (), 0.05, 1)
    return p.juntar(b['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
