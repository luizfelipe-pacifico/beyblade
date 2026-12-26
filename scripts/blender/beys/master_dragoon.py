"""Master Dragoon: Upper Dragoon ring (three sloping wings with spikes, three dragon heads), Eight Heavy, Right SG
and the low SG Flat Base, from master-dragoon.json. x = arms of the chip = latches of the base."""
import math

from mathutils import Matrix

import black_dranzer
import draciel_s
from comum import uv_de
from draciel_f import horario
from draciel_s import solido
from dragoon_v import cortar
from driger_s import macio
from pecas import Peca, arco, circulo, girar, perfil, retangulo

MEIO_ANEL = 21.0


def entre(tabela, x):
    """Value of a table [(x, y)…] at x, straight between the points."""
    for (a, u), (b, v) in zip(tabela, tabela[1:]):
        if x <= b:
            return u + (v - u) * max(0, x - a) / (b - a)
    return tabela[-1][1]


def em(ang, r, z):
    return math.cos(math.radians(ang)) * r, math.sin(math.radians(ang)) * r, z


def asa(p, a, mat, g):
    (r0, r1), m, (mp, linha, grosso) = a['raio'], a['meia'], a['ponte']
    # Outer wall: a crescent, taller in the middle.
    passos = [-m + 2 * m * i / 24 for i in range(25)]
    p_ = []
    for t in passos:
        zt, zb = entre(a['topo'], t), entre(a['fundo'], t)
        p_.append([em(g + t, r0 - 0.3, zb + 0.9), em(g + t, r1 - 1.3, zb), em(g + t, r1 - 0.2, zb + 1.3), em(g + t, r1, zt), em(g + t, r0, zt - 0.2)])
    solido(p, p_, mat, 0.32, 2)
    # Bridge that goes down from the red plate to the wall.
    solido(p, [[em(g + t, r, z) for r, z in linha] + [em(g + t, r, z - grosso) for r, z in linha[::-1]] for t in [-mp + 2 * mp * i / 12 for i in range(13)]], mat, 0.3, 2)
    for t in a['espinhos']:
        z = (entre(a['topo'], t) + entre(a['fundo'], t)) / 2
        ob = p.torno([(0, 1.75), (0.22, 1.7), (0.4, 1.4), (0.95, 0.1), (1.0, -0.8), (0, -0.8)], mat, 24)
        ob.data.transform(Matrix.Rotation(math.radians(g + t), 4, 'Z') @ Matrix.Translation((r1 - 0.25, 0, z)) @ Matrix.Rotation(math.radians(90), 4, 'Y'))


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, ri = a['z'], a['niveis'], a['raio_vao']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    p.torno([(ri, t + 0.05), (15.4, t + 0.05), (15.6, t + 0.3), (15.6, n['faixa'] - 0.3), (15.3, n['faixa']), (ri + 0.2, n['faixa']), (ri, n['faixa'] - 0.2)], mat, 120)
    for g in a['asas']:
        rot = lambda q: horario(girar(q, g - 90))
        asa(p, a['asa'], mat, g)
        p.placa(rot(a['placa']), t + 0.1, n['placa'], mat, (), 0.5, 3)
        p.adesivo(rot(a['vermelho']), n['placa'] + 0.03, st, uv)
    for g in a['cabecas']:
        rot = lambda q: horario(girar(q, g - 90))
        p.placa(macio(rot(a['cabeca']), 40), t + 0.15, n['cabeca'], mat, (), 0.45, 3)
        p.placa(rot(a['crista']), n['cabeca'] - 0.4, n['crista'], mat, (), 0.2, 2)
        p.adesivo(rot(a['azul']), n['crista'] + 0.03, st, uv)
    return p.juntar()


def fazer_chip(F, M):
    """Bit protector of the last Spin Gear beys: no clear cover, two arms and a high bar at the end of each."""
    c, mat = F['chip'], M.get('chip', M['corpo'])
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    b0, b1, m = c['barra']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.3, z1), (rs + 0.15, z1), (rs, z1 - 0.1), (rs, z1 - 0.2), (0, z1 - 0.2)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.16, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)(girar([co[:2]], -c['giro_arte'])[0]))
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        s = lambda q: math.degrees(math.asin(w / q))
        p.placa(rot(arco(rb, -s(rb), s(rb), 2) + [(6, w), (6, -w)]), zb - 1.2, zb, mat, [circulo(0.55, 20, girar([(10.6, 2.4)], g)[0])], 0.2, 2)
        p.placa(rot(arco(b1, -m, m, 2) + arco(b0, m, -m, 2)), *c['z_barra'], mat, (), 0.32, 3)
        for l in (1, -1):  # catches at the sides of the arm
            p.placa(rot(retangulo(8.0, 9.6, *sorted((l * (w - 0.2), l * (w + 1.0))))), z0 - 0.4, zb - 0.5, mat, (), 0.2, 2)
    return p.juntar()


def fazer_disco(F, M):
    return black_dranzer.fazer_disco(F, {**M, 'zamac': M['disco']})


def fazer_nucleo(F, M):
    return draciel_s.fazer_nucleo(F, {**M, 'corpo': M.get('nucleo', M['corpo'])})


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    x0, x1, w, wl = b['trava']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['domo']], mat, 144)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(x0, x1, -w, w), g), 3, 12, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(x1 - 0.2, 20, -wl - 0.12, wl + 0.12), g), 3, 12, mat, (), 0.01, 1)
    cortar(corpo, corte)
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(retangulo(x0 - 0.5, 16.4, -wl + 0.1, wl - 0.1)), 6.7, 7.5, mat, [rot(retangulo(x0 + 0.4, x1 + 0.3, -0.35, 0.35))], 0.12, 2)
        p.placa([(15.5, 8.7), (15.5, 6.2), (15.9, 5.9), (17.2, 6.3), (18.2, 7.2), (18.6, 8.2), (18.6, 8.7)], -wl, wl, mat, (), 0.25, 3, matriz=perfil(g))
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
