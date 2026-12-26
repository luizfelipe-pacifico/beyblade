"""Small pieces of an outfit, all optional and by data (memory-ai/ficha.md): torn hems and a necklace of fangs."""
import math

import bmesh
from mathutils import Vector

from figurino import suave

DENTES = (0.0, 1.0, 0.25, 0.7, 0.1, 0.9, 0.35, 0.6, 0.05, 0.8, 0.3, 1.0, 0.15, 0.55)  # uneven on purpose


def rasgar(bm, ordem, cfg):
    """Torn hem: `cfg` is {'calca': meters, 'jaqueta': meters}, how high the cuts go; `lado` 'l' or 'r' tears
    only that trouser leg; `sobe` is how much the whole hem of the shirt goes up. The cloth right above moves less."""
    linha = ordem.index('contorno')
    for peca in ('calca', 'jaqueta'):
        alto = cfg.get(peca)
        if not alto:
            continue
        sobe = cfg.get('sobe', 0.0) if peca == 'jaqueta' else 0.0
        zona = (alto + sobe) * 2.5
        mat = ordem.index(peca)
        todos = [v for v in bm.verts if any(f.material_index == mat for f in v.link_faces)]
        for lado in ({'l': (1,), 'r': (-1,)}.get(cfg.get('lado'), (1, -1)) if peca == 'calca' else (0,)):
            vs = [v for v in todos if not lado or v.co.x * lado > 0]
            if not vs:
                continue
            fim = min(v.co.z for v in vs)
            perto = [v for v in vs if v.co.z < fim + zona]
            perto = list(dict.fromkeys(perto + [o for v in perto for f in v.link_faces if f.material_index == linha for o in f.verts]))
            cx, cy = (sum(v.co[i] for v in perto) / len(perto) for i in (0, 1))
            for v in perto:
                g = (math.atan2(v.co.x - cx, v.co.y - cy) / (2 * math.pi) % 1.0) * len(DENTES)
                i, k = int(g) % len(DENTES), g % 1.0
                corte = DENTES[i] * (1 - k) + DENTES[(i + 1) % len(DENTES)] * k
                v.co.z += (sobe + alto * corte) * suave(1 - (v.co.z - fim) / zona)


def colar(co, pescoco, W, cfg, por, tubo):
    """Cord around the base of the neck, lying on the chest, with fangs at the angles of `dentes` (0 is the front)."""
    raio, cai = cfg.get('raio', 0.0045), cfg.get('cai', 0.35)

    def em(g):
        a = math.radians(g)
        frente = (1 + math.cos(a)) / 2
        d = Vector((math.sin(a), -math.cos(a), 0))
        z = pescoco.z + W * (cfg.get('alto', 0.1) - cai * frente ** 2)
        fixo = W * cfg.get('largo', 0.82)
        h = co.bvh.ray_cast(Vector((pescoco.x, pescoco.y, z)) + d * 0.3, -d) if frente > 0.6 else (None,)
        r = (Vector((h[0].x - pescoco.x, h[0].y - pescoco.y)).length if h[0] is not None else fixo)
        k = suave((frente - 0.6) / 0.25)
        return Vector((pescoco.x, pescoco.y, z)) + d * (fixo + (r - fixo) * k + raio + cfg.get('sai', 0.0)), d
    volta = [em(g)[0] for g in range(-180, 181, 9)]
    for _ in range(2):
        volta = [volta[0]] + [(a + 2 * b + c) / 4 for a, b, c in zip(volta, volta[1:], volta[2:])] + [volta[-1]]
    ossos = {'spine_03': 0.85, 'neck_01': 0.15}
    por('colar', tubo(volta, raio, 8), cfg['cor'], ossos)
    alto, larg = cfg.get('dente', 0.024), cfg.get('dente_larg', 0.008)
    for i, g in enumerate(cfg.get('dentes', ())):
        p, d = em(g)
        p = volta[min(len(volta) - 1, round((g + 180) / 9))]
        lado = Vector((-d.y, d.x, 0))
        bm, n = bmesh.new(), 8
        aneis = []
        for t, r in ((-0.15, 0.6), (0.1, 1.0), (0.4, 0.85), (0.75, 0.45)):
            c = p + Vector((0, 0, -alto * t)) + d * (0.002 + 0.004 * t * t)
            aneis.append([bm.verts.new(c + (lado * math.cos(q) + d * math.sin(q) * 0.75) * larg * r) for q in (2 * math.pi * j / n for j in range(n))])
        ponta = bm.verts.new(p + Vector((0, 0, -alto)) + d * 0.007)
        for a, b in zip(aneis, aneis[1:]):
            for j in range(n):
                bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
        for j in range(n):
            bm.faces.new((aneis[-1][j], aneis[-1][(j + 1) % n], ponta))
        bm.faces.new(aneis[0])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        por(f'colar_dente{i}', bm, cfg['cor_dente'], ossos)


def lancador_sino(bey):
    """Launcher in the shape of a bell (`traje.lancador` 'sino'), over the bar of the common one: a ribbed dome, a pale
    cap with a button, a bowed grip and a long curved toothed blade hanging from it. [(name, material, bmesh)]."""
    def torno(perfil, seg=36, a0=0.0, a1=2 * math.pi, sai=0.0):
        bm = bmesh.new()
        volta = a1 - a0 > 6.28
        n = seg if volta else seg + 1
        aneis = [[bm.verts.new((math.sin(a0 + (a1 - a0) * i / seg) * (r + sai), bey.y - math.cos(a0 + (a1 - a0) * i / seg) * (r + sai), z + sai * 0.6)) for i in range(n)] for r, z in perfil]
        for a, b in zip(aneis, aneis[1:]):
            for i in range(seg):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if not volta and sum(f.normal.dot(f.calc_center_median() - Vector((0, bey.y, -0.02))) for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        return bm
    sino = [(0.030, 0.026), (0.044, 0.022), (0.054, 0.012), (0.058, 0.0), (0.057, -0.010), (0.051, -0.017), (0.046, -0.018), (0.044, -0.012), (0.030, 0.010)]
    itens = [('sino_corpo', 'sino', torno(sino)),
             ('sino_aba', 'sino', torno([(0.001, 0.030), (0.030, 0.029), (0.037, 0.0265), (0.037, 0.0235), (0.030, 0.022)])),
             ('sino_tampa', 'creme', torno([(0.0005, 0.0405), (0.012, 0.039), (0.022, 0.035), (0.028, 0.0285)])),
             ('sino_botao', 'olho', torno([(0.0005, 0.0435), (0.006, 0.0425), (0.0085, 0.0395)], 18))]
    for i in range(9):  # dark slits around the skirt
        a = 2 * math.pi * i / 9
        for j, (r0, r1, w) in enumerate((((0.052, 0.0145), (0.0565, 0.006), 0.05), ((0.0565, 0.006), (0.058, -0.003), 0.085), ((0.058, -0.003), (0.0565, -0.011), 0.06))):
            itens.append((f'sino_fenda{i}{j}', 'contorno', torno([r0, r1], 2, a - w, a + w, 0.0009)))
    # Bowed grip: two arms that come out of the hand on both sides.
    for s in (1, -1):
        bm, aneis = bmesh.new(), []
        for k in range(9):
            t = k / 8
            c = Vector((s * (0.036 - 0.020 * t * t), -0.062 + 0.124 * t, 0.004 * math.sin(math.pi * t)))
            aneis.append([bm.verts.new(c + Vector((math.cos(q) * 0.0055, 0, math.sin(q) * 0.0095))) for q in (2 * math.pi * m / 8 for m in range(8))])
        for a, b in zip(aneis, aneis[1:]):
            for m in range(8):
                bm.faces.new((a[m], a[(m + 1) % 8], b[(m + 1) % 8], b[m]))
        bm.faces.new(aneis[0])
        bm.faces.new(aneis[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        itens.append((f'sino_arco{s}', 'lancador_detalhe', bm))
    # The blade: a flat curved strip with teeth on its inner side, below the front of the bell.
    bm, n, pares = bmesh.new(), 26, []
    for k in range(n + 1):
        t = k / n
        c = Vector((0, bey.y - 0.040 - 0.030 * math.sin(math.pi * t * 0.8), -0.012 - 0.185 * t))
        larg = 0.0075 + 0.009 * t - 0.012 * max(0.0, t - 0.88) / 0.12
        dente = 0.0045 if k % 2 and 0.06 < t < 0.8 else 0.0
        pares.append([bm.verts.new(c + Vector((x, y, 0))) for x, y in ((-0.0028, -larg), (0.0028, -larg), (0.0028, larg + dente), (-0.0028, larg + dente))])
    for a, b in zip(pares, pares[1:]):
        for m in range(4):
            bm.faces.new((a[m], a[(m + 1) % 4], b[(m + 1) % 4], b[m]))
    bm.faces.new(pares[0])
    bm.faces.new(pares[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    itens.append(('sino_lamina', 'lamina', bm))
    for nome, _, bm in itens:  # as big as in the anime, around the docked bey
        if not nome.startswith('sino_arco'):
            for v in bm.verts:
                v.co = Vector((v.co.x * 1.15, bey.y + (v.co.y - bey.y) * 1.15, v.co.z * 1.15))
    return itens


def friso_da_cava(co, ctx, osso, largura, fora=0.006):
    """Even band around each armhole (`traje.friso_cava`, meters): one closed ring with a round of its own. Drawn along the
    cloth it turned with every fold and stopped at the armpit. The cloth ends under it: what passed it becomes skin."""
    passos = 40
    me = co.corpo.data
    pele, pano = (me.materials.find(n) for n in ('pele', 'jaqueta'))
    linha = me.materials.find('contorno')
    for lado, s in (('l', 1), ('r', -1)):
        a = osso(f'upperarm_{lado}')[0]
        centro = a + Vector((s * fora, 0, -0.012))
        eixo = Vector((s, 0, 0.12)).normalized()
        dirs = [Vector((-s * 0.12 * math.cos(g), math.sin(g), math.cos(g))).normalized() for g in (2 * math.pi * k / passos for k in range(passos))]
        # The widest of the two edges and the middle of the band, so that nothing comes through it.
        raios = []
        for d in dirs:
            hs = [co.de_dentro(centro + eixo * k * largura / 2, d, 0.085)[0] for k in (-1, 0, 1)]
            rs = [(h - centro - eixo * k * largura / 2).length for h, k in zip(hs, (-1, 0, 1)) if h is not None]
            raios.append(max(rs) if rs else None)
        achados = sorted(r for r in raios if r is not None)
        if len(achados) < passos / 2:
            print(f'FRISO DA CAVA {lado}: sem pano')
            continue
        teto = achados[len(achados) // 2] * 1.25  # in the armpit the ray runs down the trunk
        raios = [min(r, teto) if r is not None else teto for r in raios]
        raios = [max(raios[(k + d) % passos] for d in (-1, 0, 1)) for k in range(passos)]
        for _ in range(8):
            raios = [(raios[k - 1] + 2 * raios[k] + raios[(k + 1) % passos]) / 4 for k in range(passos)]
        for p in me.polygons:
            d = p.center - centro
            ao_longo = d.dot(eixo)
            if d.length > teto + 0.03 or p.material_index not in (pele, pano, linha):
                continue
            if ao_longo > 0 and p.material_index in (pano, linha):
                p.material_index = pele
            elif -0.06 < ao_longo <= 0 and p.material_index in (pele, linha) and (ao_longo > -largura / 2 or (d - eixo * ao_longo).length < teto):  # all that is inside the ring
                p.material_index = pano
        bm, donos, aneis = bmesh.new(), [], []
        for k, alto in ((-0.5, 0.0), (-0.45, 0.004), (0.45, 0.004), (0.5, 0.0)):  # the edges fold down to the cloth
            anel = []
            for d, r in zip(dirs, raios):
                p = centro + eixo * k * largura + d * (r + alto)
                q = co.bvh.find_nearest(p)
                donos.append(co.dono(q[2], q[0]))
                anel.append(bm.verts.new(p))
            aneis.append(anel)
        for x, y in zip(aneis, aneis[1:]):
            for k in range(passos):
                f = bm.faces.new((x[k], y[k], y[(k + 1) % passos], x[(k + 1) % passos]))
                f.smooth = True
                f.normal_update()
                if f.normal.dot(dirs[k]) < 0:
                    f.normal_flip()
        co.pesar(co.sair(f'friso_cava{s}', bm, 'manga'), donos)


def tapar_nuca(corpo, pescoco, W):
    """Skin showing through the back of a crew neck becomes cloth."""
    pano, pele = (corpo.data.materials.find(n) for n in ('jaqueta', 'pele'))
    for p in corpo.data.polygons:
        m = p.center
        if p.material_index == pele and abs(m.x) < W and m.y > pescoco.y - 0.01 and m.z > pescoco.z - W:
            p.material_index = pano


def decote_rasgado(corpo, pescoco, W, fundo, dentes=7, aberto=78):
    """Torn round neckline (`traje.gola.decote`, depth in W): the cloth above a zigzag in front of the neck becomes skin."""
    from figurino import cortar
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    pano, pele = (corpo.data.materials.find(n) for n in ('jaqueta', 'pele'))
    n = dentes * 2
    raio = lambda g: Vector((math.sin(math.radians(g)), -math.cos(math.radians(g)), 0))
    angulo = lambda f: math.degrees(math.atan2(f.calc_center_median().x - pescoco.x, pescoco.y - f.calc_center_median().y))
    gs = [-aberto + 2 * aberto * i / n for i in range(n + 1)]
    alto = [0.06 - fundo * math.cos(math.radians(g * 90 / aberto)) ** 0.8 + (0.0 if i in (0, n) else (0.05 + 0.04 * DENTES[i % len(DENTES)]) * (1 if i % 2 else -1)) for i, g in enumerate(gs)]
    zona = lambda f, a, b: f.material_index == pano and a <= angulo(f) < b and f.calc_center_median().z > pescoco.z - 1.4 * W and (f.calc_center_median() - pescoco).to_2d().length < 1.7 * W
    for g in gs:
        cortar(bm, lambda f: zona(f, g - 25, g + 25), pescoco, raio(g + 90))
    for a, b, za, zb in zip(gs, gs[1:], alto, alto[1:]):
        pa, pb = pescoco + raio(a) * W + Vector((0, 0, za * W)), pescoco + raio(b) * W + Vector((0, 0, zb * W))
        normal = (pb - pa).cross(raio((a + b) / 2)).normalized()
        if normal.z < 0:
            normal.negate()
        cortar(bm, lambda f: zona(f, a, b), pa, normal)
        for f in bm.faces:
            if zona(f, a, b) and (f.calc_center_median() - pa).dot(normal) > 0:
                f.material_index = pele
    bm.to_mesh(corpo.data)
    bm.free()


def reflexo_no_cabelo(pecas, c, W, tracos, por, forma=None):
    """Drawn shine on the fringe (`cabelo.reflexo`): strokes [[x, z, width], ...] in W, laid on whatever lock is in front.
    `forma` (`cabelo.reflexo_forma`): right half of a filled shape [[x, z], ...], from the bottom of the middle to its top, mirrored."""
    from mathutils.bvhtree import BVHTree
    vs, fs = [], []
    for o in pecas:
        if o.data.materials and o.data.materials[0].name.split('.')[0] == 'cabelo':
            base = len(vs)
            vs += [v.co.copy() for v in o.data.vertices]
            fs += [[base + i for i in p.vertices] for p in o.data.polygons]
    arvore = BVHTree.FromPolygons(vs, fs)

    def em(x, z):
        h = arvore.ray_cast(c + Vector((x * W, -6 * W, z * W)), Vector((0, 1, 0)))[0]
        return h and h + Vector((0, -0.02 * W, 0))
    if forma:
        bm = bmesh.new()
        volta = [(x, z) for x, z in forma] + [(-x, z) for x, z in reversed(forma) if x > 1e-4]
        bm.faces.new([bm.verts.new((x, 0, z)) for x, z in volta])
        bm.normal_update()  # without its normal, a concave face is cut wrong: the V came out as a filled triangle
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=5, use_grid_fill=True)
        frente = lambda x, z: min((h.y for h in (em(x + dx, z + dz) for dx in (-0.05, 0, 0.05) for dz in (-0.05, 0, 0.05)) if h), default=c.y - W)
        for v in bm.verts:  # over the locks around it too, or their edges cut the shape
            v.co = Vector((c.x + v.co.x * W, frente(v.co.x, v.co.z), c.z + v.co.z * W))
        bm.normal_update()
        bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.y > 0])
        por('reflexo_forma', bm, 'reflexo')
    for t, traco in enumerate(tracos):
        bm, pares, n = bmesh.new(), [], 8
        for (x0, z0, l0), (x1, z1, l1) in zip(traco, traco[1:]):
            d = Vector((x1 - x0, z1 - z0)).normalized()
            for i in range(n + 1):
                k = i / n
                x, z, l = x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, (l0 + (l1 - l0) * k) / 2
                a, b = em(x - d.y * l, z + d.x * l), em(x + d.y * l, z - d.x * l)
                if a and b:
                    pares.append((bm.verts.new(a), bm.verts.new(b)))
        for (a, b), (e, f) in zip(pares, pares[1:]):
            if (a.co - e.co).length < 0.4 * W:
                face = bm.faces.new((a, b, f, e))
                face.normal_update()
                if face.normal.y > 0:
                    face.normal_flip()
        if bm.faces:
            por(f'reflexo{t}', bm, 'reflexo')


def barriga(co, ctx, por):
    """Skin inside the waist (`traje.barriga`): the cuts of a short torn shirt opened onto nothing."""
    eixo = ctx['osso']('spine_02')[0]
    z0 = ctx['barra_jaqueta']
    niveis, n = [z0 + d for d in (-0.075, -0.045, -0.015, 0.02, 0.055, 0.08) + ((0.11, 0.14) if ctx['traje'].get('rasgo', {}).get('sobe') else ())], 32
    bm, aneis, medidas = bmesh.new(), [], []
    for z in niveis:
        raios = []
        for i in range(n):
            h = co.ao_redor(z, 360 * i / n)
            raios.append((Vector((h[0].x, h[0].y - eixo.y))).length if h[0] is not None else None)
        certos = [r for r in raios if r]
        raios = [r or sum(certos) / len(certos) for r in raios] if certos else [0.07] * n
        medidas.append([min(raios[(i + k) % n] for k in (-1, 0, 1)) for i in range(n)])
    if ctx['traje'].get('rasgo', {}).get('sobe'):  # the raised hem flares: the skin keeps the narrowest measure
        medidas = [[min(m[i] for m in medidas) for i in range(n)]] * len(niveis)
    for z, raios in zip(niveis, medidas):
        aneis.append([bm.verts.new((math.sin(2 * math.pi * i / n) * r * 0.9, eixo.y - math.cos(2 * math.pi * i / n) * r * 0.9, z)) for i, r in enumerate(raios)])
    for a, b in zip(aneis, aneis[1:]):
        for i in range(n):
            f = bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            f.normal_update()
            m = f.calc_center_median()
            if f.normal.x * m.x + f.normal.y * (m.y - eixo.y) < 0:
                f.normal_flip()
    por('barriga', bm, 'pele', {'pelvis': 0.5, 'spine_01': 0.5})


def topete(c, W, secoes, por, seg=28, passos=22):
    """One swept mass of hair (`cabelo.topete`): sections [x, y, z, half width, half depth] in W from the forehead to the
    tip, joined by a smooth curve; a list of them makes overlapping steps. The section is a lens with sharp sides:
    a round one looked like a helmet."""
    if isinstance(secoes[0][0], list):
        for parte in secoes:
            topete(c, W, parte, por, seg, passos)
        return
    def em(t):
        i = min(len(secoes) - 2, int(t))
        k, p = t - i, [secoes[max(0, min(len(secoes) - 1, i + d))] for d in (-1, 0, 1, 2)]
        return [0.5 * (2 * b + (e - a) * k + (2 * a - 5 * b + 4 * e - f) * k * k + (3 * b - a - 3 * e + f) * k ** 3) for a, b, e, f in zip(*p)]
    fim = len(secoes) - 1
    amostras = [em(fim * i / passos) for i in range(passos + 1)]
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    aneis = []
    for i, (x, y, z, larg, fundo) in enumerate(amostras[:-1]):
        a, b = amostras[max(0, i - 1)], amostras[i + 1]
        tang = Vector((b[0] - a[0], b[1] - a[1], b[2] - a[2])).normalized()
        lado = Vector((tang.z, 0, -tang.x)).normalized()
        frente = lado.cross(tang).normalized()
        anel = []
        for k in range(seg):
            q = 2 * math.pi * k / seg
            sulco = 1 - 0.05 * (0.5 + 0.5 * math.cos(q * 7)) * min(1.0, i / passos * 3)  # shallow grooves: combed strands
            anel.append(bm.verts.new(c + (Vector((x, y, z)) + lado * math.cos(q) * max(0.02, larg) * sulco + frente * math.sin(q) * abs(math.sin(q)) ** 0.5 * max(0.02, fundo) * sulco) * W))
        aneis.append(anel)
    ponta = bm.verts.new(c + Vector(amostras[-1][:3]) * W)
    for i, (a, b) in enumerate(zip(aneis, aneis[1:])):
        for k in range(seg):
            f = bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
            for l, (u, v) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
                l[uv].uv = (u / seg * 1.6, v / passos)
    for k in range(seg):
        bm.faces.new((aneis[-1][k], aneis[-1][(k + 1) % seg], ponta))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    meio = Vector(amostras[passos // 3][:3]) * W + c
    f = min(bm.faces, key=lambda f: (f.calc_center_median() - meio).length)
    if f.normal.dot(f.calc_center_median() - meio) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    por('topete', bm, 'cabelo')


def vivo_da_abertura(bm, ordem, ctx, ab):
    """Colored border along both edges of an open jacket (`traje.abertura.vivo`, meters), cut in the cloth itself: a
    strip laid over the folds came out broken."""
    from figurino import cortar
    pano, cor = ordem.index('jaqueta'), ordem.index('faixa')
    cy = ctx['osso']('spine_03')[0].y
    z0, z1 = ctx['barra_jaqueta'] - ctx['queda'], ctx['gola']
    inclina = (ab['topo'] - ab['barra']) / (z1 - z0)
    meia = lambda z: ab['barra'] + ab['vivo'] + inclina * (z - z0)
    frente = lambda f: f.material_index == pano and (lambda m: m.y < cy - 0.01 and abs(m.x) < 0.17 and m.z < z1 + 0.02)(f.calc_center_median())
    for s in (1, -1):
        cortar(bm, lambda f: frente(f) and f.calc_center_median().x * s > 0, (s * meia(z0), 0, z0), Vector((1, 0, -s * inclina)).normalized())
    for f in bm.faces:
        if frente(f) and abs((m := f.calc_center_median()).x) < meia(m.z):
            f.material_index = cor
