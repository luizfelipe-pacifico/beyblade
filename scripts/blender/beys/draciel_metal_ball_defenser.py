"""Draciel Metal Ball Defenser: Max Shield ring (octagonal frame with four sloping tabs), Six Heavy disk and the
Metal Ball Base, from draciel-metal-ball-defenser.json. x = arms of the chip."""
import math

from mathutils import Matrix

import dragoon_grip_attacker
import master_dragoon
from comum import uv_de
from draciel_f import horario
from draciel_s import octogono, solido
from dragoon_v import cortar
from driger_s import sobre
from hms import QUARTOS, VOLTA, setor
from pecas import Peca, arco, circulo, girar, retangulo

MEIO_ANEL = 22.5
K = 1 / math.cos(math.radians(22.5))


def oito_lados(p, perfil, z, mat):
    """Section [(apothem, height)] turned in an octagon with a flat side on each axis."""
    ob = p.torno([(r * K, z + h) for r, h in perfil], mat, 8)
    ob.data.transform(Matrix.Rotation(math.radians(22.5), 4, 'Z'))
    return ob


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t = a['z']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    oito_lados(p, a['perfil'], t + 0.05, mat)
    h, u0, k = a['queda']
    rd, passo = a['dentes']
    dente = lambda c, alto: p.torno([(0, t + 0.3), (rd - 0.15, t + 0.3), (rd, t + 0.45), (rd, t + alto - 0.25), (rd - 0.25, t + alto), (0, t + alto)], mat, 20, c)
    for g in QUARTOS:
        # Tab: plate that goes down outward, with a raised frame around the sticker and three teeth at the end.
        cima = lambda x, y, s=0: t + h - max(0, girar([(x, y)], -g)[0][0] - u0) * k + s
        q = horario(girar(a['aba'], g))
        solido(p, [[(x, y, t + 0.1) for x, y in q], [(x, y, cima(x, y)) for x, y in q]], mat, 0.3, 3)
        sobre(p, girar(a['max'], g), lambda x, y: cima(x, y, 0.04), st, uv)
        for v in (-1, 0, 1):
            dente(girar([(21.35, v * 2.0)], g)[0], 2.55)
        # Diagonal side: black and yellow window on the slope and the teeth of the rim.
        d = g + 45
        (r0, z0), (r1, z1) = a['perfil'][5], a['perfil'][4]
        face = lambda x, y: t + 0.1 + z0 + (girar([(x, y)], -d)[0][0] - r0) * (z1 - z0) / (r1 - r0)
        u0_, u1_, v = a['amarelo']
        sobre(p, girar(retangulo(u0_, u1_, -v, v), d), face, st, uv)
        for i in (-2, -1, 0, 1, 2):
            dente(girar([(17.0, i * passo)], d)[0], 2.2)
    r0, r1, m = a['piso']
    for g in VOLTA:
        p.placa(horario(girar(setor(r0, r1, -m, m), g)), t + 0.3, t + 2.0, mat, (), 0.25, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    p = Peca('base')
    corpo = solido(p, [octogono(ap, z) for ap, z in b['corpo']], mat, 0.2, 2)
    degrau = solido(p, [octogono(b['degrau'][0] - 0.5, b['degrau'][1]), octogono(b['degrau'][0], b['degrau'][1] + 0.5), octogono(b['degrau'][0], 9)], mat, 0.15, 2)
    meio, canto, z0, z1 = b['torre']
    u = meio - canto
    quadro = [(cx + x, cy + y) for cx, cy, a0 in ((u, u, 0), (-u, u, 90), (-u, -u, 180), (u, -u, 270)) for x, y in arco(canto, a0, a0 + 90, 8)]
    torre = p.placa(quadro, z0, z1, mat, (), 0.9, 4)
    r, rf, zf = b['furos']
    f0, f1, wf = b['fendas']
    rb, wb, raio, zb = b['bola']
    capsula = lambda u0, u1, w: [(u0 + x, y) for x, y in arco(w, 90, 270, 12)] + [(u1 + x, y) for x, y in arco(w, -90, 90, 12)]
    for ob in (corpo, degrau, torre):
        corte = Peca('corte')
        for g in (45, 225):
            if ob is torre:
                corte.placa(circulo(rf, 48, girar([(r, 0)], g)[0]), 1, zf, mat, (), 0.01, 1)
                corte.placa(horario(girar(capsula(f0, f1, wf), g + 90)), 1, 12, mat, (), 0.01, 1)
            else:
                corte.placa(horario(girar(capsula(f0, rb, wb), g + 90)), 1, 10.5, mat, (), 0.01, 1)
        if ob is corpo:  # fine seams on the corners of the octagon
            for i in range(8):
                corte.placa(girar(retangulo(13.2, 20, -0.14, 0.14), 22.5 + 45 * i), 5, 9.1, mat, (), 0.01, 1)
        cortar(ob, corte)
    p.torno([tuple(q) for q in b['ponta']], mat, 72)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(b['bloco']), b['z_bloco'], 8.0, mat, (), 0.3, 2)
        p.placa(rot([(13.0, -2.6), (15.9, -2.6), (15.9, 2.6), (13.0, 2.6)]), 7.25, 9.4, mat, (), 0.2, 2)
        for i in (-2, -1, 0, 1, 2):
            c = girar([(17.75, i * 2.5)], g + 45)[0]
            p.torno([(0, 9.2), (0.8, 9.2), (0.95, 9.4), (0.95, 11.6), (0.8, 11.8), (0, 11.8)], mat, 20, c)
    # The two steel balls that run in the slots.
    for g, u in ((135, rb - 0.2), (315, rb)):
        o = p.torno([(math.cos(math.radians(a)) * raio if abs(a) < 90 else 0, zb + math.sin(math.radians(a)) * raio) for a in range(-90, 91, 10)], M['aco'], 36, girar([(u, 0)], g)[0])
        p.movel('esfera' + ('A' if g == 135 else 'B'), o)
    return p.juntar(b['giro'])


PECAS = {'chip': master_dragoon.fazer_chip, 'anel': fazer_anel, 'disco': dragoon_grip_attacker.fazer_disco, 'base': fazer_base}
