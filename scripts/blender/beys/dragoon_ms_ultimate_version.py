"""Dragoon MS Ultimate Version: the plastic of the Dragoon MS over another zinc frame (four toothed jaws and
four sharp backs), Circle Wide and the Grip Flat Core in Ultimate Mode."""
from comum import uv_de
from draciel_f import horario
from dragoon_ms import MEIO_ANEL, fazer_anel as anel_ms, volta
from driger_s import macio
from hms import QUARTOS, fazer_chip, fazer_disco, fazer_nucleo
from pecas import circulo, girar


def zinco(p, F, M):
    a, zn, (m0, m1) = F['anel'], M['disco'], F['anel']['z_metal']
    p.placa(volta(a['metal']), m0, m1 - 0.8, zn, [circulo(a['raio_cubo'][0] - 1.9, 112)], 0.3, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(a['garra']), m1 - 1.4, m1 + 0.3, zn, (), 0.4, 3)
        p.placa(macio(rot(a['dorso']), 30), m1 - 1.4, m1 + 0.35, zn, (), 0.45, 3)
        p.placa(rot(a['placa']), m1 - 1.4, m1 - 0.2, zn, (), 0.3, 2)
        p.placa(rot(a['calco']), m1 - 1.4, m1 + 0.1, zn, (), 0.35, 2)
        p.adesivo(rot(a['amarelo']), m1 - 0.17, M['adesivo_anel'], uv_de(MEIO_ANEL, 1))
        x, y, r = a['pino']
        p.torno([(0, m1 + 0.85), (r * 0.6, m1 + 0.8), (r, m1 + 0.45), (r, m1 - 0.5), (0, m1 - 0.5)], zn, 20, girar([(x, y)], g)[0])


PECAS = {'chip': fazer_chip, 'anel': lambda F, M: anel_ms(F, M, zinco), 'disco': fazer_disco, 'nucleo': fazer_nucleo}
