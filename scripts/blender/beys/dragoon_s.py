"""Dragoon S, nº 34: Reverse Dragon ring, Eight Wide disk, Left SG and Storm Grip Base, from dragoon-s.json.
The x axis runs along the chip arms and the base latches."""
import math

from mathutils import Matrix

from comum import uv_de
from draciel_f import horario
from draciel_s import solido
from dragoon_f import MEIO_ANEL, MEIO_BASE, fazer_disco, fazer_nucleo, recortar, recuar
from dragoon_v import cortar
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

LADOS = (1, -1)
VOLTA = (0, -90, -180, -270)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n = a['z'], {k: a['z'] + v for k, v in a['niveis'].items()}
    ri = a['raio_vao']
    p = Peca('anel')
    quatro = lambda q: [horario(girar(q, g)) for g in VOLTA]
    # Band with the four hooks: the lowest level, open in the middle.
    fora = suave(horario([v for g in VOLTA for v in girar(a['contorno'], g)]), 3, 30)
    faixa = p.placa(fora, n['fundo'], n['teia'], mat, [circulo(ri, 128)], 0.22, 2)
    canal = [arco(16.0, g + 97, g + 138) + arco(13.3, g + 138, g + 97) for g in VOLTA]
    recortar(faixa, mat, *[(q, t - 1, n['fundo'] + 0.65) for q in canal + quatro(a['bolso_mascara'])])
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        aro = [(x, y) for x, y in arco(16.9, 118, 141.5) + arco(ri + 0.01, 141.5, 118)]
        p.placa(rot(aro), n['teia'] - 0.3, n['faixa'], mat, (), 0.16, 2)
        # Hook: high body with the seat of the sticker; its inner end closes on the arc of the opening.
        dentro = arco(ri + 0.01, 85.6, 139)
        corpo = p.placa(suave(rot(a['labio'] + dentro[1:-1] + a['labio_fim']), 3, 30), n['teia'] - 0.4, n['labio'], mat, (), 0.18, 3)
        verm = suave(a['adesivos']['vermelho'], 3, 30)
        recortar(corpo, mat, (girar(recuar(verm, -0.12), g), n['adesivo'] - 0.03, n['labio'] + 1))
        p.adesivo(rot(verm), n['adesivo'], st, uv_de(MEIO_ANEL, 1))
        p.placa(rot(a['bloco']), n['faixa'] - 0.5, n['labio'] - 0.12, mat, (), 0.16, 2)
        p.placa(suave(rot(a['trilho']), 3, 35), n['faixa'] - 0.3, n['trilho'], mat, (), 0.16, 2)
        # Dragon mask: floor, toothed lower jaw, head with the upper teeth and the raised fang.
        p.placa(rot(a['piso_mascara']), n['teia'] - 0.3, t + a['nivel_piso'], mat, (), 0.1, 1)
        p.placa(rot(a['mandibula']), n['teia'] - 0.2, n['mandibula'], mat, (), 0.16, 2)
        p.placa(rot(a['calco_mascara']), n['teia'] - 0.2, n['mandibula'] - 0.2, mat, (), 0.16, 2)
        bico = p.placa(rot(a['bico']), n['teia'] - 0.3, n['mascara'], mat, (), 0.2, 3)
        verde = a['adesivos']['verde']
        recortar(bico, mat, (girar(recuar(verde, -0.1), g), n['mascara'] - 0.3, n['mascara'] + 1))
        p.adesivo(rot(verde), n['mascara'] - 0.27, st, uv_de(MEIO_ANEL, 1))
        p.placa(rot(a['presa']), n['mascara'] - 0.3, n['mascara'] + 0.22, mat, (), 0.16, 2)
    # Over the chip arms: high bar, its foot and the pads that carry the arm.
    a0, a1, r0, r1 = a['barra']
    for g in (90, -90):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(arco(r1, 90 - a1, 90 - a0, 2) + arco(r0, 90 - a0, 90 - a1, 2)), t + 0.9, n['barra'], mat, (), 0.32, 3)
        p.placa(rot(a['pe_barra']), t + 0.3, n['barra'] - 1.0, mat, (), 0.2, 2)
        p.placa(rot(a['calco_alto']), t + 0.25, n['labio'], mat, (), 0.18, 2)
        p.placa(rot(a['calco_baixo']), t + 0.25, n['faixa'] + 0.3, mat, (), 0.18, 2)
        p.placa(rot(a['poste']), t + 0.6, t + 3.6, mat, (), 0.2, 2)
    return p.juntar()


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.4), (r - 0.4, z0 + 0.4), (r - 0.4, z0), (r - 0.1, z0), (r, z0 + 0.2), (r, z1 - 0.15), (r - 0.15, z1), (0, z1)], mat, 128)
    p.placa(circulo(r - 0.35, 96), z0 + 0.12, z0 + 0.5, mat, [circulo(0.95, 28, girar([(5.6, 0)], g)[0]) for g in (90, 28, -28, 152, -152, -90)], 0.08, 1)
    p.adesivo(circulo(rs - 0.03, 96), z1 + 0.03, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)(girar([co[:2]], -c.get('giro_arte', 0))[0]))
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        rot = lambda q: horario(girar(q, lado))
        p.placa(rot([(6, -w), *arco(rb, -a, a), (6, w)]), zb - 1.3, zb, mat, [circulo(0.42, 20, girar([(c.get('furo', 9.4), 0)], lado)[0])], 0.18, 2)
        p.placa(rot(retangulo(r - 0.7, r + 0.6, -w - 0.45, w + 0.45)), zb - 1.22, zb - 0.12, mat, (), 0.2, 2)
    # Clear cover snapped over the chip: disc with a short skirt and the two arms that bend down.
    v, clara = c['capa'], M['capa']
    borda = M['capa_borda']  # seen edge on, the clear plastic gathers colour
    for m, alfa in ((clara, 0.04), (borda, 0.5)):
        next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Alpha'].default_value = alfa
    (c0, c1), rc, wc, rv, (rg, zg) = v['z'], v['raio'], v['meia_largura'], v['raio_braco'], v['gancho']
    b0, b1 = math.degrees(math.asin(wc / rc)), math.degrees(math.asin(wc / rv))
    fora = arco(rv, -b1, b1, 2) + arco(rc, b0 + 4, 180 - b0 - 4)
    capa = p.placa(horario(suave(fora + girar(fora, 180), 2, 45)), c0, c1, clara, (), 0.3, 3)
    corte = Peca('corte')  # hollow below: the skirt stays outside the white chip
    corte.placa(circulo(r + 0.12, 96), c0 - 3, c0 + 0.03, clara, (), 0.01, 1)
    cortar(capa, corte)
    for g in (90, -90):
        p.placa(horario(arco(rc, g - 48, g + 48) + arco(r + 0.15, g + 48, g - 48)), v['saia'], c0 + 0.02, borda, (), 0.05, 1)
    for g in (0, 180):
        p.placa(horario(girar(arco(rv, -b1, b1, 2) + arco(rg, b1 + 1.5, -b1 - 1.5, 2), g)), zg, c0 + 0.02, borda, (), 0.08, 1)
    return p.juntar()


def pedaco(b, sx, sy, folga=0.0):
    """One of the four stickers of the base: ring sector cut straight on both ends."""
    (r0, r1), x, y = b['adesivo']['raios'], b['adesivo']['x'] - folga, b['adesivo']['y'] - folga
    r0, r1 = r0 - folga, r1 + folga
    g = lambda r: (math.degrees(math.asin(y / r)), math.degrees(math.acos(x / r)))
    q = arco(r1, *g(r1), 2) + arco(r0, *g(r0)[::-1], 2)
    return horario([(sx * u, sy * v) for u, v in q])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z1 = b['z'][1]
    p = Peca('base')
    travas = lambda q: [horario(girar(q, g)) for g in (0, 180)]
    # Rubber tip held by the stepped dome.
    p.torno([tuple(q) for q in b['borracha']], M['borracha'], 72)
    domo = p.torno([tuple(q) for q in b['domo']], mat, 144)
    r0, r1, g0, g1 = b['ranhuras']
    ponta = (r1 - r0) / 2
    for g in range(0, 360, 90):  # four long sunken slots with round ends
        rm, fim = (r0 + r1) / 2, []
        for ang, s in ((g + g1 - 6, 1), (g + g0 + 6, -1)):
            c = girar([(rm, 0)], ang)[0]
            fim.append([(c[0] + x, c[1] + y) for x, y in girar([(math.cos(math.radians(v)) * ponta, math.sin(math.radians(v)) * ponta) for v in range(0, 181, 20)], ang if s > 0 else ang + 180)])
        recortar(domo, mat, (arco(r1, g + g0 + 6, g + g1 - 6)[1:-1] + fim[0] + arco(r0, g + g1 - 6, g + g0 + 6)[1:-1] + fim[1], 0, 6.9))
    # Plate with the seats of the stickers and its round shoulder up to the rim.
    chapa = p.torno([tuple(q) for q in b['chapa']], mat, 160)
    t0, t1, w0, w1, za = b['trava']
    zp = b['chapa'][0][1]
    recortar(chapa, mat, *[(pedaco(b, sx, sy, 0.13), zp - 1, zp + 0.28) for sx in LADOS for sy in LADOS],
             *[(q, 0, 30) for q in travas(retangulo(t0, 20, -b['botao'][0] - 0.15, b['botao'][0] + 0.15)) + travas(retangulo(t0, t1, -w0, w0))])
    for sx in LADOS:
        for sy in LADOS:
            p.adesivo(pedaco(b, sx, sy), zp + 0.25, M['adesivo_base'], uv_de(MEIO_BASE + 1, 1, -1), True)
    ri, rm, re, meia, zt = b['aba']
    for g in range(0, 360, 45):
        if g % 180:
            nivel = lambda r, z, m: [(x, y, z) for x, y in arco(r, g - m, g + m, 3) + arco(ri, g + m, g - m, 3)]
            solido(p, [nivel(rm, zt, meia - 0.5), nivel(re, zt + 0.5, meia), nivel(re, z1 - 0.05, meia)], mat, 0.18, 2)
    # Latches: raised frame from the dome to the shoulder, tongue with its slot and the bent button.
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        for s in LADOS:
            y = s * (w0 + w1) / 2
            p.placa([(8.4, za), (13.6, za), (14.5, za + 0.35), (15.35, za + 1.1), (15.9, za + 2.2), (16.05, 10.6), (8.4, 10.6)], -(w1 - w0) / 2, (w1 - w0) / 2, mat, (), 0.16, 2, matriz=perfil(g, y))
        p.placa(rot(retangulo(8.4, t0, -w1 + 0.04, w1 - 0.04)), za + 0.02, 9.0, mat, (), 0.14, 2)
        fenda = [(t0 + 0.3, -0.85), (12.4, -0.85), *[(12.4 + math.cos(math.radians(v)) * 0.85, math.sin(math.radians(v)) * 0.85) for v in range(-75, 76, 15)], (12.4, 0.85), (t0 + 0.3, 0.85)]
        p.placa(rot(retangulo(t0 - 0.5, 14.6, -2.95, 2.95)), 8.9, 9.8, mat, [rot(fenda)], 0.14, 2)
        for s in LADOS:
            p.torno([(0, 8.82), (0.5, 8.82), (0.58, 8.9), (0.58, 9.2), (0, 9.2)], mat, 24, girar([(12.3, s * 1.95)], g)[0])
        wb = b['botao'][0]
        p.placa([tuple(q) for q in b['botao'][1:]], -wb, wb, mat, (), 0.3, 3, matriz=perfil(g))
        # Inside, as in the base of the Dragoon F: dark room over the latch and the rails of the Spin Gear wings.
        for s in LADOS:
            p.placa(rot([(9.6, s * 1.6), (14.4, s * 1.6), (14.4, s * 3.7), (9.6, s * 3.7)]), 9.6, z1 - 0.7, mat, (), 0.2, 2)
            p.placa(rot([(9.2, s * 5.4), (14.6, s * 4.9), (14.6, s * 5.7), (9.4, s * 6.2)]), 8.9, z1 - 0.4, mat, (), 0.2, 2)
    p.placa(circulo(6.6, 64), 5.3, 5.6, mat, (), 0.05, 1)  # floor of the dome
    ob = p.juntar()
    ob.data.transform(Matrix.Translation((0, 0, -b['z'][0])))  # the tip on the floor
    return ob


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
