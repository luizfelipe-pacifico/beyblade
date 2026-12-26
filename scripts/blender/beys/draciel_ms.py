"""Draciel MS: Metal Defense ring (green shell with four arms under an octagonal zinc frame with four sloping
wings), Circle Wide and Sharp Core, from draciel-ms.json. The ring is one quarter repeated four times."""
import math

from comum import uv_de
from draciel_f import horario
from dranzer_ms import fazer_cubo, pino
from driger_s import macio
from hms import QUARTOS, VOLTA, fazer_chip, fazer_disco, fazer_nucleo, parafuso
from pecas import Peca, circulo, girar

MEIO_ANEL = 22.0


def fazer_anel(F, M):
    a, mat, zn, st = F['anel'], M['corpo'], M['disco'], M['adesivo_anel']
    n = a['niveis']
    (q0, q1), (b0, b1), (p0, p1) = n['quadro'], n['braco'], n['piso']
    ri, re = a['quadro']
    kz, kv, u0, ub = a['queda']  # slope of wings and arms, and where each starts
    uv = uv_de(MEIO_ANEL, 1)
    oito = lambda ap: [(math.cos(math.radians(g)) * ap / math.cos(math.pi / 8), math.sin(math.radians(g)) * ap / math.cos(math.pi / 8)) for g in range(22, 382, 45)]
    oito = lambda ap, f=oito: girar(f(ap), 0.5)
    p = Peca('anel')

    def inclina(ob, g, k, u0=u0, chao=b0 - 0.1):
        """Everything beyond the frame slopes down with the distance along its own arm."""
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
        for v in ob.data.vertices:
            v.co.z = max(min(v.co.z, chao), v.co.z - k * max(0.0, v.co.x * c + v.co.y * s - u0))
        return ob

    fazer_cubo(p, a, n['cubo'], zn)
    p.placa(circulo(14.7, 128), p0, p1, mat, [circulo(9.6, 96)], 0.3, 2)
    p.placa(oito(re - 0.2), p1 - 0.3, q0 + 0.4, mat, [oito(ri + 0.15)], 0.1, 1)
    # Zinc frame: octagon with the base of the four wings.
    p.placa(oito(re), q0, q1, zn, [oito(ri)], 0.3, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g - 90))
        espelho = lambda q: [(-x, y) for x, y in q]
        p.placa(rot(a['base_asa']), q0 - 0.5, q1, zn, (), 0.35, 3)
        inclina(p.placa(rot(a['asa']), q0 - 0.4, q1 - 0.15, zn, (), 0.4, 3), g, kz)
        inclina(p.adesivo(rot(a['etiqueta']), q1 - 0.12, st, uv), g, kz)
        for q in (a['aleta'], espelho(a['aleta'])):
            inclina(p.placa(rot(q), q0 - 0.8, q1 - 0.9, zn, (), 0.35, 3), g, kz, u0, b0 + 0.1)
        x, y, r = a['parafusos']
        for l in (1, -1):  # screw heads: dome with a slot
            c = girar([(l * x, y)], g - 90)[0]
            p.torno([(0, q1 + 0.75), (r * 0.5, q1 + 0.68), (r * 0.85, q1 + 0.4), (r, q1), (r, q1 - 0.5), (0, q1 - 0.5)], zn, 28, c)
            fenda = girar([(-r * 0.8, -0.13), (r * 0.8, -0.13), (r * 0.8, 0.13), (-r * 0.8, 0.13)], 35)
            p.placa([(c[0] + u, c[1] + v) for u, v in fenda], q1 + 0.35, q1 + 0.76, M['sombra'], (), 0.02, 1)
        if g % 180:
            y, r, rb = a['rebite']
            c = girar([(0, y)], g - 90)[0]
            pino(p, zn, c, rb, r * 0.75, q0, q1 + 0.45)
        # Green shell: sloping arms with their step and the round lobes between arm and wing.
        d = g + 45
        rot = lambda q: horario(girar(q, d))
        inclina(p.placa(rot(a['degrau']), b0, b1 - 1.7, mat, (), 0.4, 3), d, kv, ub)
        inclina(p.placa(rot(a['braco']), b0 + 1, b1, mat, (), 0.45, 3), d, kv, ub, b0 + 0.6)
        inclina(p.adesivo(rot(a['vermelho']), b1 + 0.03, st, uv), d, kv, ub)
        for ang, r, raio in a['lobulos']:
            c = girar([(r, 0)], g + ang)[0]
            p.placa(circulo(raio, 32, c), p0 + 0.2, 21.8, mat, (), 0.4, 3)
            p.placa(circulo(raio * 0.72, 32, girar([(r - 0.3, 0)], g + ang)[0]), 21, 23.3, mat, (), 0.4, 3)
    for g in VOLTA:
        parafuso(p, M, *girar([(13.2, 0)], g + 20)[0], p0 - 0.3)
    return p.juntar(a['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo}
