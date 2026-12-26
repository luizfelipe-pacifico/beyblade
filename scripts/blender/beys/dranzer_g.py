"""Dranzer G: attack ring (Wing Survivor) and base (Final Clutch Base), from dranzer-g.json."""
import math

from comum import dobro, plano, uv_de
from pecas import Peca, arco, circulo, eixos, girar, perfil, retangulo, suave


def fazer_anel(F, M):
    a, mat = F['anel'], M['corpo']
    k, (z0, zb, zm, zt) = a['mm_px'], a['z']
    px = lambda p: plano(p, a['centro'], k)
    p = Peca('anel')
    (j0, j1), rj, ra, eixo = a['janela'], a['raio_janela'] * k, a['raio_assento'] * k, F['chip']['eixo']
    vao = dobro(arco(rj, j0, j1) + arco(ra, j1 + 1.5, 180 + j0 - 1.5))
    furos = [px(a['furo'])]
    furos += [girar(f, 180) for f in furos]
    p.placa(suave(dobro(px(a['meio_contorno'])), 2), z0, zb, mat, [vao, *furos], 0.3)
    adesivos = [suave(px(s), 2) for l in a['adesivos'].values() for s in l]
    rebaixo = 0.22
    for lado in (0, 180):
        g = lambda q: girar(q, lado)
        # The sticker level ends at the window, with the same radius as the plate.
        contorno = suave(px(a['meio_medio']), 2) + arco(rj, j0 - 180, j1 - 180)
        meus = [s for s in adesivos if _dentro(_meio(s), contorno)]
        aberto = [f for f in furos if _dentro(_meio(f), contorno)]
        p.placa(g(contorno), zb - 0.3, zm - rebaixo, mat, [g(f) for f in aberto], 0.05, 1)
        p.placa(g(contorno), zm - rebaixo - 0.05, zm, mat, [g(q) for q in meus + aberto], 0.06, 1)
        for s in meus:
            p.adesivo(g(s), zm - rebaixo + 0.03, M['adesivo_anel'], uv_de(430, k))
        for nome, base, topo, b in (('presa_grande', z0 - 0.9, zt, 0.45), ('presa_pequena', z0 - 0.9, zt - 0.1, 0.4), ('cunha', z0, zm + 0.55, 0.3), ('asa', zb - 0.3, zm + 0.5, 0.35)):
            # A hair wider than the plate below: two walls on the same outline leave black specks.
            q = [(x * 1.007, y * 1.007) for x, y in px(a[nome])]
            p.placa(g(suave(q, 2)), base, topo, mat, (), b, 3)
        p.placa(g(suave(px(a['aguia']), 2)), zm - 0.2, zm + 0.6, mat, (), 0.22, 2)
        for q in a['penas']:
            p.placa(g(px(q)), zm - 0.2, zm + 0.3, mat, (), 0.16, 1)
        x, y, r, r2 = a['parafuso']
        [c] = px([[x, y]])
        c = g([c])[0]
        p.placa(circulo(r2 * k, 40, c), zm - 0.2, zm + 0.22, mat, (), 0.15)
        fenda = [(c[0] + u, c[1] + v) for u, v in girar(retangulo(-r * k * 0.86, r * k * 0.86, -0.11, 0.11), 55 + lado)]
        p.placa(circulo(r * k, 40, c), zm + 0.1, zm + 0.5, mat, [fenda], 0.1)
        for x, y, r in a['rebites']:
            c = g(px([[x, y]]))[0]
            z = zt - 0.12 if y < 200 else zm
            p.torno([(0, z + 0.32), (r * k * 0.6, z + 0.26), (r * k, z), (r * k, z - 0.2), (0, z - 0.2)], mat, 20, c)
    return p.juntar(-eixo)


def _meio(q):
    return sum(x for x, _ in q) / len(q), sum(y for _, y in q) / len(q)


def _dentro(c, q):
    x, y = c
    return sum((q[i - 1][1] > y) != (q[i][1] > y) and x < (q[i - 1][0] - q[i][0]) * (y - q[i][1]) / (q[i - 1][1] - q[i][1]) + q[i][0] for i in range(len(q))) % 2 == 1


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f, rf, rc, ra = b['furo'], b['face'], b['cone'], b['aba']
    p = Peca('base')
    # Face with the two spring slots; beside them it runs out to a flat edge.
    vaga = lambda g: girar(retangulo(7.75, 11.65, -1.45, 1.45), g)
    vagas = [vaga(g) for g in b['molas']]
    p.placa(circulo(rf, 128), z0, z0 + 1.5, mat, [circulo(f, 96), *vagas], 0.25)
    for g in b['molas']:
        p.placa(girar(retangulo(11.8, 13.7, -3.7, 3.7), g), z0 + 0.05, z0 + 1.45, mat, (), 0.25)
        p.placa(girar(retangulo(11.9, 14.6, -3.7, 3.7), g), z0 + 1.2, z0 + 5.2, mat, (), 0.25)
        eixo_mola = girar([(7.8, 0), (11.6, 0)], g)
        p.mola((*eixo_mola[0], z0 + 1.5), (*eixo_mola[1], z0 + 1.5), 1.05, 9, 0.13, M['aco'])
        p.placa(girar(retangulo(7.3, 12, -1.9, 1.9), g), z0 + 2.7, z0 + 3.3, mat, (), 0.1)
    # Body and flange: one turned shell, hollow inside.
    p.torno([(rf - 0.4, z0 + 0.35), (rf, z0 + 0.3), (rc - 0.35, z0 + 4.2), (rc - 0.3, z0 + 5.0), (rc + 0.1, z0 + 5.1), (ra - 0.35, z0 + 7.9), (ra, z0 + 8.3), (ra, z1 - 0.3),
             (ra - 0.3, z1), (ra - 1.0, z1), (ra - 1.3, z1 - 0.35), (ra - 1.4, z0 + 9), (rc - 0.4, z0 + 6.4), (rc - 1.4, z0 + 5.2), (rf - 1.3, z0 + 1.4)], mat, 144)
    # Small cut windows at the foot of the body, between the latches and the clutch.
    for g in (g + s for g in b['travas'] for s in (-45, 45)):
        p.placa(arco(rc + 0.15, g - 11, g + 11) + arco(rc - 1, g + 11, g - 11), z0 + 3.5, z0 + 4.6, mat, (), 0.12)
    for g in b['molas']:  # clutch weights that open with the spin
        p.placa(arco(17.9, g - 15, g + 15) + arco(14.95, g + 16, g - 16), z0 + 2.3, z0 + 6.9, mat, (), 0.7, 3)
        p.placa(girar(retangulo(13, 15.6, -2.2, 2.2), g), z0 + 3.0, z0 + 5.4, mat, (), 0.2)
    for g in b['travas']:
        dente = [(9.5, z0 + 3), (12.0, z0 + 0.15), (12.7, z0 + 0.15), (15.3, z0 + 4.6), (15.3, z0 + 6), (12, z0 + 6)]
        for lado, w in ((-5.25, 0.95), (0, 1.3), (5.25, 0.95)):
            p.placa(dente, -w, w, mat, (), 0.22, 2, matriz=perfil(g, lado))
        for lado in (-2.8, 2.8):  # push catches between the teeth
            p.placa([(11.5, z0 + 2.4), (13.0, z0 + 1.7), (14.6, z0 + 3.7), (14.6, z0 + 5), (11.5, z0 + 5)], -1.0, 1.0, mat, (), 0.2, 2, matriz=perfil(g, lado))
        p.placa(girar(retangulo(12.5, 15.5, -6.2, 6.2), g), z0 + 4.5, z0 + 5.6, mat, (), 0.25)
        p.placa(arco(18.2, g - 21, g + 21) + arco(14.8, g + 23, g - 23), z0 + 5.2, z0 + 7.5, mat, (), 0.4, 3)
        p.placa(arco(ra + 0.45, g - 11, g + 11) + arco(ra - 0.8, g + 11, g - 11), z0 + 7.9, z1 - 0.1, mat, (), 0.25)
    trapezio = [(-3.0, -3.05), (2.7, -2.5), (2.7, 2.5), (-3.0, 3.05)]
    for g in b['marcas']:
        m = eixos(g, 17.35, z0 + 7.0, 34)
        p.placa(trapezio, -1.5, 1.05, mat, (), 0.3, 3, matriz=m)
        p.adesivo([(x * 0.93, y * 0.93) for x, y in trapezio], 1.07, M['adesivo_base'], uv_de(13, 1), matriz=m)
        p.placa(arco(ra + 1.15, g - 7.2, g + 7.2, 2) + arco(ra - 0.8, g + 7.8, g - 7.8, 2), z0 + 8.3, z1 - 0.05, mat, (), 0.3)
    r0, r1 = b['adesivo_anel']
    for a0, a1 in b['arcos']:  # measured from below: mirrored to the view from above
        p.adesivo(arco(r1, -a1, -a0) + arco(r0, -a0 - 1, -a1 + 1), z0 - 0.02, M['adesivo_base'], uv_de(13, 1, -1), True)
    # Inside: floor with the seat of the engine gear and the rails of its wings.
    p.placa(circulo(rc + 0.3, 96), z0 + 4.6, z0 + 5.8, mat, [circulo(9.9, 72)], 0.2)
    for g in b['molas']:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.8, 17.4, s * 3.6 - 0.5, s * 3.6 + 0.5), g), z0 + 5.4, z1 - 1.4, mat, (), 0.2)
            p.placa(girar(retangulo(10.2, 11.6, s * 6.6 - 0.8, s * 6.6 + 0.8), g), z0 + 5.4, z1 - 0.9, mat, (), 0.2)
    for g in b['travas']:
        p.placa(girar(retangulo(14.2, 17.8, -0.6, 0.6), g), z0 + 6, z1 - 1.0, mat, (), 0.2)
    return p.juntar(b['giro'])
