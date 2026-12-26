"""Gaia Dragoon: Great Dragon ring (half a ring turned twice), clear orange Sub-AR, Heavy Attack disk, Right SG and
the G Special Base with four steel balls, from gaia-dragoon.json. x = arms of the chip = latches of the base."""
import math

from comum import uv_de
from draciel_f import horario
from dragoon_v import cortar
from driger_s import sobre
from master_dragoon import fazer_chip, fazer_nucleo
from pecas import Peca, arco, circulo, girar, retangulo

MEIO_ANEL = 27.0


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, (ri, re) = a['z'], a['niveis'], a['raio']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    p.torno([(ri, t), (re - 0.2, t), (re, t + 0.2), (re, n['aro'] - 0.35), (re - 0.35, n['aro']), (ri + 0.3, n['aro']), (ri, n['aro'] - 0.3)], mat, 128)
    y0, z0, k = a['queda_saia']
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        desce = lambda s: lambda x, y: z0 + s - max(0, math.hypot(x, y) - y0) * k
        p.placa(rot(a['garra']), t + 0.3, n['garra'], mat, (), 0.35, 2)
        p.placa(rot(a['asa']), t + 0.1, n['asa'], mat, (), 0.3, 2)
        p.adesivo(rot(a['azul']), n['asa'] + 0.03, st, uv)
        p.adesivo(rot(a['verde']), n['asa'] + 0.03, st, uv)
        for q, am in zip(a['saia'], a['saia_amarela']):
            # Skirt that goes down from the crest: plate cut at the lowest height plus the sloping skin over it.
            casca(p, rot(q), t + 0.15, desce(0), mat)
            sobre(p, rot(am), desce(0.05), st, uv)
        p.placa(rot(a['escama']), t + 0.2, n['lado'], mat, (), 0.35, 2)
        for q in a['divisas']:
            p.placa(rot(q), n['lado'] - 0.4, n['lado'] + 0.45, mat, (), 0.2, 2)
        for q, pinos in a['blocos']:
            p.placa(rot(q), t + 0.05, n['bloco'], mat, (), 0.45, 3)
            for c in rot(pinos):
                p.torno([(0, n['bloco'] - 0.3), (0.95, n['bloco'] - 0.3), (0.95, n['bloco'] + 0.15), (0.7, n['bloco'] + 0.4), (0, n['bloco'] + 0.45)], mat, 24, c)
        p.placa(rot(a['lado']), t + 0.12, n['lado'] - 0.5, mat, (), 0.4, 3)
        r, rp, ang = a['parafuso']
        c = girar([(r, 0)], g)[0]
        z = n['lado']
        cab = p.torno([(0, z - 1), (rp, z - 1), (rp, z + 0.2), (rp - 0.35, z + 0.6), (0, z + 0.85)], mat, 40, c)
        corte = Peca('corte')
        corte.placa([(c[0] + x, c[1] + y) for x, y in girar(retangulo(-3, 3, -0.28, 0.28), ang)], z + 0.2, z + 2, mat, (), 0.01, 1)
        cortar(cab, corte)
    return p.juntar()


def casca(p, contorno, z, altura, mat, passo=1.0):
    """Solid with a flat bottom and the top at altura(x, y): two skins and the wall between them."""
    import bmesh
    import bpy
    sobre(p, contorno, altura, mat, None, False, passo)
    sobre(p, contorno, lambda x, y: z, mat, None, True, passo)
    fino = []
    for (ax, ay), (bx, by) in zip(contorno, contorno[1:] + contorno[:1]):
        n = max(1, round(math.hypot(bx - ax, by - ay) / passo))
        fino += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
    bm = bmesh.new()
    baixo, cima = [bm.verts.new((x, y, z)) for x, y in fino], [bm.verts.new((x, y, altura(x, y))) for x, y in fino]
    for i in range(len(fino)):
        j = (i + 1) % len(fino)
        bm.faces.new((baixo[i], baixo[j], cima[j], cima[i]))
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat)


def fazer_subanel(F, M):
    s = F['subanel']
    # Clear plastic: what is under it shows through.
    next(n for n in M['laranja'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Alpha'].default_value = s['alfa']
    p = Peca('subanel')
    r0, r1 = s['raio']
    meia = [tuple(q) for q in s['contorno']] + arco(r1, 119, 177, 3)
    p.placa(meia + girar(meia, 180), *s['z'], M['laranja'], [circulo(r0, 96)], 0.3, 3)
    return p.juntar()


def fazer_disco(F, M):
    d, mat = F['disco'], M['disco']
    (z0, z1), (rc, rb, rf) = d['z'], d['cantos']
    q = [tuple(v) for v in d['garfo']]
    quarto = q + arco(d['vao'], math.degrees(math.atan2(q[-1][1], q[-1][0])) + 2, 90, 3)
    meia = quarto + [(-x, y) for x, y in quarto[-2::-1]]
    vao = meia + [(x, -y) for x, y in meia[-2:0:-1]]
    p = Peca('disco')
    # Six bosses joined by straight sides, each with a blind hole on top.
    fora, furos = [], []
    abre = 38
    for i in range(6):
        c = girar([(rc, 0)], 60 * i)[0]
        furos.append(c)
        fora += [(c[0] + x, c[1] + y) for x, y in arco(rb, 60 * i - 90 - 0 + abre - 30, 60 * i + 90 - abre + 30, 10)]
        fora += girar([(d['apotema'], -5.2), (d['apotema'], 5.2)], 60 * i + 30)
    p.placa(fora, z0, z1 - 0.7, mat, [vao], 0.35, 3)
    p.placa(fora, z1 - 1.0, z1, mat, [vao, *[circulo(rf, 28, c) for c in furos]], 0.25, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    p = Peca('base')
    corpo = p.torno([tuple(q) for q in b['domo']] + [(0, 7.0), (5.0, 7.0)], mat, 144)
    x0, w, wl = b['trava']
    r, rc, rb = b['covas']
    corte = Peca('corte')
    for g in (0, 180):
        corte.placa(girar(retangulo(x0, 19, -w - 0.75, w + 0.75), g), 5, 8.75, mat, (), 0.01, 1)
    for g in (0, 90, 180, 270):
        corte.torno([(0, 5), (rc, 5), (rc - 0.1, 8.0), (rc - 0.6, 8.6), (0, 8.7)], mat, 40, girar([(r, 0)], g)[0])
    cortar(corpo, corte)
    p.torno([tuple(q) for q in b['cone']], mat, 96)
    p.torno([tuple(q) for q in b['ponta']], M['laranja'], 48)
    for g in (0, 90, 180, 270):
        p.torno([(0, 7.75), (0.6, 7.85), (rb, 8.3), (rb, 8.75), (0, 8.75)], mat, 28, girar([(r, 0)], g)[0])
    rr, a0, copo, raio, zb = b['copos']
    for i in range(4):
        c = girar([(rr * math.sqrt(2), 0)], a0 + 90 * i)[0]
        p.torno([tuple(q) for q in copo], mat, 56, c)
        p.torno([(math.cos(math.radians(a)) * raio if abs(a) < 90 else 0, zb + math.sin(math.radians(a)) * raio) for a in range(-90, 91, 10)], M['aco'], 32, c)
    rd, m, angs = b['dentes']
    for g in angs:
        p.placa(horario(girar([(16.6, -m), (rd - 0.3, -m), (rd, -m + 0.4), (rd, m - 0.4), (rd - 0.3, m), (16.6, m)], g)), 10.2, 12.55, mat, (), 0.25, 2)
    for g in (0, 180):
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(retangulo(x0 + 0.4, 17.2, -w - 0.45, w + 0.45)), 8.2, 9.4, mat, [rot(retangulo(x0 + 0.9, x0 + 3.0, -0.5, 0.5))], 0.15, 2)
        p.placa(rot(retangulo(15.6, 17.75, -wl, wl)), 8.3, 12.5, mat, (), 0.3, 2)
        p.placa(rot(retangulo(17.3, 19.3, -2.6, 2.6)), 9.6, 12.55, mat, (), 0.3, 3)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'subanel': fazer_subanel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
