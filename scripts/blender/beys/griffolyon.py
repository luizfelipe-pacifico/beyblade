"""Griffolyon, A-28: Cross Griffon ring, Eight Balance disk and the base with the Spin Gear built in, from
griffolyon.json. The ring is one quarter repeated four times; the x axis runs along the chip arms."""
import math

from comum import uv_de
from draciel_f import fazer_chip, fazer_disco, horario
from dragoon_f import recortar
from driger_s import macio
from pecas import Peca, arco, circulo, girar, retangulo

QUARTOS = (0, 90, 180, 270)
VOLTA = (0, 180)
MEIO_ANEL = 24.5


def faixa_reta(a, b, w):
    """Straight strip of width w between two points."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    k = w / 2 / math.hypot(dx, dy)
    return horario([(a[0] - dy * k, a[1] + dx * k), (b[0] - dy * k, b[1] + dx * k), (b[0] + dy * k, b[1] - dx * k), (a[0] + dy * k, a[1] - dx * k)])


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n = a['z'], {k: a['z'] + v for k, v in a['niveis'].items()}
    ri, (ra, ga) = a['raio_vao'], a['assento']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    # Opening: wide over the two windows, narrow over the floor that carries the chip arms.
    vao = horario([q for g in VOLTA for q in arco(ri, g + ga + 2, g + 178 - ga) + arco(ra, g + 181 - ga, g + 179 + ga)])
    fora = horario(macio([q for g in (0, -90, -180, -270) for q in girar(a['contorno'], g)], 34))
    p.placa(fora, t, n['faixa'], mat, [vao], 0.28, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        alto = lambda q, z, borda=0.25, canto=34: p.placa(macio(rot(q), canto), n['faixa'] - 0.5, z, mat, (), borda, 3)
        # Wing: thin skin, the folds that open like a fan and the thick rim with its two joints.
        alto([(11.2, 16.3), (12.4, 17.6), (14.2, 15.9), (16.2, 13.7), (18.4, 11.2), (18.0, 10.85), (14.9, 10.95), (13.9, 10.2), (12.6, 11.6), (10.9, 13.3)], n['asa'], 0.15)
        for q0, q1 in a['vincos']:
            p.placa(rot(faixa_reta(q0, q1, 0.55)), n['asa'] - 0.3, n['asa'] + 0.3, mat, (), 0.24, 2)
        alto(a['aro'], n['aro'], 0.75)
        for x, y, r, h in a['no']:
            p.placa(circulo(r, 32, girar([(x, y)], g)[0]), n['faixa'] - 0.5, t + h, mat, (), 0.6, 4)
        # Shield of the yellow eye, its two fins and the seat of the red sticker.
        alto(a['escudo'], n['escudo'], 0.3)
        for q in a['aletas']:
            alto(q, n['escudo'] - 0.35, 0.25)
        verm = a['adesivos']['vermelho']
        cx, cy = (sum(v) / len(verm) for v in zip(*verm))
        alto([(cx + (x - cx) * 1.06, cy + (y - cy) * 1.06) for x, y in verm], n['aba'] - 0.1, 0.15, 25)
        p.adesivo(rot(verm), n['aba'] - 0.07, st, uv)
        p.adesivo(rot(a['adesivos']['amarelo']), n['escudo'] + 0.03, st, uv)
        # Raised arc along the opening, beak, ball and the steps of the band.
        alto(a['aba'], n['aba'], 0.25)
        alto(a['bico'], n['faixa'] + 0.55, 0.2)
        x, y, r, h = a['bola']
        p.placa(circulo(r, 32, girar([(x, y)], g)[0]), n['faixa'] - 0.5, t + h, mat, (), 0.7, 4)
        for x0, y0, x1, y1 in a['degraus']:
            p.placa(rot(faixa_reta((x0, y0), (x1, y1), 0.3)), n['faixa'] - 0.3, n['faixa'] + 0.14, mat, (), 0.12, 2)
    r0, r1, y = a['barra']
    s = lambda r: math.degrees(math.asin(y / r))
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(arco(r1, -s(r1), s(r1), 2) + arco(r0, s(r0), -s(r0), 2)), n['faixa'] - 0.5, n['barra'], mat, (), 0.4, 3)
        for l in (1, -1):  # posts beside the chip arm
            p.placa(rot([(8.0, l * 4.15), (9.7, l * 4.15), (9.4, l * 5.2), (8.0, l * 5.2)]), n['faixa'] - 0.5, n['barra'] - 2.0, mat, (), 0.25, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    p = Peca('base')
    p.torno([tuple(q) for q in b['ponta']], mat, 48)
    corpo = p.torno([tuple(q) for q in b['corpo']], mat, 144)
    r0, r1, a0, a1 = b['fenda']
    janela = lambda g: horario(arco(r1, a0 + g, a1 + g) + arco(r0, a1 + g, a0 + g))
    recortar(corpo, mat, *[(janela(g), 5, 14) for g in VOLTA])
    # Molded lines of the cone: four spokes between the pins.
    raio, z0, k = b['cone']
    for g in QUARTOS:
        for lado in (-0.32, 0.32):
            tira = Peca('t')
            ob = tira.placa(horario(girar(retangulo(7.2, 14.6, lado - 0.17, lado + 0.17), g + 45)), z0 - 0.3, z0 + 0.4, mat, (), 0.1, 2)
            for v in ob.data.vertices:
                v.co.z += (math.hypot(v.co.x, v.co.y) - raio) * k
            p.objs.append(ob)
        # Frame that turns around each quarter, close to the edge.
        r, w = b['aro']
        ob = p.placa(horario(arco(r + w / 2, g + 52, g + 128) + arco(r - w / 2, g + 128, g + 52)), z0 - 0.26, z0 + 0.4, mat, (), 0.16, 2)
        for v in ob.data.vertices:
            v.co.z += (math.hypot(v.co.x, v.co.y) - raio) * k
        pino = b['pino']
        p.torno([tuple(q) for q in pino['secao']], mat, 40, girar([(pino['r'], 0)], g)[0])
    # Drum of the built-in Spin Gear, with the lid that holds the axle.
    r, t0, t1 = b['tambor']
    p.torno([(0, t0), (r, t0), (r, t1 - 0.25), (r - 0.25, t1), (0, t1)], mat, 96)
    for g in VOLTA:
        p.placa(horario(girar(retangulo(8.0, 12.2, -1.9, 1.9), g)), 12.6, 15.3, mat, (), 0.25, 2)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'base': fazer_base}
