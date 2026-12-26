"""Falborg: Fal Wing ring (half a ring turned twice), Eight Heavy, Right SG and the Drag Saucer base, from falborg.json.
Never sold as a toy: shapes from the official art, the GBA game and the anime. x = arms of the chip = latches."""
from comum import uv_de
from draciel_f import horario
from dragoon_v import cortar
from master_dragoon import fazer_chip, fazer_disco, fazer_nucleo
from pecas import Peca, arco, girar, retangulo, suave

MEIO_ANEL = 26.0


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, (ri, re) = a['z'], a['niveis'], a['raio']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    p.torno([(ri, t), (re - 0.2, t), (re, t + 0.2), (re, n['aro'] - 0.4), (re - 0.4, n['aro']), (ri + 0.4, n['aro']), (ri, n['aro'] - 0.4)], mat, 128)
    b0, b1, g0, g1 = a['piso']
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        # Floor that ties the feathers and the outer wall to the ring.
        p.placa(rot(arco(b1, g0, g1, 3) + arco(b0, g1, g0, 3)), t + 0.05, t + 1.6, mat, (), 0.25, 2)
        p.placa(rot(suave(a['asa'], 3)), t + 0.1, n['asa'], mat, (), 0.3, 2)
        p.placa(rot(suave(a['crista'], 3)), t - a['parede'], n['crista'], mat, (), 0.45, 3)
        # Feather blade: one plate cut in three rings, each lower than the one inside.
        for i, z in enumerate(n['penas']):
            r0, r1 = a['faixas'][i], a['faixas'][i + 1]
            ob = p.placa(rot(suave(a['feixe'], 3)), t + 0.12 + 0.03 * i, z, mat, (), 0.22, 2)
            pele = p.placa(rot(suave(a['feixe'], 3)), z - 0.5, z + 0.03, st, (), 0.01, 1, uv)
            corte = Peca('corte')
            corte.torno([(r1 - 0.02, t - 2), (40, t - 2), (40, t + 9), (r1 - 0.02, t + 9)], mat, 144)
            if i:
                corte.torno([(5, t - 2), (r0 + 0.02, t - 2), (r0 + 0.02, t + 9), (5, t + 9)], mat, 144)
            cortar(ob, corte)
            corte = Peca('corte')
            corte.torno([(r1 - 0.2, t - 2), (40, t - 2), (40, t + 9), (r1 - 0.2, t + 9)], mat, 144)
            corte.torno([(5, t - 2), (r0 + 0.1, t - 2), (r0 + 0.1, t + 9), (5, t + 9)], mat, 144)
            cortar(pele, corte)
        p.placa(rot(a['cabeca']), t + 0.2, n['cabeca'], mat, (), 0.4, 3)
        for q in a['bico']:
            p.placa(rot(q), n['cabeca'] - 0.5, n['bico'], mat, (), 0.25, 2)
        for nome in ('vermelho', 'verde'):
            p.adesivo(rot(a[nome]), n['cabeca'] + 0.03, st, uv)
        r0, r1, m = a['moldura']
        p.placa(rot(arco(r1, -m, m, 3) + arco(r0, m, -m, 3)), t + 0.3, n['aro'] + 0.35, mat, (), 0.3, 2)
        c, r = girar([a['lampada'][0]], g)[0], a['lampada'][1]
        z = n['lampada']
        p.placa(rot(a['corpo_lampada']), t + 0.4, z - 0.6, M['amarelo'], (), 0.45, 3)
        p.torno([(0, t + 0.5), (r, t + 0.5), (r, z - 0.3), (r - 0.3, z), (r - 0.55, z), (r - 0.65, z - 0.15), (0, z - 0.15)], M['amarelo'], 48, c)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    x0, w, wl = b['trava']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['domo']], mat, 144)
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(x0, 20, -wl - 0.1, wl + 0.1), g), 8, 15, mat, (), 0.01, 1)
    cortar(corpo, corte)
    r0, r1, angs, m = b['gomos']
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        for d in angs:
            p.placa(rot(arco(r1, d - m, d + m, 3) + arco(r0, d + m, d - m, 3)), 11.3, 13.4, mat, (), 0.25, 2)
        for l in (1, -1):
            p.placa(rot(retangulo(x0 - 0.2, 17.9, *sorted((l * wl, l * w)))), 9.9, 13.6, mat, (), 0.25, 2)
        p.placa(rot(retangulo(x0 - 0.2, 16.4, -w - 0.1, w + 0.1)), 11.2, 12.3, mat, [rot(retangulo(x0 + 0.9, x0 + 3.2, -0.5, 0.5))], 0.15, 2)
        p.placa(rot(retangulo(16.0, 18.6, -w + 0.08, w - 0.08)), 10.6, 13.7, mat, (), 0.4, 3)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
