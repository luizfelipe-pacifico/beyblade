"""Galeon: War Lion ring (half a ring turned twice) over a loose Sub-AR, Eight Heavy, Right SG and the SG Semi-Flat
Base, from galeon.json. x = arms of the chip = latches of the base."""
from comum import uv_de
from draciel_f import horario
from dragoon_v import cortar
from master_dragoon import fazer_chip, fazer_disco, fazer_nucleo
from pecas import Peca, arco, circulo, girar, retangulo

MEIO_ANEL = 22.5


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, (ri, re), (g0, g1, zg) = a['z'], a['niveis'], a['raio'], a['gola']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    p.torno([(ri, t), (re - 0.2, t), (re, t + 0.2), (re, n['aro'] - 0.4), (re - 0.4, n['aro']), (ri + 0.3, n['aro']), (ri, n['aro'] - 0.3)], mat, 128)
    # Collar that goes down through the loose Sub-AR to the disk.
    p.torno([(g0, zg), (g1, zg), (g1, t + 0.05), (ri + 0.2, t + 0.05), (ri + 0.2, t + 0.9), (g0, t + 0.9)], mat, 128)
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(a['asa']), t + 0.08, n['pena'] - 0.9, mat, (), 0.3, 2)
        p.placa(rot(a['lamina']), t + 0.12, n['lamina'], mat, (), 0.25, 2)
        p.placa(rot(a['chapa']), t + 0.16, n['rosa'], mat, (), 0.25, 2)
        for nome in ('rosa_fora', 'rosa_dentro'):
            p.adesivo(rot(a[nome]), n['rosa'] + 0.03, st, uv)
        for i, q in enumerate(a['penas']):
            p.placa(rot(q), t + 0.6, n['pena'] + 0.25 * i, mat, (), 0.3, 2)
        p.placa(rot(a['cabeca']), t + 0.2, n['juba'], mat, (), 0.4, 3)
        p.adesivo(rot(a['amarelo']), n['juba'] + 0.03, st, uv)
        for q in a['focinho']:
            p.placa(rot(q), n['juba'] - 0.5, n['cabeca'], mat, (), 0.2, 2)
        r0, r1, m = a['barra']
        p.placa(rot(arco(r1 - 0.05, -m, m, 3) + arco(r0 - 0.4, m, -m, 3)), t + 0.24, n['rosa'], mat, (), 0.35, 3)
        for q in a['postes']:
            p.placa(rot(q), t + 0.3, n['rosa'] - 0.05, mat, (), 0.3, 2)
    return p.juntar()


def fazer_subanel(F, M):
    s, mat = F['subanel'], M['corpo']
    (z0, z1), (r0, r1), (p0, p1) = s['z'], s['raio'], s['pala']
    p = Peca('subanel')
    p.torno([(r0, z0), (r1 - 0.25, z0), (r1, z0 + 0.25), (r1, z1 - 0.35), (r1 - 0.35, z1), (r0 + 0.2, z1), (r0, z1 - 0.2)], mat, 128)
    for g in (0, 180):
        p.placa(horario(girar(s['contorno'], g)), p0, p1, mat, (), 0.25, 2)
        p.adesivo(horario(girar(s['amarelo'], g)), p1 + 0.03, M['adesivo_subanel'], uv_de(MEIO_ANEL, 1))
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    (x0, w, wl), u = b['trava'], b['sobe']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['domo']], mat, 144)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(x0, 15.2, -w, w), g), 5, 13, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(15.0, 20, -wl - 0.12, wl + 0.12), g), 5, 13, mat, (), 0.01, 1)
    cortar(corpo, corte)
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(retangulo(x0 - 0.6, 16.0, -w + 0.12, w - 0.12)), 8.5 + u, 9.4 + u, mat, [rot(retangulo(x0 + 0.5, x0 + 3.4, -0.4, 0.4))], 0.15, 2)
        for l in (1, -1):
            p.placa(rot(retangulo(x0 + 0.3, 15.6, *sorted((l * (w - 0.75), l * (w - 0.15))))), 8.05 + u, 8.8 + u, mat, (), 0.12, 2)
        p.placa(rot(retangulo(14.9, 17.15, -wl, wl)), 7.6 + u, 11.45 + u, mat, (), 0.35, 3)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'subanel': fazer_subanel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
