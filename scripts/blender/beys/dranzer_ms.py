"""Dranzer MS: Spiral Upper ring (plastic wings over a zinc frame with two long arcs and two weights), Circle
Balance and the Manual Change Core, from dranzer-ms.json. The ring is one half repeated once."""
from comum import uv_de
from draciel_f import horario
from driger_s import macio
from hms import QUARTOS, VOLTA, fazer_chip, fazer_disco, fazer_nucleo as nucleo_hms, paralelo, parafuso, setor
from pecas import Peca, arco, circulo, girar, retangulo

MEIO_ANEL = 23.0
PINO = (1.4, 1.8, 3.8)  # thin tip: radius, height of the flat ring around it and how far up it goes, in mm


def fazer_cubo(p, a, z, zn):
    """Zinc hub of the rings without a plastic collar: four teeth below, step above and four round plugs."""
    re, rp, rv, rd = a['cubo']
    vao = horario([q for g in QUARTOS for q in arco(rv, g - 17, g + 17, 3) + arco(rd, g + 21, g + 69, 3)])
    p.placa(circulo(re - 0.6, 128), z, z + 1.7, zn, [vao], 0.3, 2)
    p.placa(circulo(re, 128), z + 0.7, z + 4.0, zn, [circulo(rp, 96)], 0.3, 3)
    for g in QUARTOS:
        p.torno([(0, z - 0.06), (1.9, z - 0.06), (2.0, z + 0.05), (2.0, z + 0.4), (0, z + 0.4)], zn, 32, girar([(9.1, 0)], g + 45)[0])


def pino(p, zn, c, r, furo, z0, z1):
    """Hexagon socket pin."""
    p.torno([(furo + 0.3, z0), (r, z0), (r, z1 - 0.45), (r - 0.4, z1), (furo + 0.45, z1), (furo + 0.2, z1 - 0.25)], zn, 40, c)
    p.placa(circulo(furo + 0.35, 6, c), z0 + 0.1, z1 - 1.8, zn, (), 0.05, 1)


def fazer_anel(F, M):
    a, mat, zn, st = F['anel'], M['corpo'], M['disco'], M['adesivo_anel']
    n, (cx, cy) = a['niveis'], a['centro']
    a0, a1 = n['arco']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    fazer_cubo(p, a, n['cubo'], zn)
    for g in VOLTA:
        mm = lambda q: horario(girar([(x - cx, y - cy) for x, y in q], g))
        ponto = lambda x, y: girar([(x - cx, y - cy)], g)[0]
        # Zinc: long arc with its strut, weight in the shape of a cut diamond, pins and the lock of the chip.
        p.placa(macio(mm(a['arco']), 40), a0, a1, zn, (), 0.45, 3)
        p.placa(mm(a['viga']), a0 + 0.1, a0 + 2.4, zn, (), 0.3, 2)
        p.placa(mm(a['braco']), a0 + 0.1, a0 + 2.4, zn, (), 0.3, 2)
        p.placa(mm(a['diamante']), a0, 25.4, zn, (), 0.5, 3)
        for x, y, r, furo, z in a['pinos']:
            pino(p, zn, ponto(x, y), r, furo, a0 + 0.1, z)
        for x, y, r, z in a['botoes']:
            p.torno([(0, z), (r * 0.6, z - 0.1), (r, z - 0.45), (r, z - 2.2), (0, z - 2.2)], zn, 20, ponto(x, y))
        r0, r1, meia, z = a['trava']
        p.placa(horario(girar(setor(r0, r1, 90 - meia, 90 + meia), g)), n['cubo'] + 3, z, zn, (), 0.35, 3)
        for s in (1, -1):
            p.placa(horario(girar(setor(9.4, r0 + 0.6, 90 + s * (meia - 3.2) - 3.2, 90 + s * (meia - 3.2) + 3.2), g)), n['cubo'] + 3, z, zn, (), 0.3, 2)
        c = ponto(14.2, 6.4)  # screws of the bottom
        p.torno([(1.1, a0 - 0.5), (2.2, a0 - 0.5), (2.5, a0 - 0.2), (2.5, a0 + 2), (1.1, a0 + 2)], zn, 40, c)
        parafuso(p, M, *c, a0 - 0.55)
        # Plastic: red band with its low outer lip, wing with the letters and horn.
        faixa = macio(mm(a['faixa']), 36)
        p.placa(faixa, n['piso'], n['faixa'], mat, (), 0.35, 3)
        p.placa(macio(mm(a['vermelho']), 36), n['faixa'] - 0.4, n['vermelho'], mat, (), 0.2, 2)
        p.adesivo(macio(mm(a['vermelho']), 36), n['vermelho'] + 0.03, st, uv)
        p.placa(macio(mm(a['lamina']), 40), a0 + 1.2, n['lamina'], mat, (), 0.45, 3)
        p.adesivo(macio(mm(a['azul']), 40), n['lamina'] + 0.03, st, uv)
        p.placa(macio(mm(a['chifre']), 40), n['piso'] - 0.6, n['chifre'] - 0.7, mat, (), 0.45, 3)
        p.placa(macio(mm(a['crista']), 40), n['chifre'] - 1.4, n['chifre'], mat, (), 0.5, 3)
        p.adesivo(mm(a['amarelo']), n['chifre'] + 0.03, st, uv)
    return p.juntar(a['giro'])


def fazer_nucleo(F, M):
    z0, z1, r = F['nucleo']['coluna']
    mat, p = M['corpo'], Peca('nucleo')
    # Thin tip on its own: in the attack mode it goes into the flat ring around it.
    corpo = [tuple(q) for q in F['nucleo']['corpo']]
    rp, za, zp = PINO
    fim = corpo.index((rp, za)) + 1
    p.movel('pino', p.torno(corpo[:fim] + [(rp, zp), (0, zp)], mat, 72))
    F = {**F, 'nucleo': {**F['nucleo'], 'corpo': [(0, zp + 0.1), (rp + 0.06, zp + 0.1), (rp + 0.06, za + 0.05)] + corpo[fim:]}}
    # Cage below the drum: two wide columns with a slanted foot, two windows and the lever of the tip.
    for g in VOLTA:
        ob = p.placa(horario(girar(setor(4.7, r, -58, 58, 4), g)), z0, z1, mat, (), 0.3, 2)
        for v in ob.data.vertices:
            raio = (v.co.x ** 2 + v.co.y ** 2) ** 0.5
            if v.co.z < z0 + 1 and raio > 5.0:
                v.co.z += (raio - 4.7) * 1.35
        lado = lambda q: horario(girar(q, g + 90))
        p.placa(lado(paralelo(4.6, 5.05, 2.2)), 8.2, 12.3, M['sombra'], (), 0.05, 1)
        p.movel('alavanca', p.placa(lado(retangulo(4.4, 6.75, -0.2, 2.6)), 7.6, 10.2, mat, (), 0.3, 2))
        p.placa(lado(paralelo(4.6, 6.0, 3.0)), z0 + 0.6, 7.9, mat, (), 0.3, 2)
    p.objs.append(nucleo_hms(F, M))
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo}
