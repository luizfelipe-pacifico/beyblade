"""Dranzer GT, A-117: Triangle Wing ring, Ten Balance disk, Right EG Reverse with the metal tip and its base,
from dranzer-gt.json. The ring is one third repeated three times; the x axis runs along the chip arms."""
import math

from comum import fazer_disco, uv_de
from draciel_f import horario
from dragoon_f import recortar
from driger_g import fazer_motor as motor_direito
from driger_s import macio, sobre
from pecas import Peca, arco, circulo, girar, perfil, retangulo

TERCOS = (0, 120, 240)
VOLTA = (0, 180)
MEIO_ANEL, MEIO_BASE = 24.5, 13.0


def fazer_chip(F, M):
    """Chip of the GT line: round body and two wide arms that disappear under the rim of the ring."""
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.4), (r - 0.4, z0 + 0.4), (r - 0.4, z0), (r - 0.1, z0), (r, z0 + 0.2), (r, z1 - 0.5), (r - 0.15, z1 - 0.15), (r - 0.45, z1), (rs + 0.15, z1), (rs, z1 - 0.12), (rs, z1 - 0.25), (0, z1 - 0.25)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.21, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)(girar([co[:2]], -c['giro_arte'])[0]))
    a = math.degrees(math.asin(w / rb))
    for g in VOLTA:
        p.placa(horario(girar([(5.5, -w), *arco(rb, -a, a), (5.5, w)], g)), zb - 1.6, zb, mat, (), 0.25, 2)
        p.placa(horario(girar(retangulo(rb - 1.6, rb - 0.4, -w + 1.2, w - 1.2), g)), z0 - 0.5, zb - 1.0, mat, (), 0.2, 2)
    return p.juntar()


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, e = a['z'], a['escala']
    ri, re, topo = (v * e if i < 2 else v for i, v in enumerate(a['aro']))
    zp, rp = a['piso']
    mm = lambda q: [(x * e, y * e) for x, y in q]
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    # Tall rim, open in the middle, and the thin floor that holds the chip arms.
    p.torno([(ri + 0.35, t), (re + 1.1, t), (re + 1.2, t + 0.2), (re + 1.2, topo - 2.0), (re + 1.0, topo - 1.75), (re + 0.1, topo - 1.6), (re, topo - 0.35), (re - 0.35, topo), (ri + 0.3, topo), (ri, topo - 0.3), (ri, t + 0.3)], mat, 144)
    abas = horario([q for i in range(6) for q in (arco(rp, 60 * i + 4, 60 * i + 26) + arco(ri + 0.15, 60 * i + 30, 60 * i + 60))])
    p.placa(circulo(ri + 0.4, 96), t + 0.05, zp, mat, [abas], 0.25, 2)
    # Everything outside slopes down, away from the middle of each third.
    meio = 36.7
    comprido = lambda x, y, g: abs((math.degrees(math.atan2(y, x)) - g - meio + 540) % 360 - 180) * math.radians(1) * 20.5 * e / 1.07
    queda = lambda x, y, g: 0.27 * max(0.0, comprido(x, y, g) - 2.5)
    for g in TERCOS:
        rot = lambda q: horario(girar(mm(q), g))
        # The two bars of the outer arc: arched above and below, with a dent between them.
        for q in a['arcos']:
            ob = p.placa(macio(rot(q), 32), 18.7, 21.9, mat, (), 0.45, 3)
            for v in ob.data.vertices:
                d = comprido(v.co.x, v.co.y, g)
                v.co.z -= queda(v.co.x, v.co.y, g) if v.co.z > 20.3 else 3.1 * min(1.0, max(0.0, d - 4.0) / 5.0)
        # Red flame: a sheet from the rim to the arc.
        alto = lambda x, y: 21.4 + max(0.0, 20.8 - math.hypot(x, y)) * 0.27 - queda(x, y, g) * 0.8
        chapa = macio(rot(a['chama']), 32)
        ob = p.placa(chapa, 0, 1.6, mat, (), 0.12, 2)
        for v in ob.data.vertices:
            v.co.z += alto(v.co.x, v.co.y) - 2.1
        sobre(p, chapa, lambda x, y: alto(x, y) - 0.16, mat, None, False, 0.7)
        sobre(p, macio(rot(a['adesivos']['chama']), 32), alto, st, uv, False, 0.7)
        # Spike with the green window, falling to its point.
        dx, dy = (math.cos(math.radians(g + 93.7)), math.sin(math.radians(g + 93.7)))
        desce = lambda x, y: topo + 0.95 - (x * dx + y * dy - ri - 0.6) * 0.27
        ponta = rot(a['espigao'])
        ob = p.placa(ponta, 0, 2.3, mat, (), 0.35, 3)
        for v in ob.data.vertices:
            v.co.z += desce(v.co.x, v.co.y) - 2.3
        verde = rot(a['adesivos']['verde'])
        p.adesivo(verde, 0.05, st, uv)
        for v in p.objs[-1].data.vertices:
            v.co.z += desce(v.co.x, v.co.y)
        calco = rot([(-3.6, 12.2), (-2.9, 16.4), (0.7, 16.4), (1.5, 12.2)])
        ob = p.placa(calco, topo - 4.2, topo - 2.0, mat, (), 0.2, 2)
        for q in a['penas']:
            ob = p.placa(rot(q), 0, 1.0, mat, (), 0.22, 2)
            for v in ob.data.vertices:
                v.co.z += topo - 1.35 - max(0.0, math.hypot(v.co.x, v.co.y) - re) * 0.85
            p.placa(rot(q[-3:] + [(q[-1][0] * 0.95, q[-1][1] * 0.95), (q[-3][0] * 0.95, q[-3][1] * 0.95)]), topo - 3.6, topo - 0.5, mat, (), 0.2, 1)
        for c in mm(a['pinos']):
            p.torno([(0.55, topo - 0.2), (0.5, topo + 0.15), (0.3, topo + 0.33), (0, topo + 0.4), (0, topo - 0.2)], mat, 20, girar([c], g)[0])
    return p.juntar(a['giro'])


def fazer_motor(F, M):
    """Right EG of the Driger G inside, with the metal tip that lets go of the spring and its two blue hooks."""
    m = F['motor']
    ob = motor_direito(F, M)
    p = Peca('motor')
    p.torno([tuple(q) for q in m['copo']], M['aco'], 80)
    r0, r1, w = m['gancho']
    corte = [(girar(retangulo(r0 - 0.4, r1 + 1, -w - 0.25, w + 0.25), g), 3.2, 5.6) for g in VOLTA]
    recortar(p.objs[0], M['aco'], *corte)
    for g in VOLTA:
        p.placa([(r0 - 0.6, 4.0), (r1 - 0.1, 3.85), (r1 + 0.05, 4.1), (r1 + 0.05, 4.75), (r1 - 0.35, 5.0), (r1 - 0.35, 7.5), (r0 - 0.6, 7.5)], -w, w, M['corpo'], (), 0.15, 2, matriz=perfil(g))
        p.placa(horario(girar(arco(5.95, 62, 88) + arco(5.2, 88, 62), g)), 5.0, 7.0, M['aco'], (), 0.2, 2)
    p.torno([tuple(q) for q in m['ponta']], M['aco'], 64)
    p.objs.append(ob)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    # The photo from below has the latches upright: turned, they lie on x.
    baixo = lambda q, g=0: horario([(y, x) for x, y in girar(q, g)])
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['corpo']], mat, 160)
    ya, xa, yb, xb, f0, f1 = b['trava']
    recortar(corpo, mat, *[(girar(retangulo(12.9, 25, -yb + 0.4, yb - 0.4), g), 5.0, 12.0) for g in VOLTA])
    # Three thick plates under the flange, with a pin at each end.
    c = b['placa']
    for g in TERCOS:
        q = [(x, y) for x, y in c['canto']] + [(x, -y) for x, y in c['canto'][::-1]] + arco(c['raio'], c['meio'], -c['meio'])
        p.placa(macio(baixo(q, g), 40), *c['z'], mat, (), 0.35, 3)
        x, y, r = c['pino']
        for s in (1, -1):
            cc = baixo([(x, y * s)], g)[0]
            p.torno([(0, c['z'][0] - 0.38), (r * 0.6, c['z'][0] - 0.3), (r, c['z'][0] + 0.05), (r, c['z'][0] + 0.5), (0, c['z'][0] + 0.5)], mat, 20, cc)
    # Panels that close the two free sides.
    r0, r1, y, zb = b['painel']
    s = lambda r: math.degrees(math.asin(y / r))
    for g in (90, 270):
        p.placa(horario(girar(arco(r1, -s(r1), s(r1), 2) + arco(r0 - 1.6, s(r0 - 1.6), -s(r0 - 1.6), 2), g)), zb, 13.4, mat, (), 0.35, 3)
        for l in (-1.6, 1.6):  # little windows of the drum
            p.placa([(13.9, 8.4), (14.2, 8.4), (14.2, 9.9), (13.9, 9.9)], l - 0.35, l + 0.35, M['motor_escuro'] if 'motor_escuro' in M else mat, (), 0.02, 1, matriz=perfil(g))
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        # Latch: frame, sloped tongue with its two slots and the small keys inside them.
        moldura = [(13.6, -yb), (xb - 0.7, -yb), (xb, -yb + 1.4), (xb, yb - 1.4), (xb - 0.7, yb), (13.6, yb), (13.6, ya + 0.15), (xa + 0.12, ya + 0.15), (xa + 0.12, -ya - 0.15), (13.6, -ya - 0.15)]
        p.placa(rot(moldura), 9.9, 13.4, mat, (), 0.3, 2)
        p.placa(rot(retangulo(xa - 0.3, xb - 0.05, -yb + 0.9, yb - 0.9)), 11.6, 13.4, mat, (), 0.2, 1)
        fendas = [horario([(s * v, u) for u, v in ((13.6, f0 + 0.75), (17.2, f0 + 0.75), (17.2, f1 + 0.75), (13.6, f1 + 0.75))]) for s in (1, -1)]
        lingua = [(12.1, -ya), (xa - 0.8, -ya), (xa, -ya + 0.9), (xa, ya - 0.9), (xa - 0.8, ya), (12.1, ya)]
        ob = p.placa(rot(lingua), 0, 3.0, mat, [rot([(v, u) for u, v in f]) for f in fendas], 0.25, 2)
        for v in ob.data.vertices:
            v.co.z += 6.15 + max(0.0, abs(v.co.x) - 12.3) * 0.62
        p.placa(rot(retangulo(12.6, xa - 0.6, -ya + 0.4, ya - 0.4)), 9.4, 10.4, mat, (), 0.1, 1)
        for s in (1, -1):
            y0, y1 = sorted((s * (f0 + 0.95), s * (f1 + 0.55)))
            p.placa([(13.6, 7.6), (15.4, 8.3), (15.9, 9.3), (15.9, 10.0), (13.6, 10.0)], y0, y1, mat, (), 0.15, 2, matriz=perfil(g))
    # Three stickers and the six small pins between them.
    r0, r1, ab = b['adesivo']
    rp, desvio, r = b['pinos']
    for g in (60, 180, 300):
        p.adesivo(horario(baixo(arco(r1, -ab, ab, 2) + arco(r0, ab, -ab, 2), g))[::-1], z0 - 0.02, M['adesivo_base'], uv_de(MEIO_BASE, 1, -1), True)
        for l in (-1, 1):
            p.torno([(0, z0 - 0.3), (r * 0.7, z0 - 0.2), (r, z0 + 0.1), (r, z0 + 0.4), (0, z0 + 0.4)], mat, 20, baixo([(rp, 0)], g + 60 + l * desvio)[0])
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
