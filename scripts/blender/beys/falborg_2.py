"""Falborg 2, seen only in the anime: attack ring, chip, engine gear and base, from falborg-2.json."""
import math

from comum import dobro, fazer_disco, plano, uv_de
from pecas import Peca, arco, circulo, girar, retangulo, suave

QUARTOS = (0, -90, -180, -270)
polar = lambda r, g: (math.cos(math.radians(g)) * r, math.sin(math.radians(g)) * r)


def fazer_anel(F, M):
    a, mat, garra = F['anel'], M['corpo'], M['garra']
    k, eixo, (z0, zb, zm, zt), zh, zp, (g0, g1) = a['mm_px'], a['eixo'], a['z'], a['z_miolo'], a['z_ponte'], a['z_garra']
    px = lambda q, e=1: [(x * e, y * e) for x, y in plano(q, a['centro'], k)]
    quatro = lambda q: [t for g in QUARTOS for t in girar(q, g)]
    p = Peca('anel')
    (j0, j1, meia), ra, w, fim = a['janela'], a['assento'], a['canal'], F['chip']['braco'] + 0.1
    g_canal = math.degrees(math.asin(w / ra))
    # Hole of the chip: round seat, channel of the arms and the two crescent windows of the manga frame.
    vao = [polar(fim, 0)[:1] + (w,)] + arco(ra, g_canal, 90 - meia) + arco(j1, 90 - meia, 90 + meia) + arco(ra, 90 + meia, 180 - g_canal) + [(-fim, w)]
    vao = girar(dobro(vao), eixo)
    p.placa(suave(quatro(px(a['piso'], 0.995)), 2, 24), zb, zm, mat, [vao], 0.15)
    p.placa(circulo(17.0, 112), z0, zb + 0.2, mat, [circulo(15.4, 112)], 0.2)  # rib resting on the disk
    adesivos = a['adesivos']
    for g in QUARTOS:
        # Blade: raised frame around the sticker, walled and hollow underneath.
        lamina = girar(suave(px(a['lamina']), 2, 24), g)
        p.placa(lamina, zm - 0.4, zt, mat, (), 0.3, 2)
        fora = girar(px(a['lamina'][:7], 0.997), g)
        parede = suave(fora + [(x * 0.94, y * 0.94) for x, y in fora[:0:-1]], 2, 24)
        p.placa(parede, z0 + a['folga'], zb + 0.3, mat, (), 0.2)
        for n, q in adesivos.items():
            p.adesivo(girar(suave(px(q), 2, 24), g), zm + (0.03 if n != 'lanca' else 0.05), M['adesivo_anel'], uv_de(750, k))
        # Claw: a taller red block, open underneath, with ribs down the striking face.
        q = girar(suave(px(a['garra']), 2, 24), g)
        p.placa(q, g0, zm + 0.2, garra, [girar(px(a['garra_oca']), g)], 0.2)
        p.placa(q, zm - 0.1, g1, garra, (), 0.55, 3)
        fora = [(math.degrees(math.atan2(y, x)), math.hypot(x, y)) for x, y in px(a['garra'][:6])][::-1]
        for r in a['ribs']:
            borda = next(r0 + (r1 - r0) * (r - g2) / (g3 - g2) for (g2, r0), (g3, r1) in zip(fora, fora[1:]) if g2 <= r <= g3)
            p.placa(girar(retangulo(borda - 0.4, borda + 0.12, -0.33, 0.33), r + g), g0 + 0.6, g1 - 0.75, garra, (), 0.12, 1)
    # Hub: lugs around the screws, straight cheeks beside the bridges and the windows.
    volta = girar(dobro([polar(*q) for q in a['miolo'] + a['miolo_janela']]), eixo)
    p.placa(volta, zm - 0.2, zh, mat, [vao], 0.3, 2)
    for lado in (0, 180):
        t = lambda q: girar(q, eixo + lado)
        p.placa(t(a['ponte']), zh - 0.3, zp, mat, (), 0.4, 3)
        p.placa(t(arco(j1 + 1.0, 90 - meia + 3, 90 + meia - 3) + arco(j1 + 0.02, 90 + meia - 3, 90 - meia + 3)), zh - 0.2, zh + 0.45, mat, (), 0.2)
        # Lighter wall that hugs the chip inside each window.
        p.placa(t(arco(j0, 90 - meia - 1, 90 + meia + 1) + arco(ra, 90 + meia + 1, 90 - meia - 1)), zb + 0.1, zh - 0.35, M['motor'], (), 0.3)
        p.placa(t(arco(j0 + 0.02, 90 - 16, 90 + 16) + arco(ra, 90 + 16, 90 - 16)), zh - 0.6, zh - 0.05, mat, (), 0.15)
        r, gr, rr = a['rebite']
        for s in (-1, 1):
            [c] = t([polar(r, s * gr)])
            p.placa(circulo(rr + 0.75, 32, c), zh - 0.2, zh + 0.35, mat, (), 0.2)
            p.torno([(0, zh + 0.8), (rr * 0.6, zh + 0.74), (rr, zh + 0.5), (rr, zh), (0, zh)], M['branco'], 20, c)
    rp, rc = a['parafuso']
    for g in QUARTOS:  # red screws with a white slot and rim
        [c] = girar([(rp, 0)], g)
        aqui = lambda q: [(c[0] + x, c[1] + y) for x, y in girar(q, g + 32)]
        p.placa(circulo(rc + 0.3, 40, c), zh - 0.2, zh + 0.3, M['branco'], [circulo(rc - 0.05, 40, c)], 0.12)
        p.placa(circulo(rc - 0.05, 40, c), zh - 0.2, zh + 0.12, M['branco'], (), 0.05, 1)
        for s in (-1, 1):
            corte = math.degrees(math.asin(0.3 / rc))
            p.placa(aqui(arco(rc - 0.12, 90 * s - 90 + corte, 90 * s + 90 - corte, 9)), zh, zh + 0.5, garra, (), 0.2)
    return p.juntar(-eixo)


def fazer_chip(F, M):
    """Round chip whose arms slide under the bridges of the ring."""
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 1.0), (r - 0.55, z1 - 0.25), (r - 0.8, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.25), (0, z1 - 0.25)], mat, 128)
    giro = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 124)((q[0] * math.cos(giro) + q[1] * math.sin(giro), q[1] * math.cos(giro) - q[0] * math.sin(giro)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.21, M['adesivo_chip'], uv)
    for lado in (0, 180):
        p.placa(girar(retangulo(4, rb, -w, w), lado), z0 + 0.6, z1 - 1.7, mat, (), 0.2)
        p.placa(girar(retangulo(rb - 0.9, rb, -w * 0.6, w * 0.6), lado), z0 - 0.3, z1 - 2, mat, (), 0.2)
        for s in (-1, 1):  # step beside the arm, where it meets the bridge
            p.placa(girar(retangulo(8.2, rb - 0.5, s * w - 0.45, s * w + 0.45), lado), z0 + 0.8, z1 - 1.3, mat, (), 0.2)
    return p.juntar(0)


def fazer_motor(F, M):
    """Engine gear of the Dranzer G, shortened, with the one-colour tip of the anime."""
    m, mat, corpo = F['motor'], M['motor'], M['corpo']
    p = Peca('motor')
    (c0, c1), (n0, n1), (t0, t1), (s0, s1) = (m[f'z_{n}'] for n in ('colar', 'pescoco', 'tambor', 'tampa'))
    rc, rn, rt, rs, rg = (m[f'raio_{n}'] for n in ('colar', 'pescoco', 'tambor', 'tampa', 'garra'))
    p.torno([tuple(q) for q in m['ponta']], corpo, 64)
    dente = lambda r, r2: dobro(arco(r, 12, 160) + arco(r2, 164, 188))
    p.placa(dente(rc, rc - 1.3), c0 + 0.35, c1, corpo, (), 0.35)
    p.placa(dente(rc - 0.5, rc - 1.5), c0, c0 + 1.0, corpo, [circulo(3.5, 48)], 0.15)
    p.torno([(0, n0), (rn - 0.2, n0), (rn, n0 + 0.2), (rn, n1), (0, n1)], mat, 72)
    p.torno([(0, t0), (rt - 0.8, t0), (rt - 0.3, t0 + 0.35), (rt - 0.3, t0 + 3), (rt, t0 + 3.1), (rt, t0 + 4.4), (rt - 0.25, t0 + 4.5), (rt - 0.25, t1), (rt - 0.7, t1 + 0.35), (0, t1 + 0.35)], mat, 96)
    garra = lambda r, r2, meia, em: [q for g in em for q in arco(r2, g - 360 / len(em) + meia + 4, g - meia - 4) + arco(r, g - meia, g + meia)]
    p.placa(garra(rg, rt - 0.1, 13, (45, 135, 225, 315)), t1 + 0.6, t1 + 1.4, mat, (), 0.25)
    p.placa(garra(rs + 0.15, rs - 0.75, 32, (0, 120, 240)), t1, s1 - 0.12, mat, (), 0.2)
    p.torno([(0, s1 - 0.3), (rs - 0.9, s1 - 0.3), (rs - 0.9, s1 - 0.12), (rs - 1.0, s1), (0, s1)], mat, 96)
    for lado in (0, 180):  # wings that lock in the channel of the base
        p.placa(girar(retangulo(rt - 1.2, m['asa'], -2.6, 2.6), lado), t0 + 1.0, t0 + 2.3, mat, (), 0.25)
        p.placa(girar(retangulo(rt - 1.2, m['asa'] - 0.3, -0.65, 0.65), lado), t0 + 2, t0 + 5, mat, (), 0.2)
        p.placa(girar(retangulo(m['asa'] - 1.1, m['asa'] + 0.05, -2.65, 2.65), lado), t0 + 0.95, t0 + 3.4, mat, (), 0.25)
        for s in (-1, 1):
            p.torno([(0, t0 + 0.75), (0.5, t0 + 0.75), (0.75, t0 + 0.95), (0.75, t0 + 1.2), (0, t0 + 1.2)], M['aco'], 24, girar([(m['asa'] - 1.5, s * 1.6)], lado)[0])
    return p.juntar(m['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    p = Peca('base')
    p.torno([tuple(q) for q in b['perfil']], mat, 144)
    n, rb, m = b['blocos'], b['raio_bloco'], b['meio_bloco']
    for i in range(n):  # drum of flat blocks: the light and dark bands of the side view
        g = 360 / n * i
        p.placa(arco(rb, g - m, g + m, 9) + arco(18.9, g + m, g - m, 9), 11.55, 16.3, mat, (), 0.45, 2)
    for g in b['travas']:
        p.placa(arco(18.95, g - 9, g + 9) + arco(17.4, g + 9, g - 9), 9.05, 10.75, mat, (), 0.3, 2)
        p.placa(eixo_reto(17.0, g, 2.2), 7.95, 9.2, mat, (), 0.25, 2)
    # Inside: floor, rails of the engine wings and stops, as in the Final Clutch Base.
    p.placa(circulo(17.3, 96), 10.0, 10.9, mat, [circulo(9.9, 72)], 0.15)
    for g in b['molas']:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.8, 17.3, s * 3.6 - 0.5, s * 3.6 + 0.5), g), 10.6, 15.0, mat, (), 0.2)
            p.placa(girar(retangulo(10.2, 11.6, s * 6.6 - 0.8, s * 6.6 + 0.8), g), 10.6, 15.5, mat, (), 0.2)
        p.placa(girar(retangulo(14.2, 17.8, -0.6, 0.6), g + 90), 10.7, 15.3, mat, (), 0.2)
    return p.juntar(b['giro'])


def eixo_reto(r, g, w):
    return girar(retangulo(r - 2, r, -w, w), g)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
