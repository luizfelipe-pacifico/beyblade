"""Draciel F, A-35: Eight Spike ring, Eight Balance disk, Right SG (metal ball) and Fortress Base, from draciel-f.json.
The x axis runs along the chip arms and the base latches; the free balls of the base sit on the y axis."""
import math

import bmesh
import bpy
from mathutils import Matrix

from comum import dobro, uv_de
from dragoon_v import cortar
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave


def horario(q):
    """Outline always counterclockwise: mirrored copies come out turned."""
    area = sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q)))
    return q if area > 0 else q[::-1]


espelho = lambda q: [(-x, y) for x, y in q]
fechar = lambda meia: horario(meia + espelho(meia)[::-1])  # half outline from the axis x = 0 outward and back
trocar = lambda q: horario([(y, x) for x, y in q])  # base photos have the latches upright: here they lie on x


def rampa(ob, meio, f, baixo=False):
    """Tilts only the top (or the bottom) face of a plate: f(x, y) is how much it goes up there."""
    for v in ob.data.vertices:
        if (v.co.z < meio) if baixo else (v.co.z > meio):
            v.co.z += f(v.co.x, v.co.y)
    return ob


def virar(p, antes, graus):
    """Turns what was drawn upright (y outward) to its place around the ring."""
    for ob in p.objs[antes:]:
        ob.data.transform(Matrix.Rotation(math.radians(graus - 90), 4, 'Z'))


def contorno_anel(a, folga=1.0):
    """Eight points: the four beaks and, between them, the four plates."""
    q = []
    for i in range(8):
        meia = a['bico' if i % 2 == 0 else 'placa']
        q += girar([(x * folga, y * folga) for x, y in espelho(meia)[::-1] + meia][::-1], 45 * i - 90)
    return horario(q)


def abrir(p, antes, contorno, z):
    """Hollows the solids of one point from below, up to z, and closes the pocket with one ceiling."""
    mat = p.objs[0].data.materials[0]
    for ob in p.objs[antes:]:
        if ob.data.materials[0] == mat:
            corte = Peca('corte')
            corte.placa(contorno, 0, z, mat, (), 0.01, 1)
            cortar(ob, corte)
    p.placa([(x * 1.015, 17 + (y - 17) * 1.015) for x, y in contorno], z - 0.12, z + 0.12, mat, (), 0.02, 1)


def fazer_bico(p, a, mat, st, t, braco):
    b, antes = a['bico_alto'], len(p.objs)
    # Beak: flat back with a lower bevel on each side.
    fora = [(x * 0.99, y * 0.992) for x, y in a['bico'] if y > 19.4]
    rampa(p.placa(fechar(b['dorso']), t + 1.4, t + 3.0, mat, (), 0.3, 2), t + 2.2, lambda x, y: (19.6 - y) * 0.13)
    p.placa(fechar(fora), t + 0.3, t + 2.35, mat, (), 0.25, 2)
    # Floor between the two ribs, cut by a step, with the dark slot at its foot.
    for (y0, y1), z in ((b['fundo_y'][0:2], 4.3), (b['fundo_y'][1:3], 3.85)):
        larg = lambda y: 2.15 - (y - 15) * 0.37
        q = [(-larg(y0), y0), (larg(y0), y0), (larg(y1), y1), (-larg(y1), y1)]
        rampa(p.placa(q, t + 1.4, t + z, mat, (), 0.06, 1), t + 2.5, lambda x, y: (y0 - y) * 0.22)
    for s in (1, -1):
        m = (lambda q: horario(q)) if s > 0 else (lambda q: horario(espelho(q)))
        rampa(p.placa(m(b['costela']), t + 1.4, t + 5.7, mat, (), 0.22, 2), t + 3, lambda x, y: (15 - y) * 0.36)
        # Flank: sticker facet beside the rib and the outer facet that falls to the edge.
        queda = lambda x, y: (16 - y) * 0.12 - (abs(x) - 2.2) * 0.34
        rampa(p.placa(m(b['faceta']), t + 1.4, t + 3.9, mat, (), 0.08, 1), t + 2.5, queda)
        rampa(p.adesivo(m(b['adesivo']), t + 3.93, st, uv_bico), t, queda)
        rampa(p.placa(m(b['flanco']), t + 1.4, t + 3.6, mat, (), 0.2, 2), t + 2.5, lambda x, y: -(abs(x) - 2.9) * 0.62 + (17.5 - y) * 0.1)
        # Frame around the dark pocket.
        rampa(p.placa(m(b['moldura']), t + 1.4, t + 6.4, mat, (), 0.3, 3), t + 3, lambda x, y: (13.6 - y) * 0.5)
        rampa(p.placa(m(b['moldura_fora']), t + 1.4, t + 5.2, mat, (), 0.3, 3), t + 3, lambda x, y: (15.0 - y) * 0.9)
    if not braco:
        p.placa(fechar(b['travessa']), t + 1.4, t + 6.6, mat, (), 0.35, 3)
    abrir(p, antes, fechar(a['bolso_bico']), t + 2.6)


# Sticker sheet of the ring in local millimeters: the plate on the left, one side of the beak on the right.
FOLHA = (2.6, 17.4, 6.2)
uv_folha = lambda x, y: ((x - FOLHA[0]) / FOLHA[2] / 2 + 0.5, (y - FOLHA[1]) / FOLHA[2] / 2 + 0.5)
uv_placa = lambda co: uv_folha(co[0], co[1])
uv_bico = lambda co: uv_folha(abs(co[0]) + 4, co[1])


def fazer_placa_max(p, a, mat, st, t):
    b = a['placa_alta']
    plano = lambda x, y: (14.0 - y) * b['queda']
    sub = lambda q, k: [(x * k, 17.2 + (y - 17.2) * k) for x, y in q]
    hexa = fechar(b['adesivo'])
    vao = sub(hexa, 1.1)
    rampa(p.placa(fechar(b['fora']), t + 1.4, t + 5.55, mat, [sub(hexa, 1.17)], 0.2, 2), t + 3, plano)
    rampa(p.placa(fechar(b['aro']), t + 2.3, t + 6.25, mat, [vao], 0.2, 2), t + 3.6, plano)
    rampa(p.placa(sub(hexa, 1.13), t + 3.0, t + 5.4, mat, (), 0.04, 1), t + 3, plano)
    rampa(p.adesivo(hexa, t + 5.43, st, uv_placa), t, plano)
    p.placa(fechar(b['travessa']), t + 1.4, t + 6.5, mat, (), 0.4, 3)
    for s in (1, -1):
        x0, x1, y0, y1 = b['pino']
        p.placa(horario([(s * x0, y0), (s * x1, y0), (s * x1, y1 - 0.35), (s * (x1 - 0.3), y1), (s * (x0 + 0.3), y1), (s * x0, y1 - 0.35)]), t + 0.75, t + 3.75, mat, (), 0.45, 3)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, ri, ra, abre = a['z'], a['raio_vao'], a['assento'], a['calco']
    p = Peca('anel')
    vao = horario(dobro(arco(ri, abre, 180 - abre) + arco(ra, 180 - abre, 180 + abre)))
    bolsos = []  # hollow underside, as in the clear version
    for i in range(8):
        bolsos.append(girar(fechar(a['bolso_bico' if i % 2 == 0 else 'bolso_placa']), 45 * i - 90))
    p.placa(contorno_anel(a), t + 0.05, t + 1.5, mat, [vao, *bolsos], 0.15, 1)
    p.placa(contorno_anel(a, 0.996), t + 1.3, t + 2.2, mat, [[(x * 1.004, y * 1.004) for x, y in vao], *bolsos], 0.2, 2)
    for i in range(8):
        antes = len(p.objs)
        if i % 2:
            fazer_placa_max(p, a, mat, st, t)
        else:
            fazer_bico(p, a, mat, st, t, i % 4 == 0)
        virar(p, antes, 45 * i)
    (b0, b1, ab), zb = a['barra'], a['z_barra']
    for g in (0, 180):
        p.placa(horario(girar(arco(b1, -ab, ab, 2) + arco(b0, ab, -ab, 2), g)), t + 1.4, zb, mat, (), 0.4, 3)
        for s in (1, -1):
            # Pad beside the chip arm, with the round pin and the catch.
            p.placa(horario(girar(arco(ri + 0.6, s * 17, s * abre) + arco(ra, s * abre, s * 17), g)), t + 0.3, t + 2.7, mat, (), 0.15, 1)
            r, ang = a['pino_redondo']
            c = girar([(r, 0)], g + s * ang)[0]
            p.torno([(0, t + 2.5), (0.95, t + 2.5), (0.95, t + 3.0), (0.72, t + 3.15), (0.72, t + 3.9), (0.5, t + 4.3), (0.2, t + 4.42), (0, t + 4.42)], mat, 28, c)
            r, ang = a['trava']
            x, y = girar([(r, 0)], s * ang)[0]
            p.placa(horario(girar([(x - 0.75, y - s * 0.6), (x + 0.75, y - s * 0.6), (x + 0.75, y + s * 0.35), (x + 0.45, y + s * 0.6), (x - 0.75, y + s * 0.6)], g)), t + 2.5, t + 5.2, mat, (), 0.2, 2)
    return p.juntar()


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.6), (r - 0.4, z0 + 0.6), (r - 0.4, z0), (r - 0.1, z0), (r, z0 + 0.2), (r, z1 - 0.5), (r - 0.15, z1 - 0.15), (r - 0.45, z1), (rs + 0.15, z1), (rs, z1 - 0.12), (rs, z1 - 0.25), (0, z1 - 0.25)], mat, 128)
    # Underside with the five round marks of the mold.
    p.placa(circulo(r - 0.35, 96), z0 + 0.15, z0 + 0.7, mat, [circulo(1.15, 28, girar([(5.1, 0)], g)[0]) for g in (90, 45, -45, 135, -135)], 0.08, 1)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.21, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)((-co[1], co[0]) if c['giro_arte'] else co))
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        p.placa(horario(girar([(6, -w), *arco(rb, -a, a), (6, w)], lado)), zb - 1.5, zb, mat, (), 0.22, 2)
        p.placa(horario(girar(retangulo(r - 0.7, r + 0.75, -w - 0.5, w + 0.5), lado)), zb - 1.5, zb - 0.12, mat, (), 0.22, 2)
        p.placa(horario(girar(retangulo(rb - 2.2, rb - 0.9, -2.6, 2.6), lado)), z0 - 0.6, zb - 0.8, mat, (), 0.15, 1)
    return p.juntar()


def fazer_disco(F, M):
    d, mat = F['disco'], M['zamac']
    (z0, z1), r, rr, (fx, fy, fr, fb) = d['z'], d['raio'], d['rebaixo'], d['furos']
    p = Peca('disco')
    fora = [q for i in range(8) for q in arco(r, 45 * i - 1.6, 45 * i + 1.6, 1.6)]
    p.placa(fora, z0, z1, mat, [circulo(rr, 128)], 0.45, 3)
    p.torno([(rr - 0.7, z0 + 0.6), (rr + 0.3, z0 + 0.12), (rr + 0.3, z1 - 0.12), (rr - 0.7, z1 - 0.6)], mat, 128)  # sloped edge of the sunken face
    cs = [(sx * fx, sy * fy) for sx in (-1, 1) for sy in (-1, 1)]
    furos = [circulo(fr, 36, c) for c in cs]
    p.placa(circulo(rr + 0.1, 128), z0 + 0.7, z1 - 0.7, mat, [horario(suave(dobro(d['meio_vao']), 3, 32)), *furos], 0.25, 2)
    for c, f in zip(cs, furos):
        p.placa(circulo(fb, 40, c), z0 + 0.58, z1 - 0.58, mat, [f], 0.12, 2)
    return p.juntar(d['giro'])


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2), rt, rs, (rp, zp), (re, rf), (gx, gy, lado, quina) = n['z'], n['raio_tambor'], n['raio_tampa'], n['tubo'], n['bola'], n['chapas']
    p = Peca('nucleo')
    # Tip tube with the loose steel ball.
    p.torno([(rf, zp), (rp - 0.75, zp), (rp - 0.25, zp + 0.25), (rp, zp + 0.8), (rp, n['z_colar'] + 0.3), (rf, n['z_colar'] + 0.3)], mat, 72)
    p.torno([(max(0, math.sin(math.radians(t)) * re), re - math.cos(math.radians(t)) * re) for t in range(0, 181, 9)][:-1] + [(0, 2 * re)], M['aco'], 48)
    p.torno([(0, 2 * re - 0.4), (rf + 0.3, 2 * re - 0.4), (rf + 0.3, 2 * re + 1), (0, 2 * re + 1)], mat, 40)
    # Collar with two flat sides and a window on each.
    zc = n['z_colar']
    rc, fl = n['colar']
    ac = math.degrees(math.acos(fl / rc))
    colar = p.placa(horario(dobro(arco(rc, ac, 180 - ac))), zc, z0 + 0.4, mat, (), 0.3, 2)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(horario(girar(retangulo(fl - 1.1, fl + 2, -2.35, 2.35), g)), zc + 0.75, z0 - 0.35, mat, (), 0.05, 1)
    cortar(colar, corte)
    # Four plates that lock in the base.
    q = [(gx, 3.6), (gx, lado), (quina, lado), (lado, quina), (lado, gy), (3.6, gy)]
    for sx in (1, -1):
        for sy in (1, -1):
            p.placa(horario([(sy * y, sx * x) for x, y in q]), z0, z0 + 1.35, mat, (), 0.28, 2)
    tambor = p.torno([(0, z0 + 0.5), (6.5, z0 + 0.5), (6.5, z0 + 1.4), (rt, z0 + 1.4), (rt, z1 - 0.2), (rt - 0.2, z1), (0, z1)], mat, 96)
    p.torno([(0, z1), (rs, z1), (rs, z2 - 0.2), (rs - 0.2, z2), (0, z2)], mat, 96)
    p.adesivo(circulo(n['adesivo'], 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, n['adesivo'] / 124))
    ax, ay = n['asa']
    for s in (0, 180):
        rot = lambda k: horario(girar(k, s))
        p.placa(rot([(8.4, -ay), (ax - ay, -ay), *[(ax - ay + math.cos(math.radians(t)) * ay, math.sin(math.radians(t)) * ay) for t in range(-75, 76, 15)], (ax - ay, ay), (8.4, ay)]), z0 + 1.0, z0 + 3.9, mat, (), 0.3, 2)
        p.placa(rot([(8.2, 2.6), (9.9, 2.6), (9.9, 4.6), (8.2, 4.6)]), z0 + 1.2, z0 + 3.4, mat, (), 0.25, 2)
        # Ramps of the drum that hold the ring.
        p.placa(horario(rot(arco(rt + 0.75, 212, 262) + arco(rt - 0.3, 264, 208))), z1 - 1.5, z1 - 0.1, mat, (), 0.3, 2)
        p.placa(horario(rot(arco(rt + 0.55, 272, 318) + arco(rt - 0.3, 322, 270))), z1 - 1.5, z1 - 0.1, mat, (), 0.3, 2)
    # The R of right spin, sunk in the drum; it stands up when the tip points down.
    letra = lambda q: horario([(v * 1.62, -u * 1.62) for u, v in q])
    r_fora = letra([(-1.0, -1.25), (-0.4, -1.25), (-0.4, -0.25), (0.05, -0.25), (0.45, -1.25), (1.1, -1.25), (0.65, -0.05), (0.95, 0.3), (0.95, 0.9), (0.6, 1.2), (-1.0, 1.2)])
    corte = Peca('corte')
    for s in (0, 180):
        corte.placa(r_fora, -0.7, 1.5, mat, [letra([(-0.4, 0.25), (0.35, 0.25), (0.35, 0.72), (-0.4, 0.72)])], 0.01, 1, matriz=eixos(300 + s, rt, z0 + 3.5, 90))
    cortar(tambor, corte)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    zf, za = b['z_piso'], b['z_aba']
    p = Peca('base')
    quatro = lambda q: [trocar([(su * u, sv * v) for u, v in q]) for su in (1, -1) for sv in (1, -1)]
    duas = lambda q: [trocar([(s * u, v) for u, v in q]) for s in (1, -1)]
    volta = lambda q: trocar(q + [(-u, v) for u, v in q][::-1] + [(-u, -v) for u, v in q] + [(u, -v) for u, v in q][::-1])
    capsula = lambda u0, fim, w: [(u0, -w), *[(fim - w + math.cos(math.radians(t)) * w, math.sin(math.radians(t)) * w) for t in range(-90, 91, 9)], (u0, w)]
    corpo_vao = b['furo_centro']
    tubos = [(su * b['tubo'][0], sv * b['tubo'][1]) for su in (1, -1) for sv in (1, -1)]
    rt, rb, rh = b['tubo'][2:]
    fendas = duas(capsula(8.0, b['bolso'][0] + 0.1, b['bolso'][1] + 0.1))
    # Toothed rim, open in an octagon, and the floor behind it.
    p.placa(volta(b['fora']), za, z1, mat, [volta(b['oitavado'])], 0.28, 2)
    furos = [circulo(rh, 40, c) for c in tubos]
    janelas = [horario(girar(retangulo(11.6, 15.4, -3.3, 3.3), g)) for g in (0, 180)]
    piso = p.placa(volta([(u * 1.03, v * 1.03) for u, v in b['oitavado']]), zf - 0.9, zf, mat, [*furos], 0.08, 1)
    corte = Peca('corte')
    corte.placa(circulo(corpo_vao, 72), 0, 30, mat, (), 0.01, 1)
    for q in (*fendas, *janelas):
        corte.placa(q, 0, 30, mat, (), 0.01, 1)
    cortar(piso, corte)
    # Facets of the underside, split by fine lines: they come down towards the tubes.
    desce = lambda x, y: -(17.5 - min(17.5, math.hypot(x, y))) * b['queda']
    for q in b['facetas']:
        for f in quatro(q):
            furo = [c for c in tubos if min(math.dist(c, v) for v in f) < 6.5] if len(q) > 5 else []
            rampa(p.placa(f, za - 0.1, zf - 0.2, mat, [circulo(rh, 40, c) for c in furo], 0.09, 1), (za + zf) / 2 - 0.1, desce, True)
    # Ball pockets: rounded walls, tongue below and the ball resting on it.
    zb = b['z_bolso']
    for q in duas(capsula(9.4, *b['bolso_fora']) + capsula(9.4, *b['bolso'])[::-1]):  # a U, open to the middle
        p.placa(q, zb, za + 0.4, mat, (), 0.4, 3)
    for q in duas(capsula(15.3, *b['bolso_fora'])):  # its back goes up with the rim
        p.placa(q, za + 0.1, z1 - 0.45, mat, (), 0.35, 3)
    wr, wp, up, zl0, zl1 = b['lingua']
    for q in duas([(6.0, -wr), (up - 0.25, -wp), (up, -wp + 0.3), (up, wp - 0.3), (up - 0.25, wp), (6.0, wr)]):
        rampa(p.placa(q, zl0, zl1, mat, (), 0.3, 2), (zl0 + zl1) / 2, lambda x, y: (abs(y) - 8) * 0.07, True)
    u, re = b['bola']
    esfera = [(math.sin(math.radians(t)) * re, zl1 + re - math.cos(math.radians(t)) * re) for t in range(0, 181, 10)]
    for s in (1, -1):
        p.torno([(0, esfera[0][1]), *esfera[1:-1], (0, esfera[-1][1])], M['aco'], 40, (0, s * u))
    # Stepped dome in the middle, opened by the ball slots and the sunken seats of the six studs.
    domo = p.torno([tuple(q) for q in b['domo_fora'] + b['domo_dentro']], mat, 120)
    corte = Peca('corte')
    for q in duas([(8.2, -(b['bolso'][1] - 0.05)), (14, -(b['bolso'][1] - 0.05)), (14, -wr * 0.86), (8.2, -wr * 0.94)]) + duas([(8.2, wr * 0.94), (14, wr * 0.86), (14, (b['bolso'][1] - 0.05)), (8.2, (b['bolso'][1] - 0.05))]):
        corte.placa(q, 0, 30, mat, (), 0.01, 1)
    rc, zc0, zc1 = b['botoes']
    botoes = [girar([(rc, 0)], g)[0] for g in (0, 47, 133, 180, 227, 313)]
    for i, c in enumerate(botoes):
        corte.placa(circulo(1.42, 32, c), 0, zc1, mat, (), 0.01, 1)
    for g in (24, 72, 108, 156, 204, 252, 288, 336):
        corte.placa(horario(girar(retangulo(5.35, 6.7, -0.22, 0.22), g)), 0, b['domo_fora'][3][1] + 0.35, mat, (), 0.01, 1)
    cortar(domo, corte)
    for c in botoes:
        p.torno([(0, zc0), (0.35, zc0 + 0.05), (0.7, zc0 + 0.3), (0.85, zc0 + 0.7), (0.85, zc1 + 0.4), (0, zc1 + 0.4)], mat, 28, c)
    for x, y, in tubos:
        p.torno([(rh, b['z_tubo'] + 0.3), (rh + 0.25, b['z_tubo']), (rt - 0.6, b['z_tubo']), (rt - 0.15, b['z_tubo'] + 0.2), (rt, b['z_tubo'] + 0.7), (rt, 10.1), (rb - 0.15, 10.2), (rb, 10.5), (rb, zf - 0.4), (rh, zf - 0.4)], mat, 64, (x, y))
    # Latches: bridge from the dome, cheeks, spring tongue with its slot and the bent button.
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        ponte = p.placa(rot(retangulo(8.6, 11.6, -4.15, 4.15)), 8.6, zf - 0.2, mat, (), 0.3, 2)
        rampa(ponte, 10, lambda x, y: (abs(x) - 8.6) * 0.35, True)
        for s in (1, -1):
            p.placa(rot([(11.0, s * 4.1), (17.3, s * 4.1), (17.3, s * 4.5), (11.0, s * 5.0)]), 10.6, za + 0.6, mat, (), 0.15, 1)
        fenda = [(11.9, -0.9), (13.1, -0.9), *[(13.1 + math.cos(math.radians(t)) * 0.9, math.sin(math.radians(t)) * 0.9) for t in range(-75, 76, 15)], (13.1, 0.9), (11.9, 0.9)]
        p.placa(rot(retangulo(11.2, 16.9, -3.0, 3.0)), 11.0, 12.1, mat, [rot(fenda)], 0.15, 2)
        w = b['botao'][0]
        p.placa([tuple(q) for q in b['botao'][1:]], -w, w, mat, (), 0.25, 2, matriz=perfil(g))
        p.placa(rot(retangulo(16.6, b['botao'][4][0] + 0.05, -0.55, 0.55)), 14.3, 15.0, mat, (), 0.1, 1)
        # Inside: the block of the latch and the two rails of the wing.
        p.placa(rot([(10.5, -3.9), (15.6, -3.9), (15.6, 3.9), (10.5, 3.9), (10.5, 0.95), (12.2, 0.95), (12.6, 0.6), (12.6, -0.6), (12.2, -0.95), (10.5, -0.95)]), 12.3, z1 - 0.02, mat, (), 0.2, 2)
        p.placa(rot(retangulo(13.7, 17.2, -3.4, 3.4)), 12.3, z1 - 1.3, mat, (), 0.15, 1)
        for s in (1, -1):
            p.placa(rot([(5.2, s * 1.0), (10.6, s * 1.0), (10.6, s * 2.45), (5.6, s * 2.45), (5.2, s * 2.1)]), 9.5, zf + 0.9, mat, (), 0.25, 2)
        p.torno([(0, zf - 2), (0.75, zf - 2), (0.75, zf + 0.35), (0.55, zf + 0.5), (0, zf + 0.5)], mat, 24, rot([(8.4, 0)] * 3)[0])
        p.torno([(0, 7), (0.85, 7), (0.85, zf - 0.5), (0.6, zf - 0.1), (0, zf)], mat, 24, girar([(6.9, 0)], g + 90)[0])
    for su in (1, -1):
        for sv in (1, -1):
            p.placa(circulo(1.1, 28, (sv * 8.4, su * 4.4)), zf - 0.1, zf + 0.12, mat, (), 0.05, 1)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
