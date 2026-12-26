"""Driger V2: Upper Claw, Ten Balance, Upper Attack SP, Neo Right SG (MW Core) and Custom Metal Change Base, from driger-v2.json."""
import math

from comum import fazer_disco, plano, uv_de
from dranzer_v2 import Peca, fazer_nucleo as nucleo_v2, grade, inflar, interpolar, polar, recuar
from pecas import arco, circulo, girar, retangulo, suave

angulo = lambda x, y: math.degrees(math.atan2(y, x))


def passos(q, d):
    """Points along the outline at most d apart: tall walls need them to follow a ramp."""
    saida = []
    for a, b in zip(q, q[1:] + q[:1]):
        n = max(1, math.ceil(math.dist(a, b) / d))
        saida += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return saida


def rampas(z0, z1, baixo, cima, local):
    """Relief of a wall whose bottom and top follow the angle; `local` turns each half back to the sheet."""
    def f(x, y, z):
        g = local(x, y)
        a, b = interpolar(baixo, g), interpolar(cima, g)
        return a + (z - z0) * (b - a) / (z1 - z0)
    return f


def fazer_anel(F, M):
    a, mat, adesivo = F['anel'], M['corpo'], M['adesivo_anel']
    k, z, eixo = a['mm_px'], a['z'], a['eixo']
    px = lambda q: plano(q, a['centro'], k)
    curva = lambda q, canto=30: suave(px(q), 2, canto)
    uv = uv_de(a['uv_meio'], k)
    ri, rj, rm, ra = a['raios']
    p = Peca('anel')
    # One opening: window, seat of an arm, window, seat of the other arm.
    um = px(a['janela'])
    fim = px(a['janela_fim'])
    meia = [q for q in suave(um, 2, 30)] + arco(ri, angulo(*um[-1]) - 2, eixo - 38)
    vao = []
    for lado in (0, 180):
        vao += girar(meia, lado) + girar(fim, lado + 180)
    d0, d1, m = a['alca']
    fendas = [arco(d0 - 0.05, g - m + 2, g + m - 2) + arco(d0 - 1.25, g + m - 2, g - m + 2) for g in (eixo, eixo + 180)]
    p.placa(circulo(ra, 160), z['fundo'], z['aro'], mat, [circulo(rj, 128)], 0.18, 2)
    p.placa(circulo(rm, 160), z['aro'] - 0.1, z['mesa'], mat, [vao, *fendas], 0.16, 2)
    adesivos = {n: px(q) for n, q in a['adesivos'].items()}
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        local = lambda x, y: (angulo(*girar([(x, y)], -lado)[0]) + 180) % 360 - 180
        # Bar that holds the chip, with its slot, and the two posts beside each arm.
        e = eixo + lado
        p.placa(arco(d1, e - m, e + m, 2) + arco(d0, e + m, e - m, 2), z['mesa'] - 0.3, z['alca'], mat, (), 0.35, 3)
        p.placa(arco(10.4, e - 26, e + 26, 2) + arco(ri + 0.02, e + 26, e - 26, 2), z['mesa'] - 0.2, z['mesa'] + 0.04, mat, (), 0.03, 1)
        for s in (-1, 1):
            p.placa(girar(retangulo(8.75, 10.3, *sorted((s * 4.55, s * 5.6))), e), z['mesa'] - 0.4, z['mesa'] + 1.5, mat, (), 0.25, 2)
        b0, b1, rb = a['bolinhas']
        for t in (b0, b1):
            p.torno([(0, z['fundo'] + 0.2), (0.42, z['fundo'] + 0.2), (0.45, z['aro'] - 0.15), (0.3, z['aro'] + 0.05), (0, z['aro'] + 0.1)], mat, 16, polar(rb - 0.25, e + t - 180))
        # Low strip between the head and the paddle, with the red sticker.
        faixa, vermelho = curva(a['faixa']), adesivos['vermelho']
        p.placa(g(faixa), z['fundo'] + 0.3, z['faixa'], mat, (), 0.12, 1)
        p.adesivo(g(vermelho), z['faixa'] + 0.03, adesivo, uv)
        # Web behind the claw: falls towards the tail.
        teia = curva(a['teia'])
        cai = lambda x, y, h: h - interpolar([[-36, 1.9], [-24, 1.0], [-8, 0.15], [4, 0]], local(x, y))
        p.placa(g(teia), z['aro'] - 1.0, z['aro'] + 0.75, mat, (), 0.15, 2, relevo=cai, malha=g(grade(teia, 1.2)))
        # Claw and paddle: sticker floor, thin raised rim.
        garra, azul = suave(px(a['garra']), 2, 28), suave(adesivos['azul'], 2, 28)
        p.placa(g(recuar(garra, 0.12)), z['aro'] - 0.35, z['garra'], mat, (), 0.05, 1)
        p.placa(g(garra), z['aro'] - 0.4, z['borda'], mat, [g(azul)], 0.2, 2)
        p.adesivo(g(azul), z['garra'] + 0.04, adesivo, uv)
        crista = passos(suave(px(a['crista']), 2, 40), 1.0)
        rel = rampas(0, 1, a['rampa_fundo'], a['rampa_topo'], local)
        real = lambda x, y, h: rel(x, y, h / 10)
        p.placa(g(crista), 0, 10, mat, (), 0.75, 4, relevo=real, malha=g(grade(crista, 1.5)))
        # Tiger head: hollow below, sticker sunk in the thin rim.
        cab, cinza = curva(a['cabeca'], 26), suave(adesivos['cinza'], 2, 26)
        p.placa(g(recuar(px(a['cabeca']), 0.1)), z['fundo'] + 0.1, z['cabeca'] - 1.2, mat, [g(recuar(px(a['cabeca']), 1.0))], 0.1, 1)
        p.placa(g(recuar(cab, 0.12)), z['cabeca'] - 1.6, z['cabeca'] - 0.15, mat, (), 0.05, 1)
        p.placa(g(cab), z['fundo'] + 0.05, z['cabeca'], mat, [g(cinza)], 0.12, 2)
        p.adesivo(g(cinza), z['cabeca'] - 0.11, adesivo, uv)
        cre, ama = curva(a['crescente'], 34), adesivos['amarelo']
        p.placa(g(recuar(cre, 0.1)), z['fundo'] + 0.07, z['cabeca'] - 0.4, mat, (), 0.05, 1)
        # Brow: highest at the tip, down to the plate at the jaw; the eye sits in it.
        alto = lambda x, y, h: h - interpolar([[92, 0.0], [100, 0.1], [112, 0.75]], local(x, y)) * (h > z['cabeca'] - 0.3)
        p.placa(g(inflar(cre, 1.0035)), z['fundo'] + 0.02, z['olho'] + 0.15, mat, [g(ama)], 0.3, 3, relevo=alto)
        p.adesivo(g(ama), z['cabeca'] - 0.33, adesivo, uv)
        for q, topo in zip(a['dentes'], a['dentes_z']):
            p.placa(g(inflar(curva(q, 24), 1.002)), z['fundo'] + 0.08, topo, mat, (), 0.28, 2)
        p.placa(g(curva(a['gancho'], 45)), z['fundo'] + 0.1, z['mesa'] + 0.75, mat, (), 0.3, 2)
    return p.juntar(0)


def fazer_chip(F, M):
    c, mat, eixo = F['chip'], M['corpo'], F['anel']['eixo']
    (z0, z1), zb, r, rs, w, rb = c['z'], c['z_braco'], c['raio'], c['raio_adesivo'], c['meia_largura'], c['braco']
    p = Peca('chip')
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.5), (r - 0.14, z1 - 0.15), (r - 0.45, z1), (rs + 0.35, z1), (rs + 0.05, z1 - 0.12), (rs, z1 - 0.34), (0, z1 - 0.34)], mat, 128)
    giro = -c['giro_arte']
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.3, M['adesivo_chip'], lambda q: uv_de(128, rs / 126)(girar([(q[0], q[1])], giro)[0]))
    for lado in (0, 180):
        g = lambda q: girar(q, eixo + lado)
        # The lower arm has the open notch, the other one only its shallow outline.
        borda = [(5, -w), (rb - 1.0, -w), (rb - 0.25, -w + 0.5)] + ([(rb, -1.0), (rb - 1.15, -0.85), (rb - 1.5, 0), (rb - 1.15, 0.85), (rb, 1.0)] if lado == 0 else [(rb, 0)]) + [(rb - 0.25, w - 0.5), (rb - 1.0, w), (5, w)]
        p.placa(g(borda), z0 + 0.05, zb, mat, (), 0.18, 2)
        if lado:
            p.placa(g(circulo(1.0, 32, (rb - 1.1, 0))), zb - 0.05, zb + 0.07, mat, (), 0.05, 1)
        for s in (-1, 1):  # shoulders between the arm and the round body
            p.placa(g([(6.4, s * 3.9), (6.4, s * 5.2), (9.15, s * 5.05), (9.35, s * 4.8), (9.35, s * 3.9)]), z0 + 0.05, zb + 0.35, mat, (), 0.2, 2)
        p.placa(g(arco(rb, -16, 16) + arco(rb - 0.9, 16, -16)), z0 - 1.3, z0 + 0.3, mat, (), 0.1, 1)
    return p.juntar(0)


def fazer_suporte(F, M):
    """Upper Attack SP: two scoops, each with a ramped outer wall and two tabs that hang on the base."""
    s, mat = F['suporte'], M['corpo']
    k, zm = s['mm_px'], s['z_mesa']
    px = lambda q: plano(q, s['centro'], k)
    curva = lambda q, canto=30: suave(px(q), 2, canto)
    (fx, fy), kf = s['centro_fundo'], s['mm_px_fundo']
    baixo = suave([((x - fx) * kf, (y - fy) * kf) for x, y in s['adesivo_fundo']], 2, 30)  # traced from below: mirrored
    p = Peca('suporte')
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        local = lambda x, y: angulo(*girar([(x, y)], -lado)[0]) % 360
        piso = lambda x, y, z: z + interpolar(s['piso'], local(x, y))
        rel = rampas(0, 1, s['fundo'], s['topo'], local)
        crista = passos(curva(s['crista'], 40), 1.0)
        p.placa(g(crista), 0, 10, mat, (), 0.7, 4, relevo=lambda x, y, z: rel(x, y, z / 10), malha=g(grade(crista, 1.0)))
        chao = passos(curva(s['piso_contorno']), 1.2)
        p.placa(g(chao), -0.45, 0.45, mat, (), 0.12, 1, relevo=piso, malha=g(grade(chao, 1.2)))
        labio = passos(curva(s['labio']), 1.2)
        p.placa(g(labio), 0.2, 0.95, mat, (), 0.25, 2, relevo=piso, malha=g(grade(labio, 1.0)))
        cima = curva(s['adesivo'])
        p.folha(g(cima), 0.49, M['adesivo_suporte'], uv_de(s['uv_meio'], k), piso, g(grade(cima, 1.0)))
        p.folha(g(baixo), -0.49, M['adesivo_suporte_fundo'], uv_de(s['uv_meio'], kf, -1), piso, g(grade(baixo, 1.0)), True)
        for i, (aba, feijao, canal, vao) in enumerate(zip(s['abas'], s['feijoes'], s['canais'], s['vaos_fundo'])):
            q, f = px(aba), curva(feijao)
            inteira = px(aba[:2] + feijao[:11] + aba[4 + i:])
            oco = [((x - fx) * kf, (y - fy) * kf) for x, y in vao]
            fora = [v for v in passos(q, 0.35) if math.hypot(*v) > 17.45]  # the part that hangs outside the base
            desce = lambda x, y, z: z if z > 12.5 else min(12.4, interpolar(s['piso'], local(x, y)))
            p.placa(g(fora), 10, zm - 0.05, mat, (), 0.12, 1, relevo=desce)
            p.placa(g(q), zm - 0.85, zm, mat, (), 0.18, 2)
            p.placa(g(recuar(inteira, 0.05)), zm - 2.4, zm - 0.7, mat, [g(oco)], 0.12, 1)
            p.placa(g(f), zm - 0.8, zm + 0.05, mat, [g(px(canal))], 0.2, 2)
            p.placa(g(recuar(px(canal), -0.25)), zm - 0.78, zm - 0.45, mat, (), 0.05, 1)
    return p.juntar(s['giro'])


def fazer_nucleo(F, M):
    """Same Spin Gear of the Dranzer V2, plus the lips at the end of its four wings."""
    n, p = F['nucleo'], Peca('nucleo')
    r0, r1, y0, y1 = n['labio']
    (z0, z1), mat = n['z'][:2], M['corpo']
    p.objs.append(nucleo_v2(F, M))
    for g in (n['giro'], n['giro'] + 180):
        for s in (-1, 1):
            lado = lambda a, b: girar(retangulo(a, b, *sorted((s * y0, s * y1))), g)
            p.placa(lado(8.3, r1 - 0.05), z1 - 0.9, z1 + 0.03, mat, (), 0.15, 2)
            p.placa(lado(r0, r1), z0 - 0.7, z1 + 0.05, mat, (), 0.25, 2)
    return p.juntar(0)


def fazer_base(F, M):
    """Seen from below, in the frame of the photo; `eixo` is the line of the two open windows."""
    b, mat, adesivo = F['base'], M['corpo'], M['adesivo_base']
    zt, r, eixo, rs, zs = b['z_topo'], b['raio'], b['eixo'], b['saia_raio'], b['saia_z']
    p = Peca('base')
    p.torno([*map(tuple, b['ponta']), (0, 2.0)], M['aco'], 64)
    p.torno([*map(tuple, b['perfil']), (6.2, 8.6), (1.5, 8.6)], mat, 112)
    zf = lambda x, y, z: z + interpolar(b['face'], math.hypot(x, y))
    j0, j1, jw = b['janela']
    vaos = [girar([(j0, -jw), (j1, -jw), (j1, jw), (j0, jw)], eixo + g) for g in (0, 180)]
    die = suave([tuple(v) for v in b['adesivo']], 2, 28)
    dies = [die, girar(die, 180)]
    anel = lambda raios, n: [polar(q, g + (3 if i % 2 else 0)) for i, q in enumerate(raios) for g in range(0, 360, n)]
    malha = anel((7.5, 9.0, 10.5, 12.0, 13.4), 6)
    p.placa(circulo(14.6, 144), 0.1, 1.1, mat, [circulo(5.9, 96), *vaos], 0.03, 1, relevo=zf, malha=malha)
    p.placa(circulo(14.58, 144), 0, 0.15, mat, [circulo(5.92, 96), *vaos, *dies], 0.03, 1, relevo=zf, malha=malha)
    for q in dies:
        p.folha(q, 0.06, adesivo, uv_de(16, 1, -1), zf, grade(q, 1.0), True)
    p.torno([(14.55, 8.78), (14.72, 8.82), (14.8, 9.32), (15.2, 9.42), (15.28, 9.9), (r - 0.12, zs - 0.12), (r, zs + 0.02), (r, zs + 0.3), (r - 0.1, zs + 0.4), (rs - 0.9, zs + 0.4), (14.5, 10.1)], mat, 176)
    v0, vm = b['vagas']
    cortes = sorted((eixo + g) % 360 for g in (v0, -v0, 180 + v0, 180 - v0))
    for i, c in enumerate(cortes):
        a0, a1 = c + vm, cortes[(i + 1) % 4] + (360 if i == 3 else 0) - vm
        p.placa(arco(rs, a0, a1) + arco(rs - 1.4, a1, a0), zs + 0.2, zt, mat, (), 0.15, 2)
    p.placa(circulo(15.6, 128), 11.0, 11.7, mat, [circulo(9.6, 96)], 0.1, 1)
    p.placa(circulo(14.0, 112), 11.5, 13.2, mat, [circulo(13.3, 112)], 0.12, 1)
    p.placa(circulo(9.8, 96), 8.9, 9.6, mat, (), 0.1, 1)
    for g in (eixo, eixo + 180):
        # Deep window with the ribbed latch inside and a chamfered block closing it outside.
        em = lambda x0, x1, y0, y1: girar(retangulo(x0, x1, y0, y1), g)
        fora = girar(arco(r + 0.03, -13.5, 13.5) + [(j1 - 0.1, jw + 0.05), (j1 - 0.1, -jw - 0.05)], g)
        bloco = lambda x, y, z: z + interpolar([[j1, 8.95], [15.2, 9.3], [r, 11.05]], math.hypot(x, y)) - 0.15
        p.placa(fora, 0, 1.4, mat, (), 0.12, 2, relevo=bloco)
        for x0, x1, y0, y1 in ((j0 - 0.5, j0, -jw - 0.4, jw + 0.4), (j0 - 0.5, j1, jw, jw + 0.45), (j0 - 0.5, j1, -jw - 0.45, -jw)):
            p.placa(em(x0, x1, y0, y1), 9.2, 12.4, mat, (), 0.05, 1)
        p.placa(em(j0 - 0.3, j1 + 0.6, -jw - 0.2, jw + 0.2), 12.0, 12.6, mat, (), 0.05, 1)
        for y in (-2.55, 0, 2.55):
            p.placa(em(j0 + 1.5, j1 + 0.4, y - 0.95, y + 0.95), 10.3 + (0.5 if y == 0 else 0), 12.2, mat, (), 0.2, 2)
            if y:
                c = girar([(j0 + 2.9, y)], g)[0]
                p.placa(circulo(0.62, 24, c), 10.15, 10.4, mat, [circulo(0.38, 20, c)], 0.08, 1)
    return p.juntar(b['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'suporte': fazer_suporte, 'nucleo': fazer_nucleo, 'base': fazer_base}
