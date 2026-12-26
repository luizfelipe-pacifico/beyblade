"""Driger S, nº 35: Tiger Defenser ring, Eight Heavy disk, Right SG and Metal Change Base, from driger-s.json.
The x axis runs along the chip arms and the base latches."""
import math

import bmesh
import bpy

import black_dranzer
from comum import dobro, uv_de
from draciel_f import horario
from draciel_s import fazer_nucleo
from dragoon_f import recortar, recuar
from dragoon_s import fazer_chip
from dragoon_v import cortar
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave

LADOS = (1, -1)
VOLTA = (0, 180)
MEIO_ANEL, MEIO_BASE = 23.5, 15.5
macio = lambda q, canto=30: suave(horario(q), 3, canto)


def fazer_anel(F, M):
    a, mat, st = F['anel'], M['corpo'], M['adesivo_anel']
    t, n = a['z'], {k: a['z'] + v for k, v in a['niveis'].items()}
    ri, (ra, ya) = a['raio_vao'], a['assento']
    uv = uv_de(MEIO_ANEL, 1)
    p = Peca('anel')
    # Opening: wide above and below, narrow over the floor that carries the chip arms.
    g0, g1 = math.degrees(math.asin(9.2 / ri)), math.degrees(math.asin(ya / ra))
    vao = horario(dobro(arco(ri, g0, 180 - g0) + arco(ra, 180 - g1, 180 + g1)))
    fora = horario(macio(a['contorno'] + girar(a['contorno'], 180)))
    p.placa(fora, t + 0.05, t + 0.75, mat, [vao], 0.2, 2)
    g2 = math.degrees(math.asin(5.6 / 14.75))
    faixa = p.placa([(x * 0.999, y * 0.999) for x, y in fora], t + 0.6, n['faixa'], mat, [horario(dobro(arco(13.0, 48, 132) + arco(14.75, 134, 180 - g2) + arco(13.4, 180 - g2, 180 + g2) + arco(14.75, 180 + g2, 226)))], 0.2, 2)
    marcas = [girar(q, g) for q in (circulo(0.75, 28, (17.3, -9.9)), circulo(0.75, 28, (15.3, 13.9)), circulo(0.75, 28, (11.9, 16.9)), circulo(0.75, 28, (1.6, 20.7))) for g in VOLTA]
    recortar(p.objs[0], mat, *[(q, t - 1, t + 0.6) for q in marcas])
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        # One plate from the claw to the blade holds the long sticker; three raised lips around it.
        p.placa(suave(rot(recuar(a['placa'], 0.05)), 2, 30), n['faixa'] - 0.4, n['leito'], mat, (), 0.12, 2)
        p.adesivo(suave(rot(a['adesivos']['fogo']), 3, 30), n['leito'] + 0.03, st, uv)
        p.placa(suave(rot(a['lamina']), 3, 30), n['faixa'] - 0.4, n['lamina'], mat, (), 0.26, 3)
        for k in ('garra', 'labio'):
            p.placa(suave(rot(a[k]), 2, 30), n['faixa'] - 0.4, n['labio'], mat, (), 0.22, 3)
        # Tiger mark: tilted plate over the block of the yellow eye, the fin and the pads.
        p.placa(rot(a['barbatana']), t + 0.6, n['faixa'] + 0.35, mat, (), 0.25, 3)
        p.placa(rot(a['bloco']), n['faixa'] - 0.4, n['labio'], mat, (), 0.22, 3)
        p.adesivo(rot(a['adesivos']['amarelo']), n['labio'] + 0.03, st, uv)
        p.placa(rot(a['marca']), n['faixa'] - 0.4, n['marca'], mat, (), 0.16, 2)
        p.adesivo(rot(a['adesivos']['marca']), n['marca'] + 0.03, st, uv)
        p.placa(rot(a['calco']), n['faixa'] - 0.3, n['faixa'] + 0.75, mat, (), 0.2, 2)
        p.placa(rot(a['calco_baixo']), n['faixa'] - 0.3, n['faixa'] + 0.4, mat, (), 0.18, 2)
        p.placa(rot(a['pe_marca']), n['faixa'] - 1.2, n['faixa'] + 0.7, mat, (), 0.18, 2)
        p.placa(rot(a['presilha']), t + 0.3, n['faixa'] + 0.3, mat, (), 0.16, 2)
        r0, r1, b0, b1 = a['trilho']
        p.placa(rot(arco(r1, b0, b1) + arco(r0, b1, b0)), n['faixa'] - 0.3, n['faixa'] + 0.35, mat, (), 0.25, 3)
        # Bar behind the chip arm and the two posts that hold it.
        r0, r1, y = a['barra']
        s = lambda r: math.degrees(math.asin(y / r))
        p.placa(rot(arco(r1, -s(r1), s(r1), 2) + arco(r0, s(r0), -s(r0), 2)), t + 0.6, n['barra'], mat, (), 0.32, 3)
        for l in LADOS:
            p.placa(rot([(9.6, l * 4.35), (11.1, l * 4.35), (11.1, l * 5.5), (9.6, l * 5.5)]), t + 0.6, t + 4.6, mat, (), 0.22, 2)
    return p.juntar()


def fazer_disco(F, M):
    return black_dranzer.fazer_disco(F, {**M, 'zamac': M['disco']})


def sobre(p, contorno, altura, mat, uv=None, baixo=False, passo=0.9):
    """Skin that follows altura(x, y): the outline is cut in small triangles and each point takes its height."""
    from mathutils.geometry import delaunay_2d_cdt
    q = horario(contorno)
    fino = []
    for (ax, ay), (bx, by) in zip(q, q[1:] + q[:1]):
        n = max(1, round(math.hypot(bx - ax, by - ay) / passo))
        fino += [(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) for i in range(n)]
    xs, ys = [v[0] for v in fino], [v[1] for v in fino]
    dentro = lambda x, y: sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(fino, fino[1:] + fino[:1])) % 2
    grade = [(min(xs) + i * passo, min(ys) + j * passo) for i in range(1, int((max(xs) - min(xs)) / passo) + 1) for j in range(1, int((max(ys) - min(ys)) / passo) + 1)]
    longe = [g for g in grade if dentro(*g) and min(math.dist(g, f) for f in fino) > passo * 0.45]
    n = len(fino)
    pts, _, tris, *_ = delaunay_2d_cdt(fino + longe, [(i, (i + 1) % n) for i in range(n)], [], 0, 1e-6)
    bm = bmesh.new()
    vs = [bm.verts.new((v.x, v.y, altura(v.x, v.y))) for v in pts]
    for t in tris:
        c = [sum(pts[i][j] for i in t) / 3 for j in (0, 1)]
        if dentro(*c):
            f = bm.faces.new([vs[i] for i in t])
            f.normal_update()
            if (f.normal.z > 0) == baixo:
                f.normal_flip()
    me = bpy.data.meshes.new(p.nome)
    bm.to_mesh(me)
    bm.free()
    return p._guardar(me, mat, uv)


def sobre_cone(p, contorno, cone, mat, uv, sobe=-0.05, passo=0.9):
    """Sticker under a cone (radius, height, slope)."""
    r0, z0, k = cone
    return sobre(p, contorno, lambda x, y: z0 + (math.hypot(x, y) - r0) * k + sobe, mat, uv, True, passo)


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z1 = b['z'][1]
    baixo = lambda q, g: horario(girar([(x, -y) for x, y in q], g))  # drawn as seen from below
    p = Peca('base')
    p.torno([tuple(q) for q in b['ponta']], M['aco'], 64)
    corpo = p.torno([tuple(q) for q in b['domo']], mat, 160)
    x0, y0, y1, yl = b['trava']
    corte = Peca('corte')
    for g in VOLTA:
        corte.placa(girar(retangulo(x0, 20, -y1, y1), g), 5, 30, mat, (), 0.01, 1)
        corte.placa(girar(retangulo(x0, 14.0, -y0, y0), g), 5, 12.4, mat, (), 0.01, 1)
    cortar(corpo, corte)
    for g in VOLTA:
        for q in ('fogo', 'ponta'):
            sobre_cone(p, suave(baixo(b['adesivos'][q], g), 3, 30), b['cone'], M['adesivo_base'], uv_de(MEIO_BASE, 1, -1))
        rot = lambda q: horario(girar(q, g))
        # Latch: rails in the window, tongue with its slot and the bent button.
        for l in LADOS:
            p.placa(rot([(x0 - 0.3, l * y0), (15.6, l * y0), (15.6, l * 3.75), (x0 - 0.3, l * 3.75)]), 12.3, 13.6, mat, (), 0.15, 2)
            p.placa(rot([(9.4, l * 5.3), (15.2, l * 4.9), (15.2, l * 5.7), (9.6, l * 6.2)]), 12.8, z1 - 0.4, mat, (), 0.2, 2)
        fenda = [(x0 - 0.4, -0.95), (14.6, -0.95), *[(14.6 + math.cos(math.radians(v)) * 0.95, math.sin(math.radians(v)) * 0.95) for v in range(-75, 76, 15)], (14.6, 0.95), (x0 - 0.4, 0.95)]
        p.placa(rot(retangulo(x0 - 1.0, 16.4, -yl, yl)), 11.7, 12.7, mat, [rot(fenda)], 0.16, 2)
        p.placa([(15.8, 12.8), (15.8, 11.4), (16.1, 11.15), (16.9, 11.3), (17.4, 12.1), (17.7, 13.2), (17.7, 15.7), (16.0, 15.7)], -3.6, 3.6, mat, (), 0.28, 3, matriz=perfil(g))
        p.placa(rot(retangulo(9.6, x0 + 2.8, -3.6, 3.6)), 13.4, 14.0, mat, (), 0.1, 1)
    p.placa(circulo(11.6, 96), 11.0, 11.6, mat, [circulo(6.2, 64)], 0.1, 1)  # seat of the Spin Gear
    p.placa(circulo(5.4, 64), 7.75, 8.2, mat, (), 0.05, 1)
    return p.juntar()


PECAS = {'chip': fazer_chip, 'anel': fazer_anel, 'disco': fazer_disco, 'nucleo': fazer_nucleo, 'base': fazer_base}
