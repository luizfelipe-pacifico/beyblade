"""Dragoon V2: Spike Dragon, Magne Weight Disk, Reverse Attack, Neo Left SG and Customize Grip Base, from dragoon-v2.json."""
import math

import bmesh
import bpy
from mathutils import geometry

from comum import dobro, plano, uv_de
from pecas import Peca as PecaBase, arco, circulo, girar, perfil, retangulo, suave

polar = lambda r, g: (math.cos(math.radians(g)) * r, math.sin(math.radians(g)) * r)
inflar = lambda q, e: [(x * e, y * e) for x, y in q]


def _normais(q):
    """Unit push to the left of the path at each corner, with the miter limited."""
    saida = []
    for i, p in enumerate(q):
        n = []
        for a, b in ((q[i - 1], p), (p, q[(i + 1) % len(q)])):
            c = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            n.append((-(b[1] - a[1]) / c, (b[0] - a[0]) / c))
        x, y = n[0][0] + n[1][0], n[0][1] + n[1][1]
        k = 2 / max(x * x + y * y, 0.9)
        saida.append((x * k, y * k))
    return saida


area = lambda q: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1]))


def recuar(q, d):
    """Outline moved inward by d, corner by corner (outward when d is negative)."""
    s = d if area(q) > 0 else -d
    return [(x + u * s, y + v * s) for (x, y), (u, v) in zip(q, _normais(q))]


def _limpo(q, anti):
    r = [p for i, p in enumerate(q) if math.dist(p, q[i - 1]) > 0.004]
    return r if (area(r) > 0) == anti else r[::-1]


def _dentro(x, y, q):
    return sum((a[1] > y) != (b[1] > y) and x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0] for a, b in zip(q, q[1:] + q[:1])) % 2 == 1


class Peca(PecaBase):
    """The curve fill of Blender leaves needles and loose triangles on these outlines, full of sharp corners
    and holes: here the round edge has a limited miter and the faces come from a constrained triangulation."""

    def placa(self, contorno, z0, z1, mat, furos=(), borda=0.25, passos=2, uv=None, matriz=None):
        voltas = [_limpo(contorno, True)] + [_limpo(f, False) for f in furos]
        h = (z1 - z0) / 2
        b = min(borda, h * 0.98)
        cantos = [90 * i / passos for i in range(passos + 1)]
        niveis = [(b * (1 - math.sin(math.radians(t))), z0 + b * (1 - math.cos(math.radians(t)))) for t in cantos]
        niveis += [(d, z0 + z1 - z) for d, z in reversed(niveis)]
        bm = bmesh.new()
        topo, fundo = [], []
        for q in voltas:
            n = _normais(q)
            aneis = [[bm.verts.new((x + u * d, y + v * d, z)) for (x, y), (u, v) in zip(q, n)] for d, z in niveis]
            for a, c in zip(aneis, aneis[1:]):
                for i in range(len(q)):
                    j = (i + 1) % len(q)
                    bm.faces.new((a[i], a[j], c[j], c[i]))
            fundo.append(aneis[0])
            topo.append(aneis[-1])
        for aneis, cima in ((topo, True), (fundo, False)):
            pts = [v for a in aneis for v in a]
            arestas, i = [], 0
            for a in aneis:
                arestas += [(i + k, i + (k + 1) % len(a)) for k in range(len(a))]
                i += len(a)
            co, _, faces, origem, *_ = geometry.delaunay_2d_cdt([v.co.xy for v in pts], arestas, [], 0, 1e-5)
            vs = [pts[o[0]] if o else bm.verts.new((*c, pts[0].co.z)) for c, o in zip(co, origem)]
            planas = [[v.co.xy[:] for v in a] for a in aneis]
            for f in faces:
                x, y = (sum(co[k][e] for k in f) / 3 for e in (0, 1))
                if _dentro(x, y, planas[0]) and not any(_dentro(x, y, q) for q in planas[1:]):
                    f = f if (area([co[k][:] for k in f]) > 0) == cima else f[::-1]
                    if len({vs[k] for k in f}) == 3:
                        try:
                            bm.faces.new([vs[k] for k in f])
                        except ValueError:
                            pass  # same triangle twice
        me = bpy.data.meshes.new(self.nome)
        bm.to_mesh(me)
        bm.free()
        return self._guardar(me, mat, uv, matriz)


def cupula(p, r, z0, z1, mat, em, lados=28):
    """Low round button: height z1 - z0 over a circle of radius r."""
    h = z1 - z0
    p.torno([(0, z0 - 0.3), (r, z0 - 0.3), (r, z0)] + [(r * math.cos(math.radians(t)), z0 + h * math.sin(math.radians(t))) for t in (18, 36, 54, 72)] + [(0, z1)], mat, lados, em)


def fazer_anel(F, M):
    a, mat, adesivo = F['anel'], M['corpo'], M['adesivo_anel']
    k, (zr, zp, z0, zb, zf, za, zt) = a['mm_px'], a['z']
    px = lambda q: plano(q, a['centro'], k)
    curva = lambda q, canto=30: suave(px(q), 2, canto)
    uv = uv_de(600, k)
    p = Peca('anel')
    rj = a['raio_janela']
    modulo = px(a['modulo'])
    meia = px(a['trecho_a']) + modulo + px(a['trecho_b']) + girar(modulo, -90)
    fora = suave(dobro(meia), 2, 30)
    r0, r1, m = a['fendas']
    fendas = [arco(r1, s - m, s + m) + arco(r0, s + m, s - m) for s in (0, 180)]
    p.placa(inflar(fora, 0.992), z0, zb, mat, [_janela(a), *fendas], 0.08, 1)
    # Underside: hollow, with the outer wall and the rim that sits on the disk.
    p.placa(inflar(fora, 0.99), zp + 0.15, z0 + 0.2, mat, [recuar(dobro(meia), 0.8)], 0.15, 1)

    def corpo(q, alto, furos=(), baixo=zp, folga=0.7):
        """Region of the ring with one unbroken side wall, hollow underneath."""
        p.placa(q, baixo, z0 + 0.3, mat, [recuar(q, folga)], 0.15, 1)
        p.placa(q, z0 + 0.1, alto, mat, furos, 0.04, 1)
    p.placa(circulo(a['raio_aro'], 128), zr, z0 + 0.2, mat, [circulo(a['raio_aro'] - 0.95, 128)], 0.2)
    p.placa(circulo(rj + 0.95, 128), zr, z0 + 0.2, mat, [circulo(rj + 0.02, 128)], 0.2)
    l0, l1, lm = a['labio']
    for s in (0, 180):
        p.placa(arco(l1, s - lm, s + lm) + arco(l0, s + lm, s - lm), zr + 0.6, z0 + 0.2, mat, (), 0.2)
        # Band beyond the hook of the chip, a little below the DRAGOON one.
        p.placa(arco(15.62, s - 22, s + 26) + arco(13.6, s + 26, s - 22), zp, zf - 0.15, mat, (), 0.25, 2)
        p.placa(arco(15.2, s - 25, s + 25) + arco(12.3, s + 25, s - 25), zr + 0.9, z0 + 0.2, mat, [arco(14.5, s - 23, s + 23) + arco(13.0, s + 23, s - 23)], 0.15)
        # Posts beside the arms of the chip.
        for y in (-1, 1):
            p.placa(girar(retangulo(9.2, 11.6, *sorted((y * 3.98, y * 4.95))), s), zb - 0.1, zb + 0.95, mat, (), 0.2, 2)
        g = lambda q: girar(q, s)
        dragoon = curva(a['dragoon'])
        faixa = px(a['faixa']) + arco(rj + 0.01, 56, 125) + px(a['faixa_fim'])
        faixa = suave(faixa, 1, 30)
        corpo(g(faixa), zf - 0.2, baixo=zr + 0.4)
        p.placa(g(faixa), zf - 0.4, zf, mat, [g(dragoon)], 0.12, 2)
        p.adesivo(g(dragoon), zf - 0.17, adesivo, uv)
    for q in range(4):
        g = lambda c: girar(c, 90 * q)
        # Claw: ribbed on the outside, with the raised blue plate and its two rivets.
        garra = curva(a['garra'])
        corpo(g(garra), zt - 0.4, folga=0.5)
        p.placa(g(garra), zt - 0.7, zt - 0.05, mat, (), 0.22, 3)
        p.placa(g(curva(a['azul'])), zt - 0.2, zt + 0.17, M['garra'], (), 0.12, 2)
        for x, y, r in a['rebites']:
            cupula(p, r * k, zt + 0.15, zt + 0.5, M['garra'], g(px([[x, y]]))[0])
        ini, fim, n = a['nervuras']
        for i in range(n):
            t = i / (n - 1)
            c = px([[ini[0] + (fim[0] - ini[0]) * t, ini[1] + (fim[1] - ini[1]) * t]])[0]
            p.placa(g([(c[0] - 0.1, c[1] - 0.15), (c[0] + 0.3, c[1] - 0.18), (c[0] + 0.3, c[1] + 0.18), (c[0] - 0.1, c[1] + 0.15)]), zp + 0.1, zt - 0.35, mat, (), 0.08, 1)
        # Dragon head with the flame sticker, shoulder and wing.
        chama = curva(a['chama'], 34)
        cabeca = curva(a['cabeca'], 34)
        corpo(g(cabeca), zt - 0.2)
        p.placa(g(cabeca), zt - 0.4, zt, mat, [g(chama)], 0.12, 2)
        p.adesivo(g(chama), zt - 0.17, adesivo, uv)
        for fundo, alto in zip(a['juntas'], (zt - 0.75, za - 0.6)):  # shallow valleys between claw, head and wing
            p.placa(g(px(fundo)), z0, alto, mat, (), 0.1, 1)
        p.placa(g(px(a['ombro'])), zp + 0.1, zf + 0.2, mat, (), 0.15, 2)
        verde, asa = curva(a['verde']), curva(a['asa'])
        corpo(g(asa), za - 0.2, baixo=zp + 0.2)
        p.placa(g(asa), za - 0.4, za, mat, [g(verde)], 0.14, 2)
        p.adesivo(g(verde), za - 0.17, adesivo, uv)
        x, y, r = a['asa_rebite']
        cupula(p, r * k, za, za + 0.12, mat, g(px([[x, y]]))[0], 18)
        for i, r in enumerate(a['relevos']):
            p.placa(g(suave(px(r), 2, 100)), zb - 0.1, zf - 0.3 - 0.25 * i, mat, (), 0.3, 3)
        x, y, r, base = a['botao']
        c = g(px([[x, y]]))[0]
        if q % 2 == 0:
            p.torno([(0, zb), (base * k, zb), (base * k, zf - 0.1), (r * k + 0.1, zf + 0.1), (0, zf + 0.1)], mat, 40, c)
        cupula(p, r * k, zf + 0.1, zf + 1.05, mat, c, 36)
    return p.juntar(0)


def _janela(a):
    """Half window: arc behind the band, slanted end, shelf nose and the seat under the arm of the chip."""
    j0, j1 = a['janela']
    rj, ra = a['raio_janela'], a['raio_assento']
    ponta = [(9.9, 0.6), (8.85, 1.8), (8.35, 4.0), (8.3, 6.5)]  # radius, degrees below the end of the window
    esq = [polar(r, j1 + g) for r, g in ponta]
    dir_ = [polar(r, j0 - g) for r, g in reversed(ponta)]
    meia = arco(ra, -(180 - j1 - 8), j0 - 8, 4) + dir_ + arco(rj, j0, j1) + esq
    return meia + [(-x, -y) for x, y in meia]


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), zb, zg, r, rs, w, rb, (g0, g1, abre) = c['z'], c['z_braco'], c['z_gancho'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco'], c['gancho']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.45), (r - 0.12, z1 - 0.14), (r - 0.4, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.1), (rs, z1 - 0.3), (0, z1 - 0.3)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv_de(128, rs / 126))
    for g in (40, 130, 220, 310):  # ejector marks underneath
        p.placa(circulo(0.85, 24, polar(4.9, g)), z0 - 0.08, z0 + 0.1, mat, (), 0.04, 1)
    rt, t = c['trava']
    rf, f = c['furo']
    for lado in (0, 180):
        furo = [girar(circulo(f, 24, (rf - 0.35, 0)), lado)] if lado else []  # only one arm has the hole
        p.placa(girar([(4, -w), (rb, -w), (rb, w), (4, w)], lado), z0 + 0.1, zb, mat, furo, 0.15, 2)
        if not lado:
            p.placa(retangulo(rb - 0.8, rb, -0.7, 0.7), zb - 0.1, zb + 0.06, mat, (), 0.03, 1)
        p.placa(girar(arco(g1, -abre, abre, 2) + arco(g0, abre, -abre, 2), lado), z0 - 0.02, zg, mat, (), 0.45, 3)
        for s in (-1, 1):  # catches that hold the chip to the ring
            p.placa(girar(retangulo(rt - t, rt + t * 0.95, *sorted((s * (w - 0.1), s * (w + 0.85)))), lado), z0, zb + 0.1, mat, (), 0.25, 3)
            p.placa(girar([(6.2, s * 5.0), (8.6, s * 3.8), (6.8, s * 3.6)][::s], lado), z0 + 0.1, zb, mat, (), 0.1, 1)
    return p.juntar(0)


def fazer_disco(F, M):
    d, preto, miolo = F['disco'], M['disco'], M['miolo']
    (z0, z1), (m0, m1), ap, ch = d['z'], d['z_miolo'], d['apotema'], d['canto']
    p = Peca('disco')
    canto = ap / math.cos(math.radians(18))
    dec = []
    for i in range(10):  # ten sides, each corner rounded
        v, a, b = polar(canto, 36 * i), polar(canto, 36 * (i - 1)), polar(canto, 36 * (i + 1))
        u = lambda q: ((q[0] - v[0]) / math.hypot(q[0] - v[0], q[1] - v[1]), (q[1] - v[1]) / math.hypot(q[0] - v[0], q[1] - v[1]))
        (ax, ay), (bx, by) = u(a), u(b)
        for t in (0, 0.25, 0.5, 0.75, 1):
            s0, s1 = ch * (1 - t) ** 2, ch * t ** 2
            dec.append((v[0] + ax * s0 + bx * s1, v[1] + ay * s0 + by * s1))
    # Molded cut of the rubber rim: open on one side, only a groove on the other.
    w, fundo = d['corte']
    def cortar(q, w, fundo):
        i = next(i for i in range(len(q)) if q[i][0] > 0 >= q[(i + 1) % len(q)][0] and q[i][1] > 0)
        y = q[i][1]
        return q[:i + 1] + [(w / 2, y), (w / 2 - 0.12, y - fundo), (-w / 2 + 0.12, y - fundo), (-w / 2, y)] + q[i + 1:]
    fora = girar(cortar(girar(cortar(dec, w, fundo), 180), 0.3, 0.25), 180)
    rg, rm = d['degrau'], d['miolo']
    p.placa(fora, z0, z1, preto, [circulo(rg, 112)], 0.5, 3)
    p.torno([(rg + 0.55, z0 + 0.4), (rg + 0.55, z1 - 0.4), (rg + 0.3, z1 - 0.32), (rm - 0.05, z1 - 0.32), (rm - 0.1, m1 - 0.3), (rm - 0.1, m0 + 0.3), (rm - 0.05, z0 + 0.32), (rg + 0.3, z0 + 0.32)], preto, 112)
    k, c = d['mm_px'], d['centro']
    dente = [((x - c[0]) * k, (c[1] - y) * k * d['estica']) for x, y in d['dente']]
    meio = [(x, -y) for x, y in dente] + dente[::-1]  # from -50 to +50 degrees around the notch
    rf = d['raio_furo']
    a1 = math.degrees(math.atan2(meio[-1][1], meio[-1][0]))
    vao = suave(dobro(meio + arco(rf, a1 + 1.5, 180 - a1 - 1.5)), 2, 40)
    p.placa(circulo(rm, 128), m0, m1, miolo, [vao], 0.22, 3)
    ri, re, ab = d['adesivo']
    meio_r, ponta = (ri + re) / 2, (re - ri) / 2
    faixa = arco(re, 90 - ab, 90 + ab) + [(polar(meio_r, 90 + ab)[0] + x, polar(meio_r, 90 + ab)[1] + y) for x, y in girar(circulo(ponta, 24), 90 + ab)[1:12]] + arco(ri, 90 + ab, 90 - ab) + [(polar(meio_r, 90 - ab)[0] + x, polar(meio_r, 90 - ab)[1] + y) for x, y in girar(circulo(ponta, 24), 270 - ab)[1:12]]
    for s in (0, 180):
        p.adesivo(girar(faixa, s), m1 + 0.02, M['adesivo_disco'], uv_de(17, 1))
        p.adesivo(girar(faixa, s), m0 - 0.02, M['adesivo_disco_fundo'], uv_de(17, 1, -1), True)
    rl, al = d['letras']
    for g in (al, -al, 180 - al, 180 + al):  # molded S and N in their circles
        e = polar(rl - 1.2, g)
        for z, cima in ((m1, 1), (m0, -1)):
            faixa_z = sorted((z - 0.1 * cima, z + 0.1 * cima))
            p.placa(circulo(1.95, 32, e), *faixa_z, miolo, [circulo(1.65, 32, e)], 0.04, 1)
            if cima > 0:  # S in one outline: the outer side of the upper bowl runs into the inner side of the lower one
                bojo = lambda r, y, a0, a1: [(1.25 * r * math.cos(math.radians(a0 + (a1 - a0) * t / 12)), y + r * math.sin(math.radians(a0 + (a1 - a0) * t / 12))) for t in range(13)]
                letra = bojo(0.64, 0.475, 25, 270) + bojo(0.31, -0.475, 90, -155) + bojo(0.64, -0.475, -155, 90) + bojo(0.31, 0.475, 270, 25)[1:]
            else:
                letra = [(-0.75, -0.95), (-0.42, -0.95), (0.42, 0.3), (0.42, -0.95), (0.75, -0.95), (0.75, 0.95), (0.42, 0.95), (-0.42, -0.3), (-0.42, 0.95), (-0.75, 0.95)]
            p.placa([(e[0] + x, e[1] + y) for x, y in letra], *faixa_z, miolo, (), 0.03, 1)
    return p.juntar(F['folga'])


def fazer_suporte(F, M):
    """Reverse Attack: two arcs with saw-toothed fins, orange on one face and blue on the other."""
    s, mat = F['suporte'], M['corpo']
    (z0, z1), (y0, y1), (r0, r1, a0, a1) = s['z'], s['z_arco'], s['arco']
    p = Peca('suporte')
    for i, lado in enumerate((0, 180)):
        g = lambda q: girar(q, lado)
        p.placa(g(arco(r1, a0, a1) + arco(r0, a1, a0)), y0, y1, mat, (), 0.45, 2)
        for b in s['barbatanas']:
            fora = suave([polar(r, b + t) for r, t in s['perfil']], 2, 32)
            die = suave([polar(r, b + t) for r, t in s['adesivo']], 2, 40)
            p.placa(g(fora), z0 + 0.25, z1 - 0.25, mat, (), 0.05, 1)
            p.placa(g(fora), z1 - 0.7, z1, mat, [g(die)], 0.4, 2)
            p.placa(g(fora), z0, z0 + 0.7, mat, [g(die)], 0.4, 2)
            # One arc has the orange side down, the other the blue one, as Takara mounts them.
            cima, baixo = ('azul', 'laranja') if i else ('laranja', 'azul')
            giro = lambda sinal: (lambda co: uv_de(22, 1, sinal)(girar([(co[0], co[1])], -lado)[0]))
            p.adesivo(g(die), z1 - 0.21, M[f'adesivo_suporte_{cima}_topo'], giro(1))
            p.adesivo(g(die), z0 + 0.21, M[f'adesivo_suporte_{baixo}_fundo'], giro(-1), True)
            for t in (2, 34):  # screw-like buttons at the foot of each fin
                p.placa(g(circulo(0.75, 24, polar(13.0, b + t))), z0 + 0.6, y1 + 0.08, mat, (), 0.15, 2)
    return p.juntar(F['folga'])


def fazer_nucleo(F, M):
    """Neo Left SG, Normal Version."""
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2, z3, z4, z5), rt, (ax, ay), (lx, ly), rg, rs, ra = n['z'], n['raio_tambor'], n['asa'], n['lingua'], n['garra'], n['tampa'], n['adesivo']
    p = Peca('nucleo')
    p.torno([(0, z0 + 0.4), (5.6, z0 + 0.4), (5.7, z0), (rt - 0.3, z0), (rt, z0 + 0.3), (rt, z4), (0, z4)], mat, 96)
    p.torno([(0, z4 - 0.1), (rs - 0.25, z4 - 0.1), (rs, z4 + 0.15), (rs, z5 - 0.35), (rs - 0.35, z5), (ra + 0.35, z5), (ra + 0.1, z5 - 0.12), (ra + 0.05, z5 - 0.25), (0, z5 - 0.25)], mat, 128)
    dente = lambda r, a0, a1, z, y: p.placa(arco(r, a0, a1) + arco(rt - 1.2, a1, a0), z, y, mat, (), 0.25, 2)
    for s in (0, 180):
        dente(rg, 62 + s, 122 + s, z4 - 0.05, z5 - 0.35)
        dente(rg, 142 + s, 160 + s, z4 - 0.05, z5 - 0.35)
        dente(rg - 0.6, 18 + s, 50 + s, z3 + 0.1, z4 + 0.1)
        p.placa(girar([(rt - 1, -ay), (ax - 0.5, -ay), (ax, -ay + 0.5), (ax, ay - 0.5), (ax - 0.5, ay), (rt - 1, ay)], s), z0, z1, mat, (), 0.25)
        p.placa(girar([(rt - 2, -ly), (lx - 1.0, -ly), (lx - 0.25, -ly + 0.55), (lx, 0), (lx - 0.25, ly - 0.55), (lx - 1.0, ly), (rt - 2, ly)], s), z0 + 0.6, z2 - 0.2, mat, (), 0.4, 3)
        p.placa(girar([(rt - 3, ay - 1), (rt - 0.4, ay + 1.9), (rt - 0.8, ay - 1)], s), z0, z1 + 0.9, mat, (), 0.15)
        p.placa(girar(retangulo(ra + 0.5, rs - 0.1, -0.05, 0.05), s - 80), z5 - 0.03, z5 + 0.03, mat, (), 0.01, 1)
    p.adesivo(circulo(ra, 96), z5 - 0.21, M['adesivo_nucleo'], uv_de(128, ra / 124))
    return p.juntar(F['folga'])


def fazer_base(F, M):
    """Seen from above: x = axis of the latches, y = axis of the two round buttons."""
    b, mat = F['base'], M['corpo']
    zf, zb, zt, r, rf = b['z_face'], b['z_baixo'], b['z_topo'], b['raio'], b['raio_face']
    p = Peca('base')
    p.torno([tuple(q) for q in b['ponta']], M['ponta'], 72)
    p.torno([(0, 6.9), (3.4, 6.9), (3.4, 7.2), (0, 7.2)], M['miolo'], 48)  # magnet in the cup of the tip
    p.torno([tuple(q) for q in b['colar']], mat, 96)
    # The sheet of the base has the buttons on x: quarter turn to the axes of the part.
    troca = lambda q: [(y, x) for x, y in q]
    esp = lambda q, x, y: [(u * x, t * y) for u, t in q]
    die = troca(suave([tuple(q) for q in b['adesivo']], 2, 30))
    poco = troca(suave(recuar([tuple(q) for q in b['adesivo']], -0.28), 2, 30))
    tr = b['trava']
    x0, x1, wj = tr['vao']
    vaos = [girar(retangulo(x0, x1, -wj, wj), s) for s in (0, 180)]
    oco = circulo(4.7, 72)
    quatro = [(x, y) for x in (1, -1) for y in (1, -1)]
    # Face: raised plate with the four sunken stickers, then the step and the round skirt.
    p.placa(circulo(rf - 0.55, 120), zf, zf + 0.4, mat, [esp(poco, *s) for s in quatro] + vaos + [oco], 0.14, 2)
    p.placa(circulo(rf - 0.02, 120), zf + 0.3, zf + 1.0, mat, vaos + [oco], 0.12, 1)
    for s in quatro:
        p.adesivo(esp(die, *s)[::s[0] * s[1]], zf + 0.27, M['adesivo_base'], uv_de(17, 1, -1), True)
    perfil_saia = [(rf - 0.2, zf + 0.32), (rf + 0.3, zf + 0.4), (rf + 0.95, zf + 0.62), (r - 0.5, zf + 0.98), (r - 0.12, zf + 1.35), (r, zf + 1.65), (r, zb), (r - 1.5, zb), (r - 1.5, zf + 1.3), (rf - 0.4, zf + 1.0)]
    p.torno(perfil_saia, mat, 120)
    fx, (ce, cb) = tr['faixa'], tr['bolinhas']
    rb, wb, hb = b['braco']
    for s in (0, 180):
        g = lambda q: girar(q, s)
        # Raised bridge of the latch: from the collar to the edge, then down the side as a chamfered block.
        lado = [(x0 - 0.02, zf - 0.32), (13.7, zf - 0.32), (14.9, zf + 0.12), (15.8, zf + 0.85), (16.2, zf + 1.5), (16.2, zt), (15.0, zt), (15.0, zf + 1.6), (x0 - 0.02, zf + 1.6)]
        for y in (-1, 1):
            p.placa(lado, (fx - wj) / -2, (fx - wj) / 2, mat, (), 0.18, 2, matriz=perfil(s, y * (fx + wj) / 2))
        p.placa(g([(3.5, -fx), (x0, -fx), (x0, fx), (3.5, fx)]), zf - 0.32, zf + 0.6, mat, [oco], 0.16, 2)
        for y in (-1, 1):
            c = g([(ce, y * cb)])[0]
            p.torno([(0, zf - 0.55), (0.25, zf - 0.52), (0.42, zf - 0.32), (0.42, zf), (0, zf)], mat, 20, c)
        # Latch: outer clip and the two prongs inside its window.
        c0, c1, cw = tr['clipe']
        clipe = [(c0 - 0.2, zf + 0.25), (c0 + 0.5, zf - 0.22), (c1 - 0.7, zf + 0.25), (c1 - 0.05, zf + 1.4), (c1, zt - 0.4), (c1 - 0.3, zt), (c0 + 1.2, zt), (c0 + 1.2, zf + 1.6), (c0 - 0.2, zf + 1.3)]
        p.placa(clipe, -cw, cw, mat, (), 0.22, 3, matriz=perfil(s))
        for y, comp in ((-1.6, x0 + 0.1), (1.6, x0 + 0.1)):
            p.placa(g(retangulo(comp, c0 + 0.3, y - 0.95, y + 0.95)), zf + 0.75, zf + 1.6, mat, (), 0.25, 2)
        p.placa(g(circulo(0.95, 28, (8.6, 0))), zb - 0.1, zb + 0.6, mat, [g(circulo(0.5, 20, (8.6, 0)))], 0.12, 1)
        p.placa(g(retangulo(x0 - 0.3, x1 + 0.6, -wj - 0.3, wj + 0.3)), zf + 1.5, zf + 2.1, mat, (), 0.1, 1)
        # Seen from inside: a solid sector around the latch, open outward where the clip passes.
        setor = arco(r - 0.02, -21.5, -13.2) + [(14.3, -3.8), (14.3, 3.8)] + arco(r - 0.02, 13.2, 21.5) + arco(12.3, 20, -20)
        p.placa(g(setor), zb - 0.4, zt - 0.05, mat, (), 0.22, 2)
        p.placa(g([(9.6, -3.2), (12.5, -3.2), (12.5, 3.2), (9.6, 3.2)]), zb - 0.2, zb + 0.35, mat, (), 0.15, 1)
        # Raised arm with the round button, a quarter turn from the latch.
        h = lambda q: girar(q, s + 90)
        braco = [(4.6, -hb), (rb - 0.4, -hb)] + [(rb - 0.4 + x, y) for x, y in girar(circulo(hb, 32), -90)[1:16]] + [(rb - 0.4, hb), (4.6, hb)]
        p.placa(h(braco), zf - 0.62, zf + 0.5, mat, (), 0.28, 3)
        p.placa(h([(rb, -1.0), (rb + 3.6, -2.3), (rb + 3.6, -1.2), (rb + 1.6, 0), (rb + 3.6, 1.2), (rb + 3.6, 2.3), (rb, 1.0)]), zf - 0.12, zf + 0.3, mat, (), 0.12, 1)
        for y in (-1, 1):
            p.placa(h([(5.6, y * 2.4), (12.9, y * 2.65), (12.9, y * 2.25), (6.6, y * 1.9)][::y]), zf - 0.14, zf + 0.3, mat, (), 0.1, 1)
        bx, by = h([(rb, 0)])[0]
        p.torno([(0, zf - 1.55), (0.45, zf - 1.5), (0.95, zf - 1.22), (1.25, zf - 0.8), (wb, zf - 0.55), (wb, zf - 0.3), (0, zf - 0.3)], mat, 36, (bx, by))
        # High wall over the buttons, where the disk sits.
        al = b['alto']
        p.placa(h(arco(r, -al, al) + arco(r - 1.9, al, -al)), zb - 0.3, zt, mat, (), 0.28, 3)
        for y in (-1, 1):
            p.placa(circulo(0.5, 20, h([polar(r - 0.8, y * (al + 9))])[0]), zb - 0.2, zb + 0.35, mat, (), 0.12, 2)
        # Inside: half-moon deck with its windows.
        k = b['deck']
        meia = math.degrees(math.asin(k['canal'] / k['raio']))
        lua = arco(k['raio'], -90 + meia, 90 - meia) + [(k['canal'], 4.0), (4.4, 3.4), (5.35, 0), (4.4, -3.4), (k['canal'], -4.0)]
        jan = [(y, x) for x, y in k['janela']]
        furos = [jan, [(x, -y) for x, y in jan]]
        if s:
            cx, cy, cr = k['redonda']
            furos[1] = circulo(cr, 32, (cy + 0.1, -cx))
        f0, f1, f2 = k['fenda']
        furos += [retangulo(max(f1, 5.6), f2, -f0, f0), circulo(k['furo'][1], 24, (k['furo'][0], 0))]
        p.placa(h(lua), zf + 0.9, k['z'], mat, [h(q) for q in furos], 0.15, 2)
    return p.juntar(F['folga'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'suporte': fazer_suporte, 'nucleo': fazer_nucleo, 'base': fazer_base}
