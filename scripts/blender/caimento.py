"""Drape of the clothes by cloth simulation (D-073): the body holds the cloth up, gravity pulls it
down and the stiffness of the fabric decides the size of the folds."""
import math

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

QUADROS = 70
MALHA = 0.012
FORRO = 0.009
FOLGA_BARRA = 0.006  # the hem of the shirt, away from the shorts
RAIO = 0.013  # reach of each point of the pattern on the garment
# Knitted shirt: soft, bends in small folds. Twill shorts: heavier and stiffer, few and wide folds.
TECIDOS = {
    'camisa': {'massa': 0.12, 'tensao': 30, 'compressao': 12, 'cisalha': 8, 'dobra': 2.5, 'sobra': 0.006},
    'bermuda': {'massa': 0.2, 'tensao': 45, 'compressao': 25, 'cisalha': 20, 'dobra': 6, 'sobra': 0.004},
}


def _objeto(nome, verts, faces):
    me = bpy.data.meshes.new(nome)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _colisor(nome, verts, faces, atrito=12):
    ob = _objeto(nome, verts, faces)
    ob.modifiers.new('colisao', 'COLLISION')
    ob.collision.thickness_outer = 0.002
    ob.collision.thickness_inner = 0.02
    ob.collision.cloth_friction = atrito
    ob.collision.use_culling = True
    ob.collision.use_normal = True  # a point that got through comes back out
    return ob


def copia(bm):
    """The bare body, before anything is loosened: what holds the clothes."""
    bm.verts.index_update()
    return [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]


def para_fora(bm, faces):
    """Normals out. Blender guesses the side of an open surface, and a shirt has four openings."""
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    lado = 0.0
    for f in faces:
        m = f.calc_center_median()
        lado += f.calc_area() * (f.normal.x * math.copysign(1.0, m.x) * min(1.0, abs(m.x) / 0.05))
    if lado < 0:
        bmesh.ops.reverse_faces(bm, faces=faces)


def pecas(bm, regiao, principais):
    """Faces of a garment: its own materials and the drawn lines joined to them."""
    aceita = {*principais, 'contorno'}
    pilha = [f for f in bm.faces if regiao(f) in principais]
    vistas = set(pilha)
    while pilha:
        for e in pilha.pop().edges:
            for f in e.link_faces:
                if f not in vistas and regiao(f) in aceita:
                    vistas.add(f)
                    pilha.append(f)
    return vistas


def _molde(faces, preso):
    """The pattern: the garment with points every MALHA meters. The thin drawn lines and the double
    hem collapse into one layer; on them the cloth crumpled like paper."""
    vs = list(dict.fromkeys(v for f in faces for v in f.verts))
    ix = {v: i for i, v in enumerate(vs)}
    m = bmesh.new()
    pino = m.verts.layers.float.new('preso')
    for v in vs:
        m.verts.new(v.co)[pino] = preso(v, faces)
    m.verts.ensure_lookup_table()
    feitas = set()
    for f in faces:  # two layers on the same points count once
        chave = frozenset(f.verts)
        if chave not in feitas:
            feitas.add(chave)
            m.faces.new([m.verts[ix[v]] for v in f.verts])
    bmesh.ops.remove_doubles(m, verts=m.verts, dist=MALHA)
    bmesh.ops.dissolve_degenerate(m, edges=m.edges, dist=1e-4)
    bmesh.ops.triangulate(m, faces=m.faces)
    bmesh.ops.beautify_fill(m, faces=m.faces, edges=[e for e in m.edges if len(e.link_faces) == 2])
    para_fora(m, list(m.faces))
    m.verts.index_update()
    saida = ([v.co.copy() for v in m.verts], list({frozenset(v.index for v in f.verts): [v.index for v in f.verts] for f in m.faces}.values()), [v[pino] for v in m.verts])
    m.free()
    return vs, saida


def _alisar(pontos, tris, vezes, livre):
    viz = [set() for _ in pontos]
    for t in tris:
        for i in t:
            viz[i].update(j for j in t if j != i)
    for _ in range(vezes):
        pontos = [p.lerp(sum((pontos[j] for j in viz[i]), Vector()) / len(viz[i]), 0.5) if viz[i] and livre[i] else p for i, p in enumerate(pontos)]
    return pontos


def _simular(nome, faces, preso, colisores, corte=None):
    # It starts dressed: outside of everything below, or a hem ends up tucked in the shorts.
    baixo = [BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in colisores if o.name != 'forro']
    for v in dict.fromkeys(v for f in faces for v in f.verts):
        if preso(v, faces) < 1:
            for arvore in baixo:
                ponto, normal, _, dist = arvore.find_nearest(v.co)
                if ponto is not None and dist < 0.04 and (v.co - ponto).dot(normal) < 0.007:
                    v.co = v.co + normal * (0.007 - (v.co - ponto).dot(normal))
    vs, (pontos, tris, pinos) = _molde(faces, preso)
    ob = _objeto(nome, pontos, tris)
    grupo = ob.vertex_groups.new(name='preso')
    for i, p in enumerate(pinos):
        if p > 0:
            grupo.add([i], p, 'REPLACE')
    t = {**TECIDOS[nome], **(corte or {})}  # the sheet may ask for lighter cloth or a larger cut
    m = ob.modifiers.new('tecido', 'CLOTH')
    s, c = m.settings, m.collision_settings
    s.quality = 20
    s.mass, s.air_damping = t['massa'], 2
    s.tension_stiffness = t['tensao']
    s.compression_stiffness, s.shear_stiffness = t['compressao'], t['cisalha']
    s.bending_stiffness, s.bending_damping = t['dobra'], 0.5
    s.shrink_min = -t['sobra']  # cloth cut a little larger than the shape it starts from
    s.vertex_group_mass = 'preso'
    s.pin_stiffness = 1
    c.collision_quality, c.distance_min = 8, 0.003
    c.use_self_collision, c.self_distance_min = True, 0.003
    m.point_cache.frame_start, m.point_cache.frame_end = 1, QUADROS
    for q in range(1, QUADROS + 1):
        bpy.context.scene.frame_set(q)
    dep = bpy.context.evaluated_depsgraph_get()
    fim = [v.co.copy() for v in ob.evaluated_get(dep).data.vertices]
    if not all(math.isfinite(x) for co in fim for x in co) or max((a - b).length for a, b in zip(fim, pontos)) > 0.2:
        raise RuntimeError(f'the cloth of {nome} blew up')
    borda = {}
    for t in tris:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            borda[frozenset((a, b))] = borda.get(frozenset((a, b)), 0) + 1
    solta = {i for e, n in borda.items() if n == 1 for i in e}
    fim = _alisar(fim, tris, 9 if nome == 'camisa' else 4, [p == 0 and i not in solta for i, p in enumerate(pinos)])  # soft folds
    # Each point of the garment moves like the pattern around it. By position and not by edge, so
    # points that share a place never come apart in a slit.
    arvore = KDTree(len(pontos))
    for i, co in enumerate(pontos):
        arvore.insert(co, i)
    arvore.balance()

    def media(co, valores):
        soma, peso = Vector(), 1e-9
        for _, i, dist in arvore.find_range(co, 3 * RAIO):
            w = math.exp(-((dist / RAIO) ** 2))
            soma += valores[i] * w
            peso += w
        return soma / peso
    move = [b - a for a, b in zip(pontos, fim)]
    solto = [1 - preso(v, faces) for v in vs]
    destino = [v.co + media(v.co, move) * min(1.0, k * 4) for v, k in zip(vs, solto)]
    # Never under the skin: how much each point has to come out, spread to the ones around it.
    peles = [BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in colisores if o.name != 'forro']
    dentro = 0
    for _ in range(3):
        sai = KDTree(len(vs))
        falta = []
        for v, co, k in zip(vs, destino, solto):
            pior = Vector()
            for pele in peles:
                ponto, normal, _, dist = pele.find_nearest(co)
                if ponto is not None and k > 0 and dist < 0.03:
                    falta_ = 0.004 - (co - ponto).dot(normal)
                    if falta_ > pior.length:
                        pior = normal * falta_
            if pior.length > 0:
                sai.insert(co, len(falta))
                falta.append(pior)
        sai.balance()
        dentro += len(falta)
        if not falta:
            break
        for n, (co, k) in enumerate(zip(destino, solto)):
            perto = [(falta[i], math.exp(-((d / 0.012) ** 2))) for _, i, d in sai.find_range(co, 0.03)]
            if perto and k > 0:
                maior = max(perto, key=lambda x: x[0].length * x[1])
                destino[n] = co + maior[0] * maior[1]
    for v, co in zip(vs, destino):
        v.co = co
    print(f'CAIMENTO {nome}: molde de {len(pontos)} pontos para {len(vs)}, {dentro} empurrados para fora da pele, moveu {sum(m.length for m in move) / len(move) * 1000:.1f} mm em media')
    bpy.data.objects.remove(ob)


def _apertar_cos(faces, corpo, topo):
    """The waistband holds the shorts by gripping the waist; loose, it poked through the shirt."""
    pele = BVHTree.FromPolygons(*corpo)
    for v in dict.fromkeys(v for f in faces for v in f.verts):
        k = max(0.0, min(1.0, (v.co.z - topo + 0.075) / 0.045))
        if k > 0:
            ponto, normal, _, _ = pele.find_nearest(v.co)
            k = k * k * (3 - 2 * k)
            v.co = v.co.lerp(ponto + normal * 0.003, k)


def _justar_barra(faces, colisores, fim, topo):
    """The hem of the shirt follows the hips: at each angle and height the cloth stops FOLGA_BARRA
    away from what is below, fully at the hem and fading out by `topo`."""
    vs = dict.fromkeys(v for f in faces for v in f.verts if v.co.z < topo)
    cy = sum(v.co.y for v in vs) / len(vs)
    arvores = [BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in colisores]
    A, Z = 72, 14
    altura = lambda j: fim + (topo - fim) * j / (Z - 1)

    def raio(i, j):
        d = Vector((math.cos(2 * math.pi * i / A), math.sin(2 * math.pi * i / A), 0))
        bate = [a.ray_cast(Vector((0, cy, altura(j))) + d * 0.22, -d, 0.2) for a in arvores]
        return max([0.22 - x[3] for x in bate if x[0] is not None], default=0.0)
    r = [[raio(i, j) for j in range(Z)] for i in range(A)]
    # Cloth spans the hollows: the widest of the neighbors, then an even curve.
    r = [[max(r[(i + k) % A][j] for k in range(-2, 3)) for j in range(Z)] for i in range(A)]
    for _ in range(4):
        r = [[(r[i - 1][j] + 2 * r[i][j] + r[(i + 1) % A][j]) / 4 for j in range(Z)] for i in range(A)]
    for v in vs:
        d = Vector((v.co.x, v.co.y - cy, 0))
        a, h = (math.atan2(d.y, d.x) / (2 * math.pi) % 1.0) * A, max(0.0, min(Z - 1.001, (v.co.z - fim) / (topo - fim) * (Z - 1)))
        i, j = int(a) % A, int(h)
        x, y = a - int(a), h - j
        alvo = (r[i][j] * (1 - x) + r[(i + 1) % A][j] * x) * (1 - y) + (r[i][j + 1] * (1 - x) + r[(i + 1) % A][j + 1] * x) * y + FOLGA_BARRA
        k = max(0.0, min(1.0, (topo - v.co.z) / (topo - fim) * 1.6))
        k = k * k * (3 - 2 * k)
        d *= 1 + (alvo / d.length - 1) * k
        v.co.x, v.co.y = d.x, cy + d.y


def corte(faces, osso, ctx, fim):
    """The cut of the garment. A shirt is sewn from flat panels with almost straight side seams: it rests on the
    shoulders, the chest and the shoulder blades and falls in a straight line to the hem. Grown out of the skin,
    it drew each breast and went in at the waist. Seen from above every height is one convex round; seen from the
    side no height goes in behind the line from the chest to the hem."""
    vs = [v for v in dict.fromkeys(v for f in faces for v in f.verts) if (osso(v) or '').startswith(('spine_', 'pelvis', 'thigh_', 'clavicle_'))]
    topo = ctx['osso']('upperarm_l')[0].z - 0.02
    vs = [v for v in vs if v.co.z < topo]
    if not vs:
        return
    cy = (min(v.co.y for v in vs) + max(v.co.y for v in vs)) / 2
    A, Z = 48, 26
    lugar = lambda co: (math.atan2(co.y - cy, co.x) / (2 * math.pi) % 1.0 * A, max(0.0, min(Z - 1.001, (co.z - fim) / (topo - fim) * (Z - 1))))
    r = [[0.0] * A for _ in range(Z)]
    for v in vs:
        a, h = lugar(v.co)
        for j in (int(h), int(h) + 1):
            for i in (int(a) % A, (int(a) + 1) % A):
                r[j][i] = max(r[j][i], math.hypot(v.co.x, v.co.y - cy))
    for j in range(Z):  # the armhole has no cloth of the trunk: the round goes on from its neighbours
        cheios = [i for i in range(A) if r[j][i] > 0]
        for i in range(A):
            if r[j][i] == 0 and cheios:
                r[j][i] = r[j][min(cheios, key=lambda c: min((c - i) % A, (i - c) % A))]
    for j in range(Z):
        p = [(x * math.cos(2 * math.pi * i / A), x * math.sin(2 * math.pi * i / A)) for i, x in enumerate(r[j])]
        for i in range(A):  # support line of the round in each direction, back to a radius
            c, s_ = math.cos(2 * math.pi * i / A), math.sin(2 * math.pi * i / A)
            melhor = r[j][i]
            for u in range(1, 9):
                (x0, y0), (x1, y1) = p[(i - u) % A], p[(i + u) % A]
                n0, n1 = c * y0 - s_ * x0, c * y1 - s_ * x1  # to each side of the direction
                if abs(n1 - n0) > 1e-6:
                    t = n0 / (n0 - n1)
                    melhor = max(melhor, (x0 + (x1 - x0) * t) * c + (y0 + (y1 - y0) * t) * s_)
            r[j][i] = melhor
    for i in range(A):
        col = [r[j][i] for j in range(Z)]
        for j in range(Z):
            r[j][i] = max([col[j]] + [col[a] + (col[b] - col[a]) * (j - a) / (b - a) for a in range(j) for b in range(j + 1, Z)])
    for _ in range(3):
        r = [[(r[j][i - 1] + 2 * r[j][i] + r[j][(i + 1) % A]) / 4 for i in range(A)] for j in range(Z)]
        r = [[(r[max(0, j - 1)][i] + 2 * r[j][i] + r[min(Z - 1, j + 1)][i]) / 4 for i in range(A)] for j in range(Z)]
    suave = lambda x: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, x)))
    ombro = ctx['osso']('upperarm_l')[0]
    for v in vs:
        a, h = lugar(v.co)
        i, j, x, y = int(a) % A, int(h), a - int(a), h - int(h)
        alvo = (r[j][i] * (1 - x) + r[j][(i + 1) % A] * x) * (1 - y) + (r[j + 1][i] * (1 - x) + r[j + 1][(i + 1) % A] * x) * y
        # A few millimeters in at the sides of the waist, as the side seam is cut.
        alvo -= 0.007 * abs(v.co.x) / max(1e-5, math.hypot(v.co.x, v.co.y - cy)) * math.exp(-(((v.co.z - fim) / (topo - fim) - 0.36) / 0.2) ** 2)
        d = Vector((v.co.x, v.co.y - cy, 0))
        # Fades out at the collar bones and next to the armhole, where the sleeve is sewn.
        k = suave((topo - v.co.z) / 0.06) * (1 - suave((abs(v.co.x) - ombro.x * 0.72) / (ombro.x * 0.25)) * suave((v.co.z - ombro.z + 0.14) / 0.05))
        k *= suave((v.co.z - fim) / 0.012 + 0.5)
        if d.length > 1e-5:
            d *= 1 + (max(alvo, d.length * 0.975) / d.length - 1) * k
            v.co.x, v.co.y = d.x, cy + d.y


def vestir_com_fisica(bm, corpo, regiao, ctx, osso):
    """Shorts first, over the body; then the shirt, over the body and the shorts."""
    fora = lambda v, faces: any(f not in faces for f in v.link_faces)
    pele = _colisor('pele_colisor', *corpo)
    calca = pecas(bm, regiao, {'calca'})
    topo, base = (k(v.co.z for f in calca for v in f.verts) for k in (max, min))
    # A hem is cloth folded twice: stiffer than the rest, it keeps its round.
    dobrada = lambda v, z, k: k * max(0.0, min(1.0, (z - v.co.z) / 0.02))
    _apertar_cos(calca, corpo, topo)
    _simular('bermuda', calca, lambda v, fs: 1.0 if fora(v, fs) or v.co.z > topo - 0.035 else dobrada(v, base + 0.045, 0.6), [pele], ctx['tecido'].get('calca'))
    vs = list(dict.fromkeys(v for f in calca for v in f.verts))
    ix = {v: i for i, v in enumerate(vs)}
    por_baixo = _colisor('bermuda_colisor', [v.co.copy() for v in vs], [[ix[v] for v in f.verts] for f in calca])
    camisa = pecas(bm, regiao, {'jaqueta', 'painel'})
    gola = ctx['gola']
    # A smooth layer right under the shirt: the cloth goes over the chest from one side to the other
    # instead of sinking between the muscles.
    _, (pontos, tris, _) = _molde(camisa, lambda v, fs: 0.0)
    camada = bmesh.new()
    vs = [camada.verts.new(p) for p in pontos]
    for t in tris:
        if min(pontos[i].z for i in t) > ctx['barra_jaqueta'] + 0.1:  # the waist and the hem hang free
            camada.faces.new([vs[i] for i in t])
    bmesh.ops.smooth_vert(camada, verts=[v for v in camada.verts if not v.is_boundary], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    camada.normal_update()
    camada.verts.index_update()
    forro = _colisor('forro', [v.co - v.normal * FORRO for v in vs], [[v.index for v in f.verts] for f in camada.faces], atrito=5)
    camada.free()
    _simular('camisa', camisa, lambda v, fs: 1.0 if fora(v, fs) or v.co.z > gola - 0.03 else dobrada(v, ctx['barra_jaqueta'] + 0.01, 0.85), [pele, por_baixo, forro], ctx['tecido'].get('jaqueta'))
    fim = min(v.co.z for f in camisa for v in f.verts)
    _justar_barra(camisa, [pele, por_baixo], fim, ctx['barra_jaqueta'] + 0.06)
    if not ctx['traje'].get('abertura'):  # an open jacket hangs from the shoulders only
        corte(camisa, osso, ctx, fim)
    # The shorts never show above the hem: what stays under the shirt only costs triangles.
    bmesh.ops.delete(bm, geom=[f for f in pecas(bm, regiao, {'calca'}) if min(v.co.z for v in f.verts) > max(fim, ctx['barra_jaqueta'] - 0.09) + 0.03], context='FACES')
    for o in (pele, por_baixo, forro):
        bpy.data.objects.remove(o)
    bpy.context.scene.frame_set(0)
    bm.normal_update()
