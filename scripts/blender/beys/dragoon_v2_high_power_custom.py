"""Dragoon V2 High Power Custom: Spike Dragon over the RC Flat Base, from dragoon-v2-high-power-custom.json."""
import json
import math
import os

import bmesh
import bpy

import dragoon_v2 as v2
from comum import dobro, plano, uv_de
from dragoon_v2 import Peca, cupula, polar, recuar
from pecas import arco, circulo, girar, perfil, retangulo

V2 = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dragoon-v2.json')))
asen = lambda y, r: math.degrees(math.asin(y / r))
setor = lambda r0, r1, a0, a1, passo=3: arco(r1, a0, a1, passo) + arco(r0, a1, a0, passo)


def _mais(nome, ob):
    """A part of the Dragoon V2 that goes on receiving solids."""
    p = Peca(nome)
    p.objs.append(ob)
    return p


def _subir(ob, dz):
    ob.data.transform(__import__('mathutils').Matrix.Translation((0, 0, dz)))
    return ob


def fazer_anel(F, M):
    a = F['anel']
    p = _mais('anel', v2.fazer_anel({**V2, 'anel': {**V2['anel'], 'raio_aro': a['raio_aro']}}, M))
    # Underside: one flat land with four round-ended channels.
    zr, z0, rj = V2['anel']['z'][0], V2['anel']['z'][2], V2['anel']['raio_janela']
    r0, r1, trechos = a['canaletas']
    m, e = (r0 + r1) / 2, (r1 - r0) / 2
    furos = []
    for s in (0, 180):
        for g0, g1 in trechos:
            g0, g1 = g0 + s, g1 + s
            ponta = lambda g, vira: [(polar(m, g)[0] + x, polar(m, g)[1] + y) for x, y in girar(circulo(e, 24), g + vira)[1:12]]
            furos.append(arco(r1, g0, g1) + ponta(g1, 0) + arco(r0, g1, g0) + ponta(g0, 180))
    p.placa(circulo(a['raio_aro'] - 0.1, 128), zr + 0.02, z0 + 0.1, M['corpo'], [circulo(rj + 0.04, 128), *furos], 0.18)
    # One roof for the hollows: the plates of the Dragoon V2 overlap in the same plane there.
    px = lambda q: plano(q, V2['anel']['centro'], V2['anel']['mm_px'])
    modulo = px(V2['anel']['modulo'])
    meia = px(V2['anel']['trecho_a']) + modulo + px(V2['anel']['trecho_b']) + girar(modulo, -90)
    p.placa(recuar(dobro(meia), 0.25), z0 - 0.09, z0 + 0.05, M['corpo'], [circulo(12.35, 96)], 0.03, 1)
    return _subir(p.juntar(0), F['sobe'])


def fazer_chip(F, M):
    p = _mais('chip', v2.fazer_chip(V2, M))
    r = F['chip']['raio_fundo']
    p.adesivo(circulo(r, 96), V2['chip']['z'][0] - 0.1, M['adesivo_chip_fundo'], uv_de(128, r / 126, -1), True)
    return _subir(p.juntar(0), F['sobe'])


TRACOS = {  # raised letters of the mold, strokes in a 1 × 1 box, y up
    'N': [(0, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 1)], 'I': [(0.5, 0, 0.5, 1)], '-': [(0.2, 0.5, 0.8, 0.5)], 'M': [(0, 0, 0, 1), (0, 1, 0.5, 0.4), (0.5, 0.4, 1, 1), (1, 1, 1, 0)],
    'H': [(0, 0, 0, 1), (1, 0, 1, 1), (0, 0.5, 1, 0.5)], 'T': [(0, 1, 1, 1), (0.5, 0, 0.5, 1)], 'A': [(0, 0, 0.5, 1), (0.5, 1, 1, 0), (0.25, 0.4, 0.75, 0.4)],
    'K': [(0, 0, 0, 1), (0, 0.4, 1, 1), (0.35, 0.6, 1, 0)], 'R': [(0, 0, 0, 1), (0, 1, 0.9, 1), (0.9, 1, 0.9, 0.5), (0.9, 0.5, 0, 0.5), (0.4, 0.5, 1, 0)],
    '2': [(0, 1, 1, 1), (1, 1, 1, 0.5), (1, 0.5, 0, 0.5), (0, 0.5, 0, 0), (0, 0, 1, 0)], '0': [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)],
    'C': [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0)], 'B': [(0, 0, 0, 1), (0, 1, 0.9, 1), (0.9, 1, 0.9, 0), (0.9, 0, 0, 0), (0, 0.5, 0.9, 0.5)], 'X': [(0, 0, 1, 1), (0, 1, 1, 0)], '.': [(0.4, 0.4, 0.6, 0.4)], ' ': [],
}


def relevo(p, texto, raio, angulo, passo, alto, z, mat):
    """Raised letters around the axis, top outward, read clockwise."""
    for i, c in enumerate(texto):
        g = angulo + ((len(texto) - 1) / 2 - i) * passo
        larg = math.radians(passo) * raio * 0.66
        for x0, y0, x1, y1 in TRACOS[c]:
            a, b = [(raio + (y - 0.5) * alto, (0.5 - x) * larg) for x, y in ((x0, y0), (x1, y1))]
            d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            nx, ny = -(b[1] - a[1]) / d * 0.07, (b[0] - a[0]) / d * 0.07
            p.placa(girar([(a[0] + nx, a[1] + ny), (a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny), (b[0] + nx, b[1] + ny)], g), z - 0.1, z + 0.1, mat, (), 0.03, 1)


def chanfrado(r0, r1, a0, a1, c=0.7):
    """Ring sector with the four corners cut."""
    g = lambda r: math.degrees(c / r)
    return [polar(r1 - c, a0)] + arco(r1, a0 + g(r1), a1 - g(r1)) + [polar(r1 - c, a1), polar(r0 + c, a1)] + arco(r0, a1 - g(r0), a0 + g(r0)) + [polar(r0 + c, a0)]


def fazer_disco(F, M):
    """Silver cover of the RC unit: a ten-sided plate with the four RC CONTROL SYSTEM stickers."""
    d, mat = F['disco'], M['prata']
    r, (z0, zb, zt), rt = d['raio'], d['z'], d['raio_topo']
    p = Peca('disco')
    dec = []
    for i in range(10):
        v, a, b = polar(r + 0.12, 36 * i), polar(r, 36 * i - 36), polar(r, 36 * i + 36)
        for q, t in ((a, 0.05), (a, 0.018), (b, 0.018), (b, 0.05)):
            dec.append((v[0] + (q[0] - v[0]) * t, v[1] + (q[1] - v[1]) * t))
    ri, re, j0, j1 = d['janela']
    furo = arco(re, j0, j1) + arco(ri, j1 + 2, j0 + 178) + arco(re, j0 + 180, j1 + 180) + arco(ri, j1 + 182, j0 + 358)
    rp, rf = d['parafuso']
    parafusos = [circulo(rf, 36, (0, s * rp)) for s in (1, -1)]
    p.placa(dec, z0, zb - 0.55, mat, [furo], 0.18, 2)
    p.placa([(x * 0.985, y * 0.985) for x, y in dec], zb - 0.7, zb, mat, [furo, *parafusos], 0.3, 3)
    (s0, s1), arcos = d['adesivos']['r'], d['adesivos']['arcos']
    recortes = [chanfrado(s0 - 0.12, s1 + 0.12, a - 0.4, b + 0.4) for a, b in arcos]
    p.placa(circulo(rt, 160), zb - 0.2, zt - 0.12, mat, [furo, *parafusos, *recortes], 0.14, 2)
    p.placa(circulo(rt - 0.55, 160), zt - 0.3, zt, mat, [furo, *parafusos, *recortes], 0.08, 1)
    for a, b in arcos:
        fora = chanfrado(s0 - 0.42, s1 + 0.42, a - 1.5, b + 1.5)
        p.placa(fora, zt - 0.1, zt + 0.1, mat, [chanfrado(s0 - 0.12, s1 + 0.12, a - 0.4, b + 0.4)], 0.08, 1)
        p.adesivo(chanfrado(s0, s1, a, b), zb + 0.06, M['adesivo_disco'], uv_de(24, 1))
    q0, q1, meia = d['placa']
    for s in (0, 180):
        fora = setor(q0, q1, s - meia, s + meia)
        p.placa(fora, zt - 0.1, zt + 0.13, mat, [recuar(fora, 0.16)], 0.05, 1)
        p.placa(recuar(fora, 0.36), zt - 0.1, zt + 0.13, mat, (), 0.05, 1)
    for s in (1, -1):
        c = (0, s * rp)
        fenda = [(0.5, 0.13), (0.13, 0.13), (0.13, 0.5), (-0.13, 0.5), (-0.13, 0.13), (-0.5, 0.13), (-0.5, -0.13), (-0.13, -0.13), (-0.13, -0.5), (0.13, -0.5), (0.13, -0.13), (0.5, -0.13)]
        p.placa(circulo(rf - 0.25, 36, c), zt - 1.3, zt - 0.62, M['aco'], [[(c[0] + x, c[1] + y) for x, y in fenda]], 0.25, 3)
        p.placa(circulo(rf - 0.1, 24, c), zt - 1.6, zt - 1.15, M['borracha'], (), 0.05, 1)
    rb, ab = d['bolinhas']
    for g in (90, 270, 0):
        for s in (-ab, ab):
            cupula(p, 0.42, zt - 0.02, zt + 0.3, mat, polar(rb, g + s), 18)
    relevo(p, 'TAKARA 2002 CHINA', 11.6, 0, 4.1, 0.95, zt + 0.15, mat)
    relevo(p, 'AT.BB2.TX.', 11.6, 180, 4.6, 0.95, zt + 0.15, mat)
    relevo(p, 'NI-MH', 14.4, 180, 4.6, 1.0, zt, mat)
    c = polar(17.2, 180)
    for g in (90, 210, 330):  # recycling mark
        for a, b, w in ((g - 38, g + 22, 0.16),):
            p.placa([(c[0] + x, c[1] + y) for x, y in setor(0.95 - w, 0.95 + w, a, b, 15)], zt - 0.1, zt + 0.1, mat, (), 0.03, 1)
        e, f, h = ((c[0] + u, c[1] + v) for u, v in (polar(0.5, g + 22), polar(1.4, g + 22), polar(1.0, g + 60)))
        p.placa([e, f, h], zt - 0.1, zt + 0.1, mat, (), 0.03, 1)
    return p.juntar(0)


def fazer_nucleo(F, M):
    """White cap that the launcher grabs, over a silver collar."""
    n, mat = F['nucleo'], M['casco']
    (z0, z1, z2), (rf, rv), ra = n['z'], n['raio'], n['adesivo']
    re, a0, a1 = n['aba']
    p = Peca('nucleo')
    p.torno([(0, z0), (n['colar'], z0), (n['colar'], z1 - 0.1), (n['colar'] - 0.1, z1), (0, z1)], M['prata'], 96)
    for s in (0, 180):
        p.placa(setor(7, re, a0 + s, a1 + s), z1 - 1.3, z1 + 0.25, M['prata'], (), 0.2, 2)
        p.placa(setor(7, re - 0.35, a1 + s - 1, a1 + s + 24), z1 - 1.6, z1 - 0.18, M['prata'], (), 0.15, 2)
    fora = [q for s in (0, 180) for q in arco(rf, s - 57, s + 57) + arco(rv, s + 59, s + 121)]
    p.placa(fora, z1, z2 - 0.05, mat, (), 0.3, 3)
    for s in (0, 180):  # catches at the ends of the two low sides
        for g in (57, 119):
            p.placa(setor(rv - 0.3, rf + 0.1, s + g, s + g + 5), z1, z2 - 0.3, mat, (), 0.15, 2)
    p.placa(circulo(ra + 0.25, 96), z2 - 0.2, z2, mat, (), 0.06, 1)
    p.adesivo(circulo(ra, 96), z2 + 0.02, M['adesivo_nucleo'], uv_de(128, ra / 124))
    return p.juntar(0)


def loft(p, secao, lim, n, mat):
    """Closed (radius, z) section swept around the axis between lim(radius) = (start, end), with flat ends."""
    bm = bmesh.new()
    fatias = []
    for j in range(n + 1):
        t = j / n
        fatias.append([bm.verts.new((*polar(r, lim(r)[0] + (lim(r)[1] - lim(r)[0]) * t), z)) for r, z in secao])
    m = len(secao)
    for a, b in zip(fatias, fatias[1:]):
        for i in range(m):
            bm.faces.new((a[i], a[(i + 1) % m], b[(i + 1) % m], b[i]))
    for f in (fatias[0], fatias[-1]):
        bm.faces.new(f)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat)


def faixa(p, linha, a0, a1, mat, uv, n=40):
    """Sticker bent over the shell; `linha` = (radius, z) from the inside out. Faces down."""
    bm = bmesh.new()
    v = [[bm.verts.new((*polar(r, a0 + (a1 - a0) * j / n), z)) for r, z in linha] for j in range(n + 1)]
    for a, b in zip(v, v[1:]):
        for i in range(len(linha) - 1):
            f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
            f.normal_update()
            if f.normal.z > 0:
                f.normal_flip()
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat, uv)


def botao(p, r, h, mat, em, z):
    """Small rivet facing down."""
    p.torno([(0, z - h), (r * 0.55, z - h * 0.85), (r * 0.88, z - h * 0.5), (r, z), (r, z + 0.5), (0, z + 0.5)], mat, 14, em)


def fazer_base(F, M):
    """Seen from below: x = seam and slots, y = the two gaps."""
    b, mat, baixo = F['base'], M['casco'], uv_de(20, 1, -1)
    p = Peca('base')
    # Rubber band and the lip of the shell.
    r, y0, y1 = b['borracha']
    p.torno([(r - 1.6, y0), (r - 0.5, y0), (r - 0.12, y0 + 0.2), (r, y0 + 0.6), (r, y1 - 0.45), (r - 0.12, y1 - 0.12), (r - 0.4, y1), (r - 1.6, y1)], M['borracha'], 160)
    p.torno([(17.4, 14.3), (18.9, 14.3), (19.5, 14.4), (19.75, 14.65), (19.78, 15.3), (19.6, 15.62), (19.2, 15.72), (19.2, y1 - 0.05), (17.4, y1 - 0.05)], mat, 160)
    p.placa(circulo(18, 120), 18.4, y1 - 0.1, mat, (), 0.1, 1)
    # Shell: four panels between the two gaps and the two seams.
    casco, vao, em = [tuple(q) for q in b['casco']], b['vao'], b['emenda']
    fino = [(x - 0.28 if x > 15.2 else x, z + (0.28 if z < 12 else 0)) for x, z in casco]
    for s in (0, 180):
        loft(p, casco, lambda q: (s + asen(em, q), s + 90 - asen(vao, q)), 40, mat)
        loft(p, casco, lambda q: (s + 90 + asen(vao, q), s + 180 - asen(em, q)), 40, mat)
        loft(p, fino, lambda q: (s - asen(em + 0.1, q), s + asen(em + 0.1, q)), 2, mat)
    pele = casco[3:8]

    def alt(q):
        for (x0, w0), (x1, w1) in zip(pele, pele[1:]):
            if x0 <= q <= x1:
                return w0 + (w1 - w0) * (q - x0) / (x1 - x0)
    ad = b['adesivo']
    (s0, s1), (a0, a1) = ad['r'], ad['arco']
    linha = [(q + 0.03, alt(q) - 0.03) for q in sorted({s0, s1, *[x for x, _ in pele if s0 < x < s1]})]
    for g0, g1 in ((a0, a1), (180 - a1, 180 - a0), (180 + a0, 180 + a1), (360 - a1, 360 - a0)):
        faixa(p, linha, g0, g1, M['adesivo_base'], baixo)
    for sx in (1, -1):
        for sy in (1, -1):
            for q in (16.05, 17.95):
                for x, y in ((math.sqrt(q * q - 1.3 ** 2), 1.3), (4.5, math.sqrt(q * q - 4.5 ** 2))):
                    botao(p, 0.3, 0.32, mat, (sx * x, sy * y), alt(q) + 0.03)
    # Face with the blue sticker: two C plates whose sides are the walls of the cavities.
    f, az = b['face'], [tuple(q) for q in b['azul']]
    raio = lambda q: math.hypot(*q)
    ang = lambda q: math.degrees(math.atan2(q[1], q[0]))
    curva = lambda q0, q1, raio_: arco(raio_, ang(q0), ang(q1), 2)[1:-1]
    dentro = [az[1], *curva(az[1], az[2], raio(az[1])), *az[2:10], *curva(az[9], az[10], raio(az[10])), az[10]]
    for s in (0, 180):
        chapa = arco(14.15, asen(vao + 0.06, 14.15) - 90, 90 - asen(vao + 0.06, 14.15), 2) + dentro
        azul = arco(13.9, asen(vao + 0.12, 13.9) - 90, 90 - asen(vao + 0.12, 13.9), 2) + dentro
        p.placa(girar(chapa, s), f, 15.0, mat, (), 0.08, 1)
        p.adesivo(girar(recuar(azul, 0.1), s), f - 0.03, M['adesivo_base'], baixo, True)
    # Gaps: saddle, arched cavity and the diamond grip.
    r0, r1, zs = b['sela']
    m0, m1, zm = b['malha']
    p.placa(circulo(15.2, 96), 14.6, 15.2, mat, (), 0.05, 1)
    for s in (90, 270):
        g = lambda q: girar(q, s)
        la = vao + 0.1
        p.placa(g(arco(r1, -asen(la, r1), asen(la, r1)) + arco(r0, asen(la, r0), -asen(la, r0))), zs, 15, mat, (), 0.25, 3)
        p.placa(g(arco(m1, -asen(la, m1), asen(la, m1)) + arco(m0 - 0.3, asen(la, m0), -asen(la, m0))), zm, 15, mat, (), 0.05, 1)
        for i in range(6):
            for j in range(8):
                x, y = m0 + 0.55 + i * 0.68, (j - 3.5) * 0.96 + (0.48 if i % 2 else 0)
                if abs(y) < la - 0.35 and math.hypot(x, y) < m1:
                    p.torno([(0, zm - 0.38), (0.17, zm - 0.33), (0.55, zm + 0.04), (0, zm + 0.04)], mat, 4, g([(x, y)])[0])
    # Tray, block with the charging slots, capsule and neck.
    bx, by, bc, bz = b['bandeja']
    p.placa([(bx, by - bc), (bx - bc, by), (bc - bx, by), (-bx, by - bc), (-bx, bc - by), (bc - bx, -by), (bx - bc, -by), (bx, bc - by)], bz, 15, mat, (), 0.05, 1)
    kx, ky, kz = b['bloco']
    fx0, fx1, fy, fr = b['fendas']
    fendas = [[(fx0, s * fy - fr), (fx1 - fr, s * fy - fr)] + [(fx1 - fr + x, s * fy + y) for x, y in girar(circulo(fr, 24), -90)[1:12]] + [(fx1 - fr, s * fy + fr), (fx0, s * fy + fr)] for s in (1, -1)]
    c = 0.75
    p.placa([(kx, c - ky), (kx, ky - c), (kx - c, ky), (c - kx, ky), (-kx, ky - c), (-kx, c - ky), (c - kx, -ky), (kx - c, -ky)], kz, bz + 0.1, mat, fendas, 0.32, 3)
    for s in (1, -1):
        # Dark well with the bent contact strip.
        p.placa(retangulo(fx0 - 0.5, fx1 + 0.2, s * fy - 1.15, s * fy + 1.15), bz - 0.3, bz - 0.12, M['borracha'], (), 0.05, 1)
        p.placa([(fx0 + 0.9, bz - 0.35), (fx0 + 1.5, bz - 0.85), (fx0 + 2.3, bz - 0.95), (fx0 + 2.9, bz - 0.4), (fx0 + 2.7, bz - 0.35), (fx0 + 2.2, bz - 0.8), (fx0 + 1.6, bz - 0.7), (fx0 + 1.1, bz - 0.3)], -0.85, 0.85, M['aco'], (), 0.05, 1, matriz=perfil(0, s * fy))
        for t in (1, -1):
            botao(p, 0.5, 0.3, mat, (s * b['rebites'][0], t * b['rebites'][1]), kz + 0.02)
    cx, cr, cz = b['capsula']
    lado = asen(cx - 0.35, cr)
    topo = arco(cr, 90 - lado, 90 + lado)
    y = topo[0][1]
    cap = [(cx, y - 0.75), *topo, (-cx, y - 0.75)]
    cap += [(-u, -v) for u, v in cap]
    p.placa(cap, cz, 15, mat, (), 0.35, 3)
    v = b['vermelho']
    (v0, v1), w = v['r'], v['meia']
    for s in (0, 180):
        p.adesivo(girar(arco(v1, 90 - asen(w, v1), 90 + asen(w, v1)) + arco(v0, 90 + asen(w - 0.1, v0), 90 - asen(w - 0.1, v0)), s), cz - 0.03, M['adesivo_base'], baixo, True)
    p.torno([tuple(q) for q in b['pescoco']], mat, 96)
    return p.juntar(0)


def fazer_ponta(F, M):
    p = Peca('ponta')
    p.torno([tuple(q) for q in F['ponta']], M['ponta'], 64)
    return p.juntar(0)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base, 'ponta': fazer_ponta}
