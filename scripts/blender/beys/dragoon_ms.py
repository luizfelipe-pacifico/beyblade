"""Dragoon MS, A-126: Metal Attacker ring (plastic blades over a zinc frame with four levers), Circle Wide and
Grip Flat Core, from dragoon-ms.json. The ring is one quarter repeated four times."""
import math

from comum import uv_de
from draciel_f import horario
from dragoon_f import recuar
from driger_s import macio
from hms import QUARTOS, VOLTA, fazer_chip, fazer_disco, fazer_nucleo, paralelo, parafuso
from pecas import Peca, arco, circulo, girar

MEIO_ANEL = 22.0


def moldura(p, a, mat, CANTO=34):
    """Hub that sits on the disk, common to the two Dragoon MS."""
    t, zb = a['z_cubo'], a['z_plastico'][0]
    rc, rv, rd = a['raio_cubo']
    vao = horario([q for g in QUARTOS for q in arco(rv, g - 17, g + 17, 3) + arco(rd, g + 21, g + 69, 3)])
    p.placa(circulo(rc - 1.6, 112), t, t + 1.6, mat, [vao], 0.25, 2)
    p.torno([(a['raio_vao'], t + 1.0), (rc - 1.6, t + 1.0), (rc - 1.6, zb + 0.6), (a['raio_vao'], zb + 0.6)], mat, 112)


volta = lambda l: horario([q for g in (0, -90, -180, -270) for q in girar(l, g)])


def zinco(p, F, M):
    """Zinc frame under the plastic: arcs, levers with their hexagonal pivots and studs."""
    a, zn, (m0, m1) = F['anel'], M['disco'], F['anel']['z_metal']
    eixos = [circulo(a['eixo'][2] - 0.35, 32, girar([a['eixo'][:2]], g)[0]) for g in QUARTOS]
    fendas = [horario(girar(a['fenda'], g)) for g in QUARTOS]
    p.placa(macio(volta(a['metal']), 34), m0, m1 - 0.7, zn, [circulo(a['raio_cubo'][0] - 1.9, 112), *eixos, *fendas], 0.35, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        p.placa(macio(rot(a['alavanca']), 40), m1 - 1.4, m1 + 0.2, zn, (), 0.45, 3)
        p.placa(macio(rot(a['ressalto']), 34), m1 - 1.2, m1 - 0.1, zn, (), 0.3, 2)
        x, y, r, h = a['eixo']
        c = girar([(x, y)], g)[0]
        p.torno([(h + 0.35, m0 + 0.2), (r, m0 + 0.2), (r, m1 + 0.8), (r - 0.35, m1 + 1.15), (h + 0.35, m1 + 1.15), (h + 0.1, m1 + 0.9)], zn, 36, c)
        p.placa(circulo(h, 6, c), m0 + 0.4, m1 + 0.55, zn, (), 0.05, 1)
        for x, y, r in a['pinos']:
            p.torno([(0, m1 + 0.75), (r * 0.6, m1 + 0.65), (r, m1 + 0.2), (r, m1 - 1), (0, m1 - 1)], zn, 16, girar([(x, y)], g)[0])


def fazer_anel(F, M, moldura_zinco=zinco):
    a, mat, zn, st = F['anel'], M['corpo'], M['disco'], M['adesivo_anel']
    (m0, m1), (z0, z1) = a['z_metal'], a['z_plastico']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    moldura(p, a, mat)
    moldura_zinco(p, F, M)
    p.torno([(a['raio_cubo'][0] - 1.7, a['z_cubo'] + 0.5), (a['raio_cubo'][0] + 0.2, a['z_cubo'] + 0.5), (a['raio_cubo'][0] + 0.6, a['z_cubo'] + 0.9), (a['raio_cubo'][0] + 0.6, m0 + 0.6), (a['raio_cubo'][0] - 1.7, m0 + 0.6)], zn, 112)
    # Plastic: one star with four blades; each blade comes down in front of the zinc.
    vao = horario([q for g in (0, 90, 180, 270) for q in (paralelo_vao(a, g))])
    p.placa(macio(volta(a['contorno']), 34), z0, z1, mat, [vao], 0.35, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        p.placa(recuar(macio(rot(a['bico']), 34), -0.04), a['z_ponta'], z1 - 0.36, mat, (), 0.4, 3)
        p.adesivo(macio(rot(a['azul']), 34), z1 + 0.03, st, uv)
        p.adesivo(macio(rot(a['vermelho_braco' if g % 180 else 'vermelho']), 34), z1 + 0.03, st, uv)
        # Seen from below: screws and holes of the collar.
        c = x, y = girar([(14.3, 0)], g + 55)[0]
        p.torno([(1.0, m0 - 0.5), (2.2, m0 - 0.5), (2.5, m0 - 0.2), (2.5, m0 + 0.4), (1.0, m0 + 0.4)], M['disco'], 40, c)
        if g % 180 == 0:
            parafuso(p, M, x, y, m0 - 0.55)
        else:
            p.placa(circulo(1.02, 24, c), m0 - 0.3, m0 + 0.2, M['sombra'], (), 0.02, 1)
    return p.juntar(a['giro'])


def paralelo_vao(a, g):
    """Opening of the ring, wider where the two arms of the chip rest (90° and 270° of the photo)."""
    r0, r1, w = a['braco']
    if g % 180 == 0:
        return arco(a['raio_vao'], g - 70, g + 70, 3)
    s = math.degrees(math.asin(w / r1))
    return arco(r1, g - s, g + s, 3)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo}
