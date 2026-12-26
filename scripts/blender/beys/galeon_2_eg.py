"""Galeon 2 EG (anime only): attack ring (Howling Leo), Wide Attack disk and First Clutch Base, from
galeon-2-eg.json. The chip arms and the Right Engine Gear are the same parts as in the Driger G."""
import math

from mathutils import Matrix

from comum import dobro, plano, uv_de
from driger_g import fazer_chip as chip_g, fazer_motor as motor_direito
from pecas import Peca, arco, circulo, girar, retangulo, suave


def fazer_chip(F, M):
    p = Peca('chip')
    p.objs.append(chip_g(F, M))
    c = F['chip']
    g0, g1, r = c['aba']  # low shelf seen through the window of the ring, on one side only
    p.placa(arco(r, g0, g1) + arco(c['raio'] * c['mm_px'] - 0.4, g1, g0), c['z'][0], c['z'][0] + 1.5, M['corpo'], (), 0.25)
    return p.juntar(0)


def fazer_anel(F, M):
    a, mat = F['anel'], M['corpo']
    k, (z0, zs, zb, zf, zw), z = a['mm_px'], a['z'], a['z_cabeca']  # floor, chip seat, pocket roof, band, wing
    rj, ra, meia = a['raio_janela'], a['raio_assento'], a['janela']
    px = lambda n: plano(a[n], a['centro'], k)
    p = Peca('anel')
    (cx, cy), meio = a['quadro']
    uv = lambda co: ((co[0] / k + a['centro'][0] - cx) / meio / 2 + 0.5, (co[1] / k - a['centro'][1] + cy) / meio / 2 + 0.5)
    polar = lambda q: math.degrees(math.atan2(q[1], q[0]))
    fecha = lambda q: q + arco(rj + 0.02, polar(q[-1]), polar(q[0]))[1:]  # inner side: along the window

    # --- One third: a wing (GALEON) and a lion head, as levels stacked on the floor plate.
    p.placa(suave(px('faixa'), 2), zb + 0.15, zf + 0.06, mat, (), 0.3, 2)
    asa = px('asa') + arco(rj + 0.02, polar(px('asa')[-1]), polar(plano([a['asa_fim']], a['centro'], k)[0]))
    p.placa(suave(asa, 2, 30), zb - 0.2, zw, mat, (), 0.16, 2)
    p.adesivo(suave(px('adesivo_asa'), 3, 30), zw + 0.03, M['adesivo_anel'], uv)
    p.placa(fecha(suave(px('cabeca'), 2, 30)), zb - 0.2, z['corpo'], mat, (), 0.25, 2)
    p.placa(px('boca'), zb, z['boca'], mat, (), 0.22, 2)
    for nome, borda in (('focinho', 0.18), ('testa', 0.2), ('sobrancelha', 0.16)):
        p.placa(suave(px(nome), 2, 30), zb, z[nome], mat, (), borda, 2)
    p.adesivo(suave(px('olho'), 2, 30), z['olho'], M['adesivo_anel'], uv)
    chama = suave(px('chama'), 2, 30)
    p.placa([(x * 1.004, y * 1.004) for x, y in chama], zb, z['chama'], mat, (), 0.06, 1)
    p.adesivo(chama, z['chama'] + 0.03, M['adesivo_anel'], uv)
    for ob in list(p.objs):
        for g in (120, 240):
            me = ob.data.copy()
            me.transform(Matrix.Rotation(math.radians(g), 4, 'Z'))
            novo = ob.copy()
            novo.data = me
            ob.users_collection[0].objects.link(novo)
            p.objs.append(novo)

    # --- All around: floor plate with pockets underneath, and the two seats of the chip.
    volta = lambda n: [q for g in (0, -120, -240) for q in girar(px(n), g)]
    contorno = suave(volta('contorno'), 2, 30)
    bolsos = [girar(suave(px(n), 2, 30), g) for n in ('bolso_asa', 'bolso_cabeca') for g in (0, 120, 240)]
    e = a['eixo']
    p.placa(contorno, z0, zf, mat, [circulo(rj, 128), *bolsos], 0.25, 2)
    for s in (0, 180):
        p.placa(girar(arco(rj + 0.4, meia - 90, 90 - meia) + arco(ra, 90 - meia - 1.5, meia - 88.5), e + s), z0 + 0.05, zs, mat, (), 0.2)
    return p.juntar(-e)


def fazer_disco(F, M):
    """Wide Attack, from the drawing on the Takara cards: six rounded corners and two forks."""
    d, zn = F['disco'], M['zamac']
    k, (z0, z1) = d['mm_px'], d['z']
    mm = lambda q: [(x * k, y * k) for x, y in q]
    p = Peca('disco')
    x, y0, y1 = d['fenda']
    furos = [mm([(s * u, v) for u, v in j]) for s in (1, -1) for j in (d['janelas'],)]
    furos = [suave(f, 3, 60) for f in furos] + [suave(mm([(-x, y0), (x, y0), (x, y1), (-x, y1)]), 1)]
    furos += [girar(f, 180) for f in furos]
    pinos = [(x * k, y * k, r * k) for x, y, r in d['furos']]
    pinos += [(-x, -y, r) for x, y, r in pinos]
    # Rounded corner around each pin, straight edges between them.
    rp, rl, foge, _ = d['lobo']
    contorno = [((math.cos(math.radians(g)) * rp + x) * k, (math.sin(math.radians(g)) * rp + y) * k) for g in range(30, 390, 60) for x, y in arco(rl, g - 30 - foge, g + 30 + foge, 10)]
    vao = suave(dobro(mm(d['meio_vao'] + [(-x, y) for x, y in d['meio_vao'][:0:-1]])), 2, 25)
    p.placa(contorno, z0, z1, zn, [vao, *furos, *(circulo(r, 32, (x, y)) for x, y, r in pinos)], 0.35, 3)
    for x, y, r in pinos:  # blind holes, as in the wide disks of the toys
        p.placa(circulo(r + 0.15, 32, (x, y)), z0 + 1.0, z1 - 1.0, zn, (), 0.05, 1)
    return p.juntar(d['giro'])


def fazer_motor(F, M):
    m = F['motor']
    ob = motor_direito({'motor': {**m, 'giro': 0}}, M)
    p = Peca('motor')
    p.objs.append(ob)
    r = m['raio_adesivo']
    p.adesivo(circulo(r, 72), m['z_tampa'][1] - 0.12, M['adesivo_motor'], uv_de(128, r / 124))
    return p.juntar(m['giro'])


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f, rf = b['furo'], b['face']
    (c0, zc0), (c1, zc1) = b['cone']
    p = Peca('base')
    # Drum: flat face with the hole of the collar.
    p.torno([(f + 0.15, z0), (rf - 1.9, z0), (rf - 1.3, z0 + 0.15), (rf - 0.95, z0 + 0.5), (rf - 0.85, z0 + 1.1), (rf - 0.25, z0 + 1.25), (rf, z0 + 1.55), (rf, zc0 + 0.4), (rf - 1.4, zc0 + 0.4), (rf - 1.4, z0 + 1.5), (f, z0 + 1.5), (f, z0 + 0.15)], mat, 160)
    p.torno([(f, z0 + 1.4), (f + 0.6, z0 + 1.4), (f + 0.6, z0 + 3.4), (f, z0 + 3.4)], mat, 96)
    p.torno([(c0 - 0.6, zc0 - 0.05), (c0, zc0), (c1, zc1), (c1, zc1 + 0.6), (c0 - 0.5, zc1 + 0.6)], mat, 160)
    # Flange: it follows the hexagon of the disk, with a tab that comes down at each corner.
    aba = b['aba']
    ap, rc, w = aba['apotema'], aba['canto'], aba['largura'] / 2
    hexa = [q for g in b['cantos'] for q in girar([(ap / math.cos(math.radians(30)) - 0.5, -0.9), (ap / math.cos(math.radians(30)) - 0.5, 0.9)], g)]
    p.placa(hexa, zc1 - 0.1, z1, mat, [circulo(c1 - 1.6, 96)], 0.35, 3)
    tab = [(ap - 1.6, -w - 0.5), (ap + 0.4, -w - 0.5), (rc - 1.0, -w), (rc - 0.1, -w * 0.45), (rc - 0.1, w * 0.45), (rc - 1.0, w), (ap + 0.4, w + 0.5), (ap - 1.6, w + 0.5)]
    for g in b['cantos']:
        p.placa(girar(tab, g), aba['z_canto'], z1 - 0.02, mat, (), 0.3, 3)
    for s in (0, 180):
        g = lambda q: girar(q, s)
        # Side boxes in two steps, with the teeth of the clutch on the outside.
        (x1, y1, h1), (x2, y2, h2) = b['caixa']
        p.placa(g(_caixa(rf - 0.6, x1, y1, 0.9)), h1, z1 - 0.2, mat, (), 0.35, 3)
        p.placa(g(_caixa(rf - 0.6, x2, y2, 0.7)), h2, h1 + 0.6, mat, (), 0.35, 3)
        for y in b['dentes']:
            p.placa(g([(x1 - 0.5, y - 0.95), (x1 + 1.0, y - 0.7), (x1 + 1.3, y - 0.45), (x1 + 1.3, y + 0.45), (x1 + 1.0, y + 0.7), (x1 - 0.5, y + 0.95)]), h1 + 1.0, h1 + 2.8, mat, (), 0.3, 3)
        # Latches: the anime draws a grille, two bars in a frame.
        g = lambda q: girar(q, s + 90)
        t = b['trava']
        h, r = t['meia'], t['raio']
        p.placa(g(_caixa(rf - 0.8, r - 0.8, h, 0.5)), *t['z'], mat, (), 0.25, 2)
        for y0, y1 in ((-h, -h + 1.1), (h - 1.1, h)):
            p.placa(g([(rf - 0.8, y0), (r, y0), (r, y1), (rf - 0.8, y1)]), *t['z'], mat, (), 0.25, 2)
        for h0, h1_ in t['barras']:
            p.placa(g(retangulo(rf - 0.8, r, -h + 0.9, h - 0.9)), h0, h1_, mat, (), 0.2, 2)
        # Raised blocks on the wall of the drum, between the boxes and the latches.
        for lado in (1, -1):
            g0, g1 = (90 + s + lado * v for v in b['blocos'])
            p.placa(arco(rf + 1.0, g0, g1) + arco(rf - 0.4, g1, g0), *b['z_bloco'], mat, (), 0.35, 3)
    # Inside, not seen in the anime: floor with the seat of the engine gear and the rails of its wings.
    p.placa(circulo(c0 - 0.4, 96), zc0 + 0.35, zc0 + 1.2, mat, [girar(dobro([(11.9, -3.2), (11.9, 3.2), *arco(9.9, 22, 158)]), b['trilhos'][0])], 0.2)
    for g in b['trilhos']:
        for s in (-1, 1):
            p.placa(girar(retangulo(9.9, 15.2, s * 3.6 - 0.5, s * 3.6 + 0.5), g), zc0 + 1, z1 - 1.4, mat, (), 0.2)
            p.placa(girar(retangulo(10.3, 11.7, s * 6.6 - 0.8, s * 6.6 + 0.8), g), zc0 + 1, z1 - 0.9, mat, (), 0.2)
        p.placa(girar(retangulo(13.6, 15.8, -0.6, 0.6), g + 90), zc0 + 1, z1 - 1.0, mat, (), 0.2)
    return p.juntar(b['giro'])


def _caixa(x0, x1, y, c):
    """Rectangle with the two outer corners cut."""
    return [(x0, -y), (x1 - c, -y), (x1, -y + c), (x1, y - c), (x1 - c, y), (x0, y)]


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'motor': fazer_motor, 'base': fazer_base}
