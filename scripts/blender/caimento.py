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
FOLGA_BARRA = 0.011  # the hem of the shirt, away from the shorts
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


def sobre_o_corpo(bm, corpo, ordem, osso, saia=None):
    """The approved body is not changed by what is worn: a point of the cloth that ended inside it goes back over the
    skin (D-128). Narrow trousers and a tight waist used to thin the leg and the trunk.
    `saia`: height below which a long hem hangs on its own: pulled to the skin between the legs, it opened in a tear."""
    nu = BVHTree.FromPolygons(*corpo)
    folga = {'jaqueta': 0.004, 'calca': 0.004, 'manga': 0.004, 'painel': 0.004, 'camiseta': 0.002, 'contorno': 0.002}
    folga = {ordem.index(m): f for m, f in folga.items() if m in ordem}
    calca = ordem.index('calca')
    for v in bm.verts:
        if saia is not None and v.co.z < saia and all(x.material_index != calca for x in v.link_faces):
            continue
        f = [folga.get(x.material_index) for x in v.link_faces]
        if not f or None in f or (osso(v) or '').startswith(('hand_', 'foot_', 'ball_', 'neck_', 'head')):
            continue
        q, n, _, d = nu.find_nearest(v.co)
        if q is not None and d < 0.06 and (v.co - q).dot(n) < min(f):
            v.co = q + n * min(f)
    bm.normal_update()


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
    # Welding the pattern may leave a point in no triangle: nothing holds it, and it fell 3 m and failed the cloth.
    usados = {i for t in tris for i in t}
    pinos = [p if i in usados else 1.0 for i, p in enumerate(pinos)]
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
    # Straight from the top of the chest to the hem, all around. The fullest point is high, just below the shoulders:
    # following the widest cloth, the front came out over the liver and the back was a barrel.
    altura = lambda z: max(0, min(Z - 1, round((z - fim) / (topo - fim) * (Z - 1))))
    peito, alto = altura(ctx['osso']('upperarm_l')[0].z - 0.115), altura(ctx['osso']('upperarm_l')[0].z - 0.055)
    for i in range(A):
        cheio, barra = max(r[j][i] for j in range(peito, alto + 1)), r[0][i]
        for j in range(Z):
            r[j][i] = barra + (cheio - barra) * j / alto if j <= alto else min(r[j][i], cheio)
    for _ in range(3):
        r = [[(r[j][i - 1] + 2 * r[j][i] + r[j][(i + 1) % A]) / 4 for i in range(A)] for j in range(Z)]
        r = [[(r[max(0, j - 1)][i] + 2 * r[j][i] + r[min(Z - 1, j + 1)][i]) / 4 for i in range(A)] for j in range(Z)]
    suave = lambda x: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, x)))
    ombro = ctx['osso']('upperarm_l')[0]
    for v in vs:
        a, h = lugar(v.co)
        i, j, x, y = int(a) % A, int(h), a - int(a), h - int(h)
        alvo = (r[j][i] * (1 - x) + r[j][(i + 1) % A] * x) * (1 - y) + (r[j + 1][i] * (1 - x) + r[j + 1][(i + 1) % A] * x) * y
        d = Vector((v.co.x, v.co.y - cy, 0))
        # Fades out at the collar bones and next to the armhole, where the sleeve is sewn.
        k = suave((topo - v.co.z) / 0.06) * (1 - suave((abs(v.co.x) - ombro.x * 0.72) / (ombro.x * 0.25)) * suave((v.co.z - ombro.z + 0.14) / 0.05))
        k *= suave((v.co.z - fim) / 0.012 + 0.5)
        if d.length > 1e-5:
            d *= 1 + (max(alvo, d.length * 0.8) / d.length - 1) * k
            v.co.x, v.co.y = d.x, cy + d.y


def lateral_reta(faces, calca, osso, ctx, fim):
    """The side seam is one line from the armpit to the hem, closing a little. Left to the body, the side came out
    under the armpit, went in at the waist and only then fell straight. It hangs close to the hips: with the ease of
    the front and the back also at the sides, the trunk jutted out past the arms."""
    ombro = ctx['osso']('upperarm_l')[0]
    k = ombro.z / 1.215
    axila = ombro.z - 0.082 * k
    vs = [v for v in dict.fromkeys(v for f in faces for v in f.verts) if (osso(v) or '').startswith(('spine_', 'pelvis', 'thigh_', 'clavicle_')) and v.co.z < axila + 0.05 * k]
    Z = 24
    andar = lambda z: max(0.0, min(Z - 1.001, (z - fim) / (axila + 0.05 * k - fim) * (Z - 1)))
    largo = [0.0] * Z
    for v in vs:
        j = round(andar(v.co.z))
        largo[j] = max(largo[j], abs(v.co.x))
    for j in range(Z):
        largo[j] = largo[j] or largo[j - 1]
    quadril = max((abs(v.co.x) for f in calca for v in f.verts if fim - 0.02 < v.co.z < fim + 0.012), default=0)
    barra = max(largo[1:4])
    if quadril:
        # The shorts held the shirt out: they go in together, less and less down to the thigh.
        barra = min(barra, max(0.75 * ombro.x, 0.9 * quadril + 0.007 * k))
        aperta = min(1.0, (barra - 0.007 * k) / quadril)
        for v in dict.fromkeys(v for f in calca for v in f.verts):
            h = max(0.0, min(1.0, (v.co.z - fim + 0.15 * k) / (0.15 * k)))
            v.co.x *= 1 - (1 - aperta) * h * h * (3 - 2 * h)
            if v.co.z > fim - 0.004:  # out of sight, under the shirt: away from it
                v.co -= v.normal * 0.0035 * min(1.0, (v.co.z - fim + 0.004) / 0.012)
    for v in vs:
        h = andar(v.co.z)
        j, r = int(h), h - int(h)
        w = largo[j] * (1 - r) + largo[j + 1] * r
        alvo = barra * (1 + 0.06 * min(1.0, (v.co.z - fim) / (axila - fim)))
        f = max(0.0, min(1.0, (abs(v.co.x) / w - 0.35) / 0.5))
        f = f * f * (3 - 2 * f) * max(0.0, min(1.0, (axila + 0.045 * k - v.co.z) / (0.045 * k)))
        v.co.x *= 1 + (alvo / w - 1) * f


RECUO = 0.25  # share of the way back to the belly that the front of a shirt goes, from the chest to the hem


def peito_em_placa(faces, osso, ctx, fim):
    """The chest of a boy under a shirt is one wide plate hung from the collarbones: it comes forward right below
    them, goes down level to the lower edge of the pectoral and from there the cloth falls straight to the hem. With
    a single fullest point it read as a breast, wherever the point was."""
    ombro = ctx['osso']('upperarm_l')[0]
    k = ombro.z / 1.215
    vs = [v for v in dict.fromkeys(v for f in faces for v in f.verts) if v.normal.y < -0.05 and abs(v.co.x) < ombro.x * 1.02 and v.co.z < ombro.z + 0.06 * k and (osso(v) or '').startswith(('spine_', 'clavicle_', 'pelvis', 'thigh_'))]
    B = 14
    coluna = lambda v: min(B - 1.001, abs(v.co.x) / (ombro.x * 1.02) * (B - 1))

    def frente(z):
        """How far forward the cloth is at that height, across the chest."""
        m = [[] for _ in range(B)]
        for v in vs:
            if abs(v.co.z - z) < 0.012:
                m[round(coluna(v))].append(v.co.y)
        m = [min(x) if x else None for x in m]
        cheios = [i for i in range(B) if m[i] is not None]
        if not cheios:
            return None
        m = [m[i] if m[i] is not None else m[min(cheios, key=lambda q: abs(q - i))] for i in range(B)]
        for _ in range(2):
            m = [(m[max(0, i - 1)] + 2 * m[i] + m[min(B - 1, i + 1)]) / 4 for i in range(B)]
        return m
    cima, cheio, barra = frente(ombro.z + 0.045 * k), frente(ombro.z - 0.07 * k), frente(fim + 0.03)
    if not (cima and cheio and barra):
        return
    # Boxy seen from above: the front of the rib cage is level almost to the armpit.
    largura = lambda i: 1 - 0.5 * (1 - max(0.0, min(1.0, (i / (B - 1) - 0.72) / 0.2)))
    placa = [cheio[0] + 0.004 * k + (cheio[i] - cheio[0]) * largura(i) for i in range(B)]
    # The cloth hangs from the plate almost plumb. Going back to the belly, it left the chest 2 to 4 cm ahead of the
    # waist, and at three quarters that step read as a woman's breast on every character.
    cos, barra = barra, [y + RECUO * (b - y) if b > y else b for y, b in zip(placa, barra)]
    marcos = [(ombro.z + 0.045 * k, cima), (ombro.z + 0.005 * k, [y + 0.002 * k for y in placa]), (ombro.z - 0.03 * k, placa),
              (ombro.z - 0.1 * k, placa), (ombro.z - 0.15 * k, [y + (b - y) * 0.2 for y, b in zip(placa, barra)]), (fim + 0.12 * k, barra),
              (fim + 0.02, cos)]  # closes to the waistband little by little: in 3 cm it made a ledge over the belt

    def alvo(z, i):
        soma = 0
        for d in (-0.018, -0.009, 0, 0.009, 0.018):  # rounded between one stretch and the next
            q = max(marcos[-1][0], min(marcos[0][0], z + d * k))
            for (za, a), (zb, b) in zip(marcos, marcos[1:]):
                if q >= zb:
                    t = (q - zb) / (za - zb)
                    soma += b[i] + (a[i] - b[i]) * t
                    break
        return soma / 5
    for v in vs:
        x = coluna(v)
        i, r = int(x), x - int(x)
        y = alvo(v.co.z, i) * (1 - r) + alvo(v.co.z, i + 1) * r
        lado = max(0.0, min(1.0, (1 - abs(v.co.x) / (ombro.x * 1.02)) / 0.2))
        alto = max(0.0, min(1.0, (ombro.z + 0.045 * k - v.co.z) / (0.02 * k))) * max(0.0, min(1.0, (v.co.z - fim - 0.015) / 0.03))
        v.co.y += (y - v.co.y) * lado * lado * (3 - 2 * lado) * alto * min(1.0, -v.normal.y / 0.45)


def cava_lisa(bm, faces, osso, ctx, corpo):
    """Evens the cloth along the armhole, where the trunk and the sleeve were shaped apart: a crumple there takes the
    shade of the bake and shows as a stain. Then nothing stays closer to the skin than the cloth is thick."""
    ombro = ctx['osso']('upperarm_l')[0]
    k = ombro.z / 1.215
    pele = BVHTree.FromPolygons(*corpo)
    todos = list(dict.fromkeys(v for f in faces for v in f.verts))
    perto = [v for v in todos if not v.is_boundary and 0.55 < abs(v.co.x) / ombro.x < 1.12 and -0.085 * k < v.co.z - ombro.z < 0.04 * k]
    for _ in range(6):
        bmesh.ops.smooth_vert(bm, verts=perto, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for v in perto:
        q, normal, _, _ = pele.find_nearest(v.co)
        if q is not None:
            falta = 0.005 - (v.co - q).dot(normal)
            if 0 < falta < 0.02:
                v.co += normal * falta


def manga_reta(faces, osso, ctx, corpo, manga):
    """A short sleeve is a straight tube sewn to the armhole: it leaves the tip of the shoulder and falls in a line
    to its hem. Grown out of the arm it swelled over the deltoid like a balloon."""
    pele = BVHTree.FromPolygons(*corpo)
    A, T = 24, 16
    for lado in 'lr':
        (a, b), (c, d) = ctx['osso'](f'upperarm_{lado}'), ctx['osso'](f'lowerarm_{lado}')
        eixo, comp = (b - a).normalized(), (b - a).length
        fim, ini = 1 + manga * (d - c).length / comp, 0.12
        u = eixo.orthogonal().normalized()
        w = eixo.cross(u)
        vs, ponta = [], []
        for v in dict.fromkeys(v for f in faces for v in f.verts if osso(v) == f'upperarm_{lado}'):
            r = v.co - a
            t = r.dot(eixo) / comp
            r -= eixo * r.dot(eixo)
            if t > ini and r.length > 1e-4:
                vs.append((v, t, r))
            elif t > -0.12 and r.length > 1e-4 and r.x * (1 if lado == 'l' else -1) > 0.3 * r.length:
                ponta.append((v, r))
        lugar = lambda t, r: (math.atan2(r.dot(w), r.dot(u)) / (2 * math.pi) % 1.0 * A, max(0.0, min(T - 1.001, (t - ini) / (fim - ini) * (T - 1))))
        grade = [[[] for _ in range(A)] for _ in range(T)]
        for _, t, r in vs:
            x, y = lugar(t, r)
            grade[round(y)][round(x) % A].append(r.length)

        def anel(js):
            """Mean radius around the arm at some heights, closed over the gaps and evened."""
            m = [[x for j in js for x in grade[j][i]] for i in range(A)]
            m = [sum(x) / len(x) if x else None for x in m]
            cheios = [i for i in range(A) if m[i]]
            if not cheios:
                return None
            m = [m[i] or m[min(cheios, key=lambda q: min((q - i) % A, (i - q) % A))] for i in range(A)]
            for _ in range(3):
                m = [(m[i - 1] + 2 * m[i] + m[(i + 1) % A]) / 4 for i in range(A)]
            return m
        cima = anel(range(0, 3))
        if not cima:
            continue
        # One width from the shoulder to the hem: the widest the arm gets inside of it, plus the ease. Following the
        # arm, the sleeve went in right above the hem, as if tied.
        def braco(i):
            r = u * math.cos(2 * math.pi * i / A) + w * math.sin(2 * math.pi * i / A)
            bate = [pele.ray_cast(a + eixo * (comp * (0.36 + (fim - 0.36) * n / 6)), r, 0.075) for n in range(7)]
            return max((h[3] for h in bate if h[0] is not None), default=0.045)
        tubo = [braco(i) for i in range(A)]
        meio = sorted(tubo)[A // 2]
        tubo = [min(x, meio * 1.15) + 0.013 for x in tubo]  # toward the chest the ray leaves through the trunk
        for _ in range(3):
            tubo = [(tubo[i - 1] + 2 * tubo[i] + tubo[(i + 1) % A]) / 4 for i in range(A)]
        for v, r in ponta:  # wider than the sleeve, the shoulder left a dent where the two met
            x, _ = lugar(ini, r)
            i, k = int(x) % A, x - int(x)
            cabe = (tubo[i] * (1 - k) + tubo[(i + 1) % A] * k) * 1.1
            if r.length > cabe:
                v.co += r.normalized() * (cabe - r.length)
        for v, t, r in vs:
            x, y = lugar(t, r)
            i, k = int(x) % A, x - int(x)
            y /= T - 1
            no = lambda m: m[i] * (1 - k) + m[(i + 1) % A] * k
            q = max(0.0, min(1.0, y / 0.5))
            q = q * q * (3 - 2 * q)
            alvo = min(no(cima), no(tubo) * 1.03) * (1 - q) + no(tubo) * q
            p = a + eixo * (t * comp) + r.normalized() * alvo
            q, normal, _, _ = pele.find_nearest(p)
            falta = 0.005 - (p - q).dot(normal)
            if falta > 0:
                alvo += falta
            forca = min(1.0, (t - ini) / 0.08)
            v.co += r.normalized() * (alvo - r.length) * (forca if alvo > r.length else 1.0)


def ombro_macio(bm, faces, ctx):
    """The cap of the sleeve goes over the shoulder in one curve: evened where the trunk and the sleeve were shaped
    apart, or a corner is left on the seam."""
    k = ctx['osso']('upperarm_l')[0].z / 1.215
    for lado in 'lr':
        a, b = ctx['osso'](f'upperarm_{lado}')
        s = 1 if lado == 'l' else -1
        for raio, vezes in ((0.095, 6), (0.075, 8)):
            perto = [v for v in dict.fromkeys(v for f in faces for v in f.verts) if (v.co - a).length < raio * k and (v.co.x - a.x) * s > -0.045 * k and v.co.z > a.z - 0.05 * k]
            for _ in range(vezes):
                bmesh.ops.smooth_vert(bm, verts=perto, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)


def borda_da_regata(faces, osso, ctx, corpo):
    """The armhole of a sleeveless shirt is one clean curve: the cut follows the grid of the body, in steps."""
    pele = BVHTree.FromPolygons(*corpo)
    dentro = set(faces)
    a = ctx['osso']('upperarm_l')[0]
    k = a.z / 1.215
    viz = {}
    for f in faces:
        for e in f.edges:
            if all(x in dentro for x in e.link_faces) and not e.is_boundary:
                continue
            u, w = e.verts
            if all(abs(abs(v.co.x) - a.x) < 0.075 * k and abs(v.co.z - a.z) < 0.14 * k for v in (u, w)):
                viz.setdefault(u, []).append(w)
                viz.setdefault(w, []).append(u)
    for _ in range(30):
        novo = {v: v.co * 0.5 + (n[0].co + n[1].co) * 0.25 for v, n in viz.items() if len(n) == 2}
        for v, co in novo.items():
            v.co = co
    for v in viz:
        q, normal, _, _ = pele.find_nearest(v.co)
        if q is not None and (v.co - q).dot(normal) < 0.003:
            v.co = q + normal * 0.003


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
        for f in camisa:
            f.normal_update()
        bm.normal_update()
        # The simulation leaves a crumple where the cloth rested on the waistband.
        baixo = [v for v in dict.fromkeys(v for f in camisa for v in f.verts) if not v.is_boundary and fim + 0.014 < v.co.z < fim + 0.1]
        for _ in range(8):
            bmesh.ops.smooth_vert(bm, verts=baixo, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        lateral_reta(camisa, pecas(bm, regiao, {'calca'}), osso, ctx, fim)
    peito_em_placa(camisa, osso, ctx, fim)  # also before the opening of a jacket is cut: it swelled over the chest
    if -0.85 < ctx['manga'] < 0:
        manga_reta(camisa, osso, ctx, corpo, ctx['manga'])
        ombro_macio(bm, camisa, ctx)
    if ctx['manga'] <= -0.85:
        borda_da_regata(camisa, osso, ctx, corpo)
    if not ctx['traje'].get('abertura'):
        cava_lisa(bm, camisa, osso, ctx, corpo)
    # The shorts never show above the hem: what stays under the shirt only costs triangles.
    bmesh.ops.delete(bm, geom=[f for f in pecas(bm, regiao, {'calca'}) if min(v.co.z for v in f.verts) > max(fim, ctx['barra_jaqueta'] - 0.09) + 0.02], context='FACES')
    for o in (pele, por_baixo, forro):
        bpy.data.objects.remove(o)
    bpy.context.scene.frame_set(0)
    bm.normal_update()
