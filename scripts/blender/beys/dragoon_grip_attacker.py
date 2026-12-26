"""Dragoon Grip Attacker: Dragon Head ring, Six Wide disk and Grip Base with the wide rubber tip, from
dragoon-grip-attacker.json. Ring and base are one quarter repeated four times; x = arms of the chip."""
import math

import bmesh
import bpy

import master_dragoon
from comum import uv_de
from draciel_f import horario
from draciel_s import solido
from dragoon_f import recuar
from dragoon_v import cortar
from driger_s import macio, sobre
from hms import QUARTOS, VOLTA, setor
from pecas import Peca, arco, circulo, girar

MEIO_ANEL = 22.5


def relevo(p, contorno, altura, d, mat, passo=0.9):
    """Raised panel under a slope: skin d lower than altura(x, y), chamfer and wall all around."""
    q = horario(contorno)
    fora = recuar(q, -0.16)
    sobre(p, q, lambda x, y: altura(x, y) - d, mat, None, True, passo)
    fino = lambda l: [(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8) for i in range(len(l)) for k in range(8)]
    a, b = fino(q), fino(fora)
    bm = bmesh.new()
    aneis = [[bm.verts.new((x, y, altura(x, y) + s)) for x, y in l] for l, s in ((a, -d), (b, -d + 0.16), (b, 0.3))]
    for u, v in zip(aneis, aneis[1:]):
        for i in range(len(u)):
            bm.faces.new((u[i - 1], u[i], v[i], v[i - 1]))
    for f in bm.faces:  # outward, away from the middle of the panel
        f.normal_update()
    cx, cy = sum(x for x, _ in q) / len(q), sum(y for _, y in q) / len(q)
    vira = sum(f.normal.x * (f.calc_center_median().x - cx) + f.normal.y * (f.calc_center_median().y - cy) for f in bm.faces) < 0
    if vira:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    p._guardar(me, mat)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n, e = a['z'], a['niveis'], a['eixo']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    fora = horario([v for g in QUARTOS for v in girar(a['contorno'], g - e)])
    p.placa(macio(fora, 32), t + 0.05, n['faixa'], mat, [circulo(a['raio_vao'], 128)], 0.35, 3)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g - e))
        p.placa(rot(a['cabeca']), n['faixa'] - 0.3, n['cabeca'], mat, (), 0.28, 3)
        p.placa(rot(a['crina']), n['faixa'] - 0.3, n['crina'], mat, (), 0.2, 2)
        p.adesivo(rot(a['olho']), n['cabeca'] + 0.03, st, uv)
        p.adesivo(rot(setor(*a['adesivo'])), n['faixa'] + 0.03, st, uv)
    r0, r1, m = a['piso']
    for g in VOLTA:
        p.placa(horario(girar(setor(r0, r1, -m, m), g)), t + 0.3, n['piso'], mat, (), 0.25, 2)
    return p.juntar()


def fazer_disco(F, M):
    d, mat = F['disco'], M['disco']
    (z0, z1), ap, c = d['z'], d['apotema'], d['canto']
    p = Peca('disco')
    # Hexagon with round corners, a corner on each arm of the chip.
    meio = ap / math.cos(math.radians(30)) - c / math.cos(math.radians(30))
    fora = [(x + dx, y + dy) for g in range(0, 360, 60) for x, y in girar([(meio, 0)], g) for dx, dy in arco(c, g - 30, g + 30, 6)]
    p.placa(horario(fora), z0, z1, mat, [circulo(d['raio_vao'], 128)], 0.45, 3)
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g - 90))
        janelas = [rot(q) for q in ((d['janela'], [(-x, y) for x, y in d['janela']]) if 'janela' in d else ())]
        p.placa(rot(arco(d['raio_vao'] + 0.4, 48, 132) + d['garfo']), z0 + 0.6, z1 - 0.5, mat, janelas, 0.3, 2)
        p.placa(horario(girar([(d['raio_vao'] - 1.2, -1.9), (d['raio_vao'] + 0.4, -1.9), (d['raio_vao'] + 0.4, 1.9), (d['raio_vao'] - 1.2, 1.9)], g + 90)), z0 + 0.7, z1 - 0.7, mat, (), 0.25, 2)
        for l in (1, -1):  # injection marks
            p.torno([(0, z1 + 0.05), (0.6, z1 + 0.05), (0.7, z1 - 0.1), (0, z1 - 0.1)], mat, 20, girar([(17.6, 0)], g + l * 58)[0])
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    r0, h0, k = b['cone']
    z1, zb = b['z'][1], b['z_borda']
    alt = lambda x, y: h0 + max(0, math.hypot(x, y) - r0) * k
    p = Peca('base')
    canto = [v for g in QUARTOS for v in girar(b['contorno'][:-1], g)]
    fora = [(a[0] + (c[0] - a[0]) * i / 4, a[1] + (c[1] - a[1]) * i / 4) for a, c in zip(canto, canto[1:] + canto[:1]) for i in range(4)]
    volta = lambda r: [(x / math.hypot(x, y) * r, y / math.hypot(x, y) * r) for x, y in fora]
    aneis = [[(x, y, h0 - 0.35) for x, y in volta(5.0)]] + [[(x, y, alt(x, y)) for x, y in volta(r)] for r in (r0, 10.0, 13.5)]
    aneis += [[(x * 0.985, y * 0.985, min(alt(x, y), zb) - 0.05) for x, y in fora]] + [[(x, y, z) for x, y in fora] for z in (zb + 0.3, z1)]
    corpo = solido(p, aneis, mat, 0)
    ru, rf, zf = b['furo']
    corte = Peca('corte')
    for g in QUARTOS:
        corte.placa(circulo(rf, 48, girar([(ru, 0)], g)[0]), 3, zf, mat, (), 0.01, 1)
    cortar(corpo, corte)
    # Dimples: three soft dents in each panel, by its own height.
    x0, x1, w0, w1 = b['adesivo']
    for g in QUARTOS:
        covas = girar(b['covas'], g)
        fundo = lambda x, y: alt(x, y) + sum(0.55 * max(0, 1 - (math.dist((x, y), c) / 0.95) ** 2) ** 0.5 for c in covas)
        relevo(p, girar(b['painel'], g), fundo, 0.35, mat, 0.32)
        relevo(p, girar(b['gomo'], g + 45), alt, 0.35, mat)
        # Sticker of the segment, folded over the edge: every one reads the same piece of the sheet.
        folha = lambda co: uv_de(6, 1)((lambda q: (q[0] - 14, q[1]))(girar([co[:2]], -g - 45)[0]))
        sobre(p, girar([(x0, -w0), (x1, -w1), (x1, w1), (x0, w0)], g + 45), lambda x, y: alt(x, y) - 0.385, M['adesivo_base'], folha, True)
        c, s = math.cos(math.radians(g + 45)), math.sin(math.radians(g + 45))
        bm = bmesh.new()
        pts = [(x1, -w1, zb - 0.33), (x1, w1, zb - 0.33), (17.13, w1, zb - 0.1), (17.13, -w1, zb - 0.1), (17.22, -w1, z1 - 1.0), (17.22, w1, z1 - 1.0)]
        v = [bm.verts.new((x * c - y * s, x * s + y * c, z)) for x, y, z in pts]
        for q in ((v[0], v[1], v[2], v[3]), (v[3], v[2], v[5], v[4])):
            f = bm.faces.new(q)
            f.normal_update()
            if f.normal.x * c + f.normal.y * s < 0:
                f.normal_flip()
        me = bpy.data.meshes.new(p.nome)
        bm.to_mesh(me)
        bm.free()
        p._guardar(me, M['adesivo_base'], lambda co: uv_de(6, 1)((x1 - 14 + (co[2] - zb + 0.33) * 0.8, girar([co[:2]], -g - 45)[0][1])))
    return p.juntar()


def fazer_ponta(F, M):
    p = Peca('ponta')
    p.torno([tuple(q) for q in F['ponta']], M['ponta'], 96)
    return p.juntar()


PECAS = {'chip': master_dragoon.fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'base': fazer_base, 'ponta': fazer_ponta}
