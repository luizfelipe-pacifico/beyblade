"""Draciel S, A-14: Cross Spike ring, Eight Balance disk, Right SG and SG Metal Ball Base, from draciel-s.json.
The x axis runs along the chip arms and the base latches; the free balls of the base sit on the y axis."""
import math

import bmesh
import bpy

from comum import dobro, uv_de
from draciel_f import abrir, fechar, fazer_disco, horario, rampa, virar
from dragoon_v import cortar
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave

espelho = lambda q: [(-x, y) for x, y in q]
LADOS = (1, -1)


def solido(p, aneis, mat, borda=0.15, passos=2):
    """Faceted solid through outlines of the same count [(x, y, z)], from the lowest up, with round edges."""
    bm = bmesh.new()
    voltas = [[bm.verts.new(q) for q in a] for a in aneis]
    for a, b in zip(voltas, voltas[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(voltas[0][::-1])
    bm.faces.new(voltas[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if borda:
        vivas = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(18)]
        bmesh.ops.bevel(bm, geom=vivas, offset=borda, segments=passos, profile=0.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    return p._guardar(me, mat)


def altura(q, z):
    return [(x, y, z(x, y) if callable(z) else z) for x, y in q]


def contorno_anel(a, folga=1.0):
    q = []
    for i in range(8):
        meia = a['bico' if i % 2 == 0 else 'placa']
        q += girar([(x * folga, y * folga) for x, y in espelho(meia)[::-1] + meia][::-1], 45 * i - 90)
    return horario(q)


# Sticker sheet of the ring in local millimeters: the M of the beak on the left, the orange window on the right.
uv_folha = lambda x, y: ((x - 3.5) / 14 + 0.5, (y - 17.8) / 14 + 0.5)


def fazer_bico(p, a, mat, st, t, braco):
    b, antes = a['bico_alto'], len(p.objs)
    lado = lambda q, s: horario(q if s > 0 else espelho(q))
    p.placa(fechar(b['corpo']), t + 0.9, t + 1.85, mat, (), 0.2, 2)
    # Cap: a chevron with its ridge towards the head and the slope towards the tip.
    capa, crista = fechar(b['capa']), fechar(b['crista'])
    solido(p, [altura(capa, t + 1.3), altura(capa, lambda x, y: t + 1.95 + (24.4 - y) * 0.09), altura(crista, lambda x, y: t + 3.2 - abs(x) * 0.12)], mat, 0.16)
    # Head: a gable with the sticker on its two slopes.
    teto = lambda x, y: t + b['teto'][0] - (y - 15) * b['teto'][1] - abs(x) * b['teto'][2]
    fora = b['cabeca']
    for s in LADOS:
        meia = lado([(0, fora[0][1]), *fora, (0, fora[-1][1])], s)
        ob = p.placa(meia, t + 1.2, t + 3, mat, (), 0.07, 1)
        rampa(ob, t + 2, lambda x, y: teto(x, y) - t - 3)
        m = b['adesivo']
        rampa(p.adesivo(lado([(0, m[0][1]), *m, (0, m[-1][1])], s), t + 0.03, st, lambda co: uv_folha(co[0], co[1])), t, lambda x, y: teto(x, y) - t)
        # Flank: raised frame with the sunken window, and the wing below it.
        p.placa(lado(b['flanco'], s), t + 1.4, t + 2.5, mat, [lado(b['janela'], s)], 0.12, 2)
        rampa(p.placa(lado(b['asa'], s), t + 0.8, t + 1.75, mat, (), 0.16, 2), t + 1.3, lambda x, y: (4.0 - abs(x)) * 0.14)
    if braco:
        for s in LADOS:
            rampa(p.placa(lado(b['calha'], s), t + 0.9, t + 3.1, mat, (), 0.3, 3), t + 2, lambda x, y: (15 - y) * 0.45)
    else:
        q = b['travessa']
        rampa(p.placa(horario(q + espelho(q)[::-1]), t + 0.9, t + b['z_travessa'], mat, (), 0.38, 3), t + 2, lambda x, y: -max(0, y - 14.1) * 0.75)
    abrir(p, antes, fechar(a['bolso_bico']), t + 1.9)


def fazer_bloco(p, a, mat, st, t):
    b, antes = a['bloco'], len(p.objs)
    z0, vz, queda = b['topo']
    plano = lambda x, y: t + z0 - (y - vz) * queda
    base, topo = fechar(b['base']), fechar(b['cima'])
    solido(p, [altura(base, t + 0.9), altura(base, lambda x, y: max(t + 1.5, plano(x, y) - (1.7 if y < 14.5 else 1.1))), altura(topo, plano)], mat, 0.22, 3)
    m = fechar(b['adesivo'])
    # Shallow seat of the sticker.
    corte = Peca('corte')
    solido(corte, [altura([(x * 1.04, 15.7 + (y - 15.7) * 1.05) for x, y in m], lambda x, y: plano(x, y) - 0.16), altura([(x * 1.04, 15.7 + (y - 15.7) * 1.05) for x, y in m], lambda x, y: plano(x, y) + 1)], mat, 0)
    cortar(p.objs[-1], corte)
    rampa(p.adesivo(m, t + 0.03, st, lambda co: uv_folha(co[0] + 7, co[1])), t, lambda x, y: plano(x, y) - 0.16 - t)
    p.placa(fechar(b['degrau']), t + 0.9, t + 1.75, mat, (), 0.18, 2)
    abrir(p, antes, fechar(a['bolso_placa']), t + 1.5)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, ri, ra, abre = a['z'], a['raio_vao'], a['assento'], a['calco']
    p = Peca('anel')
    vao = horario(dobro(arco(ri, abre, 180 - abre) + arco(ra, 180 - abre, 180 + abre)))
    bolsos = [girar(fechar(a['bolso_bico' if i % 2 == 0 else 'bolso_placa']), 45 * i - 90) for i in range(8)]
    marcas = []
    for g in (0, 180):  # three slits under the beaks of the ball side
        for q in a['fendas']:
            marcas.append(horario(girar(q, g)))
    chapa = p.placa(contorno_anel(a), t + 0.05, t + 1.15, mat, [vao, *bolsos, *marcas], 0.2, 2)
    corte = Peca('corte')
    for g in (90, -90):  # round mark under the beaks of the arms
        corte.placa(circulo(2.1, 40, girar([(0, 19.6)], g)[0]), t - 1, t + 0.22, mat, (), 0.02, 1)
    cortar(chapa, corte)
    p.torno([(ri + 0.05, t + 0.9), (ri + 1.6, t + 0.9), (ri + 1.6, t + 1.75), (ri + 0.35, t + 1.75), (ri + 0.05, t + 1.45)], mat, 128)
    for i in range(8):
        antes = len(p.objs)
        if i % 2:
            fazer_bloco(p, a, mat, st, t)
        else:
            fazer_bico(p, a, mat, st, t, i % 4 == 0)
        virar(p, antes, 45 * i)
    (b0, b1, ab), zb = a['barra'], a['z_barra']
    for g in (0, 180):
        p.placa(horario(girar(arco(b1, -ab, ab, 2) + arco(b0, ab, -ab, 2), g)), t + 1.0, zb, mat, (), 0.35, 3)
        for s in LADOS:
            # Pad beside the chip arm, with the round pin and the catch.
            p.placa(horario(girar(arco(ri + 0.6, s * 17, s * abre) + arco(ra, s * abre, s * 17), g)), t + 0.3, t + 1.7, mat, (), 0.15, 1)
            r, ang = a['pino_redondo']
            c = girar([(r, 0)], g + s * ang)[0]
            p.torno([(0, t + 1.5), (0.95, t + 1.5), (0.95, t + 2.0), (0.72, t + 2.15), (0.8, t + 2.6), (0.75, t + 2.95), (0.45, t + 3.3), (0, t + 3.42)], mat, 28, c)
            r, ang = a['trava']
            x, y = girar([(r, 0)], s * ang)[0]
            p.placa(horario(girar([(x - 0.75, y - s * 0.6), (x + 0.75, y - s * 0.6), (x + 0.75, y + s * 0.35), (x + 0.45, y + s * 0.6), (x - 0.75, y + s * 0.6)], g)), t + 1.5, t + 3.9, mat, (), 0.2, 2)
    return p.juntar()


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), r, rs, w, rb, zb = c['z'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['raio_braco'], c['z_braco']
    p = Peca('chip')
    p.torno([(0, z0 + 0.4), (r - 0.4, z0 + 0.4), (r - 0.4, z0), (r - 0.1, z0), (r, z0 + 0.2), (r, z1 - 0.5), (r - 0.15, z1 - 0.15), (r - 0.45, z1), (rs + 0.15, z1), (rs, z1 - 0.12), (rs, z1 - 0.3), (0, z1 - 0.3)], mat, 128)
    p.placa(circulo(r - 0.35, 96), z0 + 0.12, z0 + 0.5, mat, [circulo(1.15, 28, girar([(5.1, 0)], g)[0]) for g in (90, 45, -45, 135, -135)], 0.08, 1)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv_de(128, rs / 128))
    a = math.degrees(math.asin(w / rb))
    rf, hf = c['furo']
    for lado in (0, 180):
        rot = lambda q: horario(girar(q, lado))
        p.placa(rot([(6, -w), *arco(rb, -a, a), (6, w)]), zb - 1.3, zb, mat, [rot(circulo(hf, 24, (rf, 0)))], 0.18, 2)
        p.placa(rot(circulo(hf + 0.3, 24, (rf, 0))), zb - 1.25, zb - 0.9, mat, (), 0.02, 1)
        p.placa(rot(retangulo(r - 0.7, r + 0.55, -w - 0.5, w + 0.5)), zb - 1.3, zb - 0.12, mat, (), 0.2, 2)
    return p.juntar()


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2), rt, rs, (gx, gy, lado, quina) = n['z'], n['raio_tambor'], n['raio_tampa'], n['chapas']
    p = Peca('nucleo')
    # Pinion that hangs from the gear, as in the photo of the open Spin Gear.
    rp, rq, zp = n['pinhao']
    dentes = []
    for i in range(10):
        g = 36 * i
        dentes += arco(rq, g - 14, g - 6, 4) + arco(rp, g - 4, g + 12, 5)
    p.placa(horario(dentes), zp, z0 - 1.2, mat, (), 0.2, 2)
    p.torno([(0, z0 - 1.5), (5.4, z0 - 1.5), (5.8, z0 - 1.1), (5.8, z0 + 0.4), (0, z0 + 0.4)], mat, 72)
    q = [(gx, 3.6), (gx, lado), (quina, lado), (lado, quina), (lado, gy), (3.6, gy)]
    for sx in LADOS:
        for sy in LADOS:
            p.placa(horario([(sy * y, sx * x) for x, y in q]), z0, z0 + 1.35, mat, (), 0.28, 2)
    p.torno([(0, z0 + 0.3), (6.5, z0 + 0.3), (6.5, z0 + 1.4), (rt, z0 + 1.4), (rt, z1 - 0.2), (rt - 0.2, z1), (0, z1)], mat, 96)
    p.torno([(0, z1), (rs, z1), (rs, z2 - 0.2), (rs - 0.2, z2), (0, z2)], mat, 96)
    p.adesivo(circulo(n['adesivo'], 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, n['adesivo'] / 124))
    ax, ay = n['asa']
    for s in (0, 180):
        rot = lambda k: horario(girar(k, s))
        p.placa(rot([(8.4, -ay), (ax - ay, -ay), *[(ax - ay + math.cos(math.radians(t)) * ay, math.sin(math.radians(t)) * ay) for t in range(-75, 76, 15)], (ax - ay, ay), (8.4, ay)]), z0 + 1.0, z0 + 3.9, mat, (), 0.3, 2)
        p.placa(rot([(8.2, 2.6), (9.9, 2.6), (9.9, 4.6), (8.2, 4.6)]), z0 + 1.2, z0 + 3.4, mat, (), 0.25, 2)
        p.placa(horario(rot(arco(rt + 0.75, 212, 262) + arco(rt - 0.3, 264, 208))), z1 - 1.5, z1 - 0.1, mat, (), 0.3, 2)
        p.placa(horario(rot(arco(rt + 0.55, 272, 318) + arco(rt - 0.3, 322, 270))), z1 - 2.6, z1 - 1.2, mat, (), 0.3, 2)
    return p.juntar()


def octogono(apotema, z):
    r = apotema / math.cos(math.radians(22.5))
    return [(math.cos(math.radians(22.5 + 45 * i)) * r, math.sin(math.radians(22.5 + 45 * i)) * r, z) for i in range(8)]


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    (at, zt), (ap, zp), (as_, zs), (ar, zr) = b['octogonos']  # top of the pyramid, its foot, end of the shelf, rim
    p = Peca('base')
    capsula = lambda u0, fim, w: [(u0, -w), *[(fim - w + math.cos(math.radians(t)) * w, math.sin(math.radians(t)) * w) for t in range(-90, 91, 9)], (u0, w)]
    bolas = lambda q: [horario(girar(q, g)) for g in (90, -90)]
    travas = lambda q: [horario(girar(q, g)) for g in (0, 180)]
    rtubo, rb, rh, rg, zb = b['tubo']
    tubos = [girar([(rtubo, 0)], g)[0] for g in (45, 135, 225, 315)]
    ub, wb = b['bolso']
    corpo = solido(p, [octogono(at, zt), octogono(ap, zp), octogono(as_, zs), octogono(ar, zr), octogono(ar, z1)], mat, 0.22, 2)
    # Seams along the edges of the octagon: wide on the pyramid, fine on the shelf and the rim.
    k = 1 / math.cos(math.radians(22.5))
    corte = Peca('corte')
    for g in range(8):
        r0, h0, r1, h1 = at * k + 0.45, zt + 0.5, ap * k, zp
        n = math.hypot(r1 - r0, h1 - h0)
        nx, nz = -(h1 - h0) / n, (r1 - r0) / n  # into the part
        a = 22.5 + 45 * g
        corte.placa([(r0 - nx, h0 - nz), (r1 - nx, h1 - nz), (r1 + nx * 0.5, h1 + nz * 0.5), (r0 + nx * 0.5, h0 + nz * 0.5)], -0.28, 0.28, mat, (), 0.01, 1, matriz=perfil(a))
        f = 0.33
        corte.placa([(ap * k - 0.3, zp - 1), (ar * k + 1, zp - 1), (ar * k + 1, z1 + 1), (ar * k - f, z1 + 1), (ar * k - f, zr + 0.15), (as_ * k - 0.12, zs + f), (ap * k - 0.3, zp + f)], -0.13, 0.13, mat, (), 0.01, 1, matriz=perfil(a))
    cortar(corpo, corte)
    corte = Peca('corte')
    zi = b['z_piso']
    corte.placa([q[:2] for q in octogono(b['vao'], 0)], zi, 30, mat, (), 0.05, 1)
    zo = zi - 0.95  # wider seat for the plates of the Spin Gear
    corte.torno([(0, zt + 1.1), (b['poco'], zt + 1.1), (b['poco'], zo + 0.1), (0, zo + 0.1)], mat, 64)
    corte.placa(circulo(b['assento'], 64), zo, zi + 1, mat, (), 0.02, 1)
    for q in bolas(capsula(8.0, ub, wb)):
        corte.placa(q, 0, 30, mat, (), 0.02, 1)
    v0, v1, w0, w1 = b['trava']
    for g in (0, 180):  # latch: opening in the pyramid with the dark room behind it, and the gap in the rim
        sala = zt + 1.17
        corte.placa([(7.5, sala), (v0, sala), (v0, -1), (v1, -1), (v1, 20), (7.5, 20)], -w0, w0, mat, (), 0.02, 1, matriz=perfil(g))
        corte.placa(horario(girar(retangulo(v1 - 0.5, 22, -w1, w1), g)), -1.5, 21, mat, (), 0.02, 1)
    for c in tubos:
        corte.placa(circulo(rh, 40, c), 0, 30, mat, (), 0.02, 1)
        corte.placa(circulo(rg, 40, c), 0, zb + 1.0, mat, (), 0.02, 1)
    for g in range(0, 360, 45):
        if g % 180:  # notch between the two teeth of each side
            corte.placa(circulo(b['entalhe'][1], 32, girar([(b['entalhe'][0], 0)], g)[0]), 0, 30, mat, (), 0.02, 1)
    cortar(corpo, corte)
    # Ribs that follow the seams of the pyramid, on the faces beside the balls and the latches.
    for g in range(8):
        for s in LADOS:
            n = math.hypot(ap - at, zp - zt)
            ux, uz = (ap - at) / n, (zp - zt) / n
            r0, h0 = at + ux * 0.9, zt + uz * 0.9
            r1, h1 = ap - ux * 0.25, zp - uz * 0.25
            faixa = [(r0, h0), (r0 + uz * 0.24, h0 - ux * 0.24), (r1 + uz * 0.24, h1 - ux * 0.24), (r1, h1), (r1 - uz * 0.5, h1 + ux * 0.5), (r0 - uz * 0.5, h0 + ux * 0.5)]
            lado = lambda r: s * (r * math.tan(math.radians(22.5)) - 0.72)
            if g % 4 == 0 and lado(ap) * s < w0 + 0.3:
                continue
            ob = p.placa(faixa, -0.19, 0.19, mat, (), 0.1, 2, matriz=perfil(45 * g))
            a = math.radians(45 * g)
            for v in ob.data.vertices:  # lean along the edge of the face
                r = v.co.x * math.cos(a) + v.co.y * math.sin(a)
                v.co.x += -math.sin(a) * lado(r)
                v.co.y += math.cos(a) * lado(r)
    # Teeth of the rim.
    ad, t0, t1, zd = b['dentes']
    for g in range(0, 360, 45):
        if g % 180 == 0:
            continue
        for s in LADOS:
            # Seen from below each tooth has a sloped foot.
            fora = lambda r, m: horario([(ar - 0.6, s * (t0 - m)), (r, s * (t0 + 0.2)), (r, s * (t1 - 0.25)), (ar - 0.6, s * (t1 + m))])
            nivel = lambda r, z, m: [(x, y, z) for x, y in girar(fora(r, m), g)]
            solido(p, [nivel(ad - 0.55, zd, 0), nivel(ad, zd + 0.55, 0.1), nivel(ad, z1, 0.1)], mat, 0.14, 2)
    # Ball pockets: rounded wall in a U; the steel ball shows behind the tongue.
    uf, wf, zu = b['bolso_fora']
    for q in bolas(capsula(ap - 1.4, uf, wf) + capsula(ap - 1.4, ub, wb)[::-1]):
        p.placa(q, zu, zs + 0.5, mat, (), 0.6, 4)
    u, re, ze = b['bola']
    for s in LADOS:
        p.torno([(0, ze - re), *[(math.sin(math.radians(t)) * re, ze - math.cos(math.radians(t)) * re) for t in range(10, 180, 10)], (0, ze + re)], M['aco'], 40, (0, s * u))
        p.placa(horario(girar(retangulo(8.5, ub - 0.2, -1.2, 1.2), 90 * s)), ze + re - 0.05, zi + 1.1, mat, (), 0.1, 1)
    for q in bolas(retangulo(8.1, 8.9, -wb - 0.3, wb + 0.3)):  # back wall that keeps the ball in its pocket
        p.placa(q, zt + 0.8, zi - 1.0, mat, (), 0.05, 1)
    for c in tubos:
        p.placa(circulo(rb, 56, c), zb, zs + 0.5, mat, [circulo(rg - 0.05, 48, c)], 0.55, 4)
        p.placa(circulo(rg + 0.3, 48, c), zb + 0.55, zi + 0.6, mat, [circulo(rh, 48, c)], 0.12, 2)
    # Stepped dome: collar with the tip, skirt opened around the four studs, and the two tongues.
    p.torno([tuple(q) for q in b['colar']], mat, 96)
    saia = p.torno([tuple(q) for q in b['saia']], mat, 96)
    corte = Peca('corte')
    rc, rv = b['botoes']
    for g in (45, 135, 225, 315):
        corte.placa(circulo(rv, 36, girar([(rc, 0)], g)[0]) , 0, zt + 0.02, mat, (), 0.02, 1)
    cortar(saia, corte)
    for g in (45, 135, 225, 315):
        c = girar([(rc + 0.15, 0)], g)[0]
        p.torno([(0, zt - 0.85), (0.4, zt - 0.75), (0.68, zt - 0.45), (0.78, zt - 0.05), (0.78, zt + 0.3), (0, zt + 0.3)], mat, 28, c)
    l0, l1, h0, h1, za, zb1, zc = b['lingua']
    for g in (90, -90):
        nivel = lambda k, z: [(*girar([(x, y)], g)[0], z(x)) for x, y in ((l0, -h0 - k), (l1, -h1 - k), (l1, h1 + k), (l0, h0 + k))]
        baixo = lambda x: za + (zb1 - za) * (x - l0) / (l1 - l0)
        solido(p, [nivel(-0.12, baixo), nivel(0.12, lambda x: zc)], mat, 0.16, 2)
    # Metal tip, with the small dimple of the mold.
    p.torno([tuple(q) for q in b['ponta']], M['aco'], 64)
    # Latches: flat tongue with its slot, and the bent button that closes the rim.
    fenda = [(v0 + 0.5, -0.85), (13.0, -0.85), *[(13.0 + math.cos(math.radians(t)) * 0.85, math.sin(math.radians(t)) * 0.85) for t in range(-75, 76, 15)], (13.0, 0.85), (v0 + 0.5, 0.85)]
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(retangulo(9.4, 15.4, -w0 + 0.75, w0 - 0.75)), zi - 0.4, zi + 0.4, mat, [rot(fenda)], 0.12, 2)
        p.placa([tuple(q) for q in b['botao'][1:]], -b['botao'][0], b['botao'][0], mat, (), 0.28, 3, matriz=perfil(g))
        for s in LADOS:  # small steps beside the button
            p.placa(rot([(14.0, s * (w0 - 0.75)), (15.35, s * (w0 - 0.75)), (15.35, s * (w0 + 0.05)), (14.0, s * (w0 + 0.05))]), zi - 0.6, zi + 0.4, mat, (), 0.08, 1)
    # Inside, as in the Fortress Base of the same family: rails of the Spin Gear wings and the block of the latch.
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        for s in LADOS:
            p.placa(rot([(10.6, s * 1.6), (14.8, s * 1.6), (14.8, s * 3.4), (11.0, s * 3.4), (10.6, s * 3.0)]), zi + 0.2, z1 - 1.0, mat, (), 0.2, 2)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
