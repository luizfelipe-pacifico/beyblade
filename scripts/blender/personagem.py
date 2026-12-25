# Generates a 3D character from scripts/blender/personagens-3d.json (D-059).
# Runs inside Blender (headless), with the MPFB extension installed (D-057):
#   blender -b --python scripts/blender/personagem.py -- --slug tyson-granger \
#       --saida assets/3d/personagens/tyson-granger/tyson-granger.glb [--preview out.png]
# The body comes from MPFB with the game engine rig; clothes are regions of the
# same mesh (painted by the dominant bone and pushed outward), so nothing hides
# under the clothes and nothing clips through; hair, cap and eyes are low poly
# parts skinned to the head bone and joined into the same mesh.
import bpy
import bmesh
import importlib
import json
import math
import os
import sys
from mathutils import Matrix, Quaternion, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
# Whole character, before the optimizer (budget in docs/ART.md).
ALVO_TRIANGULOS_CORPO = 9000
FPS = 30


def argumentos():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    saida = {'preview': None}
    for i in range(0, len(args) - 1, 2):
        saida[args[i].lstrip('-')] = args[i + 1]
    if 'slug' not in saida or 'saida' not in saida:
        raise SystemExit('uso: -- --slug <slug> --saida <arquivo.glb> [--preview <png>]')
    return saida


def cor(hexa):
    h = hexa.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    # glTF base color is linear; the JSON keeps the sRGB hex of the 2D art.
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


def material(nome, hexa, rugosidade=0.75):
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = cor(hexa)
    bsdf.inputs['Roughness'].default_value = rugosidade
    mat.diffuse_color = cor(hexa)  # workbench preview
    return mat


def centro_do_grupo(obj, nome):
    g = obj.vertex_groups.get(nome)
    if g is None:
        return None
    pts = [obj.matrix_world @ v.co for v in obj.data.vertices if any(e.group == g.index and e.weight > 0.5 for e in v.groups)]
    if not pts:
        return None
    return sum(pts, Vector()) / len(pts)


def criar_corpo(macro):
    svc = importlib.import_module('bl_ext.blender_org.mpfb.services')
    corpo = svc.HumanService.create_human(macro_detail_dict=macro, feet_on_ground=True, scale=0.1)
    rig = svc.HumanService.add_builtin_rig(corpo, 'game_engine')
    return corpo, rig


def limpar_corpo(corpo):
    bpy.context.view_layer.objects.active = corpo
    corpo.select_set(True)
    if corpo.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    olhos = {lado: centro_do_grupo(corpo, f'joint-{lado}-eye') for lado in ('l', 'r')}
    # Helpers (clothes fitting, joint cubes, MakeHuman eyes and teeth) are masked in MPFB; drop them.
    tirar = {g.index for g in corpo.vertex_groups if g.name in ('HelperGeometry', 'JointCubes')}
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    deform = bm.verts.layers.deform.active
    lixo = [v for v in bm.verts if any(i in tirar and w > 0 for i, w in v[deform].items())]
    bmesh.ops.delete(bm, geom=lixo, context='VERTS')
    bm.to_mesh(corpo.data)
    bm.free()
    for m in list(corpo.modifiers):
        if m.type == 'MASK':
            corpo.modifiers.remove(m)
    # Only bone groups matter from now on (MPFB also has scalp, lips, ears, joints...).
    ossos = {b.name for b in corpo.find_armature().data.bones}
    for g in list(corpo.vertex_groups):
        if g.name not in ossos:
            corpo.vertex_groups.remove(g)
    tris = sum(len(p.vertices) - 2 for p in corpo.data.polygons)
    dec = corpo.modifiers.new('reduzir', 'DECIMATE')
    dec.ratio = min(1.0, ALVO_TRIANGULOS_CORPO / tris)
    bpy.ops.object.modifier_move_to_index(modifier=dec.name, index=0)
    bpy.ops.object.modifier_apply(modifier=dec.name)
    return olhos


def estilizar(corpo, rig, cfg, olhos):
    """Anime proportions on top of the MPFB body (D-059 v2, checked against the G-Rev art):
    each bone is scaled in pose, the mesh takes that shape and the pose becomes the rest.
    Then the whole character is scaled to the target height, in meters, feet on the ground."""
    e = cfg['estilo']
    ossos = rig.data.bones
    for b in ossos:
        b.inherit_scale = 'NONE'  # each bone scales only itself; children just follow its tail
    pb = rig.pose.bones
    centro_cabeca = rig.matrix_world @ ossos['head'].head_local
    pb['head'].scale = (e['cabeca'],) * 3
    for lado in 'lr':
        pb[f'thigh_{lado}'].scale = (e['perna_espessura'], e['perna'], e['perna_espessura'])
        pb[f'calf_{lado}'].scale = (e['perna_espessura'], e['perna'], e['perna_espessura'])
        pb[f'clavicle_{lado}'].scale = (1, e['ombro'], 1)  # narrow shoulders
        for n in ('upperarm', 'lowerarm'):
            pb[f'{n}_{lado}'].scale = (e['braco_espessura'], 1, e['braco_espessura'])
        pb[f'foot_{lado}'].scale = (e['pe'],) * 3
        pb[f'ball_{lado}'].scale = (e['pe'],) * 3
        pb[f'hand_{lado}'].scale = (e['mao'],) * 3
    pb['pelvis'].scale = (e['quadril'], 1, e['quadril'])
    for n in ('spine_01', 'spine_02', 'spine_03'):
        pb[n].scale = (e['tronco_largura'], 1, e['tronco_largura'])
    bpy.context.view_layer.update()
    # The eyeballs are only weighted to the head: they move like it.
    olhos = {k: centro_cabeca + (v - centro_cabeca) * e['cabeca'] for k, v in olhos.items() if v is not None}
    selecionar(corpo)
    mod = next(m for m in corpo.modifiers if m.type == 'ARMATURE')
    bpy.ops.object.modifier_apply(modifier=mod.name)
    selecionar(rig)
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.select_all(action='SELECT')
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in ossos:
        b.inherit_scale = 'FULL'
    mod = corpo.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig
    # Height and ground. MPFB builds in decimeters with the objects at scale 0.1; the game works
    # in meters (the outline thickness and the 3D battle later), so the scale goes into the data.
    zs = [(corpo.matrix_world @ v.co).z for v in corpo.data.vertices]
    k = cfg['altura'] / (max(zs) - min(zs))
    antes = rig.matrix_world.copy()
    rig.scale = rig.scale * k
    bpy.context.view_layer.update()
    chao = min((corpo.matrix_world @ v.co).z for v in corpo.data.vertices)
    rig.location.z -= chao
    bpy.context.view_layer.update()
    mover = rig.matrix_world @ antes.inverted()
    olhos = {kk: mover @ v for kk, v in olhos.items()}
    bpy.ops.object.select_all(action='DESELECT')
    for o in (corpo, rig):
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    print(f'ALTURA {max((corpo.matrix_world @ v.co).z for v in corpo.data.vertices):.3f}')
    return olhos


def selecionar(obj):
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def osso_dominante(corpo):
    nomes = {g.index: g.name for g in corpo.vertex_groups}
    dom = []
    for v in corpo.data.vertices:
        melhor = max(v.groups, key=lambda e: e.weight, default=None)
        dom.append(nomes.get(melhor.group) if melhor else None)
    return dom


TRONCO = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r')
DEDOS = ('index_', 'middle_', 'pinky_', 'ring_', 'thumb_')


def contexto_roupa(rig, cfg):
    def osso(n):
        b = rig.data.bones[n]
        return rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local
    return {
        'osso': osso,
        # Short jacket (above the waist) over a loose T-shirt that shows down to the hips.
        'barra_jaqueta': osso('spine_02')[0].z + 0.01,
        'barra_camiseta': osso('spine_01')[0].z - 0.06,
        'meia': cfg['roupa']['aberta'] / 2,
        'punho': cfg['roupa']['punho'],
        'gola': osso('neck_01')[0].z + 0.035,
        'joelho': osso('calf_l')[0].z,
        'tornozelo': osso('foot_l')[0].z,
        'bico': osso('ball_l')[0].y - 0.015,
    }


def ao_longo(ctx, nome, co):
    """0 at the head of the bone, 1 at its tail."""
    a, b = ctx['osso'](nome)
    eixo = b - a
    return (co - a).dot(eixo) / eixo.length_squared


SOLA = 0.025
PULSO = 0.84  # where the glove starts, along the forearm
LINHA = 0.005  # drawn line at the edge of a piece of clothing


def regiao(osso, co, ctx, base_pe):
    if osso == 'neck_01' and co.z < ctx['gola']:
        return 'camiseta'  # crew neck, closed under the collar
    if osso is None or osso in ('head', 'neck_01') or (osso.startswith(DEDOS) and '_01_' not in osso):
        return 'pele'  # fingerless gloves: they end at the first joint
    if osso.startswith(('hand_', *DEDOS)):
        return 'luva'
    if osso.startswith(('ball_', 'foot_')):
        if co.z > ctx['tornozelo']:
            return 'calca'
        # White sole and toe cap, red body.
        return 'sola' if co.z < base_pe + SOLA or co.y < ctx['bico'] else 'tenis'
    if osso.startswith(('thigh_', 'calf_')):
        return 'calca'
    if osso.startswith(('upperarm_', 'lowerarm_')):
        osso = 'lowerarm_' + osso[-1]
        if ao_longo(ctx, osso, co) < 0:
            return 'jaqueta'
        # Sleeve rolled up to the elbow: white cuff, then the forearm.
        t = ao_longo(ctx, osso, co)
        return 'punho' if t < ctx['punho'] else 'luva' if t > PULSO else 'pele'
    if co.z < ctx['barra_camiseta']:
        return 'calca'
    if co.z < ctx['barra_jaqueta']:
        return 'camiseta'
    return 'jaqueta'  # the opening at the front is painted after draping (abrir_jaqueta)


# How far each piece of clothing sits above the skin, in meters (loose clothes, as in the anime).
VOLUME = {'pele': 0.0, 'luva': 0.004, 'calca': 0.012, 'tenis': 0.02, 'sola': 0.022, 'jaqueta': 0.02, 'punho': 0.028, 'camiseta': 0.013}


def volume(reg, co, ctx):
    v = VOLUME[reg]
    if reg == 'calca' and co.z < ctx['joelho']:
        # Straight, loose jeans: wider toward the shoes.
        t = (ctx['joelho'] - co.z) / max(1e-6, ctx['joelho'] - ctx['tornozelo'])
        v += 0.024 * min(1.0, t)
    return v


ROUPA_SOLTA = ('jaqueta', 'camiseta', 'calca', 'punho')


def soltar(bm, osso, reg_vert, ctx, folga):
    """Loose cloth instead of painted skin: around each bone the cloth section moves toward
    a tube (radius pulled to the widest point of that stretch), then gets smoothed, so it
    hides the muscles of the body below. Never toward the midline (crotch, armpits), where
    the tubes of two limbs would cross."""
    grupos = {}
    for v in bm.verts:
        reg = reg_vert.get(v)
        if reg not in ROUPA_SOLTA:
            continue
        b = osso(v)
        if b is None:
            continue
        if b in TRONCO:
            chave_ = ('tronco', round(v.co.z / 0.02))
        elif b.startswith(('thigh_', 'calf_', 'upperarm_', 'lowerarm_')):
            chave_ = (b, round(ao_longo(ctx, b, v.co) * 8))
        else:
            continue
        grupos.setdefault(chave_, []).append((v, reg))
    for (b, _), itens in grupos.items():
        if b == 'tronco':
            # An ellipse as wide and as deep as the body there: a circle made the torso a barrel.
            ys = [v.co.y for v, _ in itens]
            cy, ay = (min(ys) + max(ys)) / 2, max(1e-4, (max(ys) - min(ys)) / 2)
            ax = max(1e-4, max(abs(v.co.x) for v, _ in itens))
            for v, reg in itens:
                r = math.hypot(v.co.x / ax, (v.co.y - cy) / ay)
                if 1e-6 < r < 1:
                    k = 1 + (1 / r - 1) * folga.get('jaqueta' if reg == 'punho' else reg, 0.6)
                    v.co.x *= k
                    v.co.y = cy + (v.co.y - cy) * k
            continue
        else:
            a, c = ctx['osso'](b)
            d = c - a

            def eixo(co, a=a, d=d):
                t = max(0.0, min(1.0, (co - a).dot(d) / d.length_squared))
                return a + d * t
        raios = [(v.co - eixo(v.co)).length for v, _ in itens]
        alvo = max(raios)
        for (v, reg), r in zip(itens, raios):
            if r < 1e-6:
                continue
            radial = (v.co - eixo(v.co)) / r
            if b != 'tronco' and radial.x * math.copysign(1.0, v.co.x) < -0.2:
                continue  # medial side: stays on the body
            k = folga.get('jaqueta' if reg == 'punho' else reg, 0.6)
            v.co = eixo(v.co) + radial * (r + (alvo - r) * k)
    cair(bm, osso, reg_vert, ctx)
    pendurar(bm, osso, reg_vert, ctx)
    pano = [v for v in bm.verts if reg_vert.get(v) in ROUPA_SOLTA
            and all(reg_vert.get(o) in ROUPA_SOLTA for e in v.link_edges for o in e.verts)]
    for _ in range(8):
        bmesh.ops.smooth_vert(bm, verts=pano, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)


def cair(bm, osso, reg_vert, ctx):
    """Below the chest a loose shirt and jacket fall straight: at each angle around the body
    the cloth is never closer to the axis than it was higher up. No pinched waist."""
    tronco = [v for v in bm.verts if reg_vert.get(v) in ('camiseta', 'jaqueta', 'punho') and osso(v) in TRONCO]
    if not tronco:
        return
    cy = sum(v.co.y for v in tronco) / len(tronco)
    peito = ctx['osso']('spine_03')[0].z
    setor = lambda v: round(math.atan2(v.co.y - cy, v.co.x) / (2 * math.pi) * 24) % 24
    raio = lambda v: math.hypot(v.co.x, v.co.y - cy)
    por_setor = {}
    for v in tronco:
        if v.co.z <= peito + 0.03:
            por_setor.setdefault(setor(v), []).append(v)
    for vs in por_setor.values():
        vs.sort(key=lambda v: -v.co.z)
        maior = 0.0
        for v in vs:
            r = raio(v)
            maior = max(maior, r)
            if r > 1e-6 and r < maior:
                k = 0.45 * (maior - r) / r
                v.co.x += v.co.x * k
                v.co.y += (v.co.y - cy) * k


def pendurar(bm, osso, reg_vert, ctx):
    """A loose shirt hangs from the chest straight down: no curve under the pecs and no groove
    between them, which on a slim boy read as a bust. Each front vertex of the torso moves
    forward to the most prominent point at or above its height (front is -Y)."""
    bm.normal_update()
    frente = [v for v in bm.verts if reg_vert.get(v) in ('camiseta', 'jaqueta') and osso(v) in TRONCO
              and v.normal.y < -0.35 and v.co.z > ctx['barra_camiseta'] - 0.01]
    if not frente:
        return
    faixa = lambda z: round(z / 0.015)
    mais_a_frente = {}
    for v in frente:
        k = faixa(v.co.z)
        mais_a_frente[k] = min(mais_a_frente.get(k, v.co.y), v.co.y)
    # Walk from the top down, carrying the most forward point: the cloth falls from it.
    pendura, atual = {}, None
    for k in sorted(mais_a_frente, reverse=True):
        atual = mais_a_frente[k] if atual is None else min(atual, mais_a_frente[k])
        pendura[k] = atual
    meia = max(abs(v.co.x) for v in frente)
    for v in frente:
        # Full drape in the middle, fading toward the sides, so the torso keeps its round sides.
        peso = max(0.0, 1.0 - (abs(v.co.x) / meia) ** 2)
        alvo = pendura[faixa(v.co.z)]
        v.co.y += (alvo - v.co.y) * 0.9 * peso


def abrir_jaqueta(bm, osso, ordem, ctx):
    """The open front, wider at the hem, with a drawn line at the edge. Cut on the final shape:
    cutting before draping left a zigzag."""
    jaqueta = ordem.index('jaqueta')
    tronco = [v for v in bm.verts if osso(v) in TRONCO]
    cy = sum(v.co.y for v in tronco) / len(tronco)
    barra = ctx['barra_jaqueta']
    meia = lambda z: ctx['meia'] * (1.25 - 1.4 * (z - barra))
    na_frente = lambda f: f.material_index == jaqueta and f.calc_center_median().y < cy - 0.02 and abs(f.calc_center_median().x) < 0.14
    for extra in (0.0, LINHA):
        for lado in (-1, 1):
            faces = [f for f in bm.faces if na_frente(f)]
            geom = list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts}) + faces
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(lado * (meia(barra) + extra), 0, barra),
                                   plane_no=(lado, 0, 1.4 * ctx['meia']))
    for f in bm.faces:
        if not na_frente(f):
            continue
        m = f.calc_center_median()
        x = abs(m.x) - meia(m.z)
        if x < 0:
            f.material_index = ordem.index('camiseta')
        elif x < LINHA:
            f.material_index = ordem.index('contorno')


def dobras(bm, calca, ctx):
    """Folds of the jeans: rings of cloth bunched above the shoes and behind the knees."""
    perto = lambda z: z < ctx['tornozelo'] + 0.17 or abs(z - ctx['joelho']) < 0.1
    miudas = {e for f in bm.faces if f.material_index == calca and perto(f.calc_center_median().z) for e in f.edges if e.calc_length() > 0.018}
    bmesh.ops.subdivide_edges(bm, edges=list(miudas), cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.normal_update()
    for v in {v for f in bm.faces if f.material_index == calca for v in f.verts}:
        z, lado = v.co.z, math.copysign(1.0, v.co.x)
        barra = max(0.0, 1 - max(0.0, z - ctx['tornozelo']) / 0.16)
        joelho = max(0.0, 1 - abs(z - ctx['joelho']) / 0.09)
        onda = math.sin(z * 2 * math.pi / 0.055 + lado * 1.3 + math.atan2(v.normal.y, v.normal.x) * 1.0)
        n = Vector((v.normal.x, v.normal.y, 0))
        v.co += n * onda * (0.013 * barra + 0.008 * joelho)


def barra_solta(bm, cima, baixo, material_, linha, perto, queda, abre):
    """Opens the seam between two pieces and lets the upper one hang over the lower one."""
    borda = [e for e in bm.edges if len(e.link_faces) == 2 and perto((e.verts[0].co + e.verts[1].co) / 2)
             and {f.material_index in cima for f in e.link_faces} == {True, False}
             and any(f.material_index in baixo for f in e.link_faces)]
    if not borda:
        raise RuntimeError('hem not found')
    zs = sorted(v.co.z for e in borda for v in e.verts)
    fim = zs[len(zs) // 2] - queda
    centro = sum((v.co for e in borda for v in e.verts), Vector()) / len(zs)
    bmesh.ops.split_edges(bm, edges=borda)
    soltas = [e for e in bm.edges if len(e.link_faces) == 1 and e.link_faces[0].material_index in cima
              and perto((e.verts[0].co + e.verts[1].co) / 2)]
    for passo, alem in ((0.5, 0.75), (1.0, 1.0), (0, 0)):  # the last one is the drawn line
        novo = bmesh.ops.extrude_edge_only(bm, edges=soltas)['geom']
        for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
            r = Vector((v.co.x - centro.x, v.co.y - centro.y, 0)).normalized()
            if passo:
                v.co += r * abre * (alem if passo == 0.5 else 0.25)
                v.co.z += (fim - v.co.z) * passo
            else:
                v.co.z -= LINHA
        faces = [g for g in novo if isinstance(g, bmesh.types.BMFace)]
        for f in faces:
            f.material_index = material_ if passo else linha
            f.smooth = True
            f.normal_update()
            m = f.calc_center_median() - centro
            if f.normal.x * m.x + f.normal.y * m.y < 0:
                f.normal_flip()
        novos = {g for g in novo if isinstance(g, bmesh.types.BMVert)}
        soltas = [e for e in bm.edges if len(e.link_faces) == 1 and e.verts[0] in novos and e.verts[1] in novos]


def vestir(corpo, rig, cfg, mats):
    ordem = list(mats)
    # Slots first: clearing the materials after writing the mesh resets every face to slot 0.
    corpo.data.materials.clear()
    for nome in ordem:
        corpo.data.materials.append(mats[nome])
    ctx = contexto_roupa(rig, cfg)
    nomes = {g.index: g.name for g in corpo.vertex_groups}
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    deform = bm.verts.layers.deform.active

    def osso(v):
        pesos = v[deform].items()
        return nomes.get(max(pesos, key=lambda e: e[1])[0]) if pesos else None

    # Straight cuts where the clothes change, so the edges are lines and not the
    # zigzag of the decimated triangles.
    tronco = lambda v: osso(v) in TRONCO
    cortes = [
        ((0, 0, ctx['barra_camiseta']), (0, 0, 1), lambda v: tronco(v) or (osso(v) or '').startswith('thigh_')),
        ((0, 0, ctx['barra_jaqueta']), (0, 0, 1), tronco),
    ]
    base_pe = min(v.co.z for v in bm.verts)
    pe = lambda v: (osso(v) or '').startswith(('foot_', 'ball_'))
    cortes += [((0, 0, base_pe + SOLA), (0, 0, 1), pe), ((0, ctx['bico'], 0), (0, 1, 0), pe)]
    for lado in 'lr':
        a, b = ctx['osso'](f'lowerarm_{lado}')
        braco = (f'upperarm_{lado}', f'lowerarm_{lado}', f'hand_{lado}')
        for t in (0.0, ctx['punho'], PULSO):
            cortes.append((a + (b - a) * t, b - a, lambda v, braco=braco: osso(v) in braco))
    for ponto, normal, filtro in cortes:
        faces = [f for f in bm.faces if all(filtro(v) for v in f.verts)]
        geom = list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=ponto, plane_no=normal)
    bm.normal_update()
    vol_face = {}
    for f in bm.faces:
        votos = [osso(v) for v in f.verts]
        dominante = max(set(votos), key=votos.count)
        centro = f.calc_center_median()
        reg = regiao(dominante, centro, ctx, base_pe)
        f.material_index = ordem.index(reg)
        f.smooth = True
        vol_face[f] = volume(reg, centro, ctx)
    # A vertex belongs to the cloth of most of its faces.
    reg_vert = {}
    for v in bm.verts:
        regs = [ordem[f.material_index] for f in v.link_faces]
        if regs:
            reg_vert[v] = max(set(regs), key=regs.count)
    soltar(bm, osso, reg_vert, ctx, cfg['roupa'].get('folga', {}))
    bm.normal_update()
    # Each vertex rises by the average of its faces, so seams stay closed.
    for v in bm.verts:
        vols = [vol_face[f] for f in v.link_faces] or [0.0]
        v.co += v.normal * (sum(vols) / len(vols))
    abrir_jaqueta(bm, osso, ordem, ctx)
    dobras(bm, ordem.index('calca'), ctx)
    # Hems hang free over what is below, instead of being the same skin in another color.
    cima = {ordem.index(n) for n in ('jaqueta', 'contorno')}
    barra_solta(bm, cima, {ordem.index('camiseta')}, ordem.index('jaqueta'), ordem.index('contorno'), lambda co: abs(co.z - ctx['barra_jaqueta']) < 0.05, 0.03, 0.022)
    barra_solta(bm, {ordem.index('camiseta')}, {ordem.index('calca')}, ordem.index('camiseta'), ordem.index('contorno'), lambda co: abs(co.z - ctx['barra_camiseta']) < 0.05, 0.035, 0.02)
    bm.to_mesh(corpo.data)
    bm.free()


def peca(nome, bm, mat_nome, ossos, mats_ordem):
    """bmesh → object skinned 100% to the given bone, with one material."""
    me = bpy.data.meshes.new(nome)
    for f in bm.faces:
        f.material_index = 0
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(obj)
    me.materials.append(mats_ordem[mat_nome])
    for osso, peso in ossos.items():
        g = obj.vertex_groups.new(name=osso)
        g.add(list(range(len(me.vertices))), peso, 'REPLACE')
    return obj


def esfera(raio, centro, escala=(1, 1, 1), seg=16, aneis=10):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=raio)
    for v in bm.verts:
        v.co = Vector((v.co.x * escala[0], v.co.y * escala[1], v.co.z * escala[2])) + centro
    return bm


def cone(base, ponta, raio, seg=6, achatar=1.0):
    bm = bmesh.new()
    eixo = ponta - base
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=raio, radius2=0.0005, depth=eixo.length)
    # Flattened along Y before turning: a lock of hair, not a spike.
    bmesh.ops.scale(bm, vec=(1, achatar, 1), verts=bm.verts)
    rot = Vector((0, 0, 1)).rotation_difference(eixo.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((base + ponta) / 2) @ rot, verts=bm.verts)
    return bm


def cabeca(corpo, olhos):
    """Skull as an ellipsoid: the box of the head vertices above the eyes (no face or jaw)."""
    dom = osso_dominante(corpo)
    linha = min(o.z for o in olhos.values() if o is not None)
    pts = [corpo.matrix_world @ v.co for o, v in zip(dom, corpo.data.vertices) if o == 'head' and v.co.z > linha - 0.01]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    meio = (mn + mx) / 2
    raios = Vector(((mx.x - mn.x) / 2, (mx.y - mn.y) / 2, mx.z - linha))
    return Vector((meio.x, meio.y, linha)), raios


def curva(tabela, t):
    """Smooth interpolation (Catmull-Rom tangents) in a [(t, value), ...] table: no kinks, so the
    cel shading has clean edges."""
    n = len(tabela)
    incl = [(tabela[min(n - 1, i + 1)][1] - tabela[max(0, i - 1)][1]) / (tabela[min(n - 1, i + 1)][0] - tabela[max(0, i - 1)][0]) for i in range(n)]
    incl[0] = 0.0
    for i in range(n - 1):
        (t0, v0), (t1, v1) = tabela[i], tabela[i + 1]
        if t <= t1:
            h = t1 - t0
            x = max(0.0, (t - t0) / h)
            return (v0 * (1 + 2 * x) * (1 - x) ** 2 + incl[i] * h * x * (1 - x) ** 2
                    + v1 * x * x * (3 - 2 * x) + incl[i + 1] * h * x * x * (x - 1))
    return tabela[-1][1]


class Rosto:
    """Own anime head (D-059): the MakeHuman face is realistic (nose, lips, sockets) and never
    reads as the anime. Big round skull, eyes low, full cheeks and a short pointed chin. The
    features are drawn on its surface, as in the 2D art."""
    LARGURA = [(0, 1.0), (0.3, 0.96), (0.55, 0.83), (0.78, 0.6), (0.92, 0.37), (1, 0.2)]
    FUNDO = [(0, 1.0), (0.5, 0.97), (0.8, 0.88), (1, 0.72)]

    def __init__(self, c, R, queixo):
        self.c, self.R, self.H = c, R, c.z - queixo

    def ponto(self, t, phi):
        """t: -1 top of the skull, 0 eye line, 1 chin. phi: 0 front, pi back."""
        atras = (1 - math.cos(phi)) / 2
        if t <= 0:
            r = math.sqrt(max(0.0, 1 - t * t))
            larg, fundo, z = r, r, -t * self.R.z
        else:
            larg, fundo = curva(self.LARGURA, t), curva(self.FUNDO, t)
            larg += (1 - larg) * 0.35 * atras
            fundo *= 1 - 0.45 * atras * t
            z = -t * self.H * (1 - 0.5 * atras)  # the jaw rises toward the ears
        return self.c + Vector((larg * self.R.x * math.sin(phi), -fundo * self.R.y * math.cos(phi), z))

    def frente(self, x, z):
        """Point on the front surface at (x, z), in units of the skull half width from the eye line."""
        x, z = x * self.R.x, z * self.R.x
        t, phi = 0.0, 0.0
        for _ in range(12):
            atras = (1 - math.cos(phi)) / 2
            t = -z / self.R.z if z > 0 else -z / (self.H * (1 - 0.5 * atras))
            t = max(-0.99, min(1.0, t))
            larg = math.sqrt(1 - t * t) if t <= 0 else curva(self.LARGURA, t) * (1 - 0.35 * atras) + 0.35 * atras
            phi = math.asin(max(-0.98, min(0.98, x / (larg * self.R.x))))
        return self.ponto(t, phi)

    def malha(self, seg=28):
        bm = bmesh.new()
        ts = [-math.cos(math.radians(a)) for a in range(12, 91, 13)] + [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.79, 0.87, 0.94, 1.0]
        aneis = [[bm.verts.new(self.ponto(t, 2 * math.pi * i / seg)) for i in range(seg)] for t in ts]
        topo, base = bm.verts.new(self.ponto(-1, 0)), bm.verts.new(sum((v.co for v in aneis[-1]), Vector()) / seg)
        for a, b in zip(aneis, aneis[1:]):
            for i in range(seg):
                bm.faces.new((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]))
        for i in range(seg):
            bm.faces.new((topo, aneis[0][i], aneis[0][(i + 1) % seg]))
            bm.faces.new((base, aneis[-1][(i + 1) % seg], aneis[-1][i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return bm

    def _camada(self, x, z, camada):
        return self.frente(x, z) + Vector((0, -0.0016 * camada, 0))

    def mancha(self, contorno, camada):
        """Filled shape lying on the face; the contour is star shaped around its middle."""
        bm = bmesh.new()
        mx, mz = (sum(p[k] for p in contorno) / len(contorno) for k in (0, 1))
        meio = bm.verts.new(self._camada(mx, mz, camada))
        n, ant = len(contorno), None
        for k in (0.35, 0.7, 1.0):
            anel = [bm.verts.new(self._camada(mx + (x - mx) * k, mz + (z - mz) * k, camada)) for x, z in contorno]
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((meio, anel[i], anel[j]) if ant is None else (ant[i], anel[i], anel[j], ant[j]))
            ant = anel
        return para_frente(bm)

    def traco(self, pontos, larguras, camada):
        """Pen stroke of variable width along the points."""
        bm = bmesh.new()
        pares = []
        for i, (x, z) in enumerate(pontos):
            (x0, z0), (x1, z1) = pontos[max(0, i - 1)], pontos[min(len(pontos) - 1, i + 1)]
            d = math.hypot(x1 - x0, z1 - z0)
            nx, nz = -(z1 - z0) / d * larguras[i] / 2, (x1 - x0) / d * larguras[i] / 2
            pares.append([bm.verts.new(self._camada(x + k * nx, z + k * nz, camada)) for k in (1, -1)])
        for a, b in zip(pares, pares[1:]):
            bm.faces.new((a[0], b[0], b[1], a[1]))
        return para_frente(bm)


def para_frente(bm):
    bm.normal_update()
    bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.y > 0])
    return bm


def elipse(x, z, rx, rz, n=18):
    return [(x + rx * math.cos(2 * math.pi * i / n), z + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]


def mecha_curva(base, controle, ponta, largura, fora, espessura=0.45, partes=6, seg=6):
    """Lock of hair: a flattened tube along a curve that ends in a point. `fora` is where the
    flat side looks."""
    bm = bmesh.new()
    aneis = []
    for i in range(partes):
        t = i / partes
        p = base * (1 - t) ** 2 + controle * 2 * t * (1 - t) + ponta * t * t
        tang = ((controle - base) * (1 - t) + (ponta - controle) * t).normalized()
        lado = tang.cross(fora).normalized()
        face = lado.cross(tang).normalized()
        r = largura / 2 * (1 - t ** 1.7)
        aneis.append([bm.verts.new(p + lado * r * math.cos(a) + face * r * espessura * math.sin(a))
                      for a in (2 * math.pi * k / seg for k in range(seg))])
    bico = bm.verts.new(ponta)
    for a, b in zip(aneis, aneis[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for k in range(seg):
        bm.faces.new((aneis[-1][k], aneis[-1][(k + 1) % seg], bico))
    bm.faces.new(aneis[0][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def tenis(corpo, rig, por):
    """Sneakers in place of the bare feet (the toes showed through the paint)."""
    dom = osso_dominante(corpo)
    verts = corpo.data.vertices
    for lado in 'lr':
        idx = [i for i, o in enumerate(dom) if o in (f'foot_{lado}', f'ball_{lado}')]
        cos = [verts[i].co.copy() for i in idx]
        chao = min(v.z for v in cos)
        baixo = [v for v in cos if v.z < chao + 0.05]
        y0, y1 = min(v.y for v in baixo) - 0.008, max(v.y for v in baixo) + 0.012
        comp, cy = y1 - y0, (y0 + y1) / 2
        cx = lambda y: (sum(v.x * w for v, w in ((v, 1 / (0.01 + abs(v.y - y))) for v in baixo))
                        / sum(1 / (0.01 + abs(v.y - y)) for v in baixo))
        xa, xb = cx(y0), cx(y1)
        seg = 20

        def anel(bm, k, z, esticar=0.0):
            """Shoe print scaled by k at height z: rounder and wider at the toes."""
            vs = []
            for i in range(seg):
                a = 2 * math.pi * i / seg
                y = cy - math.cos(a) * comp / 2 * k + esticar
                f = (y1 - y) / comp
                meia_larg = comp * (0.155 + 0.06 * min(1.0, max(0.0, f)))
                vs.append(bm.verts.new((xb + (xa - xb) * f + math.copysign(abs(math.sin(a)) ** 0.75, math.sin(a)) * meia_larg * k, y, chao + z)))
            return vs

        def fechar(bm, aneis):
            for a, b in zip(aneis, aneis[1:]):
                for i in range(seg):
                    bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
            bm.faces.new(aneis[0])
            bm.faces.new(aneis[-1])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            return bm

        peso = {f'foot_{lado}': 1.0}
        bm = bmesh.new()
        por(f'sola_{lado}', fechar(bm, [anel(bm, 0.97, 0), anel(bm, 1.04, 0.006), anel(bm, 1.04, 0.026), anel(bm, 1.0, 0.03)]), 'sola', peso)
        bm = bmesh.new()
        por(f'sola_linha_{lado}', fechar(bm, [anel(bm, 1.043, 0.026), anel(bm, 1.043, 0.0305)]), 'contorno', peso)
        bm = bmesh.new()
        corpo_ = [anel(bm, 0.98, 0.026), anel(bm, 0.97, 0.045), anel(bm, 0.86, 0.066, comp * 0.05), anel(bm, 0.66, 0.085, comp * 0.14), anel(bm, 0.52, 0.12, comp * 0.2)]
        fechar(bm, corpo_)
        # White toe cap.
        corte = y0 + comp * 0.27
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, corte, 0), plane_no=(0, 1, 0))
        bico = bm.copy()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < corte], context='FACES')
        bmesh.ops.delete(bico, geom=[f for f in bico.faces if f.calc_center_median().y >= corte], context='FACES')
        # White tongue, from the toe cap up to the ankle.
        meio = lambda y: xb + (xa - xb) * (y1 - y) / comp
        na_lingua = lambda f: abs(f.calc_center_median().x - meio(f.calc_center_median().y)) < comp * 0.07 and f.calc_center_median().y < cy + comp * 0.1 and f.calc_center_median().z > chao + 0.05
        lingua = bm.copy()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if na_lingua(f)], context='FACES')
        bmesh.ops.delete(lingua, geom=[f for f in lingua.faces if not na_lingua(f)], context='FACES')
        por(f'lingua_{lado}', lingua, 'sola', peso)
        por(f'tenis_{lado}', bm, 'tenis', peso)
        por(f'bico_{lado}', bico, 'sola', peso)
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    bm.verts.ensure_lookup_table()
    tornozelo = rig.data.bones['foot_l'].head_local.z
    corte = tornozelo + 0.03
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, corte), plane_no=(0, 0, 1))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < corte - 1e-5], context='VERTS')
    # Pant legs: an even hem that falls over the shoe.
    barra = [e for e in bm.edges if e.is_boundary and (e.verts[0].co.z + e.verts[1].co.z) / 2 < tornozelo + 0.06]
    for sinal in (-1, 1):
        perna = [e for e in barra if e.verts[0].co.x * sinal > 0]
        vs = {v for e in perna for v in e.verts}
        meio = sum((v.co for v in vs), Vector()) / len(vs)
        material_ = perna[0].link_faces[0].material_index
        novo = bmesh.ops.extrude_edge_only(bm, edges=perna)['geom']
        for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
            r = Vector((v.co.x - meio.x, v.co.y - meio.y, 0))
            v.co = Vector((meio.x, meio.y, tornozelo - 0.03)) + r * 1.08
        for f in (g for g in novo if isinstance(g, bmesh.types.BMFace)):
            f.material_index, f.smooth = material_, True
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - meio) < 0:
                f.normal_flip()
    bm.to_mesh(corpo.data)
    bm.free()


def tirar_cabeca(corpo):
    """Removes the realistic head and returns the height of its chin."""
    dom = osso_dominante(corpo)
    idx = {i for i, o in enumerate(dom) if o == 'head'}
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    bm.verts.ensure_lookup_table()
    cabeca_ = [bm.verts[i] for i in idx]
    meio = sum(v.co.y for v in cabeca_) / len(cabeca_)
    queixo = min(v.co.z for v in cabeca_ if v.co.y < meio)
    bmesh.ops.delete(bm, geom=cabeca_, context='VERTS')
    bm.to_mesh(corpo.data)
    bm.free()
    return queixo


def acessorios(corpo, rig, cfg, mats, olhos):
    c, R = cabeca(corpo, olhos)
    topo = c.z + R.z
    queixo = tirar_cabeca(corpo)
    # Anime layout: wide head, eyes low, chin close to the eyes.
    R.x *= 1.06
    c.z = queixo + R.x * 0.98
    R.z = topo - c.z
    rosto = Rosto(c, R, queixo)

    def em(u, v, w):
        """Point on the skull: u = side, v = front(-)/back(+), w = up, in skull radii."""
        return c + Vector((u * R.x, v * R.y, w * R.z))

    pecas = []
    cab = {'head': 1.0}

    def por(nome, bm, mat, ossos=cab):
        pecas.append(peca(nome, bm, mat, ossos, mats))

    def mecha(nome, base, controle, ponta, largura, espessura=0.45, ossos=cab, fora=None):
        b, k, p = em(*base), em(*controle), em(*ponta)
        por(nome, mecha_curva(b, k, p, largura * R.x, fora or (k - c).normalized(), espessura), 'cabelo', ossos)

    tenis(corpo, rig, por)
    def luz(nome, base, controle, ponta, largura, espessura, fora):
        """Lighter streak lying on a lock, along the upper edge, as the art draws the shine."""
        b, k, p = em(*base), em(*controle), em(*ponta)
        sobe = fora * largura * R.x / 2 * espessura * 0.72
        lado = (p - b).cross(fora).normalized() * largura * R.x * 0.12
        if lado.z < 0:
            lado.negate()
        i0, i1 = b.lerp(k, 0.45), k.lerp(p, 0.62)
        por(f'{nome}_luz', mecha_curva(i0 + sobe + lado, k + sobe * 0.95 + lado * 0.8, i1 + sobe * 0.5, largura * R.x * 0.3, fora, 0.35), 'cabelo_luz')

    por('cabeca', rosto.malha(), 'pele')
    # Neck up into the new head, so nothing opens when the head turns.
    pesc = rig.matrix_world @ rig.data.bones['neck_01'].head_local
    fim = em(0, 0.15, 0)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=14, radius1=R.x * 0.46, radius2=R.x * 0.42, depth=(fim - pesc).length)
    giro = Vector((0, 0, 1)).rotation_difference((fim - pesc).normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((pesc + fim) / 2) @ giro, verts=bm.verts)
    por('pescoco', bm, 'pele', {'neck_01': 0.6, 'head': 0.4})
    for lado in (-1, 1):
        por(f'orelha{lado}', esfera(1.0, em(lado * 1.04, -0.04, -0.14), (R.x * 0.13, R.y * 0.15, R.x * 0.25), seg=10, aneis=8), 'pele')

    # Face drawn on the surface (units: skull half width, from the eye line).
    for s in (-1, 1):
        ex, k = 0.43, 1.15
        branco = [(s * (ex + dx * k), dz * k) for dx, dz in (
            (-0.21, -0.04), (-0.2, 0.08), (-0.1, 0.18), (0.05, 0.25), (0.18, 0.22), (0.24, 0.08),
            (0.21, -0.1), (0.12, -0.22), (-0.02, -0.26), (-0.14, -0.2))]
        por(f'olho{s}', rosto.mancha(branco, 1), 'gola')
        por(f'iris_borda{s}', rosto.mancha(elipse(s * (ex - 0.01), -0.02 * k, 0.145 * k, 0.215 * k), 2), 'contorno')
        por(f'iris{s}', rosto.mancha(elipse(s * (ex - 0.01), -0.035 * k, 0.12 * k, 0.185 * k), 3), 'olho')
        por(f'pupila{s}', rosto.mancha(elipse(s * (ex - 0.01), 0.0 * k, 0.065 * k, 0.11 * k, 12), 4), 'contorno')
        # The highlights are on the same side in both eyes: there is one light.
        por(f'brilho{s}', rosto.mancha(elipse(s * (ex - 0.01) - 0.055, 0.07 * k, 0.05 * k, 0.065 * k, 10), 5), 'gola')
        por(f'brilho2{s}', rosto.mancha(elipse(s * (ex - 0.01) + 0.055, -0.1 * k, 0.025 * k, 0.035 * k, 8), 5), 'gola')
        cilio = [(s * (ex + dx * k), dz * k) for dx, dz in ((-0.25, 0.02), (-0.2, 0.1), (-0.1, 0.19), (0.05, 0.265), (0.18, 0.24), (0.26, 0.11))]
        por(f'cilio{s}', rosto.traco(cilio, (0.03, 0.07, 0.08, 0.08, 0.07, 0.02), 6), 'contorno')
        baixo = [(s * (ex + dx * k), dz * k) for dx, dz in ((-0.08, -0.25), (0.03, -0.265), (0.14, -0.21))]
        por(f'cilio_baixo{s}', rosto.traco(baixo, (0.01, 0.028, 0.01), 6), 'contorno')
        # Determined brows: down toward the nose.
        sobr = [(s * (ex + dx * k), dz * k) for dx, dz in ((-0.27, 0.2), (-0.1, 0.32), (0.1, 0.42), (0.3, 0.42))]
        por(f'sobrancelha{s}', rosto.traco(sobr, (0.09, 0.1, 0.08, 0.02), 7), 'cabelo')
    por('nariz', rosto.traco([(0.035, -0.3), (0.0, -0.37), (-0.035, -0.375)], (0.01, 0.03, 0.01), 1), 'contorno')
# Open confident grin: dark inside, teeth on top, tongue below, drawn outline.
    boca = [(-0.19, -0.5), (-0.08, -0.525), (0.06, -0.525), (0.2, -0.48), (0.19, -0.6), (0.11, -0.71), (0.0, -0.735), (-0.1, -0.7), (-0.17, -0.6)]
    por('boca_borda', rosto.mancha([(0.005 + (x - 0.005) * 1.13, -0.6 + (z + 0.6) * 1.17) for x, z in boca], 1), 'contorno')
    por('boca', rosto.mancha(boca, 2), 'boca')
    por('lingua', rosto.mancha(elipse(0.01, -0.67, 0.085, 0.045, 12), 3), 'lingua')
    por('dentes', rosto.traco([(-0.15, -0.525), (-0.05, -0.545), (0.06, -0.545), (0.17, -0.51)], (0.03, 0.045, 0.045, 0.03), 3), 'gola')

    # Hair volume: a shell over the skull, open only at the face and under the ears.
    bm = esfera(1.0, Vector(), seg=28, aneis=18)
    for v in bm.verts:
        v.co = em(v.co.x * 1.09, v.co.y * 1.12 + 0.04, v.co.z * 1.1)
    fora = []
    for f in bm.faces:
        m = f.calc_center_median() - c
        u, fr, w = abs(m.x) / R.x, m.y / R.y, m.z / R.z
        if (fr < -0.6 and w < 0.5) or (fr < 0.2 and w < -0.02) or w < -0.62:
            fora.append(f)
    bmesh.ops.delete(bm, geom=fora, context='FACES')
    por('cabelo', bm, 'cabelo')
    # Few big curved locks, as in the G-Rev art: a huge pair on one side, smaller on the other.
    lados = (  # broad side to the camera: seen from the front they are triangles, not horns
        ((-0.5, -0.2, 0.6), (-1.15, -0.4, 1.05), (-1.5, -0.2, 1.85), 1.15),
        ((-0.65, -0.1, 0.45), (-1.35, -0.3, 0.8), (-1.95, -0.1, 1.1), 0.95),
        ((-0.75, -0.05, 0.2), (-1.5, -0.25, 0.42), (-2.15, -0.05, 0.42), 1.0),
        ((-0.8, 0.1, 0.0), (-1.4, 0.0, 0.05), (-1.85, 0.15, -0.3), 0.85),
        ((-0.8, 0.3, -0.2), (-1.2, 0.3, -0.25), (-1.45, 0.4, -0.8), 0.7),
        ((0.7, 0.0, 0.35), (1.25, -0.15, 0.55), (1.7, 0.05, 0.62), 0.85),
        ((0.78, 0.1, 0.1), (1.35, 0.0, 0.15), (1.8, 0.15, -0.05), 0.85),
        ((0.8, 0.3, -0.15), (1.2, 0.3, -0.2), (1.5, 0.4, -0.7), 0.7),
    )
    for i, (b, k, p, larg) in enumerate(lados):
        mecha(f'lado{i}', b, k, p, larg, 0.75, fora=Vector((0, -1, 0)))
        if i in (0, 2, 6):
            luz(f'lado{i}', b, k, p, larg, 0.75, Vector((0, -1, 0)))
    for lado in (-1, 1):
        # From the side: layers of hair sweeping back over the temple and the ear.
        mecha(f'tempora{lado}', (lado * 0.88, -0.55, 0.62), (lado * 1.3, -0.25, 0.35), (lado * 1.12, 0.05, -0.3), 0.62, 0.35, fora=Vector((lado, 0, 0)))
        mecha(f'orelha_a{lado}', (lado * 0.95, -0.1, 0.6), (lado * 1.35, 0.3, 0.3), (lado * 1.2, 0.55, -0.55), 0.8, 0.35, fora=Vector((lado, 0, 0)))
        mecha(f'orelha_b{lado}', (lado * 0.9, 0.45, 0.4), (lado * 1.3, 0.85, 0.1), (lado * 1.1, 1.15, -0.75), 0.85, 0.35, fora=Vector((lado, 0, 0)))
        # Side locks in front of the ears, down to the jaw.
        mecha(f'costeleta{lado}', (lado * 0.9, -0.5, 0.62), (lado * 1.18, -0.62, 0.15), (lado * 0.98, -0.72, -0.5), 0.42)
        mecha(f'nuca{lado}', (lado * 0.6, 0.8, 0.0), (lado * 0.95, 1.2, -0.2), (lado * 1.05, 1.3, -0.8), 0.6)
    # Bangs: they leave the cap and fall over the forehead; the long one goes between the eyes.
    franja = (
        ((-0.7, -0.72, 0.72), (-1.05, -1.1, 0.5), (-1.0, -0.95, -0.1), 0.6),
        ((-0.42, -0.9, 0.74), (-0.7, -1.38, 0.5), (-0.68, -1.15, 0.04), 0.58),
        ((-0.12, -0.98, 0.76), (-0.2, -1.5, 0.5), (0.06, -1.28, -0.24), 0.52),
        ((0.25, -0.95, 0.74), (0.5, -1.45, 0.5), (0.42, -1.2, 0.08), 0.56),
        ((0.58, -0.82, 0.72), (0.95, -1.2, 0.5), (0.9, -1.0, -0.04), 0.6),
    )
    for i, (b, k, p, larg) in enumerate(franja):
        mecha(f'franja{i}', b, k, p, larg, 0.35)
        if i in (0, 2, 4):
            luz(f'franja{i}', b, k, p, larg * 0.7, 0.62, Vector((0, -0.95, 0.3)))
    # The lock that jumps out in front of the cap.
    mecha('topete', (-0.45, -0.85, 0.74), (-0.35, -1.45, 1.05), (-0.95, -1.25, 1.35), 0.42, fora=Vector((0, -1, 0)))
    # Long ponytail.
    pesos = {'head': 0.5, 'neck_01': 0.3, 'spine_03': 0.2}
    k = cfg['cabelo']['rabo'] / R.z
    mecha('rabo', (0, 0.95, -0.2), (0.15, 1.9, -0.2 - k * 0.3), (0.35, 1.75, -0.2 - k), 0.75, 0.6, pesos, Vector((0, 1, 0)))
    mecha('rabo_b', (0, 0.95, -0.2), (-0.3, 1.8, -0.2 - k * 0.3), (-0.45, 1.9, -0.2 - k * 0.75), 0.55, 0.6, pesos, Vector((0, 1, 0)))
    mecha('rabo_c', (0, 0.95, -0.2), (0.5, 1.8, -0.1 - k * 0.2), (0.95, 1.85, -0.2 - k * 0.6), 0.5, 0.6, pesos, Vector((0, 1, 0)))
    # Cap worn backwards: blue crown, red back, bill over the nape.
    bm = esfera(1.0, Vector(), seg=28, aneis=18)
    for v in bm.verts:
        v.co = em(v.co.x * 1.17, v.co.y * 1.2 + 0.04, v.co.z * 1.34)
    borda = lambda p: c.z + R.z * (0.68 - 0.26 * ((p.y - c.y) / R.y + 1.2) / 2.4)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < borda(f.calc_center_median())], context='FACES')
    for v in bm.verts:
        if v.is_boundary:
            v.co.z = borda(v.co)  # straight rim
    meio_bone = c.y + R.y * 0.1
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, meio_bone, 0), plane_no=(0, 1, 0))
    tras = {f for f in bm.faces if f.calc_center_median().y > meio_bone}
    bmt = bm.copy()
    bm.faces.ensure_lookup_table()
    bmt.faces.ensure_lookup_table()
    marcas = [f in tras for f in bm.faces]
    bmesh.ops.delete(bm, geom=[f for f, m in zip(list(bm.faces), marcas) if m], context='FACES')
    bmesh.ops.delete(bmt, geom=[f for f, m in zip(list(bmt.faces), marcas) if not m], context='FACES')
    por('bone', bm, 'bone')
    por('bone_tras', bmt, 'bone_tras')
    bm = esfera(1.0, Vector(), (1, 1, 1), seg=18, aneis=6)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(em(0, 1.3, 0.34)) @ Matrix.Rotation(math.radians(-22), 4, 'X') @ Matrix.Diagonal((R.x * 0.82, R.y * 0.7, 0.008, 1)), verts=bm.verts)
    por('bone_aba', bm, 'bone_aba')
    # Popped collar: red outside, white inside, open in points at the front.
    pescoco = rig.matrix_world @ rig.data.bones['neck_01'].head_local
    g = R.x / 1.18
    for nome, mat, folga, avesso in (('gola', 'jaqueta', 1.0, False), ('gola_dentro', 'gola', 0.97, True)):
        bm = bmesh.new()
        n = 20
        aneis = []
        for k, (raio, alt) in enumerate(((1.12, -0.3), (0.92, 0.06), (1.04, 0.42))):
            anel = []
            for i in range(n + 1):
                a = math.radians(28 + (360 - 56) * i / n)  # gap at the front
                ponta = max(0.0, 1 - min(i, n - i) / 4) * k
                raio_ = raio + ponta * 0.13
                anel.append(bm.verts.new(pescoco + Vector((math.sin(a) * g * raio_ * folga, -math.cos(a) * g * raio_ * folga * 0.95 + g * 0.06, g * (alt - ponta * 0.06 + (0.012 if avesso else 0))))))
            aneis.append(anel)
        for a_, b_ in zip(aneis, aneis[1:]):
            for i in range(n):
                f = bm.faces.new((a_[i], a_[i + 1], b_[i + 1], b_[i]))
                f.normal_update()
                m = f.calc_center_median() - pescoco
                if (f.normal.x * m.x + f.normal.y * m.y < 0) != avesso:
                    f.normal_flip()
        pecas.append(peca(nome, bm, mat, {'spine_03': 0.7, 'neck_01': 0.3}, mats))
    # Launcher in the right hand (grip + body + the bey on the tip), for the anime ready pose.
    mao = rig.matrix_world @ rig.data.bones['hand_r'].tail_local
    # It points along the forearm: down when the arm hangs, at the stadium when the arm aims.
    braco = (mao - rig.matrix_world @ rig.data.bones['lowerarm_r'].head_local).normalized()
    mira = Vector((0, -1, 0)).rotation_difference(braco).to_matrix().to_4x4()
    for nome, mat, pos, tam, redondo in (  # half sizes, in meters
        ('lancador', 'lancador', (0, -0.035, 0.005), (0.02, 0.06, 0.018), False),
        ('lancador_ponta', 'bey', (0, -0.085, 0.005), (0.013, 0.02, 0.012), False),
        ('lancador_cabo', 'lancador', (0, 0.0, -0.035), (0.012, 0.016, 0.035), False),
        ('bey_disco', 'lancador', (0, -0.065, -0.034), (0.044, 0.044, 0.007), True),
        ('bey_anel', 'bey', (0, -0.065, -0.024), (0.034, 0.034, 0.006), True),
        ('bey_ponta', 'contorno', (0, -0.065, -0.05), (0.012, 0.012, 0.01), True),
    ):
        bm = bmesh.new()
        if redondo:
            bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=1.0, radius2=1.0, depth=2.0)
        else:
            bmesh.ops.create_cube(bm, size=2.0)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(mao) @ mira @ Matrix.Translation(Vector(pos)) @ Matrix.Diagonal((*tam, 1)), verts=bm.verts)
        pecas.append(peca(nome, bm, mat, {'hand_r': 1.0}, mats))
    # One skinned mesh: joining merges the bone groups by name.
    bpy.ops.object.select_all(action='DESELECT')
    for p in pecas:
        p.select_set(True)
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = corpo
    bpy.ops.object.join()


def alisar_normais(corpo, nomes):
    """Cel shading turns every bump of the normals into a stain. The cloth keeps its shape and
    gets normals averaged with its neighbors, so light and shadow meet in one clean line."""
    import numpy as np
    me = corpo.data
    n = len(me.vertices)
    normais = np.empty(n * 3)
    me.vertex_normals.foreach_get('vector', normais)
    normais = normais.reshape(-1, 3)
    alvo = {i for i, m in enumerate(me.materials) if m.name.split('.')[0] in nomes}
    pano = np.zeros(n, bool)
    for f in me.polygons:
        if f.material_index in alvo:
            pano[list(f.vertices)] = True
    ar = np.array([e.vertices[:] for e in me.edges])
    ar = ar[pano[ar[:, 0]] & pano[ar[:, 1]]]
    for _ in range(14):
        soma = normais.copy()
        np.add.at(soma, ar[:, 0], normais[ar[:, 1]])
        np.add.at(soma, ar[:, 1], normais[ar[:, 0]])
        soma /= np.maximum(1e-9, np.linalg.norm(soma, axis=1, keepdims=True))
        normais[pano] = soma[pano]
    me.normals_split_custom_set_from_vertices(normais.tolist())


def abaixar_bracos(rig):
    # The MPFB rig rests in A-pose; the character stands with the arms down.
    pose = {}
    for lado, sinal in (('l', 1), ('r', -1)):
        b = rig.data.bones[f'upperarm_{lado}']
        dirc = (b.tail_local - b.head_local).normalized()
        angulo = math.degrees(math.acos(max(-1, min(1, -dirc.z)))) - 8
        pose[f'upperarm_{lado}'] = [((0, 1, 0), sinal * angulo)]
    return pose


def chave(rig, quadro, poses):
    for nome, rotacoes in poses.items():
        pb = rig.pose.bones[nome]
        pb.rotation_mode = 'QUATERNION'
        # Rotations are given about axes of the armature at rest (X = side, Y = back, Z = up),
        # so "-X swings a leg forward" means the same for every bone.
        rest = pb.bone.matrix_local.to_quaternion()
        mundo = Quaternion()
        for eixo, graus in rotacoes:
            mundo = Quaternion(Vector(eixo), math.radians(graus)) @ mundo
        pb.rotation_quaternion = rest.inverted() @ mundo @ rest
        pb.keyframe_insert('rotation_quaternion', frame=quadro)


def fechar_maos(rig, graus):
    """Curls the fingers toward the palm: {'l': degrees per joint, 'r': ...}."""
    pose = {}
    o = rig.data.bones
    for lado, g in graus.items():
        atraves = o[f'index_01_{lado}'].head_local - o[f'pinky_01_{lado}'].head_local
        dedo = (o[f'middle_01_{lado}'].tail_local - o[f'middle_01_{lado}'].head_local).normalized()
        palma = atraves.cross(dedo).normalized()
        if palma.z > 0:  # at rest (A-pose) the palms face down
            palma.negate()
        eixo = tuple(dedo.cross(palma).normalized())
        for nome in ('index', 'middle', 'ring', 'pinky'):
            for k in (1, 2, 3):
                pose[f'{nome}_0{k}_{lado}'] = [(eixo, g)]
        for k in (2, 3):
            pose[f'thumb_0{k}_{lado}'] = [(eixo, g * 0.5)]
    return pose


def mirar(rig, alvos, frente):
    """Two-bone IK solved once: rotations (in chave's rest axes) that take each hand to its
    target, elbows out and down, hands pointing at `frente`."""
    pose = {}
    for lado, alvo in alvos.items():
        o = rig.data.bones
        a, b = o[f'upperarm_{lado}'].head_local, o[f'lowerarm_{lado}'].head_local
        m, dedo = o[f'hand_{lado}'].head_local, o[f'hand_{lado}'].tail_local
        l1, l2 = (b - a).length, (m - b).length
        ida = alvo - a
        dist = min(ida.length, (l1 + l2) * 0.98)
        ida.normalize()
        x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
        polo = Vector((1 if lado == 'l' else -1, 0.2, -0.75))
        polo = (polo - ida * polo.dot(ida)).normalized()
        cotovelo = a + ida * x + polo * math.sqrt(max(0.0, l1 * l1 - x * x))
        q1 = (b - a).rotation_difference(cotovelo - a)
        q2 = (m - b).rotation_difference(a + ida * dist - cotovelo)
        q3 = (dedo - m).rotation_difference(frente)
        for osso, q in ((f'upperarm_{lado}', q1), (f'lowerarm_{lado}', q1.inverted() @ q2), (f'hand_{lado}', q2.inverted() @ q3)):
            eixo, ang = q.to_axis_angle()
            pose[osso] = [(tuple(eixo), math.degrees(ang))]
    return pose


def juntar(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


def animar(rig):
    base = juntar(abaixar_bracos(rig), fechar_maos(rig, {'l': 22, 'r': 55}))
    rig.animation_data_create()
    acoes = []

    def nova(nome):
        acao = bpy.data.actions.new(nome)
        acao.use_fake_user = True
        rig.animation_data.action = acao
        acoes.append(acao)
        return acao

    # parado: 2 s, breathing and a slight sway.
    nova('parado')
    for q in range(0, 61, 10):
        f = math.sin(q / 60 * 2 * math.pi)
        chave(rig, q, juntar(base, {
            'spine_02': [((1, 0, 0), -2 * f)],
            'head': [((1, 0, 0), 1.5 * f), ((0, 0, 1), 2 * f)],
            'lowerarm_l': [((1, 0, 0), -12)], 'lowerarm_r': [((1, 0, 0), -12)],
        }))
    # andando: one cycle (two steps) in 1 s; in the game the phase follows the distance walked.
    nova('andando')
    for q in range(0, 31, 3):
        fase = q / 30 * 2 * math.pi
        s = math.sin(fase)
        chave(rig, q, juntar(base, {
            'thigh_l': [((1, 0, 0), -28 * s)], 'thigh_r': [((1, 0, 0), 28 * s)],
            'calf_l': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2)))],
            'calf_r': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2 + math.pi)))],
            'upperarm_l': [((1, 0, 0), 22 * s)], 'upperarm_r': [((1, 0, 0), -22 * s)],
            'lowerarm_l': [((1, 0, 0), -20)], 'lowerarm_r': [((1, 0, 0), -20)],
            'spine_01': [((0, 0, 1), 4 * s)], 'spine_03': [((0, 0, 1), -5 * s)],
        }))
    # comemorando: right fist up (locked choice), held.
    nova('comemorando')
    for q, t in ((0, 0.0), (6, 1.0), (10, 0.85), (14, 1.0), (40, 1.0)):
        chave(rig, q, juntar(base, {
            'upperarm_r': [((0, 1, 0), 150 * t)],
            'lowerarm_r': [((0, 1, 0), 40 * t)],
            'lowerarm_l': [((1, 0, 0), -12)],
            'spine_02': [((1, 0, 0), 4 * t)],
            'head': [((1, 0, 0), 6 * t)],
        }))
    # pronto: the anime ready pose (G-Rev art): wide stance, knees a little bent, leaning in,
    # both arms forward at the chest aiming the launcher. Held, breathing.
    nova('pronto')
    ombro = rig.data.bones['upperarm_l'].head_local
    mira = juntar(fechar_maos(rig, {'l': 68, 'r': 62}), mirar(rig, {'r': Vector((-0.03, ombro.y - 0.29, ombro.z - 0.07)), 'l': Vector((0.055, ombro.y - 0.29, ombro.z - 0.08))}, Vector((0, -1, 0))))
    for q in range(0, 61, 10):
        f = math.sin(q / 60 * 2 * math.pi)
        chave(rig, q, juntar(mira, {
            'thigh_l': [((0, 1, 0), -13), ((1, 0, 0), -8)], 'thigh_r': [((0, 1, 0), 13), ((1, 0, 0), -8)],
            'calf_l': [((1, 0, 0), 14 + f)], 'calf_r': [((1, 0, 0), 14 + f)],
            'foot_l': [((0, 1, 0), 10)], 'foot_r': [((0, 1, 0), -10)],
            'spine_02': [((1, 0, 0), 7 + f)],
            'head': [((1, 0, 0), -9)],
        }))
    bpy.context.scene.render.fps = FPS
    rig.animation_data.action = acoes[0]
    return acoes


def preview(rig, png):
    sc = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 50
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.light = 'STUDIO'
    sc.render.resolution_x = 720
    sc.render.resolution_y = 1080
    quadros = []
    for nome, acao, quadro, pos, rot in (
        ('frente', 'parado', 0, (0, -3.6, 0.7), (90, 0, 0)),
        ('lado', 'andando', 6, (3.6, 0, 0.7), (90, 0, 90)),
        ('costas', 'comemorando', 30, (0, 3.6, 0.7), (90, 0, 180)),
        ('pronto', 'pronto', 0, (1.6, -3.2, 0.8), (90, 0, 27)),
        ('pronto-frente', 'pronto', 0, (0, -3.6, 0.7), (90, 0, 0)),
        ('pronto-lado', 'pronto', 0, (3.6, 0, 0.7), (90, 0, 90)),
        ('rosto', 'parado', 0, (0, -1.5, 1.24), (90, 0, 0)),
        ('rosto34', 'parado', 0, (0.95, -1.15, 1.24), (90, 0, 40)),
        ('rostolado', 'parado', 0, (1.5, 0.05, 1.24), (90, 0, 90)),
    ):
        rig.animation_data.action = bpy.data.actions[acao]
        sc.frame_set(quadro)
        cam.location = pos
        cam.location.z *= 1.15  # framing for the 1.55 m body
        cam.rotation_euler = [math.radians(a) for a in rot]
        sc.render.filepath = png.replace('.png', f'-{nome}.png')
        bpy.ops.render.render(write_still=True)
        quadros.append(sc.render.filepath)
    bpy.data.objects.remove(cam)
    return quadros


def main():
    args = argumentos()
    with open(os.path.join(AQUI, 'personagens-3d.json'), encoding='utf-8') as f:
        cfg = json.load(f)[args['slug']]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    corpo, rig = criar_corpo(cfg['corpo'])
    olhos = limpar_corpo(corpo)
    olhos = estilizar(corpo, rig, cfg, olhos)
    cores = cfg['cores']
    nomes = ('pele', 'camiseta', 'jaqueta', 'punho', 'luva', 'calca', 'tenis', 'sola',
             'cabelo', 'bone', 'bone_tras', 'bone_aba', 'gola', 'olho', 'contorno', 'lancador', 'bey', 'boca', 'lingua', 'cabelo_luz')
    mats = {nome: material(nome, cores['gola' if nome == 'punho' else nome]) for nome in nomes}
    vestir(corpo, rig, cfg, {k: mats[k] for k in ('pele', 'camiseta', 'jaqueta', 'punho', 'luva', 'calca', 'tenis', 'sola', 'contorno')})
    acessorios(corpo, rig, cfg, mats, olhos)
    alisar_normais(corpo, ('camiseta', 'jaqueta', 'calca', 'punho'))
    corpo.name = args['slug']
    rig.name = f"{args['slug']}-rig"
    animar(rig)
    tris = sum(len(p.vertices) - 2 for p in corpo.data.polygons)
    print(f'TRIANGULOS {tris}')
    if args['preview']:
        for q in preview(rig, args['preview']):
            print(f'PREVIEW {q}')
    os.makedirs(os.path.dirname(os.path.abspath(args['saida'])), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(args['saida']),
        export_format='GLB',
        export_animations=True,
        export_animation_mode='ACTIONS',
        export_skins=True,
        export_morph=False,
        export_yup=True,
    )
    print(f"EXPORTADO {args['saida']}")


main()
