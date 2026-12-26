"""Driger MS: Metal Upper ring (two zinc arcs, two black claws and two toothed jaws), Circle Balance and
Semi-Flat Core, from driger-ms.json. The ring is one half repeated once."""
from comum import uv_de
from draciel_f import horario
from dranzer_ms import fazer_cubo, pino
from driger_s import macio
from hms import VOLTA, fazer_chip, fazer_disco, fazer_nucleo, parafuso, setor
from pecas import Peca, circulo, girar

MEIO_ANEL = 23.5


def fazer_anel(F, M):
    a, mat, zn, st = F['anel'], M['corpo'], M['disco'], M['adesivo_anel']
    n, (cx, cy), k = a['niveis'], a['centro'], a['escala']
    a0, a1 = n['arco']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    fazer_cubo(p, a, n['cubo'], zn)
    for g in VOLTA:
        mm = lambda q: horario(girar([((x - cx) * k, (y - cy) * k) for x, y in q], g))
        ponto = lambda x, y: mm([(x, y)])[0]
        # Zinc: outer arc, jaw plate with its fangs, pins, studs and the lock of the chip.
        p.placa(macio(mm(a['arco']), 38), a0, a1, zn, (), 0.4, 3)
        p.placa(mm(a['viga']), a0 + 0.1, a0 + 2.0, zn, (), 0.3, 2)
        p.placa(mm(a['placa']), a0, n['placa'], zn, (), 0.45, 3)
        for q in a['presas']:
            p.placa(mm(q), n['placa'] - 0.6, n['presa'], zn, (), 0.55, 3)
        p.adesivo(mm(a['amarelo']), n['placa'] + 0.03, st, uv)
        for x, y, r, furo, z in a['pinos']:
            pino(p, zn, ponto(x, y), r, furo, a0 + 0.1, z)
        for x, y, r, z in a['botoes']:
            p.torno([(0, z), (r * 0.6, z - 0.12), (r, z - 0.5), (r, z - 2.2), (0, z - 2.2)], zn, 24, ponto(x, y))
        r0, r1, meia, z = a['trava']
        p.placa(horario(girar(setor(r0, r1, -meia, meia), g - a['giro'])), n['cubo'] + 3, z, zn, (), 0.35, 3)
        for s in (1, -1):
            m = s * (meia - 3.2)
            p.placa(horario(girar(setor(9.4, r0 + 0.6, m - 3.2, m + 3.2), g - a['giro'])), n['cubo'] + 3, z, zn, (), 0.3, 2)
        c = girar([(14.6, 0)], g + 60)[0]
        p.torno([(1.1, a0 - 0.5), (2.2, a0 - 0.5), (2.5, a0 - 0.2), (2.5, a0 + 2), (1.1, a0 + 2)], zn, 40, c)
        parafuso(p, M, *c, a0 - 0.55)
        # Black plastic: low crescent with the raised panel of the letters, and the claw over it.
        p.placa(macio(mm(a['faixa']), 36), n['piso'], n['faixa'], mat, (), 0.3, 3)
        p.placa(macio(mm(a['painel']), 36), n['faixa'] - 0.4, n['painel'], mat, (), 0.25, 2)
        p.adesivo(macio(mm(a['painel']), 36), n['painel'] + 0.03, st, uv)
        p.placa(macio(mm(a['garra']), 38), n['piso'] + 0.6, n['garra'], mat, (), 0.45, 3)
        p.adesivo(macio(mm(a['moldura']), 38), n['garra'] + 0.03, st, uv)
    return p.juntar(a['giro'])


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo}
