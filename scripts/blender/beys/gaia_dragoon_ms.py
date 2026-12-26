"""Gaia Dragoon MS: Metal Saucer ring (plastic half repeated once over a zinc gear of 16 teeth), the deep Circle
Heavy and the short Flat Core, from gaia-dragoon-ms.json."""
from comum import uv_de
from draciel_f import horario
from dranzer_ms import fazer_cubo
from driger_s import macio
from hms import QUARTOS, VOLTA, fazer_chip, fazer_nucleo, setor
from pecas import Peca, arco, circulo, girar, retangulo

MEIO_ANEL = 23.0


def fazer_anel(F, M):
    a, mat, zn, st = F['anel'], M['corpo'], M['disco'], M['adesivo_anel']
    n, e = a['niveis'], a['engrenagem']
    (g0, g1), (s0, s1) = n['engrenagem'], n['asa']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    # Zinc gear: toothed rim, inner ring and three struts.
    passo, dentes = 360 / e['dentes'], []
    for i in range(e['dentes']):
        c = e['fase'] + a['gira'] - i * passo
        dentes += [(e['raio'], c + 7.8), (e['dente'], c + 4.9), (e['dente'], c), (e['dente'], c - 4.9), (e['raio'], c - 7.8)]
    roda = horario([girar([(r, 0)], g)[0] for r, g in dentes])
    p.placa(roda, g0, g1, zn, [circulo(e['dentro'], 128)], 0.35, 3)
    p.torno([(e['miolo'][0], g0), (e['miolo'][1], g0), (e['miolo'][1], g0 + 1.7), (e['miolo'][0], g0 + 1.7), (e['miolo'][0], g0)], zn, 112)
    for g in e['raios']:
        p.placa(horario(girar(retangulo(e['miolo'][1] - 0.4, e['dentro'] + 0.5, -0.8, 0.8), g + a['gira'])), g0 + 0.15, g0 + 1.6, zn, (), 0.2, 2)
    fazer_cubo(p, a, n['cubo'], mat)
    # Plastic body in one piece.
    volta = macio(horario([q for g in VOLTA for q in girar(a['contorno'], g + a['gira'])]), 34)
    p.placa(volta, s0, s1, mat, [circulo(11.2, 112)], 0.5, 3)
    for g in VOLTA:
        mm = lambda q: horario(girar(q, g + a['gira']))
        faixa, vao = macio(mm(a['faixa']), 36), mm(setor(*a['ranhura']))
        p.placa(faixa, s1 - 0.4, n['faixa'], mat, [vao], 0.35, 3)
        # The sticker stops at the outer edge of the slot.
        r0, r1, g0a, g1a = a['ranhura']
        fora = [q for q in a['faixa'][:12]] + arco(r1 + 0.15, g0a - 1, g1a + 1, 3) + [a['faixa'][-1]]
        p.adesivo(macio(mm(fora), 36), n['faixa'] + 0.03, st, uv)
        for q in a['vermelhos']:
            q = macio(mm(q), 36)
            p.placa(q, s1 - 0.4, n['vermelho'], mat, (), 0.12, 1)
            p.adesivo(q, n['vermelho'] + 0.03, st, uv)
        for q in a['relevos']:
            p.placa(mm(q), s1 - 0.4, n['relevo'], mat, (), 0.12, 1)
        for q in (a['trilho'], a['gola']):
            p.placa(mm(setor(*q)), s1 - 0.4, s1 + 0.45, mat, (), 0.25, 2)
        x, y, r = a['bola']
        c, z = girar([(x, y)], g + a['gira'])[0], n['bola']
        p.torno([(0, z), (r * 0.4, z - 0.12), (r * 0.72, z - 0.5), (r * 0.94, z - 1.1), (r, z - 1.7), (r, s1 - 0.3), (0, s1 - 0.3)], mat, 40, c)
        for q in a['pontos']:
            c = girar([q], g + a['gira'])[0]
            p.torno([(0, 19.95), (0.4, 19.85), (0.65, 19.5), (0.65, 18.9), (0.4, 18.5), (0, 18.4)], mat, 16, c)
    return p.juntar()


def fazer_disco(F, M):
    """Circle Heavy: a deep bell, with the flat rim lower than the hub of the six HMS disks."""
    d, mat = F['disco'], M['disco']
    (z0, z1), r, ra = d['z'], d['raio'], d['raio_aro']
    rh, rv, rd = d['cubo']
    h0, h1 = d['z_cubo']
    p = Peca('disco')
    p.torno([(ra, z0 + 0.15), (ra + 0.35, z0), (r - 1.7, z0), (r - 0.8, z0 + 0.3), (r - 0.25, z0 + 1.1), (r, z0 + 2.4), (r, z1 - 0.5), (r - 0.4, z1), (r - 3, z1), (rh + 0.3, h1 - 0.2), (rh, h1), (rh - 0.6, h1), (rh - 0.6, h0), (rh, h0), (ra, z0 + 0.15)], mat, 144)
    meia = d['dente']
    vao = horario([q for g in QUARTOS for q in arco(rv, g - 45 + meia, g + 45 - meia, 3) + arco(rd, g + 45 - meia + 2, g + 45 + meia - 2, 3)])
    p.placa(circulo(rh - 0.1, 112), h0 + 0.04, h1 - 0.04, mat, [vao], 0.3, 3)
    for g in range(12, 372, 60):  # injection marks of the rim
        p.torno([(0, z0 - 0.05), (0.6, z0 - 0.05), (0.7, z0 + 0.1), (0, z0 + 0.1)], mat, 20, girar([(13.2, 0)], g)[0])
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo}
