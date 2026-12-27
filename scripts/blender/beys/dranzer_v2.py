"""Dranzer V2: Cross Dranzer, Ten Balance, Cross Survivor, Neo Right SG (MW Core) and Customize Clutch Base, from dranzer-v2.json."""
import math

import bmesh
import bpy
from mathutils import Vector, geometry

from comum import fazer_disco, plano, uv_de
from pecas import Peca as PecaBase, arco, circulo, girar, retangulo, suave

polar = lambda r, g: (math.cos(math.radians(g)) * r, math.sin(math.radians(g)) * r)
inflar = lambda q, e: [(x * e, y * e) for x, y in q]
QUARTOS = [(1, 1), (-1, 1), (1, -1), (-1, -1)]
espelho = lambda q, s: [(x * s[0], y * s[1]) for x, y in q]


def interpolar(pontos, x):
    """Straight lines through [x, y] pairs, flat beyond both ends."""
    if x <= pontos[0][0]:
        return pontos[0][1]
    for (x0, y0), (x1, y1) in zip(pontos, pontos[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pontos[-1][1]


def grade(q, passo=1.3):
    """Points over the area of the outline: a sloped face needs them to bend."""
    xs, ys = [x for x, _ in q], [y for _, y in q]
    nx, ny = (int((max(v) - min(v)) / passo) + 1 for v in (xs, ys))
    return [(min(xs) + i * passo, min(ys) + j * passo) for i in range(1, nx) for j in range(1, ny)]


def _perto(x, y, q, d):
    for (ax, ay), (bx, by) in zip(q, q[1:] + q[:1]):
        c = (bx - ax) ** 2 + (by - ay) ** 2 or 1
        t = min(1, max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / c))
        if math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < d:
            return True
    return False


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
    """The curve fill of Blender leaves needles on outlines full of sharp corners: here the round edge has a
    limited miter and the faces come from a constrained triangulation. `relevo(x, y, z)` gives the final
    height of each point and `malha` the inner points that let a wide face follow it."""

    def _encher(self, bm, aneis, cima, malha, relevo, z):
        pts = [v for a in aneis for v in a]
        planos = [[v.co.xy[:] for v in a] for a in aneis]
        arestas, i = [], 0
        for a in aneis:
            arestas += [(i + k, i + (k + 1) % len(a)) for k in range(len(a))]
            i += len(a)
        dentro = [p for p in malha if _dentro(*p, planos[0]) and not any(_dentro(*p, q) for q in planos[1:]) and not any(_perto(*p, q, 0.2) for q in planos)]
        co, _, faces, origem, *_ = geometry.delaunay_2d_cdt([v.co.xy for v in pts] + [Vector(p) for p in dentro], arestas, [], 0, 1e-5)
        novo = lambda c: bm.verts.new((*c, relevo(*c, z) if relevo else z))
        vs = [pts[o[0]] if o and o[0] < len(pts) else novo(c) for c, o in zip(co, origem)]
        for f in faces:
            x, y = (sum(co[k][e] for k in f) / 3 for e in (0, 1))
            if _dentro(x, y, planos[0]) and not any(_dentro(x, y, q) for q in planos[1:]):
                f = f if (area([co[k][:] for k in f]) > 0) == cima else f[::-1]
                if len({vs[k] for k in f}) == 3:
                    try:
                        bm.faces.new([vs[k] for k in f])
                    except ValueError:
                        pass  # same triangle twice

    def _fechar(self, bm, mat, uv, matriz=None):
        me = bpy.data.meshes.new(self.nome)
        bm.to_mesh(me)
        bm.free()
        return self._guardar(me, mat, uv, matriz)

    def placa(self, contorno, z0, z1, mat, furos=(), borda=0.25, passos=2, uv=None, matriz=None, relevo=None, malha=()):
        voltas = [_limpo(contorno, True)] + [_limpo(f, False) for f in furos]
        b = min(borda, (z1 - z0) / 2 * 0.98)
        cantos = [90 * i / passos for i in range(passos + 1)]
        niveis = [(b * (1 - math.sin(math.radians(t))), z0 + b * (1 - math.cos(math.radians(t)))) for t in cantos]
        niveis += [(d, z0 + z1 - z) for d, z in reversed(niveis)]
        bm = bmesh.new()
        topo, fundo = [], []
        alto = relevo or (lambda x, y, z: z)
        for q in voltas:
            n = _normais(q)
            aneis = [[bm.verts.new((x + u * d, y + v * d, alto(x + u * d, y + v * d, z))) for (x, y), (u, v) in zip(q, n)] for d, z in niveis]
            for a, c in zip(aneis, aneis[1:]):
                for i in range(len(q)):
                    j = (i + 1) % len(q)
                    bm.faces.new((a[i], a[j], c[j], c[i]))
            fundo.append(aneis[0])
            topo.append(aneis[-1])
        self._encher(bm, topo, True, malha, relevo, z1)
        self._encher(bm, fundo, False, malha, relevo, z0)
        return self._fechar(bm, mat, uv, matriz)

    def folha(self, contorno, z, mat, uv, relevo, malha, baixo=False):
        """Sticker over a sloped face."""
        bm = bmesh.new()
        anel = [bm.verts.new((x, y, relevo(x, y, z))) for x, y in _limpo(contorno, True)]
        self._encher(bm, [anel], not baixo, malha, relevo, z)
        return self._fechar(bm, mat, uv)


def cupula(p, r, z0, z1, mat, em, lados=24):
    """Low round button: height z1 - z0 over a circle of radius r."""
    h = z1 - z0
    p.torno([(0, z0 - 0.3), (r, z0 - 0.3), (r, z0)] + [(r * math.cos(math.radians(t)), z0 + h * math.sin(math.radians(t))) for t in (22, 45, 68)] + [(0, z1)], mat, lados, em)


def fazer_anel(F, M):
    a, mat, adesivo = F['anel'], M['corpo'], M['adesivo_anel']
    k, (zr, zp, zl, zb, zc, zt) = a['mm_px'], a['z']
    # The sheet holds the upper left quarter: mirrored here to the first one.
    px = lambda q: [(-x, y) for x, y in plano(q, a['centro'], k)]
    curva = lambda n, canto=32: suave(px(a[n]), 2, canto)
    uv = uv_de(a['uv_meio'], k)
    rj, ra, rf = a['raio_janela'], a['raio_assento'], a['raio_faixa']
    p = Peca('anel')
    crista = lambda x, y: interpolar(a['rampa'], math.degrees(math.atan2(abs(y), abs(x))))
    base = zl - 0.6

    def rampa(x, y, z):
        """Wall of the claw: full height beside the V, down to the ledge at the tip of the horn."""
        return z if z < base else base + (z - base) * (zt - crista(x, y) - base) / (zt - base)

    def chifre(x, y, z):
        """Face of the claw: flat inside; the horn follows the wall down."""
        w = min(1, max(0, (math.hypot(x, y) - 15.6) / 3))
        cai = min(zc - zl - 0.3, max(0, zc - (zt - crista(x, y) - 0.45))) * w * w * (3 - 2 * w)
        return z if z < base else base + (z - base) * (zc - cai - base) / (zc - base)

    def degrau(q, dentro, fora):
        """Step halfway along the outer wall: a different inset on each side of it."""
        def um(x, y):
            r, g = math.hypot(x, y), math.degrees(math.atan2(y, x))
            d = 0 if r < 21.5 else fora if g > 32.5 else dentro
            return (x * (1 - d / r), y * (1 - d / r))
        return [um(x, y) for x, y in q]

    fora = lambda q: degrau(q, 0.35, 0)
    contorno, corpo, die = suave(fora(px(a['contorno'])), 2, 32), curva('corpo', 28), curva('sticker', 28)
    parede = degrau(curva('crista'), 0, 0.38)
    for s in QUARTOS:
        g = lambda q: espelho(q, s)
        # Hollow lower shell with the ledge around the claw.
        p.placa(g(contorno), zp, zl - 0.2, mat, [g(recuar(fora(px(a['contorno'])), 0.75))], 0.15, 1)
        p.placa(g(contorno), zl - 0.7, zl, mat, (), 0.18, 2)
        # No floor under the sticker: it crossed the sheet at the tip of the horn.
        p.placa(g(inflar(corpo, 1.002)), zl - 0.4, zc, mat, [g(die)], 0.13, 2, relevo=chifre, malha=g(grade(corpo)))
        p.folha(g(die), zc - 0.13, adesivo, uv, chifre, g(grade(die, 1.1)))
        p.placa(g(inflar(parede, 0.998)), zl - 0.4, zt, mat, (), 0.6, 4, relevo=rampa, malha=g(grade(parede)))
        x, y, r = a['esfera']
        cupula(p, r, zt - 0.05, zt + 0.42, mat, g(px([[x, y]]))[0])
        # Small hook beside the V and its lower web.
        nub = px(a['nub'])
        p.placa(g(nub), zp + 0.1, zl - 0.1, mat, (), 0.12, 1)
        p.placa(g(px(a['nub'][3:])), zl - 0.3, zb + 0.35, mat, (), 0.2, 2)
    zv, cai = a['v_z']
    cunha = lambda x, y, z: z if z < zl else zl + (z - zl) * (zv - cai * (abs(x) - rj) - zl) / (zv - zl)
    meio, meia = px(a['v']), px(a['vs'])
    v = meio + [(x, -y) for x, y in reversed(meio[1:-1])]
    v2 = meia + [(x, -y) for x, y in reversed(meia[1:-1])]
    furo = [(rj + 0.7, 1.05), (14.6, 1.15), (17.3, 0), (14.6, -1.15), (rj + 0.7, -1.05)]
    for s in (1, -1):
        g = lambda q: [(x * s, y) for x, y in q]
        p.placa(g(v), zp, zv - 0.25, mat, [g(furo)], 0.05, 1, relevo=cunha, malha=g(grade(v)))
        p.placa(g(v), zv - 0.3, zv, mat, [g(v2), g(furo)], 0.1, 2, relevo=cunha, malha=g(grade(v)))
        p.folha(g(v2), zv - 0.13, adesivo, uv, cunha, g(grade(v2, 1.1)))
        p.placa(g(furo), zl, zv - 1.25, mat, (), 0.05, 1, relevo=cunha)
        p.placa(g([(rj + 0.95, 0.6), (14.5, 0.65), (16.0, 0), (14.5, -0.65), (rj + 0.95, -0.6)]), zl, zv - 0.7, mat, (), 0.15, 2, relevo=cunha)
    # Inner ring: window around the chip, bands over the two arms and the rim that sits on the disk.
    x0 = px([[985, 600]])[0][0]
    corte = math.degrees(math.acos(x0 / rj))
    vao = []
    for s in (0, 180):
        vao += arco(rj, s - corte, s + corte) + [polar(9.55, s + 51.5)] + arco(ra, s + 53, s + 127) + [polar(9.55, s + 128.5)]
    r0, r1, m = a['fendas']
    fendas = [arco(r1, s - m, s + m) + arco(r0, s + m, s - m) for s in (90, 270)]
    p.placa(circulo(rf - 0.02, 144), zp + 0.35, zl - 0.12, mat, [vao, *fendas], 0.08, 1)
    p.placa(circulo(14.2, 128), zr, zl - 0.3, mat, [circulo(rj + 0.02, 128)], 0.2)
    p.placa(circulo(rf - 0.05, 144), zp, zl - 0.3, mat, [circulo(rf - 0.95, 144)], 0.15)
    for s in (0, 180):
        t = math.degrees(math.acos((x0 - 0.02) / rf))
        faixa = arco(rf, s + t, s + 180 - t) + arco(rj + 0.3, s + 180 - corte + 4, s + corte - 4)
        p.placa(faixa, zp + 0.05, zb, mat, [girar(fendas[0], s)], 0.28, 3)
        for x, r, raio in a['bolinhas']:
            for e in (-1, 1):
                p.torno([(0, zp + 0.35), (raio * 0.75, zp + 0.35), (raio, zp + 0.6), (raio, zb - 0.75), (raio * 0.72, zb - 0.45), (0, zb - 0.32)], mat, 24, girar([(e * x, r)], s)[0])
        for e in (-1, 1):  # posts beside the arms of the chip
            p.placa(girar(retangulo(*sorted((e * 4.5, e * 5.7)), 8.25, 9.6), s), zl - 0.3, zb + 1.35, mat, (), 0.25, 2)
    return p.juntar(0)


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), zb, zg, r, rs, w, rb, (g0, g1, abre) = c['z'], c['z_braco'], c['z_gancho'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco'], c['gancho']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.45), (r - 0.12, z1 - 0.14), (r - 0.42, z1), (rs + 0.3, z1), (rs + 0.05, z1 - 0.1), (rs, z1 - 0.32), (0, z1 - 0.32)], mat, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.28, M['adesivo_chip'], uv_de(128, rs / 126))
    for g in (40, 130, 220, 310):  # ejector marks underneath
        p.placa(circulo(0.85, 24, polar(4.9, g)), z0 - 0.08, z0 + 0.1, mat, (), 0.04, 1)
    for lado in (90, 270):
        # The arm runs under the hook; only the lower one has the round hole at its end.
        furo = [girar(circulo(0.72, 24, (rb - 0.35, 0)), lado)] if lado == 270 else []
        p.placa(girar(retangulo(4, g0 + 0.5, -w, w), lado), z0 + 0.1, zb, mat, furo, 0.15, 2)
        if lado == 90:
            p.placa(girar(retangulo(rb - 0.95, rb - 0.05, -0.55, 0.55), lado), zb - 0.1, zb + 0.07, mat, (), 0.05, 1)
        p.placa(girar(arco(g1, -abre, abre, 2) + arco(g0, abre, -abre, 2), lado), z0 - 0.05, zg, mat, (), 0.4, 3)
        p.placa(girar(arco(g1 - 0.25, -abre + 1.5, abre - 1.5) + arco(g0 + 0.25, abre - 1.5, -abre + 1.5), lado), z0 - 1.3, z0 + 0.3, mat, (), 0.1, 1)
        for s in (-1, 1):  # gussets between the arm and the round body
            p.placa(girar([(6.2, s * 5.0), (8.6, s * 3.8), (6.8, s * 3.6)], lado), z0 + 0.1, zb, mat, (), 0.1, 1)
    return p.juntar(0)


def fazer_suporte(F, M):
    """Cross Survivor: ring with a sloped lower face, four pads and the clips that hold it to the base."""
    s, mat, adesivo = F['suporte'], M['corpo'], M['adesivo_suporte']
    (ri, rm, re), (zi, ze, zt), (rp, fora, dentro), (rc, ac) = s['raios'], s['z'], s['pad'], s['clipe']
    d0, d1, m0, m1 = s['die']
    p = Peca('suporte')
    p.torno([(ri, zt - 0.15), (ri, zi + 0.35), (ri + 0.15, zi + 0.12), (rm - 0.1, zi + 0.05), (rm, zi), (re - 0.25, ze - 0.15), (re, ze + 0.1), (re, zt - 0.3), (re - 0.2, zt), (ri + 0.2, zt)], mat, 160)
    cone = lambda x, y, z: z + (math.hypot(x, y) - rm) * (ze - 0.15 - zi) / (re - 0.25 - rm)
    uv = uv_de(23, 1, -1)
    aneis = lambda q: [polar(r, g) for r in (18.6, 19.4, 20.2, 21.0) for g in range(0, 360, 3) if _dentro(*polar(r, g), q)]
    for g in (0, 90, 180, 270):
        q = girar(arco(d1, -m1, m1) + arco(d0, m0, -m0), g)
        # Slanted ends: the plate is wider outside, like the gap beside the pads.
        p.folha(q, zi - 0.03, adesivo, uv, cone, aneis(q), True)
        t = g + 45
        pad = girar([polar(ri + 0.35, -dentro - 1.2), polar(rp - 1.1, -fora - 2.1), polar(rp - 0.35, -fora - 1), polar(rp - 0.1, -fora + 0.6), polar(rp - 0.25, 0),
                     polar(rp - 0.1, fora - 0.6), polar(rp - 0.35, fora + 1), polar(rp - 1.1, fora + 2.1), polar(ri + 0.35, dentro + 1.2)], t)
        desce = lambda x, y, z: z if z > zi + 1 else cone(x, y, z)
        p.placa(pad, zi - 0.3, zt - 0.02, mat, (), 0.22, 2, relevo=desce, malha=aneis(pad))
        o = girar([polar(ri + 0.75, -dentro - 0.2), polar(rp - 1.05, -fora - 1.2), polar(rp - 0.65, -fora + 0.5), polar(rp - 0.65, fora - 0.5), polar(rp - 1.05, fora + 1.2), polar(ri + 0.75, dentro + 0.2)], t)
        p.folha(o, zi - 0.32, adesivo, uv, cone, aneis(o), True)
        # Clip: raised rim around a sunken floor.
        clipe = girar(arco(ri + 0.3, -ac + 0.6, ac - 0.6) + [polar(rc + 0.55, ac), polar(rc + 0.15, ac - 0.5)] + arco(rc, ac - 2, -ac + 2) + [polar(rc + 0.15, -ac + 0.5), polar(rc + 0.55, -ac)], t)
        p.placa(clipe, zi + 1.9, zt - 0.4, mat, (), 0.25, 2)
        oco = girar(arco(ri + 0.1, -ac + 3, ac - 3) + arco(rc + 0.6, ac - 2.4, -ac + 2.4), t)
        p.placa(clipe, zi + 1.0, zi + 2.0, mat, [oco], 0.2, 2)
    return p.juntar(0)


def fazer_nucleo(F, M):
    """Neo Right SG, closed, with the top of the Metal Weight Core showing."""
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2, z3, z4, z5), rt, (ax, ay), (lx, ly), rg, rs, rf = n['z'], n['raio_tambor'], n['asa'], n['lingua'], n['garra'], n['tampa'], n['furo']
    p = Peca('nucleo')
    p.torno([(rf, z0), (rt - 0.3, z0), (rt, z0 + 0.3), (rt, z4), (rf, z4)], mat, 96)
    p.placa(circulo(rs, 112), z4 - 0.1, z5, mat, [circulo(rf, 96)], 0.3, 3)
    dente = lambda r, a0, a1, z, y: p.placa(arco(r, a0, a1) + arco(rf + 0.6, a1, a0), z, y, mat, (), 0.25, 2)
    for s in (0, 180):
        dente(rg, -62 + s, 62 + s, z4 - 0.1, z5 - 0.03)
        dente(rg + 0.35, 58 + s, 122 + s, z3, z4 + 0.1)
        p.placa(girar([(rt - 1, -ay), (ax - 0.5, -ay), (ax, -ay + 0.5), (ax, ay - 0.5), (ax - 0.5, ay), (rt - 1, ay)], s), z0, z1, mat, (), 0.25)
        p.placa(girar([(rt - 2, -ly), (lx - 1.0, -ly), (lx - 0.25, -ly + 0.55), (lx, 0), (lx - 0.25, ly - 0.55), (lx - 1.0, ly), (rt - 2, ly)], s), z0 + 0.2, z2 - 0.3, mat, (), 0.4, 3)
        p.placa(girar(retangulo(rf + 0.4, rs - 0.3, -0.05, 0.05), s), z5 - 0.02, z5 + 0.03, mat, (), 0.01, 1)
    ri, ra = n['ima'], n['adesivo']
    p.torno([(0, z0 + 0.5), (ri, z0 + 0.5), (ri, z5 - 0.55), (ri - 0.2, z5 - 0.35), (0, z5 - 0.35)], mat, 96)
    p.torno([(0, z0 + 0.1), (4.6, z0 + 0.1), (4.6, z0 + 0.6), (0, z0 + 0.6)], M['aco'], 64)
    p.adesivo(circulo(ra, 96), z5 - 0.31, M['adesivo_nucleo'], uv_de(128, ra / 124))
    return p.juntar(n['giro'])


def fazer_base(F, M):
    """Seen from below: x = axis of the ribbed latches, y = axis of the open windows."""
    b, mat, adesivo = F['base'], M['corpo'], M['adesivo_base']
    zt, r = b['z_topo'], b['raio']
    p = Peca('base')
    for q, lados in ((b['ponta'], 72), (b['colar'], 96), (b['labio'], 128)):
        fechado = [tuple(v) for v in q]
        o = p.torno(fechado + ([(0, 3.35)] if q is b['ponta'] else []), mat, lados)
        if q is b['ponta']:
            p.movel('ponta', o)  # the clutch pulls it into the collar
    vales = [girar(retangulo(5.3, 8.35, -2.3, 2.3), g) for g in (90, 270)]
    p.placa(circulo(8.75, 96), 5.6, 6.2, mat, [circulo(3.9, 48), *vales], 0.1, 1)
    p.torno([(3.5, 6.35), (8.8, 6.35), (8.8, 6.7), (3.5, 6.7)], mat, 96)
    p.placa(circulo(10.0, 96), 10.35, 10.85, mat, (), 0.1, 1)
    zf = lambda x, y, z: z + interpolar(b['flange'], math.hypot(x, y))
    j0, j1, jw = b['janela']
    vaos = [girar(retangulo(j0, j1, -jw, jw), g) for g in (90, 270)]
    malha = [polar(q, g) for q in (10.5, 12.5) for g in range(0, 360, 5)]
    p.placa(circulo(14.46, 160), 0, 1.25, mat, [circulo(9.6, 96), *vaos], 0.03, 1, relevo=zf, malha=malha)
    p.placa(circulo(r, 160), 0, 1.25, mat, [circulo(14.43, 160)], 0.08, 2, relevo=zf)
    d0, d1, m0, m1 = b['adesivo']
    uv = uv_de(16, 1, -1)
    for g in (45, 135, 225, 315):
        die = girar(arco(d1, -m1, m1) + arco(d0, m0, -m0), g)
        quadro = girar(arco(d1 + 0.4, -m1 - 1.8, m1 + 1.8) + arco(d0 - 0.4, m0 + 2.2, -m0 - 2.2), g)
        p.placa(quadro, -0.32, 0.2, mat, [die], 0.12, 2, relevo=zf)
        p.folha(die, -0.06, adesivo, uv, zf, [q for q in (polar(e, a) for e in (11.7, 12.5, 13.3) for a in range(0, 360, 4)) if _dentro(*q, die)], True)
    for g in (90, 270):
        # Chamfered block between the window and the edge; ledges of the lock inside the window.
        bloco = girar(arco(r + 0.12, -11, 11) + [(14.25, 3.75), (14.25, -3.75)], g)
        p.placa(bloco, -0.42, 0.4, mat, (), 0.12, 2, relevo=zf)
        p.placa(girar(arco(r + 0.12, -11, 11) + arco(r - 1.2, 11, -11), g), 12.9, zt - 0.6, mat, (), 0.12, 1)
        p.placa(girar(retangulo(8.5, 16.0, -5.2, 5.2), g), 12.3, 12.9, mat, (), 0.1, 1)
        p.placa(girar(retangulo(10.5, 11.9, -2.9, 1.0), g), 10.7, 12.6, mat, (), 0.2, 2)
        p.placa(girar(retangulo(12.4, 14.0, -1.6, 2.4), g), 11.4, 12.6, mat, (), 0.2, 2)
        p.placa(arco(10.22, g - 25, g + 25) + arco(9.8, g + 25, g - 25), 7.15, 9.95, mat, (), 0.08, 1)
        # Two bumps in the gaps between the half moons of the drum.
        p.placa(girar(retangulo(5.4, 8.25, -1.45, 1.45), g), 5.9, 6.4, mat, (), 0.2, 2)
        c = polar(6.8, g)
        p.placa(circulo(0.85, 28, c), 5.6, 6.0, mat, [circulo(0.4, 20, c)], 0.12, 2)
    rt, rw, (t0, t1, t2) = b['trava']
    s0, s1 = b['saia']
    for g in (0, 180):
        lua = arco(8.45, g - 66, g + 66) + arco(5.25, g + 52, g - 52)
        p.placa(lua, 5.3, 6.3, mat, (), 0.18, 2)
        for e in (-1, 1):  # shallow oval outlines on the half moons
            oval = arco(7.6, g + e * 14, g + e * 50) + [polar(6.7, g + e * 54)] + arco(5.95, g + e * 48, g + e * 14) + [polar(6.7, g + e * 9)]
            p.placa(oval, 5.17, 5.4, mat, (), 0.12, 2)
        # Latch with ribs, in two steps.
        for z, y, e in ((t0, t1, 0), (t1 - 0.05, t2, -0.35)):
            p.placa(girar(retangulo(9.6, rt + e, -rw, rw), g), z, y, mat, (), 0.25, 2)
            for i in range(5):
                p.placa(girar(circulo(0.42, 14, (rt + e, (i - 2) * 1.42)), g), z + 0.05, y - 0.05, mat, (), 0.2, 2)
    for meia, eixo in ((s0, (0, 180)), (s1, (90, 270))):
        for g in eixo:
            p.placa(arco(r, g - meia, g + meia) + arco(r - 1.5, g + meia, g - meia), 13.2, zt, mat, (), 0.18, 2)
    rd, g0, rr = b['pontos']
    for i in range(12):
        x, y = polar(rd, g0 + 30 * i)
        z = zf(x, y, 0) - (0.42 if abs((g0 + 30 * i) % 180 - 90) < 11 else 0)
        p.torno([(0, z - 0.4), (rr * 0.6, z - 0.32), (rr, z - 0.05), (rr, z + 0.4), (0, z + 0.4)], mat, 16, (x, y))
    # Inside: seat of the Spin Gear.
    p.placa(circulo(14.0, 112), 11.6, 14.4, mat, [circulo(13.35, 112)], 0.15, 1)
    return p.juntar(0)


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'suporte': fazer_suporte, 'nucleo': fazer_nucleo, 'base': fazer_base}
