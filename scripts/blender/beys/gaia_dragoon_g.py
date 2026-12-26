"""Gaia Dragoon G, A-108. The eighteen-tooth sub-ring slips over the Dragon Saucer hub."""
import math

import bmesh
from comum import dobro, plano, uv_de
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave


def fazer_chip(F, M):
    """Bit chip whose arms run under two raised arcs, each with a pair of domed screws."""
    c, mat = F['chip'], M['corpo']
    k, (z0, z1), zg = c['mm_px'], c['z'], c['z_gancho']
    r, rs, w = c['raio'] * k, c['raio_adesivo'] * k, c['meia_largura'] * k
    p = Peca('chip')
    # The back is a shallow dish with four ejector marks.
    p.torno([(0, z0 + 0.22), (r - 0.62, z0 + 0.22), (r - 0.72, z0), (r - 0.2, z0), (r, z0 + 0.2), (r, z1 - 0.35),
             (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], mat, 88)
    for g in range(4):
        p.placa(circulo(0.78, 20, girar([(6, 0)], 77 + 90 * g)[0]), z0 + 0.13, z0 + 0.4, mat, (), 0.08, 1)
    a = math.radians(c['giro_arte'])
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'],
              lambda q: uv_de(128, k)((q[0] * math.cos(a) + q[1] * math.sin(a), q[1] * math.cos(a) - q[0] * math.sin(a))))
    r0, r1, abre = c['gancho']
    rd, ad, raio = c['parafusos']
    for lado in (0, 180):
        rot = lambda q: girar(q, lado)
        p.placa(rot(retangulo(r - 1.2, r1 + 0.5, -w, w)), z0 + 0.5, z1 - 0.95, mat, (), 0.16, 1)
        # Outer edge in facets, as traced; the plateau with the screws stands on it.
        fora = [girar([(q, 0)], g)[0] for g, q in c['facetas']]
        p.placa(rot(arco(r1, abre, -abre, 3) + fora), z1 - 1.7, zg - 0.5, mat, (), 0.24, 1)
        p.placa(rot(arco(r1 + 0.04, abre - 1.2, 1 - abre, 3) + arco(r0 - 0.95, 1 - abre, abre - 1.2, 3)), zg - 0.8, zg, mat, (), 0.24, 2)
        for s in (-1, 1):
            x, y = girar([(rd, 0)], lado + s * ad)[0]
            slot = [(x + u, y + v) for u, v in girar(retangulo(-1.2, 1.2, -0.21, 0.21), 62)]
            p.placa(circulo(raio + 0.22, 28, (x, y)), zg - 0.3, zg + 0.12, mat, (), 0.1, 1)
            p.placa(circulo(raio, 28, (x, y)), zg + 0.02, zg + 0.45, mat, [slot], 0.3, 2)
    return p.juntar()


def fazer_disco(F, M):
    """Ten Heavy: flat faces, broad chamfer all round and a small rim on each of the four holes."""
    d = F['disco']
    k, (z0, z1) = d['mm_px'], d['z']
    px = lambda q: plano(q, d['centro'], k)
    pinos = [q for x, y, r, rf in d['meio_pinos'] for q in ((*px([(x, y)])[0], rf * k), (*girar(px([(x, y)]), 180)[0], rf * k))]
    p = Peca('disco')
    furos = [circulo(rf, 32, (x, y)) for x, y, rf in pinos]
    p.placa(suave(dobro(px(d['meio_contorno'])), 2, 14), z0, z1, M['zamac'], [suave(dobro(px(d['meio_vao'])), 2, 30), *furos], 0.42, 2)
    for x, y, rf in pinos:
        p.torno([(rf - 0.06, z0 + 0.2), (rf + 0.42, z0 - 0.03 + 0.2), (rf + 0.42, z1 - 0.1), (rf + 0.34, z1 + 0.04), (rf + 0.1, z1 + 0.04), (rf - 0.06, z1 - 0.12)], M['zamac'], 32, (x, y))
    return p.juntar(d['giro'])


def fazer_subanel(F, M):
    b, mat = F['subanel'], M['corpo']
    k, (z0, z1) = b['mm_px'], b['z']
    p = Peca('subanel')
    # One tooth between the rounded scallops, in pixels relative to its radial axis. The tips step down.
    pe = [(204, -35.8), (206, -28), (211, -22), (b['degrau'], -18.5)]
    ponta = [(233, -17), (b['raio'], -13)]
    par = lambda q: q + [(x, -y) for x, y in reversed(q)][:len(q) - (q[0][1] < -30)]
    volta = lambda q: suave([v for i in range(b['dentes']) for v in girar([(x * k, y * k) for x, y in par(q)], b['fase'] + i * 360 / b['dentes'])], 2)
    a, f = b['encaixe']
    ri, rr = k * b['raio_interno'], k * b['ressalto']
    encaixe = dobro(arco(rr, a + 2.5, f - 2.5) + arco(ri, f, a + 180))
    p.placa(volta(pe + ponta), z0, z1 - 0.3, mat, [circulo(ri + 0.05, 48)], 0.22, 1)
    p.placa(volta(pe), z0 + 0.5, z1, mat, [encaixe], 0.2, 1)
    r0, r1 = b['faixa']
    for i in range(4):
        a = b['inicio'] + i * 90
        p.adesivo(arco(r1 * k, a + 2, a + 88) + arco(r0 * k, a + 88, a + 2), z1 + 0.035,
                  M['adesivo_subanel'], uv_de(b['raio'], k))
    return p.juntar(b['giro'])


def dobrar_ponta(p, linha, zb, zt, desce):
    """The tail fins bend down past a straight crease: (bottom, top) drop per millimeter. Every plate and
    sticker is cut at the crease first, so they stay parallel."""
    (x0, y0), (x1, y1) = linha
    n = math.hypot(x1 - x0, y1 - y0)
    nx, ny = (y1 - y0) / n, (x0 - x1) / n
    if nx * x0 + ny * y0 < 0:
        nx, ny = -nx, -ny
    for ob in p.objs:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for s in (1, -1):
            lado = lambda v: (v.co.x * s - x0) * nx + (v.co.y * s - y0) * ny
            if max(map(lado, bm.verts)) < 0.01:
                continue
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(x0 * s, y0 * s, 0), plane_no=(nx * s, ny * s, 0), dist=0.001)
            for v in bm.verts:
                d = lado(v)
                if d > 0:
                    v.co.z -= d * (desce[0] + (desce[1] - desce[0]) * (v.co.z - zb) / (zt - zb))
        bm.to_mesh(ob.data)
        bm.free()


def fazer_anel(F, M):
    b, mat = F['anel'], M['corpo']
    k, (z0, zb, zs, zp, zm, zt) = b['mm_px'], b['z']
    eixo = F['chip']['eixo']
    j0, j1 = b['janela']
    rj, ra = b['raio_janela'] * k, b['raio_assento'] * k
    px = lambda q: plano(q, b['centro'], k)
    f = b['fundo']
    # Traced on the photo of the back: mirrored, then turned to the frame of the photo of the top.
    fx = lambda q: girar([((x - f['centro'][0]) * f['mm_px'], (y - f['centro'][1]) * f['mm_px']) for x, y in q], f['giro'])
    fa = lambda r, a0, a1, passo=4: girar([(x, -y) for x, y in arco(r, a0, a1, passo)], f['giro'])
    p = Peca('anel')

    # Back: the skirt follows the chambers of the two broad fins; a channel runs between it and the collar.
    rc0, rc1, rv, rs = f['raios']
    def aro(q):  # beside the screws the outline stays inside the yellow band of the sub-ring
        saida = []
        for x, y in q:
            r, a = math.hypot(x, y), (math.degrees(math.atan2(y, x)) - eixo + 90) % 180 - 90
            m = min(1, b['raio_aro'] / r) if abs(a) < 23 and r < 17.7 else 1
            saida.append((x * m, y * m))
        return saida

    canaleta = dobro(fa(rv, -52, 83) + fx(f['meia_camara']))
    p.placa(aro(dobro(fa(rs, -51, 22) + fx(f['meia_saia']))), zb, zp + 0.2, mat, [canaleta], 0.2, 1)
    borda = aro(suave(dobro(px(b['meio_contorno'])), 2))
    cruzes = [girar(fx([f['cruz']]), g)[0] for g in (0, 180)]
    p.placa(borda, zb + 0.75, zp + 0.55, mat, [canaleta, *(circulo(1.2, 24, c) for c in cruzes)], 0.2, 1)

    # Collar, down to the weight disk, and the two stepped seats of the bit chip with their slots.
    p.placa(circulo(rc1, 64), z0, zs, mat, [circulo(rc0, 64)], 0.14, 1)
    for g in (eixo, eixo + 180):
        assento = arco(rc0 + 0.1, g - 43.5, g + 43.5, 4) + arco(9.5, g + 43.5, g + 20, 4) + arco(ra, g + 19.5, g - 19.5, 4) + arco(9.5, g - 20, g - 43.5, 4)
        fenda = arco(11.55, g - 18.5, g + 18.5, 4) + arco(rc0, g + 18.5, g - 18.5, 4)
        p.placa(assento, z0 + 0.85, zs, mat, [[(x * 0.995, y * 0.995) for x, y in fenda]], 0.14, 0)
        p.placa(arco(ra + 0.12, g - 19, g + 19) + arco(10.6, g + 19, g - 19), z0 + 0.5, z0 + 1.2, mat, (), 0.12, 1)
        for s in (-1, 1):  # shelves beside the arms, with a round peg on each
            a = g + 33.5 * s
            p.placa(arco(13.3, a - 9.5, a + 9.5) + arco(9.25, a + 9.5, a - 9.5), zs - 0.3, zs + 0.75, mat, (), 0.12, 0)
        p.placa(arco(rc1, g + 46.5, g + 134.5) + arco(rj, g + 134.5, g + 46.5), zs - 0.1, zp + 0.2, mat, (), 0.08, 1)

    # Upper plate, open where the arms of the chip pass.
    canal = dobro(arco(rj + 0.06, j0, j1) + arco(ra + 2.15, j1 + 2, eixo + 144, 4)
                  + arco(13.62, eixo + 159, eixo + 201, 4) + arco(ra + 2.15, eixo + 216, j0 + 178, 4))
    p.placa([(x * 1.004, y * 1.004) for x, y in borda], zp, zm, mat, [canal], 0.22, 1)
    uv = uv_de(264, k)
    for lado in (0, 180):
        rot = lambda q: girar(q, lado)
        for nome, inicio, fim in [('lombo', zm - 0.7, zt), ('crista', zm - 0.7, zm + 0.4),
                                  ('sobrancelha', zm - 0.7, zt + 0.22)]:
            p.placa(rot(suave(px(b[nome]), 2)), inicio, fim, mat, (), 0.22, 2)
        for q in b['frisos']:  # parallel ribs between the red sticker and the green one
            p.placa(rot(px(q)), zm, zm + 0.6, mat, (), 0.06, 1)
        for cor, adesivos in b['adesivos'].items():
            z = {'vermelho': zt, 'amarelo': zm, 'verde': zm + 0.4}[cor]
            for q in adesivos:
                p.adesivo(rot(suave(px(q), 2)), z + 0.035, M['adesivo_anel'], uv)
        for c in rot(px(b['rebites'])):
            p.torno([(0, zs + 0.6), (0.54, zs + 0.6), (0.54, zs + 0.95), (0.35, zs + 1.2), (0, zs + 1.25)], mat, 16, c)
        # Mould marks on the back: cross-shaped recess and ejector disc of each fin, date wheel and disc of the chambers.
        x, y = cruzes[lado // 180]
        p.placa([(x + u, y + v) for g in range(0, 360, 90) for u, v in girar([(1.25, -0.24), (1.25, 0.24), (0.24, 0.24)], g + 20)], zb + 0.82, zp + 0.1, mat, (), 0.05, 1)
        p.placa(circulo(1.6, 28, rot(fx([f['disco']]))[0]), zb + 0.69, zb + 0.95, mat, (), 0.05, 1)
        x, y = rot(fx([f['data']]))[0]
        if lado:
            p.placa(circulo(1.6, 28, (x, y)), zp - 0.13, zp + 0.2, mat, (), 0.05, 1)
        else:
            p.placa(circulo(2.45, 36, (x, y)), zp - 0.13, zp + 0.2, mat, [circulo(2.3, 36, (x, y))], 0.04, 1)
            for g in range(0, 360, 30):
                p.placa([(x + u, y + v) for u, v in girar(retangulo(1.35, 2.05, -0.13, 0.13), g)], zp - 0.13, zp + 0.2, mat, (), 0.04, 1)
    dobrar_ponta(p, px(b['dobra']), zb, zt, b['desce'])
    return p.juntar(-eixo)


def fazer_motor(F, M):
    m, mat, metal = F['motor'], M['motor'], M['zamac']
    p = Peca('motor')
    rp, rc, rn, rt, rs, rg = (m['raio_' + nome] for nome in ('ponta', 'colar', 'pescoco', 'tambor', 'tampa', 'garra'))
    z0, zp = m['z_ponta']
    c0, c1 = m['z_colar']
    n0, n1 = m['z_pescoco']
    t0, t1 = m['z_tambor']
    s0, s1 = m['z_tampa']

    # Metal Flat: the contact surface fills the entire tip, with two shoulders behind it.
    p.torno([(0, z0), (rp - 0.2, z0), (rp, z0 + 0.2), (rp, zp - 0.25), (rp + 0.15, zp),
             (3.3, c0), (3.65, c0 + 0.35), (3.65, c0 + 1.05), (4.34, c0 + 1.05),
             (4.58, c0 + 1.31), (4.58, c0 + 2.25), (0, c0 + 2.25)], metal, 48)
    # Two opposed slots on the skirt engage the clutch.
    saia = dobro(arco(rc, -70, 70, 4) + arco(rc - 1.18, 68, 112, 6))
    p.placa(saia, c0 + 1.65, c1, metal, (), 0.34, 1)
    p.torno([(0, n0), (rn - 0.34, n0), (rn, n0 + 0.35), (rn, n1), (0, n1)], mat, 64)
    p.placa([(x * 0.82, y * 0.82) for x, y in circulo(1, 6)], -1.5, 1.3, M['branco'], (), 0.14, 1, matriz=eixos(m['pino'], rn + 0.35, n0 + 1.35, 160))
    p.torno([(0.32, t0 - 0.05), (0.5, t0 - 0.05), (0.5, t0 + 0.1), (0.32, t0 + 0.1)], mat, 16, girar([(8.05, 0)], m['pino'] - 3)[0])

    # Case, seam between the two shells and the four locking dogs on the lid.
    p.torno([(0, t0), (rt - 0.4, t0), (rt, t0 + 0.3), (rt, t0 + 2.1), (rt - 0.2, t0 + 2.3),
             (rt - 0.45, t0 + 2.3), (rt - 0.45, t0 + 2.55), (rt - 0.12, t0 + 2.75),
             (rt - 0.12, t1 - 0.28), (rt - 0.35, t1), (0, t1)], mat, 64)
    garras = [q for g in (45, 135, 225, 315) for q in arco(rs - 0.25, g - 82, g - 8, 6) + arco(rg, g - 5, g + 5, 5)]
    p.placa(garras, s0 - 0.16, s0 + 0.93, mat, (), 0.17, 1)
    tampa = [q for g in (0, 120, 240) for q in arco(rs - 0.8, g - 82, g - 38, 6) + arco(rs, g - 33, g + 33, 6)]
    p.placa(tampa, s0 + 0.82, s1 - 0.22, mat, (), 0.25, 1)
    p.torno([(0, s1 - 0.4), (rs - 1.05, s1 - 0.4), (rs - 1.25, s1), (0, s1)], mat, 56)
    for g in (0, 180):
        rot = lambda q: girar(q, g)
        p.placa(rot(arco(rt + 0.5, 57, 123, 5) + arco(rt - 0.45, 123, 57, 5)), t0 + 2.67, t0 + 5.5, mat, (), 0.16, 1)
        p.placa(rot(arco(rt + 0.91, 56, 124, 5) + arco(rt - 0.5, 124, 56, 5)), t0 + 5.35, t0 + 6.17, mat, (), 0.19, 1)
        # The wings have a round post below the shelf and one recessed cross-head screw each.
        x = m['parafuso']
        p.placa(rot([(rt - 1, -2.9), (x + 0.2, -2.9), (m['asa'], -0.4), (m['asa'], 1.7), (x + 0.9, 2.7), (rt - 1, 2.7)]), t0 + 0.4, t0 + 1.66, mat, (), 0.28)
        p.placa(rot(retangulo(rt - 0.9, x + 0.5, -1.35, 1.35)), t0 + 1.25, t0 + 5.35, mat, (), 0.2)
        p.placa(rot(circulo(1.49, 24, (x, 0))), t0 + 1.48, t0 + 5.72, mat, (), 0.22)
        p.placa(rot(retangulo(rn - 0.6, x - 1.45, -1.35, 1.35)), t0 - 1.03, t0 + 0.77, mat, (), 0.26)
        p.placa(rot(circulo(1.5, 24, (x, 0))), t0 - 0.59, t0 + 0.8, mat, (), 0.18)
        cruz = [(x + u, v) for a in (20, 110, 200, 290) for u, v in girar([(0.8, -0.18), (0.8, 0.18), (0.18, 0.18)], a)]
        p.placa(rot(circulo(1.26, 24, (x, 0))), t0 - 1.28, t0 - 0.49, metal, [rot(cruz)], 0.12)
    return p.juntar(m['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f, rf, rd, ra = b['furo'], b['face'], b['cupula'], b['aba']
    p = Peca('base')
    # Dome: flat face with the stickers, round shoulder and a cone down to the castellated band.
    p.torno([(f, z0 + 0.25), (f + 0.25, z0), (rf - 0.15, z0), (rf + 0.1, z0 + 0.05), (rf + 0.3, z0 + 0.2),
             (rd - 0.3, z0 + 2.45), (rd - 0.06, z0 + 2.65), (rd, z0 + 2.95), (rd, 11.6), (rd - 1.1, 11.6),
             (rd - 1.3, 9.9), (rf, 8.4), (f + 1.4, 8.4), (f + 1.4, 10.8), (f, 10.8)], mat, 72)
    r0, r1, r2 = b['adesivo_anel']
    decal = arco(r0, 176, 4, 4) + [(r2, 0.5), (r2, 1.1)] + arco(r1, 10, 168, 4) + [(-r2, 1.68), (-r2, 1.05)]
    for g in b['travas']:
        rot = lambda q: girar(q, g)
        p.adesivo(rot(decal), z0 - 0.04, M['adesivo_base'], uv_de(12, 1, -1), True)
        # Comb of the clutch: three fingers in the front, two narrow ones set back behind a pocket.
        dedo = lambda x0, dz: [(x0, z0 + dz - 0.04), (15.3, z0 + dz + 0.75), (16.35 - dz, z0 + dz + 1.25), (16.35 - dz, 11), (x0, 11)]
        for y0, y1, x0, dz in [(-6.05, -3.92, 11.15, 0), (-1.5, 1.4, 11.15, 0), (3.9, 6.05, 11.15, 0), (-3.8, -1.62, 12.35, 0.28), (1.52, 3.78, 12.35, 0.28)]:
            p.placa(dedo(x0, dz), -(y1 - y0) / 2, (y1 - y0) / 2, mat, (), 0.17, 1, matriz=perfil(g, (y0 + y1) / 2))
        p.placa([(12.2, z0 + 1.3), (15.9, z0 + 2.1), (15.9, 11), (12.2, 11)], -5.9, 5.9, mat, (), 0.12, 1, matriz=perfil(g))
        # Housing under the comb and the sliding clip, whose blunt point ends flush with the rim.
        p.placa(rot([(11.5, -7.1), (17.7, -7.1), (18.35, -6.2), (18.35, 6.2), (17.7, 7.1), (11.5, 7.1)]), 10.35, 13.55, mat, (), 0.35, 2)
        clip = [(9.9, -4.8), (17.6, -4.8), (18.35, -4.1), (18.35, -2.75), (20.7, -0.85), (20.95, -0.35), (20.95, 0.35), (20.7, 0.85),
                (18.35, 2.75), (18.35, 4.1), (17.6, 4.8), (9.9, 4.8), (9.9, 1.64),
                (12.25, 1.64), (13.15, 1.2), (13.6, 0), (13.15, -1.2), (12.25, -1.64), (9.9, -1.64)]
        p.placa(rot(clip), 13.65, z1, mat, (), 0.26, 2)
        for s in (-1, 1):
            p.placa(rot([(13.0, s * 4.92), (18.1, s * 4.92), (17.3, s * 7.0), (13.0, s * 7.0)]), 12.6, z1 - 0.06, mat, (), 0.14, 1)
            p.placa(rot(retangulo(10.7, 12.4, *sorted((s * 5.05, s * 6.75)))), 12.6, z1, mat, (), 0.16, 1)
    for g in b['pesos']:
        rot = lambda q: girar(q, g)
        # Castellated band around the dome, then two tiers up to the rim.
        for a0, a1 in b['ameias']:
            for s in (-1, 1):
                a0s, a1s = sorted((g + s * a0, g + s * a1))
                p.placa(arco(15.15, a0s, a1s, 4) + arco(rd - 0.3, a1s, a0s, 4), 9.95, 11.9, mat, (), 0.16, 0)
        p.placa(arco(15.95, g - 65, g + 65, 5) + arco(13.5, g + 60, g - 60, 5), 11.35, 13.6, mat, (), 0.3, 1)
        p.placa(arco(17.55, g - 66, g + 66, 5) + arco(13.5, g + 60, g - 60, 5), 13.15, 14.9, mat, (), 0.3, 1)
        for s in (-1, 1):  # small tabs let into the edge of the dome
            t = [(rf + 1.95, z0 + 1.1), (rd - 0.42, z0 + 2.02), (rd - 0.02, z0 + 2.5), (rd + 0.14, z0 + 3.6), (rf + 2.1, z0 + 3.6)]
            p.placa(t, -0.85, 0.85, mat, (), 0.08, 1, matriz=perfil(g + s * 7.5))
        # Grips: curved handles that stand clear of the dome, with a bevelled foot.
        p.placa(arco(18.15, g - 16.5, g + 16.5) + arco(15.95, g + 16.5, g - 16.5), 9.3, 14.8, mat, (), 0.5, 2)
        p.placa(arco(18.3, g - 17, g + 17) + arco(15.3, g + 18, g - 18), 11.9, 14.6, mat, (), 0.2, 1)
        q, r = rot([(8, 0), (11.45, 0)])
        p.mola((*q, 10.4), (*r, 10.4), 0.94, 4, 0.16, M['aco'])

        # Rim seen from the disk side: outer wall with the points, recessed floor with windows, inner ridge.
        fora, dentro = [], []
        for a in (g - 45, g, g + 45):
            fora += arco(ra, a - (24.3 if a < g else 22.5), a - 9, 5) + girar([(20.75, -0.85), (20.98, -0.4), (20.98, 0.4), (20.75, 0.85)], a) + arco(ra, a + 9, a + (24.3 if a > g else 22.5), 5)
            dentro += arco(16.75, a - (16 if a < g else 22.5), a - 9, 5) + girar([(19.35, -0.35), (19.35, 0.35)], a) + arco(16.75, a + 9, a + (16 if a > g else 22.5), 5)
        fora += arco(12.3, g + 57, g - 57, 4)
        dentro += arco(13.15, g + 53, g - 53, 4)
        p.placa(fora, 14.65, z1, mat, [dentro], 0.24, 1)
        p.placa(rot([(16, -3), (18.3, -2.6), (20.3, -0.5), (20.3, 0.5), (18.3, 2.6), (16, 3)]), 14.75, 15.52, mat, (), 0.08, 0)
        janelas = [girar(retangulo(13.75, 15.75, -1.0, 1.0), g + a) for a in (-15, 15)]
        janelas += [girar([(13.6, -2.3 * s), (16.0, -2.3 * s), (16.0, 0.7 * s), (13.6, 0)], g + s * 45) for s in (-1, 1)]
        p.placa(arco(17.4, g - 66, g + 66, 5) + arco(12.6, g + 57, g - 57, 5), 14.2, 15.5, mat, janelas, 0.1, 0)
        p.placa(arco(12.75, g - 57, g + 57, 4) + arco(9.9, g + 52, g - 52, 4), 12.2, 14.1, mat, (), 0.2, 1)
        p.placa(arco(10.45, g - 52, g + 52, 4) + arco(9.8, g + 52, g - 52, 4), 12.2, 14.6, mat, (), 0.16, 1)
    # Lower floor of the well, open at the neck of the motor and over the springs.
    abertura = dobro(arco(f + 0.08, 15, 79, 6) + [(1.23, 11.58), (-1.23, 11.58)] + arco(f + 0.08, 101, 165, 6) + [(x - 10.7, y) for x, y in arco(1.68, 90, 270, 15)])
    p.placa(circulo(13.18, 48), 10.65, 12.5, mat, [abertura], 0.12, 1)
    for g in range(15, 360, 30):  # ribs on the wall of the hole
        p.placa(arco(f - 0.07, g - 11, g + 11, 6) + arco(f + 0.3, g + 11, g - 11, 6), 8.3, 10.6, mat, (), 0.1, 0)
    for g in b['marcas']:
        m = eixos(g, 18.35, 14.15, 11)
        tab = [(-2.3, -3.85), (-1.85, -3.85), (2.05, -0.95), (2.3, -0.55), (2.3, 0.55), (2.05, 0.95), (-1.85, 3.85), (-2.3, 3.85)]
        p.placa(tab, -1.35, 1.3, mat, (), 0.24, 2, matriz=m)
        p.adesivo([(x * 0.88, y * 0.9) for x, y in tab], 1.33, M['adesivo_base'], uv_de(12, 1), matriz=m)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'subanel': fazer_subanel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
