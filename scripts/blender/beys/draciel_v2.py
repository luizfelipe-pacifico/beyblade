"""Draciel V2: Strike Turtle, Fin Tector, Neo Right SG and Switch Metal Ball Base, from draciel-v2.json."""
import math

from comum import dobro, fazer_disco, plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

polar = lambda r, g: (math.cos(math.radians(g)) * r, math.sin(math.radians(g)) * r)
inflar = lambda q, e: [(x * e, y * e) for x, y in q]


def recuar(q, d):
    """Outline moved inward by d, corner by corner (outward when d is negative)."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1]))
    s = 1 if area > 0 else -1
    saida = []
    for i, p in enumerate(q):
        n = []
        for a, b in ((q[i - 1], p), (p, q[(i + 1) % len(q)])):
            c = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            n.append((-(b[1] - a[1]) / c * s, (b[0] - a[0]) / c * s))
        x, y = n[0][0] + n[1][0], n[0][1] + n[1][1]
        k = min(d * 2 / max(x * x + y * y, 0.5), 1.5 * abs(d)) if d > 0 else max(d * 2 / max(x * x + y * y, 0.5), 1.5 * d)
        saida.append((p[0] + x * k, p[1] + y * k))
    return saida


def arredondar(q, r, n=4):
    """Rounds every corner of the outline, cutting at most r (or 40% of the edge) on each side."""
    saida = []
    for i, (x, y) in enumerate(q):
        pontas = []
        for u, v in (q[i - 1], q[(i + 1) % len(q)]):
            c = math.hypot(u - x, v - y) or 1
            k = min(r / c, 0.4)
            pontas.append((x + (u - x) * k, y + (v - y) * k))
        (ax, ay), (bx, by) = pontas
        for j in range(n + 1):
            t = j / n
            saida.append(((1 - t) ** 2 * ax + 2 * t * (1 - t) * x + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * y + t * t * by))
    return saida


def fazer_anel(F, M):
    a, mat, adesivo = F['anel'], M['corpo'], M['adesivo_anel']
    k, (zr, zp, z0, zb, zm, zt), eixo = a['mm_px'], a['z'], a['eixo']
    px = lambda q: plano(q, a['centro'], k)
    curva = lambda q: suave(px(q), 2, 24)
    uv = uv_de(a['uv_meio'], k)
    p = Peca('anel')
    (j0, j1), rj, ra = a['janela'], a['raio_janela'], a['raio_assento']
    vao = dobro(arco(rj, j0, j1) + arco(ra, j1 + 1.5, 180 + j0 - 1.5))
    fora = suave(dobro(px(a['meio_contorno'])), 2, 24)
    r0, r1, meia = a['fendas']
    fendas = [arco(r1, eixo + s - meia, eixo + s + meia) + arco(r0, eixo + s + meia, eixo + s - meia) for s in (0, 180)]
    p.placa(fora, z0, zb, mat, [vao, *fendas], 0.15, 2)
    # Underside: hollow, with the outer wall, the rim that sits on the disk and the lips that hold the chip.
    # The thorn is thinner than two walls: the hollow passes behind it.
    sem = dobro(px([q for i, q in enumerate(a['meio_contorno']) if i not in a['espinho']]))
    p.placa(fora, zp, zb - 0.25, mat, [suave(recuar(sem, a['parede']), 1)], 0.25)
    p.placa(circulo(a['raio_aro'], 128), zr, z0 + 0.3, mat, [circulo(rj + 0.05, 128)], 0.2)
    l0, l1, lm = a['labio']
    h, hm, hr = a['furinhos']
    re, rr, onde = a['ejetores']
    for s in (0, 180):
        p.placa(arco(l1, eixo + s - lm, eixo + s + lm) + arco(l0, eixo + s + lm, eixo + s - lm), zp + 0.5, z0 + 0.2, mat, (), 0.2)
        p.placa(arco(l0 + 0.1, eixo + s - 24, eixo + s + 16) + arco(l0 - 0.45, eixo + s + 16, eixo + s - 24), zp + 1.0, z0 + 0.3, mat, (), 0.15)
        for g in (-hm, hm):
            p.placa(circulo(hr + 0.12, 20, polar(h, eixo + s + g)), z0 - 0.08, z0 + 0.1, mat, [circulo(hr, 20, polar(h, eixo + s + g))], 0.04, 1)
        for g in onde:
            p.placa(circulo(rr, 32, polar(re, g + s)), z0 - 0.35, z0 + 0.1, mat, (), 0.12, 2)
    paineis = [curva(q) for q in a['paineis']]
    d = a['adesivos']
    faixa = curva(d['azul'])
    medio = px(a['medio']) + arco(rj + 0.02, j0 + 1, 166) + px(a['medio_fim'])
    fundo_painel = zt - 0.55
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        # Middle level: the inner band of the ring, with the blue sticker sunk in it.
        p.placa(g(inflar(medio, 1.002)), zb - 0.2, zm - 0.2, mat, (), 0.05, 1)
        p.placa(g(inflar(medio, 1.002)), zm - 0.25, zm, mat, [g(faixa)], 0.1, 2)
        p.adesivo(g(faixa), zm - 0.17, adesivo, uv)
        # Upper level: raised edges around the three outer panels.
        coroa = curva(a['coroa'])
        p.placa(g(inflar(coroa, 1.004)), zb - 0.3, fundo_painel, mat, (), 0.05, 1)
        sulcos = [px(q) for q in a['sulcos'] + a['rebaixos']]
        p.placa(g(inflar(coroa, 1.004)), fundo_painel - 0.05, zt, mat, [g(q) for q in paineis + sulcos], 0.22, 3)
        for q in a['rebaixos']:
            p.placa(g(px(q)), fundo_painel - 0.1, zt - 0.22, mat, (), 0.08, 1)
        for q in ('estrelas', 'v2', 'verde'):
            p.adesivo(g(curva(d[q])), fundo_painel + 0.03, adesivo, uv)
        for q in a['frisos']:
            z = zm if max(x for x, _ in q) > 800 else zt
            p.placa(g(px(q)), z - 0.2, z + 0.2, mat, (), 0.12, 2)
        p.placa(g(inflar(curva(a['gancho_baixo']), 1.003)), zb - 0.2, zm + 0.1, mat, (), 0.3, 3)
        # Tab with the white and purple sticker, and the fan of ribs beside it.
        p.placa(g(inflar(curva(a['aba']), 1.004)), zb - 0.2, zm + 0.35, mat, (), 0.25, 3)
        p.adesivo(g(curva(d['aba'])), zm + 0.38, adesivo, uv)
        for x0, y0, x1, y1 in a['leque']:
            (u0, v0), (u1, v1) = px([[x0, y0], [x1, y1]])
            c = math.hypot(u1 - u0, v1 - v0)
            nx, ny = -(v1 - v0) / c * 0.2, (u1 - u0) / c * 0.2
            p.placa(g([(u0 - nx, v0 - ny), (u1 - nx, v1 - ny), (u1 + nx, v1 + ny), (u0 + nx, v0 + ny)]), zb - 0.1, zb + 0.35, mat, (), 0.15, 2)
    return p.juntar(-eixo)


def fazer_chip(F, M):
    c, mat = F['chip'], M['corpo']
    (z0, z1), zb, zg, r, rs, w, rb, (g0, g1, abre) = c['z'], c['z_braco'], c['z_gancho'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco'], c['gancho']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.45), (r - 0.12, z1 - 0.14), (r - 0.42, z1), (rs + 0.3, z1), (rs + 0.05, z1 - 0.1), (rs, z1 - 0.32), (0, z1 - 0.32)], mat, 128)
    giro = math.radians(c['giro_arte'])
    uv = lambda q: uv_de(128, rs / 126)((q[0] * math.cos(giro) + q[1] * math.sin(giro), q[1] * math.cos(giro) - q[0] * math.sin(giro)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.28, M['adesivo_chip'], uv)
    for x, y in ((4.9, 40), (4.9, 130), (4.9, 220), (4.9, 310)):  # ejector marks underneath
        p.placa(circulo(0.85, 24, polar(x, y)), z0 - 0.08, z0 + 0.1, mat, (), 0.04, 1)
    rt, t = c['trava']
    f0, f1, fm = F['anel']['fendas']
    for lado in (0, 180):
        # Arm with its small half-round notch; it stops short of the hook, which stands apart as an arch.
        ponta = arco(rb, -math.degrees(math.asin(w / rb)), -7) + [(x + rb - 0.1, y) for x, y in girar(circulo(0.65, 16), 90)[1:8]] + arco(rb, 7, math.degrees(math.asin(w / rb)))
        p.placa(girar([(4, -w), *ponta, (4, w)], lado), z0 + 0.1, zb, mat, (), 0.18)
        p.placa(girar(circulo(0.7, 24, (rb - 1.9, 1.9)), lado), zb - 0.1, zb + 0.08, mat, [girar(circulo(0.58, 24, (rb - 1.9, 1.9)), lado)], 0.03, 1)
        p.placa(girar(retangulo(rb - 1, g0 + 0.6, -w * 0.9, w * 0.9), lado), z0, z0 + 0.7, mat, (), 0.1)
        p.placa(girar(arco(g1, -abre, abre, 2) + arco(g0, abre * 1.03, -abre * 1.03, 2), lado), z0 - 0.05, zg, mat, (), 0.42, 3)
        # The foot of the hook fills the slot of the ring.
        p.placa(girar(arco(f1 + 0.1, -fm - 1, fm + 1) + arco(f0 - 0.1, fm + 1, -fm - 1), lado), z0 + 0.45, z0 + 0.95, mat, (), 0.05, 1)
        for s in (-1, 1):
            p.placa(girar(circulo(t, 24, (rt, s * (w + 0.62))), lado), z0, zb - 0.25, mat, (), 0.25)
    return p.juntar(0)


def fazer_suporte(F, M):
    """Fin Tector: two reversible fins that clip on the edge of the base, under the disk."""
    s, mat = F['suporte'], M['corpo']
    z0, z1 = s['z']
    die = arredondar([tuple(q) for q in s['die']], 0.4, 3)
    fora = arredondar(recuar([tuple(q) for q in s['die']], -s['margem']), 0.9, 4)
    m, (c0, c1), no = s['uv_meio'], s['raio_clipe'], s['no']
    p = Peca('suporte')
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        uv = lambda sinal: (lambda co: uv_de(m, 1, sinal)(girar([(co[0], co[1])], -lado)[0]))
        p.placa(g(fora), z0 + 0.3, z1 - 0.3, mat, (), 0.1, 1)
        p.placa(g(fora), z1 - 0.8, z1, mat, [g(die)], 0.25, 3)
        p.placa(g(fora), z0, z0 + 0.8, mat, [g(die)], 0.25, 3)
        p.adesivo(g(die), z1 - 0.27, M['adesivo_suporte_topo'], uv(1))
        p.adesivo(g(die), z0 + 0.27, M['adesivo_suporte_fundo'], uv(-1), True)
        for a0, a1 in s['clipes']:
            meio, q = (a0 + a1) / 2, (a1 - a0) / 2 - 3.6
            janela = arco(c1 - 0.7, meio - 5.5, meio + 5.5) + arco(c0 + 0.95, meio + 5.5, meio - 5.5)
            p.placa(g(arco(c1, a0, a1) + arco(c0 + 0.2, meio + q, meio - q)), z0 + 0.4, z1 - 0.3, mat, [g(janela)], 0.25, 2)
            p.placa(g(janela), (z0 + z1) / 2 - 0.7, (z0 + z1) / 2 + 0.7, mat, (), 0.02, 1)
            for b in (meio - q, meio + q):  # round ends of the clip
                p.placa(g(circulo(no, 28, polar(c0 + no, b))), z0 + 0.15, z1 - 0.05, mat, (), 0.25, 2)
    return p.juntar(s['giro'])


def fazer_nucleo(F, M):
    """Neo Right SG with the blue Magnecore inside."""
    n, mat = F['nucleo'], M['corpo']
    (z0, z1, z2, z3, z4, z5), rt, (ax, ay), (lx, ly), rg, rs, rf = n['z'], n['raio_tambor'], n['asa'], n['lingua'], n['garra'], n['tampa'], n['furo']
    p = Peca('nucleo')
    p.torno([(rf, z0), (rt - 0.3, z0), (rt, z0 + 0.3), (rt, z4), (rf, z4)], mat, 96)
    p.placa(circulo(rs, 112), z4 - 0.1, z5, mat, [circulo(rf, 96)], 0.3, 3)
    # Claws: two long ones on the flange and two lower, which lock under the ring.
    dente = lambda r, a0, a1, z, y: p.placa(arco(r, a0, a1) + arco(rf + 0.6, a1, a0), z, y, mat, (), 0.25, 2)
    for s in (0, 180):
        dente(rg, -62 + s, 62 + s, z4 - 0.1, z5 - 0.03)
        dente(rg + 0.35, 58 + s, 122 + s, z3, z4 + 0.1)
        p.placa(girar([(rt - 1, -ay), (ax - 0.5, -ay), (ax, -ay + 0.5), (ax, ay - 0.5), (ax - 0.5, ay), (rt - 1, ay)], s), z0, z1, mat, (), 0.25)
        p.placa(girar([(rt - 2, -ly), (lx - 1.0, -ly), (lx - 0.25, -ly + 0.55), (lx, 0), (lx - 0.25, ly - 0.55), (lx - 1.0, ly), (rt - 2, ly)], s), z0 + 0.2, z2 - 0.3, mat, (), 0.4, 3)
        p.placa(girar([(rt - 3, ay - 1), (rt - 0.6, ay + 1.9), (rt - 1.0, ay - 1)], s), z0, z1 + 0.5, mat, (), 0.15)
        p.placa(girar(retangulo(rf + 0.4, rs - 0.3, -0.05, 0.05), s), z5 - 0.02, z5 + 0.03, mat, (), 0.01, 1)
    ri, ra = n['ima'], n['adesivo']
    p.torno([(0, z0 + 0.5), (ri, z0 + 0.5), (ri, z5 - 0.55), (ri - 0.2, z5 - 0.35), (0, z5 - 0.35)], M['ima'], 96)
    p.adesivo(circulo(ra, 96), z5 - 0.31, M['adesivo_nucleo'], uv_de(128, ra / 124))
    return p.juntar(n['giro'])


def fazer_base(F, M):
    """x = axis of the latches, y = axis of the two metal balls."""
    b, mat = F['base'], M['corpo']
    zf, zr, zt, r, rf = b['z_face'], b['z_baixo'], b['z_topo'], b['raio'], b['raio_face']
    p = Peca('base')
    # Tall round tip in its octagonal well.
    rp = b['ponta']
    p.torno([(rp * math.sin(math.radians(t)), rp - rp * math.cos(math.radians(t))) for t in range(0, 91, 9)] + [(rp - 0.05, 5), (rp, zf - 1), (0, zf - 1)], mat, 56)
    bl, tu = b['bloco'], b['tubo']
    (z0, z1), (w0, w1), c, v, mi, (ox, oy) = bl['z'], bl['meia'], bl['comprimento'], bl['vao'], bl['miolo'], bl['octogono']
    oito = [(ox, oy * 0.45), (ox * 0.5, oy), (-ox * 0.5, oy), (-ox, oy * 0.45), (-ox, -oy * 0.45), (-ox * 0.5, -oy), (ox * 0.5, -oy), (ox, -oy * 0.45)]
    p.placa(retangulo(-v - 1.2, v + 1.2, -mi, mi), z0 + 0.03, z0 + 2.2, mat, [oito], 0.12)
    p.placa(retangulo(-v - 0.1, v + 0.1, -mi, mi), z0 + 2.0, z1, mat, (), 0.05, 1)
    for s in (0, 180):
        # Rails with sloped sides; the ball mounts turn between them.
        p.placa([(v + 1.1, z0), (w0, z0), (w0 + 0.35, z0 + 0.5), (w1, z1), (v + 1.1, z1)], -c, c, mat, (), 0.3, 3, matriz=perfil(s))
        for y in (-c + 1.0, c - 1.0):
            p.placa(girar(retangulo(v + 0.35, w0 - 0.45, y - 0.72, y + 0.72), s), z0 - 0.06, z0 + 0.3, mat, (), 0.05, 1)
        for y in (-1, 1):
            p.placa(girar(retangulo(v, v + 1.4, *sorted((y * (mi - 0.3), y * (c - 0.3)))), s), z0 + 0.03, z1, mat, (), 0.25, 2)
            p.placa(girar(retangulo(v - 0.75, v + 0.1, y * 7.7 - 1.5, y * 7.7 + 1.5), s), z0 + 0.7, z1, mat, (), 0.15)
    (t0, t1, t2), (r0, r1, r2), boca, (zb, rb) = tu['z'], tu['raios'], tu['boca'], tu['bola']
    for s in (-1, 1):
        em = (0, s * tu['em'])
        tubo = p.torno([(boca, t0 + 0.15), (boca + 0.15, t0), (r0 - 0.1, t0), (r0 + 0.12, t0 + 0.2), (r0 + 0.35, t0 + 0.75), (r1, t1), (r2, t1 + 1.6), (r2 - 0.15, t2), (0, t2), (0, zb + 0.9), (boca, zb + 0.9)], mat, 56, em)
        bola = p.torno([(rb * math.sin(math.radians(t)), zb - rb * math.cos(math.radians(t))) for t in range(0, 181, 12)], M['aco'], 40, em)
        p.movel('esfera' + ('A' if s < 0 else 'B'), tubo, bola)  # hinged: upright is inside, lying down is outside
    # Face: raised plates with the sunken pads, split by thin seams.
    al = b['almofadas']
    canto = [tuple(q) for q in al['canto']]
    a0, a1 = (math.degrees(math.atan2(y, x)) for x, y in (canto[-1], canto[0]))
    canto = canto + arco(rf - 0.35, a0 + 0.6, a1 - 0.6)
    ponta = [tuple(q) for q in al['ponta']]
    a0, a1 = (math.degrees(math.atan2(y, x)) for x, y in (ponta[-1], ponta[0]))
    ponta = ponta + arco(rf - 0.35, a0 - 0.6, a1 + 0.6)
    esp = lambda q, x, y: [(u * x, t * y) for u, t in q]
    pads = [esp(canto, x, y) for x in (1, -1) for y in (1, -1)] + [ponta, esp(ponta, 1, -1)]
    x0, x1, wj = b['trava']['vao']
    vaos = [girar(retangulo(x0, x1, -wj, wj), s) for s in (0, 180)]
    frisos = [girar(retangulo(7.9, x0 - 0.6, -0.3, 0.3), s) for s in (0, 180)] + [esp([(7.9, 6.75), (8.9, 7.0), (9.1, 6.75), (7.9, 6.4)], x, y) for x in (1, -1) for y in (1, -1)]
    p.placa(circulo(rf, 144), zf, zf + 0.75, mat, [suave(q, 1) for q in pads] + vaos + frisos, 0.16, 2)
    p.placa(circulo(rf - 0.05, 144), zf + 0.7, zf + 1.3, mat, vaos, 0.05, 1)
    # Sloped skirt; the edge is low where the clips of the Fin Tector pass and high in two sectors.
    p.torno([(rf - 0.12, zf + 0.06), (r - 0.25, zf + 0.95), (r, zf + 1.2), (r, zr), (r - 0.9, zr), (rf - 1.2, zf + 1.2)], mat, 160)
    for s in (0, 180):
        # Seen from above: high edge from -123 to -67 degrees of the latch, and the lock blocks around it.
        p.placa(arco(r, s - 123, s - 67) + arco(r - 1.7, s - 67, s - 123), zr - 0.3, zt, mat, (), 0.25, 2)
        bloco = arco(r - 0.05, -27, 27) + [(13.2, 9.0), (12.0, 7.4), (12.0, -7.4), (13.2, -9.0)]
        corte = [(r + 0.6, -4.3), (15.5, -4.3), (15.5, 4.3), (r + 0.6, 4.3)]
        # The slot of the latch opens outward, so the block goes in two halves joined behind it.
        for y in (1, -1):
            q = [(x, t) for x, t in (arco(r - 0.05, 14, 27) if y > 0 else arco(r - 0.05, -27, -14))]
            q = q + [(13.2, 9.0), (12.0, 7.4), (12.0, 4.3)] if y > 0 else [(12.0, -4.3), (12.0, -7.4), (13.2, -9.0)] + q
            p.placa(girar(q, s), zf + 1.1, zt - 0.05, mat, [girar(circulo(0.95, 28, (13.9, y * 5.6)), s)], 0.25, 2)
        p.placa(girar(retangulo(10.7, 15.8, -4.7, 4.7), s), zf + 1.45, zf + 2.8, mat, (), 0.1, 1)
        p.placa(girar(retangulo(12.0, 15.3, -4.5, 4.5), s), zf + 2.6, zt - 0.05, mat, (), 0.2)
        t0_, t1_, tw = b['trava']['braco']
        g = lambda q: girar(q, s)
        # Latch: C-shaped clip at the edge and its two plates in the window.
        for y in (-1, 1):
            p.placa(g(retangulo(t0_, t1_ - 0.1, y * tw - 0.55, y * tw + 0.55)), zf - 0.35, zt - 1.2, mat, (), 0.2)
            p.placa(g(retangulo(x0 + 0.05, 14.6, y * 1.85 - 1.05, y * 1.85 + 1.05)), zf + 0.35, zf + 1.4, mat, (), 0.12)
            p.placa(g(circulo(0.62, 24, (12.7, y * 1.85))), zf + 0.24, zf + 0.4, mat, [g(circulo(0.5, 24, (12.7, y * 1.85)))], 0.03, 1)
        p.placa(g(retangulo(t0_, t0_ + 1.0, -tw, tw)), zf - 0.35, zf + 2.2, mat, (), 0.2)
        p.placa(g(retangulo(15.6, 18.2, -tw, tw)), zf + 1.6, zt - 0.7, mat, (), 0.2)
        # Inside: seat of the core and sunken plates of the shelf.
        for a, c_ in ((60, 85), (92, 118)):
            p.placa(arco(16.9, s + a, s + c_) + arco(13.9, s + c_, s + a), zf + 1.2, zf + 1.65, mat, (), 0.15)
        for a in (38, 47, 56, 124, 133, 142):
            p.torno([(0, zr + 0.25), (0.3, zr + 0.2), (0.45, zr - 0.05), (0, zr - 0.05)], mat, 14, polar(r - 0.75, s + a))
    p.placa(circulo(13.6, 112), zf + 1.2, zf + 2.4, mat, [circulo(12.7, 112)], 0.2)
    return p.juntar(b['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'suporte': fazer_suporte, 'nucleo': fazer_nucleo, 'base': fazer_base}
