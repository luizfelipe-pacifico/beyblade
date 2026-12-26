"""Dragoon GT, A-112: G-Upper ring, Ten Wide disk, Left EG Turbo with the metal cup and the rubber tip, and the
Instant Release Base, from dragoon-gt.json. The ring is one quarter repeated four times."""
import math

from comum import fazer_motor as motor_g, uv_de
from draciel_f import horario
from dragoon_f import recortar
from dragoon_v import fazer_disco
from dranzer_gt import fazer_chip
from driger_s import macio
from pecas import Peca, arco, circulo, girar, perfil, retangulo

QUARTOS = (0, 90, 180, 270)
VOLTA = (0, 180)
MEIO_ANEL, MEIO_BASE = 23.5, 22.5


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, e, n = a['z'], a['escala'], {k: a['z'] + v for k, v in a['niveis'].items()}
    mm = lambda q: [(x * e, y * e) for x, y in q]
    ri, (rs, ga) = a['raio_vao'] * e, a['assento']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    fora = horario(macio([q for g in (0, -90, -180, -270) for q in girar(mm(a['contorno']), g)], 34))
    vao = horario([q for g in (45, 225) for q in arco(ri, g - 45, g + 45) + arco(rs, g + 90 - 44, g + 90 + 44)])
    p.placa(fora, t, n['faixa'], mat, [vao], 0.3, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(mm(q), g))
        alto = lambda q, z, borda=0.25, canto=34: p.placa(macio(rot(q), canto), n['faixa'] - 0.4, z, mat, (), borda, 3)
        ad = a['adesivos']
        # Sail: raised rim around the blue sticker, higher at the tip.
        ob = alto(a['vela'], t + 6.4, 0.5)
        x0, y0 = girar(mm([(8.4, 22.2)]), g)[0]
        for v in ob.data.vertices:
            if v.co.z > n['faixa'] + 0.4:
                v.co.z -= 0.135 * math.hypot(v.co.x - x0, v.co.y - y0)
        for k in ('azul', 'vermelho'):
            p.placa(macio(rot(ad[k]), 34), n['faixa'] - 0.3, n['chapa'], mat, (), 0.06, 1)
            p.adesivo(macio(rot(ad[k]), 34), n['chapa'] + 0.03, st, uv)
        # Dragon head beside it, with the green eye, and the knob of the edge.
        alto(a['cabeca'], n['cabeca'] - 0.6, 0.35)
        alto(a['dorso'], n['cabeca'], 0.4)
        p.adesivo(rot(ad['verde']), n['cabeca'] + 0.03, st, uv)
        x, y, r = a['no']
        p.placa(circulo(r, 28, girar(mm([(x, y)]), g)[0]), t + 0.2, n['cabeca'] + 0.3, mat, (), 0.4, 3)
        alto(a['dedo'], n['dedo'], 0.25)
        p.adesivo(rot(ad['tira']), n['dedo'] + 0.03, st, uv)
        alto(a['degrau'], n['faixa'] + 0.55, 0.2)
    r0, r1, y = a['barra']
    s = lambda r: math.degrees(math.asin(y / r))
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g - a['giro']))
        p.placa(rot(arco(r1, -s(r1), s(r1), 2) + arco(r0, s(r0), -s(r0), 2)), n['faixa'] - 0.5, n['barra'], mat, (), 0.4, 3)
        for l in (1, -1):
            p.placa(rot([(8.6, l * 4.4), (10.4, l * 4.4), (10.1, l * 5.5), (8.6, l * 5.5)]), n['faixa'] - 0.5, n['barra'] - 2.0, mat, (), 0.25, 2)
    return p.juntar(a['giro'])


def fazer_motor(F, M):
    m = F['motor']
    ob = motor_g(F, {k: v for k, v in M.items() if k != 'adesivo_motor'} | {'corpo': M['motor']})
    p = Peca('motor')
    copo = p.torno([tuple(q) for q in m['copo']], M['aco'], 80)
    w, z0, z1 = m['janela']
    recortar(copo, M['aco'], *[(girar(retangulo(3.45, 5.0, -w, w), g), z0, z1) for g in VOLTA])
    for g in VOLTA:  # white clutch seen through the two windows of the cup
        p.placa(horario(girar(retangulo(2.8, 3.62, -w + 0.15, w - 0.15), g)), z0 + 0.08, z1 - 0.1, M['corpo'], (), 0.1, 1)
        p.placa(horario(girar(arco(5.62, 60, 78) + arco(4.9, 78, 60), g)), 5.6, 8.4, M['aco'], (), 0.2, 2)
    p.torno([tuple(q) for q in m['ponta']], M['borracha'], 72)
    p.objs.append(ob)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    baixo = lambda q, g=0: horario([(x, -y) for x, y in girar(q, g)])  # drawn as seen from below
    pol = lambda q: [(math.cos(math.radians(v + b['asa_giro'])) * r, math.sin(math.radians(v + b['asa_giro'])) * r) for v, r in q]
    uv = uv_de(MEIO_BASE, 1, -1)
    p = Peca('base')
    p.torno([tuple(q) for q in b['corpo']], mat, 160)
    (za, zb), ad, (r0, r1, ab) = b['z_asa'], b['adesivos'], b['faixa']
    for g in QUARTOS:
        # Flat wing with its blue sticker underneath, and the red band of the bottom.
        p.placa(macio(baixo(pol(b['asa']), g), 34), za, zb, mat, (), 0.3, 3)
        p.adesivo(macio(baixo(pol(ad['asa']), g), 34)[::-1], za - 0.03, M['adesivo_base'], uv, True)
        p.adesivo(baixo(arco(r1, 45 - ab, 45 + ab, 2) + arco(r0, 45 + ab, 45 - ab, 2), g)[::-1], z0 - 0.02, M['adesivo_base'], uv, True)
    r, w = b['trava']
    rb, wb = b['bloco']
    s = lambda v, q: math.degrees(math.asin(q / v))
    faixa = lambda q0, q1, w: arco(q1, -s(q1, w), s(q1, w), 2) + arco(q0, s(q0, w), -s(q0, w), 2)
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        # Latch: tall block over the shoulder, with the slot of the slider and its two keys.
        p.placa(rot(faixa(12.6, r, w)), 11.4, 16.6, mat, (), 0.35, 3)
        p.placa(rot(faixa(12.6, r + 0.9, w - 1.6)), 13.4, 19.6, mat, (), 0.3, 2)
        # Panels of the free sides, with the thin windows of the drum.
        gira = lambda q: horario(girar(q, g + 90))
        p.placa(gira(faixa(14.0, rb, wb)), 13.7, 16.7, mat, (), 0.35, 3)
        p.placa(gira(faixa(14.0, rb + 1.6, wb + 0.4)), 17.6, 19.9, mat, (), 0.3, 2)
        for l in (-2.2, 2.2):
            p.placa([(12.9, 10.7), (13.54, 10.7), (13.54, 11.65), (12.9, 11.65)], l - 0.45, l + 0.45, M['motor'], (), 0.02, 1, matriz=perfil(g + 90))
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
