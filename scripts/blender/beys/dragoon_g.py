"""Dragoon G: attack ring (Eight Spiker) and base (First Clutch Base), from dragoon-g.json."""
import math

from comum import dobro, plano, uv_de
from pecas import Peca, arco, circulo, girar, retangulo, suave


def fazer_anel(F, M):
    a = F['anel']
    c, k, (z0, z1) = a['centro'], a['mm_px'], a['z']
    px = lambda p: plano(p, c, k)
    p = Peca('anel')
    j0, j1 = a['janela']
    rj, ra, eixo = a['raio_janela'] * k, a['raio_assento'] * k, F['chip']['eixo']
    vao = dobro(arco(rj, j0, j1) + arco(ra, j1 + 1.5, 180 + j0 - 1.5))
    # The upper tier opens a channel for the arms of the bit chip.
    w, rf = (F['chip']['meia_largura'] + 5) * k, 238 * k
    g = lambda r: math.degrees(math.asin(w / r))
    canal = dobro(arco(rj, j0, j1) + arco(ra + 0.2, j1 + 2, 180 + eixo - g(ra)) + arco(rf, 180 + eixo - g(rf), 180 + eixo + g(rf)) + arco(ra + 0.2, 180 + eixo + g(ra), 180 + j0 - 2))
    todos = [suave(px(s), 2) for l in a['adesivos'].values() for s in l]
    todos += [girar(s, 180) for s in todos]
    rebaixo = 0.3
    p.placa(suave(dobro(px(a['meio_contorno'])), 2), z0, z1 - 1.0, M['corpo'], [vao], 0.35)
    alto = suave(dobro(px(a['meio_alto'])), 2)
    p.placa(alto, z1 - 1.6, z1 - rebaixo, M['corpo'], [canal], 0.04, 1)
    p.placa(alto, z1 - rebaixo - 0.2, z1, M['corpo'], [canal, *todos], 0.06, 1)
    for s in todos:
        p.adesivo(s, z1 - rebaixo + 0.03, M['adesivo_anel'], uv_de(370, k))
    # Machined details beside each yellow eye.
    for lado in (0, 180):
        for d in ([[745, 197], [760, 187], [772, 197], [795, 189], [801, 196], [776, 208], [761, 199], [749, 207]], [[790, 172], [800, 172], [806, 181], [797, 184]],
                  [[466, 345], [478, 342], [486, 352], [478, 362], [466, 358]], [[470, 316], [480, 322], [490, 338], [482, 340], [468, 326]]):
            p.placa(girar(px(d), lado), z1 - 0.2, z1 + 0.14, M['corpo'], (), 0.1, 1)
    return p.juntar(-eixo)


def fazer_base(F, M):
    b = F['base']
    k, (z0, z1) = b['mm_px'], b['z']
    # Traced from below: the photo's y already points the right way when seen from above.
    mm = lambda q: [(x * k, y * k) for x, y in q]
    p = Peca('base')
    f, rb = b['furo'] * k, b['corpo'] * k
    dentro = rb - 2.3
    p.torno([(f, z0 + 4.8), (f, z0 + 0.5), (f + 0.25, z0 + 0.25), (f + 1.05, z0 + 0.25), (f + 1.2, z0 + 0.05), (f + 1.5, z0), (12.25, z0), (12.8, z0 + 0.2), (13.2, z0 + 0.7), (13.35, z0 + 1.4), (13.4, z0 + 2.7), (13.4, z0 + 4.8)], M['corpo'], 128)
    fenda = [q for g in range(0, 360, 90) for q in arco(14.7, g - 33.5, g + 33.5) + arco(14.0, g + 34.2, g + 35.4) + arco(14.7, g + 36.1, g + 53.9) + arco(14.0, g + 54.6, g + 55.8)]
    p.placa(fenda, z0 + 2.4, z0 + 4.6, M['corpo'], [circulo(12.6, 96)], 0.25)
    p.placa(circulo(rb, 128), z0 + 4.4, z1 - 0.1, M['corpo'], [circulo(dentro, 96)], 0.4)
    p.placa(circulo(rb - 0.1, 128), z0 + 4.3, z0 + 5.2, M['corpo'], [circulo(12.6, 96)], 0.3)
    uv = uv_de(350, k, -1)
    for g in range(0, 360, 90):
        cola = girar(suave(mm(b['adesivo_lamina']), 3), g)
        lam = girar(suave(mm(b['lamina_grande']), 3), g)
        p.placa(lam, z1 - 2.5, z1, M['corpo'], (), 0.4)
        p.placa(lam, z1 - 2.8, z1 - 2.3, M['corpo'], [cola], 0.08, 1)
        p.adesivo(cola, z1 - 2.53, M['adesivo_base'], uv, True)
        p.placa(girar(suave(mm(b['lamina_pequena']), 3), g), z1 - 2.75, z1, M['corpo'], (), 0.5, 3)
        r0, r1, r2 = (r * k for r in b['adesivo_anel'])
        q = arco(r1, 192, 257) + [(-26 * k, -r2), (-24 * k, -r0)] + arco(r0, 260, 186) + [(-r2, -10 * k)]
        p.adesivo(girar(q, g), z0 - 0.02, M['adesivo_base'], uv, True)
    caixa = lambda q, e=0: retangulo(*(v * k for v in q))
    for lado in (0, 180):
        x0, x1, y0, y1 = b['caixa_grande']
        p.placa(girar(caixa((228, x1, y0, y1)), lado), z0 + 4.4, z1 - 0.5, M['corpo'], (), 0.35)
        p.placa(girar(caixa(b['tampa_grande']), lado), z0 + 2.3, z0 + 4.7, M['corpo'], (), 0.35)
        p.placa(girar(caixa(b['caixa_pequena']), lado), z0 + 2.3, z0 + 4.3, M['corpo'], (), 0.35)
        x0, x1, y0, y1 = b['caixa_pequena']
        for e in range(3):  # ribs under the small cover
            t = x0 + 8 + e * (x1 - x0 - 16) / 3
            p.placa(girar(caixa((t + 2, t + (x1 - x0 - 16) / 3 - 2, y0 + 3, y1)), lado), z0 + 4.0, z0 + 6.0, M['corpo'], (), 0.3)
        for x, y in b['rebites'] + b['rebites_pequenos']:
            p.torno([(0, z0 + 1.9), (0.35, z0 + 1.92), (0.65, z0 + 2.1), (0.75, z0 + 2.45), (0, z0 + 2.45)], M['corpo'], 24, girar([(x * k, y * k)], lado)[0])
        for s in (-1, 1):  # rails for the wings of the engine gear
            p.placa(girar(retangulo(8.2, rb - 1.5, s * 3.6 - 0.45, s * 3.6 + 0.45), lado), z0 + 4, z1 - 2.6, M['corpo'], (), 0.2)
            p.placa(girar(retangulo(-0.45, 0.45, 10.5, dentro + 0.4), s * 38 + lado), z0 + 4, z1 - 3.2, M['corpo'], (), 0.2)
    return p.juntar(b['giro'])
