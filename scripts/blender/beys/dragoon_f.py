"""Dragoon F, A-25: Dual Dragon ring (white over red polycarbonate), Eight Wide disk, Left SG and Fantom Grip
Base, from dragoon-f.json. The x axis runs along the chip arms and the base latches."""
import math

import bpy
from mathutils import Matrix

from comum import uv_de
from draciel_f import horario
from draciel_s import solido
from dragoon_v import cortar
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave

LADOS = (1, -1)
MEIO_ANEL, MEIO_BASE = 22.5, 13.5  # half side of the sticker sheets, in mm


def recortar(ob, mat, *cortes):
    """Cuts pockets [(outline, z0, z1)] out of one solid."""
    corte = Peca('corte')
    for q, z0, z1 in cortes:
        corte.placa(horario(q), z0, z1, mat, (), 0.01, 1)
    cortar(ob, corte)


def recuar(q, d):
    """Moves an outline inward (d > 0) or outward, along the bisector of each corner."""
    q, n, saida = horario(q), len(q), []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = q[i - 1], q[i], q[(i + 1) % n]
        u, v = (bx - ax, by - ay), (cx - bx, cy - by)
        lu, lv = math.hypot(*u), math.hypot(*v)
        nx, ny = -u[1] / lu - v[1] / lv, u[0] / lu + v[0] / lv
        k = d * 2 / max(nx * nx + ny * ny, 0.8)
        saida.append((bx + nx * k, by + ny * k))
    return saida


def fazer_anel(F, M):
    a, mat, verm = F['anel'], M['corpo'], M['vermelho']
    t, n = a['z'], {k: a['z'] + v for k, v in a['niveis'].items()}
    ri, (sx, sy), rs, (r0, r1) = a['raio_vao'], a['parafuso']['em'], a['parafuso']['raio'], a['parafuso']['aro']
    p = Peca('anel')
    volta = [0, -90, -180, -270]
    quatro = lambda q: [horario(girar(q, g)) for g in volta]
    contorno = horario([v for g in volta for v in girar(a['contorno'], g)])
    contorno = suave(contorno, 3, 30)
    furos = [circulo(r0 - 0.02, 40, girar([(sx, sy)], g)[0]) for g in volta]
    chapa = p.placa(contorno, n['fundo'], n['chapa'], mat, [circulo(ri, 128), *furos], 0.28, 3)
    # Raised pads beside the arms carry the pointed end of two of the stickers.
    calcos = [p.placa(horario(girar(a['calco_alto'], g)), t + 0.3, n['chapa'] - 0.06, mat, (), 0.12, 2) for g in (90, -90)]
    azuis = [(g, a['adesivos']['azul'][0 if g in (0, -180) else 1]) for g in volta]
    piso = n['adesivo']
    for alvo in (chapa, *calcos):
        recortar(alvo, mat, *[(girar(recuar(q, -0.14), g), piso - 0.04, n['chapa'] + 1) for g, q in azuis])
    for g, q in azuis:
        p.adesivo(girar(horario(q), g), piso, M['adesivo_anel'], uv_de(MEIO_ANEL, 1))
    recortar(chapa, mat, *[(q, n['chapa'] - 0.75, n['chapa'] + 1) for q in quatro(suave(a['mascara'], 2, 25))])
    for g in volta:
        rot = lambda q: horario(girar(q, g))
        alto = lambda q, z, b=0.2, passos=2, s=3: p.placa(suave(rot(q), s, 30), n['chapa'] - 0.5, z, mat, (), b, passos)
        alto(a['labio'], n['labio'], 0.24, 3)
        alto(a['trilho'], n['chapa'] + 0.32, 0.16)
        for q in a['nervuras']:
            alto(q, n['chapa'] + 0.34, 0.15)
        alto(a['mascara_lente'], n['chapa'] - 0.12, 0.2, 3)
        alto(a['degrau'], n['chapa'] + 0.3, 0.16)
        # Wing: frame around the green sticker.
        p.placa(horario(a['asa']), n['chapa'] - 0.3, n['chapa'] + 0.42, mat, [horario(a['janela_asa'])], 0.13, 2, matriz=Matrix.Rotation(math.radians(g), 4, 'Z'))
        p.adesivo(rot(a['adesivos']['verde']), n['chapa'] + 0.03, M['adesivo_anel'], uv_de(MEIO_ANEL, 1))
        # Block that goes down to the disk outside the red ring, with its small ledge.
        p.placa(rot(a['bloco'] + arco(15.5, 120, 139)), t + 0.1, n['fundo'] + 0.3, mat, (), 0.22, 2)
        p.placa(rot(arco(17.62, 124, 134) + arco(16.6, 134, 124)), t + 0.55, t + 2.6, mat, (), 0.18, 2)
        p.placa(circulo(2.3, 40, girar([(sx, sy)], g)[0]), t + 1.75, n['fundo'] + 0.06, mat, (), 0.1, 1)  # closes the screw from below
        # Red screw head with its slot, inside the round frame.
        c = girar([(sx, sy)], g)[0]
        p.torno([(r0, n['chapa'] - 0.6), (r1, n['chapa'] - 0.6), (r1, n['labio'] - 0.2), (r1 - 0.22, n['labio']), (r0 + 0.2, n['labio']), (r0, n['labio'] - 0.2)], mat, 48, c)
        fenda = [(c[0] + u, c[1] + v) for u, v in girar(retangulo(-rs * 0.93, rs * 0.93, -0.19, 0.19), g - 40)]
        p.placa(circulo(rs, 48, c), t + 2.0, n['labio'] - 0.32, verm, [fenda], 0.16, 2)
        p.placa(circulo(rs - 0.05, 40, c), t + 2.0, n['labio'] - 0.62, verm, (), 0.05, 1)
    # Bars over the chip arms.
    for g in (90, -90):
        rot = lambda q: horario(girar(q, g))
        p.placa(suave(rot(a['barra']), 3, 40), t + 1.5, n['barra'], mat, (), 0.38, 3)
        p.placa(rot(a['pe']), t + 0.3, n['labio'], mat, (), 0.22, 2)
        p.placa(rot(a['calco_baixo']), t + 0.3, t + 2.7, mat, (), 0.15, 2)
        p.placa(rot(retangulo(-5.4, -4.0, 8.7, 9.55)), t + 1.2, n['labio'] - 0.15, mat, (), 0.15, 2)
        x, y, w = a['botao']
        p.placa(rot([(x + u, y + v) for u, v in girar(retangulo(-w, w, -w, w), -25)]), t + 2.5, t + 5.3, mat, (), 0.28, 3)
    # Inner white wall that holds the red ring.
    p.torno([(ri, t + 0.25), (12.85, t + 0.25), (12.85, n['fundo'] + 0.3), (ri, n['fundo'] + 0.3)], mat, 128)
    # Red polycarbonate: flat ring and the four fins that come out under the hooks.
    v = a['policarbonato']
    (v0, v1), (z0, z1, z2) = v['anel'], v['z']
    p.placa(circulo(v1, 160), t + z0, t + z1, verm, [circulo(v0, 128)], 0.2, 2)
    for g in volta:
        q = suave(horario(girar(v['barbatana'], g)), 3, 32)
        p.placa(q, t + z0 - 0.02, t + z2, verm, (), 0.22, 3)
        c = girar([(0, 15.2)], g)[0]
        p.placa(circulo(0.95, 32, c), t + z0 - 0.01, t + z1 + 0.2, verm, (), 0.18, 2)
    for g in (0, 180):  # lugs through the gaps of the white wall
        p.placa(horario(girar(retangulo(-0.9, 0.9, 12.15, 13.4), g)), t + 0.12, t + 1.9, verm, (), 0.15, 2)
    return p.juntar()


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.4), (r - 0.4, z0 + 0.4), (r - 0.4, z0), (r - 0.1, z0), (r, z0 + 0.2), (r, z1 - 0.45), (r - 0.13, z1 - 0.13), (r - 0.42, z1), (rs + 0.12, z1), (rs, z1 - 0.1), (rs, z1 - 0.25), (0, z1 - 0.25)], mat, 128)
    marcas = [circulo(0.95, 28, girar([(5.6, 0)], g)[0]) for g in (90, 28, -28, 152, -152, -90)]
    p.placa(circulo(r - 0.35, 96), z0 + 0.12, z0 + 0.5, mat, [*marcas, girar(retangulo(-4.2, 4.2, -1.3, 1.3), 90)], 0.08, 1)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.21, M['adesivo_chip'], uv_de(128, rs / 128))
    a = math.degrees(math.asin(w / rb))
    for lado in (0, 180):
        rot = lambda q: horario(girar(q, lado))
        p.placa(rot([(6, -w), *arco(rb, -a, a), (6, w)]), zb - 1.3, zb, mat, (), 0.18, 2)
        p.placa(rot(retangulo(r - 0.7, r + 0.55, -w - 0.45, w + 0.45)), zb - 1.22, zb - 0.12, mat, (), 0.2, 2)
    return p.juntar()


def fazer_disco(F, M):
    d, mat = F['disco'], M['disco']
    (z0, z1), r, rr = d['z'], d['raio'], d['rebaixo']
    p = Peca('disco')
    k = d['contorno_canto']
    fora = [q for i in range(8) for q in arco(r, 45 * i - k, 45 * i + k, k)]
    # The hole of each side lug bites the rim.
    fx, gr, gb = d['furo_orelha']
    abre = math.degrees(math.asin(gr / rr)) + 0.15
    meia = arco(rr, abre, 180 - abre, 2.5) + [(-fx - math.cos(math.radians(t)) * gr, math.sin(math.radians(t)) * gr) for t in range(80, -81, -10)]
    dentro = meia + girar(meia, 180)
    dentro = [q for i, q in enumerate(dentro) if math.dist(q, dentro[i - 1]) > 0.02]
    p.placa(fora, z0, z1, mat, [dentro], 0.4, 3)
    p.torno([(rr - 0.45, z0 + 0.75), (rr + 0.3, z0 + 0.15), (rr + 0.3, z1 - 0.15), (rr - 0.45, z1 - 0.75)], mat, 144)
    e = 0.45  # the spokes sit a little below the rim
    fy, fr, fb = d['furo']
    ox, ow = d['orelha']
    for s in (0, 180):
        rot = lambda q: horario(girar(q, s))
        a0 = math.degrees(math.atan2(d['suporte'][-1][1], d['suporte'][-1][0]))
        janelas = [rot(suave(q, 3, 35)) for q in (d['janela'], [(-x, y) for x, y in d['janela']][::-1])]
        p.placa(rot(suave(d['suporte'], 2, 30) + arco(rr + 0.2, a0, 180 - a0)), z0 + e, z1 - e, mat, [*janelas, circulo(fr, 32, girar([(0, fy)], s)[0])], 0.3, 3)
        p.placa(circulo(fb, 40, girar([(0, fy)], s)[0]), z0 + e - 0.1, z1 - e + 0.1, mat, [circulo(fr + 0.02, 32, girar([(0, fy)], s)[0])], 0.1, 2)
        p.placa(rot([(ox, 0.4 - ow), (ox + 0.12, 0.12 - ow), (ox + 0.4, -ow), (15.9, -ow), (16.4, -ow - 0.25), (16.9, -ow - 0.9), (17.4, -ow - 0.9), (18.2, -1.5), (18.2, 1.5), (17.4, ow + 0.9), (16.9, ow + 0.9), (16.4, ow + 0.25), (15.9, ow), (ox + 0.4, ow), (ox + 0.12, ow - 0.12), (ox, ow - 0.4)]), z0 + e - 0.05, z1 - e + 0.05, mat, [circulo(gr, 32, girar([(fx, 0)], s)[0])], 0.25, 3)
    recortar(p.objs[1], mat, *[(circulo(gr, 32, girar([(fx, 0)], s)[0]), z0 - 1, z1 + 1) for s in (0, 180)])
    for s in (0, 180):
        c = girar([(fx, 0)], s)[0]
        p.placa(circulo(gb, 40, c), z0 - 0.03, z1 + 0.03, mat, [circulo(gr, 32, c)], 0.1, 2)
    for i in range(8):  # ejector marks at the corners
        if i % 4:
            p.placa(circulo(0.62, 24, girar([(17.55, 0)], 45 * i)[0]), z0 - 0.04, z0 + 0.3, mat, (), 0.06, 1)
    return p.juntar(d['giro'])


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2), rt, rs = n['z'], n['raio_tambor'], n['raio_tampa']
    p = Peca('nucleo')
    # Pinion with ten round teeth, hanging in the middle of the dome.
    rp, rq, zp = n['pinhao']
    dentes = []
    for i in range(10):
        g = 36 * i
        dentes += arco(rq, g - 14, g - 6, 4) + arco(rp, g - 4, g + 12, 5)
    p.placa(horario(dentes), zp, z0 + 0.3, mat, (), 0.25, 2)
    p.torno([(0, zp - 0.5), (2.6, zp - 0.5), (2.9, zp - 0.25), (2.9, zp + 0.6), (0, zp + 0.6)], mat, 48)
    # Drum: lower half cut flat beside the wings, with the sunken L of left spin.
    tambor = p.placa(circulo(rt, 128), z0, z1 - 1.15, mat, (), 0.22, 2)
    corte = Peca('corte')
    letra = lambda q: horario([(v, u) for u, v in q])  # in the plane of the wall: x goes up
    for s in (0, 180):
        corte.placa(letra([(-1.35, 1.75), (-1.35, -1.65), (1.45, -1.65), (1.45, -0.75), (-0.4, -0.75), (-0.4, 1.75)]), -0.45, 1, mat, (), 0.03, 1, matriz=eixos(247 + s, rt, z0 + 3.5, 90) @ Matrix.Diagonal((1, -1, 1, 1)))
    cortar(tambor, corte)
    p.placa(circulo(rt - 0.85, 96), z1 - 1.3, z1 + 0.2, mat, (), 0.1, 1)
    # Cap: four notches, and under it the ramps that the launcher grips.
    tampa = []
    for g in (18, 108, 198, 288):
        tampa += arco(rs, g + 6, g + 72) + arco(rs - 0.75, g + 74, g + 93)
    p.placa(horario(tampa), z1, z2, mat, (), 0.2, 2)
    p.adesivo(circulo(n['adesivo'] - 0.45, 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, n['adesivo'] / 124))
    ax, ay = n['asa']
    for s in (0, 180):
        rot = lambda k: horario(girar(k, s))
        p.placa(rot(arco(rt + 0.85, 52, 88) + arco(rt - 0.3, 92, 46)), z1 - 1.9, z1 - 0.75, mat, (), 0.25, 2)
        p.placa(rot(arco(rt + 0.6, 112, 150) + arco(rt - 0.3, 156, 110)), z1 - 1.9, z1 - 0.75, mat, (), 0.25, 2)
        # Round wing in the middle and one hooked plate on each side of it.
        ponta = [(ax - ay + math.cos(math.radians(t)) * ay, math.sin(math.radians(t)) * ay) for t in range(-75, 76, 15)]
        p.placa(rot([(8.2, -ay), (ax - ay, -ay), *ponta, (ax - ay, ay), (8.2, ay)]), z0 + 0.6, z0 + 5.8, mat, (), 0.35, 3)
        for l in LADOS:
            p.placa(rot([(6.5, l * 2.5), (10.9, l * 2.5), (10.9, l * 5.0), (7.2, l * 5.4)]), z0 + 1.0, z0 + 2.2, mat, (), 0.25, 2)
            p.placa(rot([(9.8, l * 2.56), (10.84, l * 2.56), (10.84, l * 4.94), (9.8, l * 4.94)]), z0 - 0.3, z0 + 2.0, mat, (), 0.25, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    p = Peca('base')
    verm = M['vermelho']
    travas = lambda q: [horario(girar(q, g)) for g in (0, 180)]
    espelhos = lambda q: [horario([(sx * x, sy * y) for x, y in q]) for sx in LADOS for sy in LADOS]
    # Hard rubber grip shaft, stepped, with its fine vertical ribs.
    p.torno([tuple(q) for q in b['borracha']], verm, 96)
    nr, rr, r0, r1 = b['ranhuras']
    dentes = []
    for i in range(nr):
        g = 360 / nr * i
        dentes += arco(rr, g - 4.6, g + 4.6, 5) + arco(rr - 0.16, g + 5.6, g + 360 / nr - 5.6, 5)
    p.placa(horario(dentes), r0, r1, verm, (), 0.08, 1)
    # Dome with four shallow steps, ring of small teeth and collar.
    cupula = p.torno([tuple(q) for q in b['cupula']], mat, 128)
    a0, a1, abre0, abre1 = b['arcos_cupula']
    recortar(cupula, mat, *[(arco(a1, g + abre0, g + abre1) + arco(a0, g + abre1, g + abre0), 0, 5.15) for g in (0, 90, 180, 270)])
    nd, d0, d1, dz0, dz1 = b['dentes']
    volta = []
    for i in range(nd):
        g = 360 / nd * i
        volta += arco(d1, g - 1.75, g + 1.75, 2) + arco(d0, g + 2.0, g + 360 / nd - 2.0, 3)
    p.placa(horario(volta), dz0, dz1 + 0.1, mat, [circulo(7.0, 72)], 0.1, 1)
    p.torno([tuple(q) for q in b['colar']], mat, 128)
    # Plate with the seats of the four stickers.
    rc, zc0, zc1 = b['chapa']
    t0, t1, w0, w1 = b['trava']
    chapa = p.placa(circulo(rc, 160), zc0, zc1, mat, [circulo(7.3, 72), *travas(retangulo(t0, t1, -w0, w0))], 0.38, 3)
    recortar(chapa, mat, *[(suave(q, 3, 32), zc0 - 1, zc0 + 0.3) for q in espelhos(b['rebaixo'])])
    for q in espelhos(b['adesivo']):
        p.adesivo(suave(q, 3, 32), zc0 + 0.27, M['adesivo_base'], uv_de(MEIO_BASE, 1, -1), True)
    # Rim, with the gap of the two latches, and its six tabs.
    aro = p.torno([tuple(q) for q in b['aro']], mat, 160)
    recortar(aro, mat, *[(q, 0, 30) for q in travas(retangulo(14.0, 20, -b['botao'][0] - 0.25, b['botao'][0] + 0.25))])
    ri, rm, re, meia, za = b['aba']
    for g in range(0, 360, 45):
        if g % 180:
            nivel = lambda r, z, m: [(x, y, z) for x, y in arco(r, g - m, g + m, 3) + arco(ri, g + m, g - m, 3)]
            solido(p, [nivel(rm, za, meia - 0.4), nivel(re, za + 0.55, meia), nivel(re, z1 - 0.05, meia)], mat, 0.2, 2)
    # Latches: box that comes out of the dome, posts at its end, tongue with its slot and the bent button.
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot([(6.9, 0.05 - w1), (t0, 0.05 - w1), (t0, w1 - 0.05), (6.9, w1 - 0.05)]), 8.72, zc1, mat, (), 0.25, 2)
        for s in LADOS:
            y = s * (w0 + w1) / 2
            p.placa([(6.9, 8.65), (t0, 8.75), (14.6, 9.05), (15.5, 9.05), (15.5, 11.6), (6.9, 11.6)], -(w1 - w0) / 2, (w1 - w0) / 2, mat, (), 0.16, 2, matriz=perfil(g, y))
            c = girar([(15.2, y)], g)[0]
            p.torno([(0, 8.8), (0.32, 8.85), (0.54, 9.05), (0.54, 12.6), (0, 12.6)], mat, 28, c)
        fenda = [(t0 + 0.3, -0.85), (12.0, -0.85), *[(12.0 + math.cos(math.radians(v)) * 0.85, math.sin(math.radians(v)) * 0.85) for v in range(-75, 76, 15)], (12.0, 0.85), (t0 + 0.3, 0.85)]
        p.placa(rot(retangulo(t0 - 0.6, 15.2, -3.05, 3.05)), 10.9, 11.7, mat, [rot(fenda)], 0.14, 2)
        for s in LADOS:
            p.torno([(0, 10.82), (0.55, 10.82), (0.62, 10.9), (0.62, 11.2), (0, 11.2)], mat, 24, girar([(12.0, s * 1.95)], g)[0])
        p.placa([tuple(q) for q in b['botao'][1:]], -b['botao'][0], b['botao'][0], mat, (), 0.3, 3, matriz=perfil(g))
        # Inside: rails of the wing, as in the Fortress Base of the same generation.
        for s in LADOS:
            p.placa(rot([(9.6, s * 1.6), (14.4, s * 1.6), (14.4, s * 3.7), (9.6, s * 3.7)]), 11.4, z1 - 0.7, mat, (), 0.2, 2)
            p.placa(rot([(9.2, s * 5.4), (15.2, s * 4.9), (15.2, s * 5.7), (9.4, s * 6.2)]), 11.0, z1 - 0.4, mat, (), 0.2, 2)
    p.torno([(7.2, 10.6), (9.9, 10.6), (9.9, 11.9), (9.6, 12.2), (9.3, 12.2), (9.3, 11.3), (7.2, 11.3)], mat, 96)  # seat of the Spin Gear
    p.placa(circulo(6.9, 64), 6.0, 6.4, mat, (), 0.05, 1)  # floor of the dome, over the shaft
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
