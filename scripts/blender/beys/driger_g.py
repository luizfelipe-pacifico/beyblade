"""Driger G: chip, attack ring (Triple Tiger), engine gear and base (First Clutch Base), from driger-g.json."""
import math

import bmesh
from mathutils import Matrix

from comum import dobro, fazer_disco, uv_de
from pecas import Peca, arco, circulo, eixos, girar, retangulo, suave


def alargar(q, d):
    """Moves every side of the outline outward by d (inward when negative)."""
    n, s = len(q), 1 if sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q))) > 0 else -1
    saida = []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = q[i - 1], q[i], q[(i + 1) % n]
        n1, n2 = (by - ay, ax - bx), (cy - by, bx - cx)
        l1, l2 = math.hypot(*n1) or 1, math.hypot(*n2) or 1
        n1, n2 = (n1[0] / l1, n1[1] / l1), (n2[0] / l2, n2[1] / l2)
        k = s * d / max(1 + n1[0] * n2[0] + n1[1] * n2[1], 0.5)
        saida.append((bx + (n1[0] + n2[0]) * k, by + (n1[1] + n2[1]) * k))
    return saida


def editar(obs, planos=(), mover=None, tirar=False):
    """Cuts the meshes along vertical planes [(point, normal)] and then moves the vertices."""
    for ob in obs:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for (x, y), (nx, ny) in planos:
            r = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(x, y, 0), plane_no=(nx, ny, 0), clear_outer=tirar)
            if tirar:
                bmesh.ops.edgenet_fill(bm, edges=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
        for v in bm.verts if mover else ():
            v.co.z = mover(*v.co)
        bm.to_mesh(ob.data)
        bm.free()


def fazer_anel(F, M):
    a, mat = F['anel'], M['corpo']
    k, (z0, zb, za, zv) = a['escala'], a['z']  # bottom, band, blue plate, red plate
    zp, piso = a['z_garra'], a['z_piso']
    px = lambda n: [(x * k, y * k) for x, y in a[n]]
    p = Peca('anel')
    # --- One claw; the ring is this sector three times.
    garra, azul, vermelho = suave(px('garra'), 2), suave(px('azul'), 2), suave(px('vermelho'), 2)
    (cx, cy), meio = a['quadro']
    uv = lambda co: ((co[0] / k - cx) / meio / 2 + 0.5, (co[1] / k - cy) / meio / 2 + 0.5)
    fundo = 0.2  # the stickers lie in a pocket with a raised rim
    for contorno, adesivo, z, b0 in ((garra, vermelho, zv, piso), (alargar(azul, 0.33), azul, za, piso + 0.06)):
        p.placa(contorno, b0, z - fundo, mat, (), 0.08, 1)
        p.placa(contorno, z - fundo - 0.1, z, mat, [alargar(adesivo, 0.04)], 0.1, 2)
        p.adesivo(adesivo, z - fundo + 0.03, M['adesivo_anel'], uv)
    p.placa(alargar(suave(px('parede'), 2), 0.12), zp, zv - 0.03, mat, (), 0.35, 3)
    p.placa(px('crista'), zv - 1.2, zv + 0.28, mat, (), 0.25, 3)
    x, y = a['pino'][:2]
    p.torno([(0, zv + 0.22), (0.2, zv + 0.17), (0.32, zv - 0.05), (0, zv - 0.05)], mat, 16, (x * k, y * k))
    curvos, azuis = [*p.objs[:3], *p.objs[6:]], p.objs[3:6]
    p.placa(alargar(suave(px('rampa'), 2), 0.08), zp, zv - 0.06, mat, (), 0.3, 2)
    rampa = p.objs[-1]
    # The claw top bends twice: a gentle slope and then the steep nose. The blue tail stays level.
    (q1, n1, k1), (q2, n2, k2) = [((d[0] * k, d[1] * k), (d[2], d[3]), d[4]) for d in a['dobras']]
    queda = lambda x, y, q, n, kk: kk * max(0, (x - q[0]) * n[0] + (y - q[1]) * n[1])
    (fx, fy), fi = [v * k for v in a['chama'][:2]], a['chama'][2]
    desce = lambda x, y, z: z if z < piso - 0.3 else z - queda(x, y, q1, n1, k1) - queda(x, y, q2, n2, k2)
    editar(curvos, [(q1, n1), (q2, n2)], desce)
    editar(azuis, [(q1, n1)], lambda x, y, z: z if y < fy - (x - fx) * fi else desce(x, y, z))
    editar([rampa], (), lambda x, y, z: z if z > piso - 0.5 else z + a['rampa_z'][0] + max(0, a['rampa_z'][1] * k - x) * a['rampa_z'][2])
    # Head of the tiger, with the open jaw, and the small steps of the side.
    for nome, base, topo, b in (('nervura', z0 + 0.1, piso + 0.2, 0.15), ('cabeca', z0 + 0.15, zv - 0.15, 0.3), ('testa', zb, zv + 0.12, 0.25), ('queixo_cima', z0 + 0.22, zv - 0.5, 0.25), ('queixo_baixo', zb - 0.3, zv - 0.75, 0.25),
                                ('aba_cabeca', z0 + 0.5, z0 + 2.1, 0.2), ('aba_garra', z0 + 0.4, z0 + 2.7, 0.25), ('cauda', z0 + 0.06, za - 0.3, 0.25), ('orelha', z0 + 0.2, piso + 0.2, 0.25)):
        p.placa(suave(px(nome), 2), base, topo, mat, (), b, 2)
    olho = suave(px('amarelo'), 2)
    p.placa(alargar(olho, 0.3), zv - 0.3, zv - 0.02, mat, [alargar(olho, 0.02)], 0.1)
    p.adesivo(olho, zv - 0.1, M['adesivo_anel'], uv)
    x, y, r = [v * k for v in a['parafuso'][:3]]
    p.torno([(0, zv - 0.75), (r, zv - 0.75), (r, zb - 0.2), (0, zb - 0.2)], mat, 40, (x, y))
    meia = lambda s: [(x + u, y + v) for u, v in girar(arco(r, 6.5, 173.5, 8), a['parafuso'][3] + (0 if s > 0 else 180))]
    for s in (1, -1):
        p.placa(meia(s), zv - 0.95, zv - 0.4, mat, (), 0.28, 3)
    # Marks of the mold, seen from below: ejector pins and the date ring.
    for x, y, r, z in a['pinos_molde']:
        p.torno([(0, z - 0.07), (r - 0.06, z - 0.07), (r, z), (r, z + 0.2), (0, z + 0.2)], mat, 20, (x * k, y * k))
    x, y, r = a['data']
    for raio in (r, r * 0.52):
        p.torno([(raio - 0.16, z0 - 0.06), (raio, z0 - 0.06), (raio, z0 + 0.1), (raio - 0.16, z0 + 0.1)], mat, 32, (x * k, y * k))
    r0, r1, g0, g1 = a['moldura']
    p.placa(arco(r1, g0, g1) + arco(r0, g1, g0), zb - 0.2, zb + 0.16, mat, [suave(arco(r1 - 0.55, g0 + 3.5, g1 - 1.5) + arco(r0 + 0.55, g1 - 5, g0 + 2.5), 2)], 0.13)
    for ob in list(p.objs):
        for g in (120, 240):
            me = ob.data.copy()
            me.transform(Matrix.Rotation(math.radians(g), 4, 'Z'))
            novo = ob.copy()
            novo.data = me
            ob.users_collection[0].objects.link(novo)
            p.objs.append(novo)
    # --- What goes all around: the band and the seat of the chip.
    polar = [q for s in (0, -120, -240) for q in ([(r * k * math.cos(math.radians(g + s)), r * k * math.sin(math.radians(g + s))) for g, r in _passos(a['faixa'])])]
    p.placa(polar, z0, zb, mat, [circulo(a['raio_janela'], 128)], 0.25)
    j0, j1 = a['janela']
    ra, rj = a['raio_assento'], a['raio_janela']
    for s in (0, 180):
        p.placa(suave(girar(arco(rj + 0.5, j1 - 180, j0) + arco(ra, j0 - 5, j1 - 175), s), 1), z0 + 0.05, zb - 1.0, mat, (), 0.25)
    return p.juntar(-a['eixo'])


def _passos(l):
    """Polar outline [(angle, radius)] with one point every 3 degrees."""
    saida = []
    for (a, r), (b, q) in zip(l, l[1:]):
        n = max(1, round(abs(b - a) / 3))
        saida += [(a + (b - a) * i / n, r + (q - r) * i / n) for i in range(n)]
    return saida


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f, rf, ra = b['furo'], b['face'], b['aba']
    (c0, zc0), (c1, zc1) = b['cone']
    p = Peca('base')
    # Cup: flat face with the hole of the collar, and its wall, notched at the foot.
    zn = b['z_segmento'][0] - 1.0
    cortes = sorted((90 + s + lado * c) % 360 for s in (0, 180) for lado in (1, -1) for c in b['cortes'])
    for g0, g1 in zip(cortes, [*cortes[1:], cortes[0] + 360]):
        p.placa(arco(rf, g0 + 1.5, g1 - 1.5) + arco(rf - 0.7, g1 - 1.5, g0 + 1.5), zn - 0.02, zc0 + 0.4, mat, (), 0.04, 1)
    p.torno([(f + 0.15, z0), (rf - 0.8, z0), (rf - 0.35, z0 + 0.12), (rf - 0.08, z0 + 0.4), (rf, z0 + 0.8), (rf, zn), (rf - 0.6, zn), (rf - 0.6, zc0 + 0.6), (rf - 1.3, zc0 + 0.6), (rf - 1.4, z0 + 1.5), (f, z0 + 1.5), (f, z0 + 0.15)], mat, 160)
    p.torno([(f, z0 + 1.4), (f + 0.6, z0 + 1.4), (f + 0.6, z0 + 3.4), (f, z0 + 3.4)], mat, 96)
    # Cone and rim: flat on the two sides that carry the boxes.
    corte = b['corte']
    antes = len(p.objs)
    p.torno([(c0 - 0.6, zc0 - 0.05), (c0, zc0), (c1, zc1), (ra - 0.35, zc1 + 0.2), (ra, zc1 + 0.55), (ra, z1 - 0.35), (ra - 0.3, z1), (ra - 1.0, z1), (ra - 1.25, z1 - 0.3), (ra - 1.3, zc1 + 1.5), (c0 - 0.5, zc0 + 1.3)], mat, 192)
    editar(p.objs[antes:], [((corte, 0), (1, 0)), ((-corte, 0), (-1, 0))], None, True)
    for g in b['nos']:
        p.torno([(0, -0.45), (0.3, -0.38), (0.48, 0), (0.48, 0.5), (0, 0.5)], mat, 20)
        p.objs[-1].data.transform(eixos(g, ra + 0.02, zc1 + 0.75, 90) @ Matrix.Rotation(math.pi, 4, 'X'))
    for s in (0, 180):
        g = lambda q: girar(q, s)
        # Side boxes, in two steps, with the teeth of the clutch on the outside.
        (x1, y1, h1), (x2, y2, h2) = b['caixa']
        p.placa(g(suave(_canto(rf - 0.6, x1, y1, 0.9), 1)), h1, z1 - 0.2, mat, (), 0.45, 3)
        p.placa(g(suave(_canto(rf - 0.6, x2, y2, 0.7), 1)), h2, h1 + 0.6, mat, (), 0.4, 3)
        for y in b['dentes']:
            p.placa(g([(x1 - 0.5, y - 0.95), (x1 + 1.0, y - 0.7), (x1 + 1.3, y - 0.45), (x1 + 1.3, y + 0.45), (x1 + 1.0, y + 0.7), (x1 - 0.5, y + 0.95)]), h1 + 1.0, h1 + 2.8, mat, (), 0.3, 3)
        # Latches: the lip over three blocks.
        g = lambda q: girar(q, s + 90)
        t = b['trava']
        labio = [(rf - 0.9, -t['meia']), (t['raio'] - 0.7, -t['meia']), (t['raio'] - 0.15, -t['meia'] + 0.5), (t['raio'] + 0.12, 0), (t['raio'] - 0.15, t['meia'] - 0.5), (t['raio'] - 0.7, t['meia']), (rf - 0.9, t['meia'])]
        p.placa(g(suave(labio, 4)), *t['z'], mat, (), 0.55, 4)
        for y in (-t['no'], t['no']):
            p.torno([(0, t['z'][0] - 0.38), (0.25, t['z'][0] - 0.32), (0.42, t['z'][0] - 0.05), (0.42, t['z'][0] + 0.3), (0, t['z'][0] + 0.3)], mat, 20, g([(t['raio'] - 1.15, y)])[0])
        for y0, y1, r, z in t['blocos']:
            p.placa(g([(rf - 0.8, y0), (r, y0), (r, y1), (rf - 0.8, y1)]), t['z'][1] - 0.35, z, mat, (), 0.4, 3)
        # Ring segments around the foot of the cup, and the notches between them.
        for lado in (1, -1):
            for g0, g1 in b['segmentos']:
                q = arco(rf + 0.95, 90 + s + lado * g0, 90 + s + lado * g1) + arco(rf - 0.4, 90 + s + lado * g1, 90 + s + lado * g0)
                p.placa(q, *b['z_segmento'], mat, (), 0.35, 3)
    # Stickers: seen from below, so x is mirrored.
    meio = b['quadro']
    uv = lambda co: ((-co[0] / meio + 1) / 2, (co[1] / meio + 1) / 2)
    altura = lambda x, y, z: zc0 + (min(math.hypot(x, y), c1) - c0) * (zc1 - zc0) / (c1 - c0) - 0.05
    face, flanco = suave(b['azul'], 3), suave(b['vermelho'], 3)
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        if sx > 0:
            p.adesivo([(x, y * sy) for x, y in face], z0 - 0.03, M['adesivo_base'], uv, True)
        p.adesivo([(x * sx, y * sy) for x, y in flanco], zc0, M['adesivo_base'], uv, True)
        # Cut in a grid so that it follows the cone.
        grade = [((v, 0), (1, 0)) for v in range(-20, 21)] + [((0, v), (0, 1)) for v in range(-20, 21)]
        editar(p.objs[-1:], grade, altura)
    # Inside: floor with the seat of the engine gear and the rails of its wings (as in the Dranzer G base).
    p.placa(circulo(c0 - 0.4, 96), zc0 + 0.35, zc0 + 1.2, mat, [dobro([(11.9, -3.2), (11.9, 3.2), *arco(9.9, 22, 158)])], 0.2)
    for g in b['trilhos']:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.9, 17.6, s * 3.6 - 0.5, s * 3.6 + 0.5), g), zc0 + 1, z1 - 1.4, mat, (), 0.2)
            p.placa(girar(retangulo(10.3, 11.7, s * 6.6 - 0.8, s * 6.6 + 0.8), g), zc0 + 1, z1 - 0.9, mat, (), 0.2)
        p.placa(girar(retangulo(14.8, 18.8, -0.6, 0.6), g + 90), zc1 + 0.3, z1 - 1.0, mat, (), 0.2)
    return p.juntar(b['giro'])


def _canto(x0, x1, y, r):
    """Rectangle with the two outer corners rounded."""
    canto = lambda cx, cy, a: [(cx + math.cos(math.radians(a + t)) * r, cy + math.sin(math.radians(a + t)) * r) for t in range(0, 91, 18)]
    return [(x0, -y), *canto(x1 - r, -y + r, -90), *canto(x1 - r, y - r, 0), (x0, y)]


def fazer_chip(F, M):
    """Same chip as the other G beys, with the square catches and the clips seen under this one."""
    c, mat = F['chip'], M['corpo']
    k, (z0, z1), zg = c['mm_px'], c['z'], c['z_gancho']
    p, r, rs, w = Peca('chip'), c['raio'] * k, c['raio_adesivo'] * k, c['meia_largura'] * k
    r0, r1, abre = c['gancho'][0] * k, c['gancho'][1] * k, c['gancho'][2]
    p.torno([(0, z0 + 0.35), (r - 0.75, z0 + 0.35), (r - 0.65, z0 + 0.05), (r - 0.5, z0), (r - 0.25, z0), (r, z0 + 0.25), (r, z1 - 0.35), (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv_de(128, k))
    for s in (0, 180):
        g = lambda q: girar(q, s)
        p.placa(g(retangulo(r - 0.4, r0 + 0.6, -w, w)), z0 + 0.3, z1 - 0.75, mat, (), 0.2)
        p.placa(g(arco(r1, -abre, abre, 2) + arco(r0, abre * 1.02, -abre * 1.02, 2)), z1 - 1.3, zg, mat, (), 0.4, 3)
        g0, r2, r3 = c['presilha']
        p.placa(g(arco(r3, -g0, g0) + arco(r2, g0, -g0)), z0 - 1.05, z0 + 0.7, mat, (), 0.45, 3)
        for y in (-1, 1):  # square catches beside the arms
            x, m = c['trinco']
            p.placa(g([(x - m, y * w * 0.9), (x + m, y * w * 0.9), (x + m * 0.8, y * (w + 1.15)), (x - m * 0.8, y * (w + 1.15))]), z0 + 0.4, z1 - 0.75, mat, (), 0.25, 3)
    return p.juntar(0)


def fazer_motor(F, M):
    """Right Engine Gear, metal semi-flat, from motor-3q.jpg."""
    m, mat, aco = F['motor'], M['motor'], M['aco']
    p = Peca('motor')
    (_, zp), (c0, c1), (n0, n1), (t0, tm, t1), (s0, s1) = m['z_ponta'], m['z_colar'], m['z_pescoco'], m['z_tambor'], m['z_tampa']
    rp, rc, rn, rt, rs = (m[f'raio_{n}'] for n in ('ponta', 'colar', 'pescoco', 'tambor', 'tampa'))
    p.torno([(0, 0), (1.0, 0), (1.12, 0.1), (1.15, 0.6), (rp - 0.35, 0.75), (rp, 1.2), (rp, zp), (0, zp)], aco, 64)
    # Collar with a chamfer and the two notches where the clutch bites.
    e = m['entalhe']
    boca = lambda r: dobro(arco(r, 16, 164) + arco(r - 1.0, 168, 192))
    p.torno([(0, c0), (rc - 1.15, c0), (rc - 0.95, c0 + 0.08), (rc - 1.0, c0 + 1), (0, c0 + 1)], aco, 72)
    p.placa(girar(boca(rc), e), c0 + 0.04, c0 + 2.4, aco, (), 0.85, 1)
    p.placa(girar(boca(rc - 0.01), e), c0 + 1.1, c1, aco, (), 0.2, 2)
    p.torno([(0, c1 - 0.1), (3.2, c1 - 0.1), (3.2, n0 + 0.1), (0, n0 + 0.1)], aco, 32)
    p.torno([(0, n0), (rn - 0.2, n0), (rn, n0 + 0.2), (rn, n1), (0, n1)], mat, 72)
    # Drum in two bands: the lower one is narrower, the upper one has four flat ribs.
    p.torno([(0, t0), (rt - 0.6, t0), (rt - 0.35, t0 + 0.25), (rt - 0.35, tm - 0.1), (rt, tm), (rt, tm + 0.35), (rt - 0.15, tm + 0.45), (rt - 0.15, t1 - 0.25), (rt - 0.5, t1), (rt - 0.6, s0 + 0.2), (0, s0 + 0.2)], mat, 96)
    p.torno([(0, s0), (rs - 0.35, s0), (rs - 0.1, s0 + 0.2), (rs - 0.1, s1 - 0.25), (rs - 0.35, s1), (rs - 0.75, s1), (rs - 0.9, s1 - 0.15), (0, s1 - 0.15)], mat, 96)
    p.torno([(0, s1 - 0.2), (0.7, s1 - 0.2), (0.6, s1), (0, s1 + 0.05)], M['corpo'], 24)
    for g in (60, 180, 300):  # lobes of the cap, down to the drum
        p.placa(arco(rs + 0.15, g - 17, g + 17) + arco(rs - 0.6, g + 17, g - 17), t1 - 0.1, s1 - 0.05, mat, (), 0.2)
    for s in (0, 180):
        g = lambda q: girar(q, s)
        for a in (68, 248):  # locks for the bit chip clips
            p.placa(arco(m['raio_garra'], a - 27 + s / 2, a + 27 + s / 2) + arco(rt - 0.4, a + 27 + s / 2, a - 27 + s / 2), t1 - 0.75, t1 + 0.1, mat, (), 0.3)
        asa, ta = m['asa'], m['z_asa']
        p.placa(g(retangulo(rt - 1.2, asa, -2.7, 2.7)), ta[0], ta[0] + 1.2, mat, (), 0.3)
        p.placa(g(retangulo(rt - 1.2, asa - 0.6, -2.3, 2.3)), ta[0] + 1, ta[1], mat, (), 0.25)
        p.placa(g(retangulo(rt - 1.2, asa - 3.0, -3.3, 3.3)), ta[0] + 1, ta[0] + 3, mat, (), 0.25)
        p.placa(g(retangulo(rt - 1.2, asa - 0.6, -2.3, 2.3)), ta[0] - 1.35, ta[0] + 0.2, mat, (), 0.25)
        p.placa(g(arco(rt - 0.4, -35, 35) + arco(rn - 0.3, 35, -35)), t0 - 1.75, t0 + 0.2, mat, (), 0.25)
        p.torno([(0, ta[0] - 2.1), (0.8, ta[0] - 2.1), (1.1, ta[0] - 1.9), (1.1, ta[0] - 1.3), (0, ta[0] - 1.3)], aco, 24, g([(asa - 1.9, 0)])[0])
    return p.juntar(m['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
