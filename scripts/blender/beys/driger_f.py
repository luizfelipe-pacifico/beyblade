"""Driger F, A-24: Cross Fang ring, Eight Balance disk, Right SG (Full Auto Clutch Version) and Full Auto Clutch
Base, from driger-f.json. The x axis runs along the chip arms and the base latches; the clutch slides along y."""
import math

from comum import dobro, uv_de
from draciel_f import fazer_disco, horario
from dragoon_f import recuar
from dragoon_v import cortar
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo


def fazer_anel(F, M):
    """One quarter, with its fang up, repeated four times; the chip arms cross two of them."""
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, eixo, (ri, ra) = a['z'], a['eixo'], a['vao']
    p = Peca('anel')
    fora = horario([q for k in range(4) for q in girar(a['contorno'], -90 * k)])
    # The window goes up between the plate and the ramp of the quarters the arms leave free.
    janela = girar(arco(ri, 40, 98) + [(-2.95, 14.75), (-5.85, 14.15), (-6.05, 13.0)] + arco(ri, 118.5, 135), 90)
    vao = horario(dobro(janela + arco(ra, eixo + 140, eixo + 220)))
    p.placa(fora, t, t + 1.2, mat, [vao], 0.2, 2)
    cx, cy, meio = a['folha']
    for k in range(4):
        g = lambda q: horario(girar(q, 90 * k))
        c, s = math.cos(math.radians(90 * k)), math.sin(math.radians(90 * k))
        uv = lambda co, c=c, s=s: (((co[0] * c + co[1] * s - cx) / meio + 1) / 2, ((co[1] * c - co[0] * s - cy) / meio + 1) / 2)
        # Fang: low blade, plateau of the red sticker and the raised rim outside it.
        p.placa(g(recuar(a['vermelho'], -0.12)), t + 0.9, t + 1.6, mat, (), 0.08, 1)
        p.adesivo(g(a['vermelho']), t + 1.63, st, uv)
        p.placa(g(a['borda']), t + 0.9, t + 2.05, mat, (), 0.16, 2)
        # Plate of the mark and plate of the yellow sticker, each sticker in its bed.
        for n, ad, z, b in (('placa', 'branco', 3.15, 0.22), ('placa_amarela', 'amarelo', 2.6, 0.15)):
            q = recuar(a[n], 0.03)
            p.placa(g(q), t + 0.9, t + z - 0.12, mat, (), 0.04, 1)
            p.placa(g(recuar(q, 0.02)), t + z - 0.3, t + z, mat, [g(a[ad])], b * 0.6, 2)
            p.adesivo(g(a[ad]), t + z - 0.09, st, uv)
        p.placa(g(recuar(a['crista'], 0.05)), t + 2.0, t + 2.95, mat, (), 0.2, 2)
        # Ramp with its two dips over the lower ledge, and the hollow boss after it.
        ledge = arco(ri + 0.02, 57, 97.5) + [(-2.7, 14.5), (-1.7, 15.2), (0, 15.4), (4, 14.7), (7.0, 13.6)]
        p.placa(g(ledge), t + 1.0, t + 1.75, mat, (), 0.15, 2)
        p.placa(g(a['rampa']), t + 1.0, t + 2.45, mat, (), 0.22, 2)
        for q in ([(0.15, 15.2), (1.65, 14.95), (1.9, 16.2), (0.4, 16.35)], [(2.75, 14.75), (4.35, 14.4), (4.75, 15.85), (2.95, 16.05)]):
            p.placa(g(q), t + 1.0, t + 1.95, mat, (), 0.08, 1)
        p.placa(g(a['ressalto']), t + 1.0, t + 2.5, mat, (), 0.25, 3)
        p.placa(g(a['tigela']), t + 1.0, t + 2.05, mat, [g(a['tigela_vao'])], 0.22, 2)
        p.placa(g([(-15.6, 11.0), (-12.3, 11.2), (-12.3, 9.6), (-15.4, 9.6)]), t + 0.1, t + 1.95, mat, (), 0.05, 1)  # closes the joint of two quarters
        if k % 2:  # peg in the gap of the window
            x0, x1, y0, y1 = a['pino']
            p.placa(g(retangulo(x0, x1, y0, y1)), t + 0.05, t + 1.75, mat, (), 0.2, 2)
    b0, b1, w, zb = a['barra']
    ab = lambda r: math.degrees(math.asin(w / r))
    x0, x1, y0, y1 = a['trava']
    for g in (eixo, eixo + 180):
        p.placa(horario(girar(arco(b1, -ab(b1), ab(b1), 2) + arco(b0, ab(b0), -ab(b0), 2), g)), t + 1.0, zb, mat, (), 0.3, 3)
        for s in (1, -1):
            p.placa(horario(girar([(y0, s * x0), (y1, s * x0), (y1, s * x1), (y0 + 0.3, s * (x1 + 0.2))], g)), t + 1.0, t + 4.1, mat, (), 0.25, 3)
    return p.juntar(-eixo)


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.25), (r, z1 - 0.4), (r - 0.12, z1 - 0.12), (r - 0.4, z1), (rs + 0.18, z1), (rs, z1 - 0.12), (rs, z1 - 0.22), (0, z1 - 0.22)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.18, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)(girar([co[:2]], -c['giro_arte'])[0]))
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        p.placa(girar([(6, -w), *arco(rb, -a, a), (6, w)], lado), zb - 1.6, zb, mat, (), 0.25, 3)
        p.placa(girar(retangulo(r - 0.6, r + 0.5, -w - 0.4, w + 0.4), lado), zb - 1.6, zb - 0.15, mat, (), 0.2, 2)
        p.placa(girar(retangulo(rb - 2.0, rb - 0.9, -2.6, 2.6), lado), z0 - 2.4, zb - 1.0, mat, (), 0.15, 1)
    return p.juntar()


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2), rt, rs, (rp, rq, zp), (r0, r1, zl) = n['z'], n['raio_tambor'], n['raio_tampa'], n['ponta'], n['luva']
    p = Peca('nucleo')
    # Free shaft: metal tip with a soft shoulder, sleeve in two steps and the four lugs of the clutch.
    eixo = [p.torno([(0, 0), (rp - 0.35, 0), (rp - 0.1, 0.1), (rp, 0.35), (rp + 0.02, 3.3), (rq, 4.0), (rq, zp + 0.2), (0, zp + 0.2)], M['aco'], 64)]
    eixo.append(p.torno([(0, zp), (r0 - 0.15, zp), (r0, zp + 0.15), (r0, zl), (r1 - 0.15, zl), (r1, zl + 0.15), (r1, z0 + 0.3), (0, z0 + 0.3)], mat, 80))
    for g in (0, 180):
        for x in (-3.9, 0.9):
            eixo.append(p.placa(girar(retangulo(x, x + 3.0, 3.0, 5.9), g), z0 - 1.65, z0 - 0.15, mat, (), 0.35, 3))
    p.movel('eixo', *eixo)  # free on its bearing when the clutch opens
    # Drum, open neck and lid tied by three lugs.
    tambor = p.torno([(0, z0), (rt - 0.2, z0), (rt, z0 + 0.2), (rt, z1 - 0.2), (rt - 0.2, z1), (0, z1)], mat, 112)
    p.torno([(0, z1 - 0.1), (rs - 1.1, z1 - 0.1), (rs - 1.1, z2 - 0.9), (0, z2 - 0.9)], mat, 80)
    p.torno([(0, z2 - 1.0), (rs - 0.15, z2 - 1.0), (rs, z2 - 0.85), (rs, z2 - 0.15), (rs - 0.15, z2), (0, z2)], mat, 112)
    p.adesivo(circulo(n['adesivo'], 96), z2 + 0.02, M['adesivo_nucleo'], lambda co: uv_de(128, n['adesivo'] / 124)(girar([co[:2]], 172)[0]))
    letra = lambda q: horario([(v * 1.95, -u * 1.95) for u, v in q])
    r_fora = letra([(-1.0, -1.25), (-0.4, -1.25), (-0.4, -0.25), (0.05, -0.25), (0.45, -1.25), (1.1, -1.25), (0.65, -0.05), (0.95, 0.3), (0.95, 0.9), (0.6, 1.2), (-1.0, 1.2)])
    corte = Peca('corte')
    for s in (0, 180):  # the R of right spin, sunk in the drum
        corte.placa(r_fora, -0.75, 1.5, mat, [letra([(-0.4, 0.25), (0.35, 0.25), (0.35, 0.72), (-0.4, 0.72)])], 0.01, 1, matriz=eixos(300 + s, rt, z0 + 3.6, 90))
    cortar(tambor, corte)
    for s in (0, 180):
        rot = lambda q: horario(girar(q, s))
        p.placa(rot(arco(rs + 0.25, 126, 232) + arco(rs - 1.3, 232, 126)), z1 - 0.2, z2 - 0.05, mat, (), 0.15, 2)
        p.placa(rot(arco(rt + 0.45, 214, 272) + arco(rt - 0.4, 274, 212)), z1 - 1.4, z1 - 0.05, mat, (), 0.25, 2)
        # Panel beside the letter and the two tabs that lock in the base.
        p.placa(rot(arco(rt + 0.2, 212, 268) + arco(rt - 0.4, 268, 212)), z0 + 0.1, z1 - 1.0, mat, (), 0.12, 1)
    # The two halves of the shell meet on the x axis: low tabs in front, tall wings behind, as in the photos.
    for q, a, b in (([(-12.6, -3.2), (-8.0, -3.2), (-8.0, -0.2), (-12.6, -0.2)], 0.05, 2.65), ([(-10.4, -4.4), (-7.6, -4.4), (-7.6, -3.0), (-10.4, -3.0)], 0.05, 2.75), ([(7.6, -3.8), (11.5, -3.8), (11.5, -0.5), (7.6, -0.5)], 0.05, 2.5),
                    ([(-12.4, -0.1), (-8.0, -0.1), (-8.0, 3.1), (-12.4, 3.1)], 1.2, 5.3), ([(8.0, -0.3), (12.6, -0.3), (12.6, 3.1), (8.0, 3.1)], 1.2, 5.3)):
        p.placa(q, z0 + a, z0 + b, mat, (), 0.25, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat, aco = F['base'], M['corpo'], M['aco']
    z0, z1 = b['z']
    cx, cy = b['canal']
    fx0, fx1, fy0, fy1 = b['fenda']
    p = Peca('base')
    baixo = lambda q, g: horario(girar([(x, -y) for x, y in q], g))  # drawn as seen from below
    corpo = p.torno([tuple(q) for q in b['fora'] + b['dentro']], mat, 144)
    caixas = [p.placa(baixo(b['caixa'], g), b['z_caixa'], 11.35, mat, (), 0.3, 3) for g in (0, 180)]
    for alvo in (corpo, *caixas):
        corte = Peca('corte')
        corte.placa(retangulo(-cx, cx, -cy, cy), 6.9, 14, mat, (), 0.01, 1)  # channel of the weights
        for g in (0, 180):
            corte.placa(baixo(retangulo(fx0, fx1, fy0, fy1), g), 4.35, 14, mat, (), 0.01, 1)
            if alvo is corpo:
                # The shoulder opens over the metal weight; the rim opens for the latch.
                corte.placa(baixo(retangulo(-2.9, 4.7, 6.72, 9.35), g), 4.4, 7.5, mat, (), 0.01, 1)
                corte.placa(girar(retangulo(10.75, 20, -4.0, 4.0), g), 5, 14, mat, (), 0.01, 1)
        cortar(alvo, corte)
    r0, r1, x0, y0 = b['adesivo']
    za = b['z_adesivo']
    quina = lambda r: (math.degrees(math.asin(y0 / r)), math.degrees(math.acos(x0 / r)))
    painel = arco(r1, *quina(r1)) + arco(r0, *quina(r0)[::-1])
    for sx in (1, -1):
        for sy in (1, -1):
            p.adesivo(horario([(sx * x, sy * y) for x, y in painel]), za - 0.04, M['adesivo_base'], uv_de(16, 1, -1), True)
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        # Metal weight: block seen through the shoulder, plate that holds the shaft, frame and spring inside.
        p.movel('peso' + ('B' if g else 'A'), p.placa(baixo([(-2.7, 6.0), (4.3, 6.0), *arco(8.95, 61.3, 107.5)], g), 4.9, 6.6, aco, (), 0.35, 3),
                p.placa(baixo(retangulo(fx0 + 0.45, fx1 - 0.3, 6.6, 12.2), g), 6.9, 8.4, aco, (), 0.15, 1))
        for s in (-3.75, 3.35):  # ends of the frame in the notches of the housing
            p.placa(baixo(retangulo(s - 0.45, s + 0.55, 11.9, 14.2), g), 7.4, 9.6, aco, (), 0.25, 2)
        quadro = [(-3.85, 5.0), (3.85, 5.0), (3.85, 12.25), (2.75, 12.25), (2.75, 6.4), (-2.75, 6.4), (-2.75, 12.25), (-3.85, 12.25)]
        p.placa(baixo(quadro, g), 8.6, 11.2, aco, (), 0.15, 2)
        p.placa(baixo(retangulo(-3.9, 3.9, 6.3, 12.25), g), 7.05, 7.4, mat, (), 0.05, 1)
        p.mola((*baixo([(0, 6.4)] * 3, g)[0], 9.7), (*baixo([(0, 12.2)] * 3, g)[0], 9.7), 1.3, 6, 0.16, aco)
        # Ribs beside the gap of the latch.
        for s in (1, -1):
            p.placa(rot(retangulo(10.2, 15.4, *sorted((s * 4.05, s * 4.85)))), 9.75, 11.3, mat, (), 0.12, 1)
            # Inside: rails of the wings, spring arms of the latch.
            p.placa(rot(retangulo(6.4, 12.4, *sorted((s * 4.4, s * 5.9)))), 11.3, 12.5, mat, (), 0.15, 2)
            p.placa(rot(retangulo(5.9, 12.6, *sorted((s * 0.95, s * 3.2)))), 11.2, 12.4, mat, (), 0.35, 3)
        p.torno([(0, 11), (1.3, 11), (1.3, 12.3), (1.1, 12.5), (0, 12.5)], mat, 32, rot([(8.8, 0)] * 3)[0])
        meia = [(12.3 + math.cos(math.radians(t)) * 1.5, math.sin(math.radians(t)) * 1.5) for t in range(80, -81, -16)]
        p.placa(rot([(12.3, -5.2), (15.5, -5.2), (15.5, 5.2), (12.3, 5.2), (12.3, 1.55), *meia, (12.3, -1.55)]), 11.3, 13.3, mat, (), 0.25, 3)
        # Latch: tongue with its slot and the button in two steps, pushed in as when the bey is assembled.
        d = b['recuo_trava']
        dentro = lambda q: [(x - d, y) for x, y in q]
        fenda = [(10.0, -1.45), (11.7, -1.45), (12.4, -0.85), (15.3, -0.85), (16.0, -0.55), (16.25, 0), (16.0, 0.55), (15.3, 0.85), (12.4, 0.85), (11.7, 1.45), (10.0, 1.45)]
        lingua = [(9.9, -3.05), (17.6, -3.05), (17.6, 3.05), (9.9, 3.05), (9.9, 1.46), *fenda[::-1][1:-1], (9.9, -1.46)]
        p.placa(rot(dentro(lingua)), 10.3, 11.37, mat, (), 0.18, 2)
        p.placa(dentro([(16.9, 11.2), (16.9, 9.2), (17.2, 8.9), (18.4, 8.85), (18.9, 9.1), (19.2, 9.9), (19.35, 11.2)]), -3.2, 3.2, mat, (), 0.22, 3, matriz=perfil(g))
        p.placa(dentro([(17.2, 11.7), (17.2, 10.7), (19.35, 10.7), (19.6, 11.5), (19.6, 13.55), (18.4, 13.55), (18.4, 11.7)]), -3.7, 3.7, mat, (), 0.2, 2, matriz=perfil(g))
        p.placa(rot(retangulo(15.3 - d, 18.6 - d, -3.65, 3.65)), 11.4, 12.6, mat, [rot(circulo(0.8, 28, (17.5 - d, 0)))], 0.12, 1)
    for sx in (1, -1):
        for sy in (1, -1):
            p.placa(circulo(1.95, 40, (sx * 8.2, sy * 8.1)), 11.35, 11.5, mat, (), 0.06, 1)
    # The B of the mold.
    b2 = lambda q: horario([(7.7 + x, -10.6 + y) for x, y in q])
    p.placa(b2([(-0.7, -1.3), (0.35, -1.3), (0.75, -0.9), (0.75, -0.3), (0.45, 0), (0.7, 0.35), (0.7, 0.95), (0.35, 1.3), (-0.7, 1.3)]), 11.35, 11.52, mat, [b2([(-0.42, -1.0), (0.3, -1.0), (0.45, -0.8), (0.45, -0.4), (0.25, -0.18), (-0.42, -0.18)]), b2([(-0.42, 0.14), (0.25, 0.14), (0.42, 0.4), (0.42, 0.85), (0.25, 1.02), (-0.42, 1.02)])], 0.05, 1)
    # Plate of the clutch around the shaft, seen from above when the bey is taken apart.
    p.placa(retangulo(-4.0, 4.0, -6.35, 6.35), 6.95, 7.5, aco, [circulo(4.47, 64)], 0.08, 1)
    p.placa(circulo(4.47, 64), 4.0, 5.0, aco, [circulo(2.9, 48)], 0.1, 1)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
