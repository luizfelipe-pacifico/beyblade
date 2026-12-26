"""Wolborg 2, A-39: Upper Wolf ring (a third turned three times), Eight Balance, Right SG (Bearing Version 2) and the
Defense Grip Base 2, from wolborg-2.json. x = arms of the chip = latches of the base."""
import math

import draciel_f
from comum import uv_de
from draciel_f import horario
from dragoon_v import cortar
from master_dragoon import fazer_chip, fazer_nucleo
from pecas import Peca, arco, girar, retangulo

MEIO_ANEL = 23.0


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, (ri, re) = a['z'], a['niveis'], a['raio']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    p.torno([(ri, t), (re - 0.2, t), (re, t + 0.2), (re, n['aro'] - 0.35), (re - 0.35, n['aro']), (ri + 0.3, n['aro']), (ri, n['aro'] - 0.3)], mat, 128)
    for g in (0, 120, 240):
        rot = lambda q: horario(girar(q, g))
        cola = lambda nome, z: p.adesivo(rot(a[nome]), z + 0.03, st, uv)
        p.placa(rot(a['asa']), t + 0.1, n['asa'], mat, (), 0.3, 2)
        cola('azul', n['asa'])
        p.placa(rot(a['barra']), t + 0.9, n['barra'], mat, (), 0.4, 3)
        c = girar([a['olho']], g)[0]
        z = n['barra']
        p.torno([(0, z - 0.4), (1.25, z - 0.4), (1.25, z + 0.1), (1.05, z + 0.25), (0.95, z + 0.05), (0.8, z + 0.3), (0.45, z + 0.6), (0, z + 0.7)], mat, 32, c)
        p.placa(rot(a['bloco']), t + 0.15, n['bloco'], mat, (), 0.35, 2)
        p.placa(rot(a['crista']), t + 1.0, n['bloco'] + 0.55, mat, (), 0.25, 2)
        cola('amarelo', n['bloco'])
        p.placa(rot(a['cabeca']), t + 0.2, n['cabeca'], mat, (), 0.25, 2)
        cola('vermelho', n['cabeca'])
        cola('preto', n['cabeca'])
        p.placa(rot(a['cauda']), t + 0.25, n['cauda'], mat, (), 0.3, 2)
        p.placa(rot(a['capsula']), t + 0.3, n['capsula'], mat, (), 0.35, 3)
        cola('wolf', n['capsula'])
        d0, d1, angs = a['dentes']
        for d in angs:
            p.placa(rot(arco(d1, d - 3.2, d + 3.2, 2) + arco(d0, d + 3.2, d - 3.2, 2)), t + 0.35, n['aro'] - 0.25, mat, (), 0.2, 2)
    return p.juntar()


def fazer_disco(F, M):
    return draciel_f.fazer_disco(F, {**M, 'zamac': M['disco']})


def fazer_base(F, M):
    b, mat = F['base'], M['nucleo']
    x0, w, wl = b['trava']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['domo']], mat, 144)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(x0, 20, -wl - 0.05, wl + 0.05), g), 8, 19, mat, (), 0.01, 1)
    cortar(corpo, corte)
    p.torno([tuple(q) for q in b['ponta']], M['ponta'], 72)
    re, tabela, chao = b['lua']
    r0, r1 = [q[0] for q in b['gomo']]
    m = b['gomo'][1][1]
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        # Latch: frame of two rails, sunken tongue with a slot and the outer block.
        for l in (1, -1):
            p.placa(rot(retangulo(x0 + 0.1, 18.05, *sorted((l * wl, l * (w + 0.35))))), 11.0, 17.95, mat, (), 0.3, 2)
        p.placa(rot(retangulo(x0 + 0.1, 17.0, -w - 0.4, w + 0.4)), 13.2, 14.6, mat, (), 0.1, 1)
        p.placa(rot(retangulo(x0 + 1.3, 17.6, -w + 0.4, w - 0.4)), 11.6, 13.6, mat, [rot(retangulo(x0 + 1.9, x0 + 3.6, -0.55, 0.55))], 0.2, 2)
        p.placa(rot(retangulo(16.4, 18.65, -w + 0.05, w - 0.05)), 11.8, 17.95, mat, (), 0.4, 3)
        p.placa(rot(retangulo(x0 - 0.9, x0 + 0.5, -wl - 0.3, wl + 0.3)), 9.35, 13.6, mat, (), 0.25, 2)
        for l in (1, -1):
            p.torno([(0, 8.95), (0.35, 9.0), (0.55, 9.25), (0.55, 9.6), (0, 9.6)], mat, 20, girar([(9.2, l * 1.5)], g)[0])
        # Raised bean on the middle disc.
        p.placa(rot(arco(r1, 90 - m, 90 + m, 4) + arco(r0, 90 + m, 90 - m, 4)), 8.75, 10.0, mat, (), 0.3, 2)
        # Crescent wall with the blue sticker, wide on the side of one latch.
        fora = arco(re, 90 + tabela[0][0], 90 + tabela[-1][0], 3)
        dentro = [(math.cos(math.radians(90 + t)) * r, math.sin(math.radians(90 + t)) * r) for t, r in tabela[::-1]]
        p.placa(rot(fora + dentro), chao, 12.4, mat, (), 0.3, 2)
        menor = arco(re - 0.55, 90 + tabela[0][0] + 3, 90 + tabela[-1][0] - 6, 3)
        miolo = [(math.cos(math.radians(90 + t)) * (r + 0.35), math.sin(math.radians(90 + t)) * (r + 0.35)) for t, r in [(max(tabela[0][0] + 3, min(tabela[-1][0] - 6, t)), r) for t, r in tabela[::-1]]]
        p.adesivo(rot(menor + miolo), chao - 0.03, M['adesivo_base'], uv_de(18, 1), True)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
