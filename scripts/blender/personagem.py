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
        pb[f'thigh_{lado}'].scale = (1, e['perna'], 1)
        pb[f'calf_{lado}'].scale = (1, e['perna'], 1)
        for n in ('upperarm', 'lowerarm'):
            pb[f'{n}_{lado}'].scale = (e['braco_espessura'], 1, e['braco_espessura'])
        pb[f'foot_{lado}'].scale = (e['pe'],) * 3
        pb[f'ball_{lado}'].scale = (e['pe'],) * 3
        pb[f'hand_{lado}'].scale = (e['mao'],) * 3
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
        'joelho': osso('calf_l')[0].z,
        'tornozelo': osso('foot_l')[0].z,
    }


def ao_longo(ctx, nome, co):
    """0 at the head of the bone, 1 at its tail."""
    a, b = ctx['osso'](nome)
    eixo = b - a
    return (co - a).dot(eixo) / eixo.length_squared


def regiao(osso, co, ctx, base_pe):
    if osso is None or osso in ('head', 'neck_01') or osso.startswith(DEDOS):
        return 'pele'  # fingerless gloves
    if osso.startswith('hand_'):
        return 'luva'
    if osso.startswith('ball_'):
        return 'sola'  # white toe cap
    if osso.startswith('foot_'):
        return 'sola' if co.z < base_pe + 0.022 else 'tenis'
    if osso.startswith(('thigh_', 'calf_')):
        return 'calca'
    if osso.startswith('upperarm_'):
        return 'jaqueta'
    if osso.startswith('lowerarm_'):
        # Sleeve rolled up to the elbow: white cuff, then the forearm.
        return 'punho' if ao_longo(ctx, osso, co) < ctx['punho'] else 'pele'
    if co.z < ctx['barra_camiseta']:
        return 'calca'
    if co.z < ctx['barra_jaqueta']:
        return 'camiseta'
    if co.y < -0.02 and abs(co.x) < ctx['meia']:
        return 'camiseta'  # the open jacket shows the T-shirt at the front (front is -Y)
    return 'jaqueta'


# How far each piece of clothing sits above the skin, in meters (loose clothes, as in the anime).
VOLUME = {'pele': 0.0, 'luva': 0.004, 'calca': 0.018, 'tenis': 0.02, 'sola': 0.022, 'jaqueta': 0.022, 'punho': 0.024, 'camiseta': 0.02}


def volume(reg, co, ctx):
    v = VOLUME[reg]
    if reg == 'calca' and co.z < ctx['joelho']:
        # Straight, loose jeans: wider toward the shoes.
        t = (ctx['joelho'] - co.z) / max(1e-6, ctx['joelho'] - ctx['tornozelo'])
        v += 0.03 * min(1.0, t)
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
            cy = sum(v.co.y for v, _ in itens) / len(itens)
            eixo = lambda co: Vector((0.0, cy, co.z))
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
    for _ in range(4):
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
                k = 0.85 * (maior - r) / r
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
        ((ctx['meia'], 0, 0), (1, 0, 0), lambda v: tronco(v) and v.co.y < 0),
        ((-ctx['meia'], 0, 0), (1, 0, 0), lambda v: tronco(v) and v.co.y < 0),
    ]
    for lado in 'lr':
        a, b = ctx['osso'](f'lowerarm_{lado}')
        braco = (f'upperarm_{lado}', f'lowerarm_{lado}', f'hand_{lado}')
        cortes.append((a + (b - a) * ctx['punho'], b - a, lambda v, braco=braco: osso(v) in braco))
    for ponto, normal, filtro in cortes:
        faces = [f for f in bm.faces if all(filtro(v) for v in f.verts)]
        geom = list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=ponto, plane_no=normal)
    bm.normal_update()
    base_pe = min(v.co.z for v in bm.verts)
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


def acessorios(corpo, rig, cfg, mats, olhos):
    c, R = cabeca(corpo, olhos)

    def em(u, v, w):
        """Point on the skull: u = side, v = front(-)/back(+), w = up, in skull radii."""
        return c + Vector((u * R.x, v * R.y, w * R.z))

    pecas = []
    cab = {'head': 1.0}

    def mecha(nome, base, ponta, raio, achatar=0.5, ossos=cab, seg=6):
        pecas.append(peca(nome, cone(base, ponta, raio, seg=seg, achatar=achatar), 'cabelo', ossos, mats))

    # Hair volume: a big shell over the skull, open at the face.
    bm = esfera(1.0, Vector(), seg=20, aneis=14)
    for v in bm.verts:
        v.co = em(v.co.x * 1.13, v.co.y * 1.15 + 0.05, v.co.z * 1.1)
    fora = []
    for v in bm.verts:
        w, fr = (v.co.z - c.z) / R.z, (v.co.y - c.y) / R.y
        if (fr < -0.25 and w < 0.62) or w < -0.75 or (fr < 0.3 and w < -0.1):
            fora.append(v)
    bmesh.ops.delete(bm, geom=fora, context='VERTS')
    pecas.append(peca('cabelo', bm, 'cabelo', cab, mats))
    # Messy spikes out of the sides and the back, as in the G-Rev art.
    m = R.x  # spike size follows the head
    for lado in (-1, 1):
        mecha(f'lado_alto{lado}', em(lado * 0.95, 0.0, 0.55), em(lado * 1.75, 0.25, 0.95), m * 0.32)
        mecha(f'lado_meio{lado}', em(lado * 0.98, 0.2, 0.15), em(lado * 1.85, 0.55, 0.05), m * 0.34)
        mecha(f'lado_baixo{lado}', em(lado * 0.95, 0.35, -0.3), em(lado * 1.6, 0.8, -0.65), m * 0.3)
        mecha(f'costeleta{lado}', em(lado * 0.98, -0.35, 0.3), em(lado * 1.02, -0.55, -0.85), m * 0.2)
        mecha(f'tras{lado}', em(lado * 0.5, 0.9, 0.45), em(lado * 0.9, 1.75, 0.6), m * 0.3)
    mecha('topo', em(-0.35, -0.1, 0.95), em(-0.75, 0.2, 1.7), m * 0.28)
    mecha('topo_tras', em(0.0, 0.8, 0.7), em(0.1, 1.7, 1.05), m * 0.3)
    # Long bangs out of the cap's front opening, over the forehead down to the eyes.
    franja = ((-0.65, 0.3, -0.15), (-0.38, 0.0, -0.05), (-0.12, -0.12, 0.05), (0.15, 0.02, 0.0), (0.4, 0.18, 0.1), (0.66, 0.35, 0.2))
    for i, (u, fim, desvio) in enumerate(franja):
        mecha(f'franja{i}', em(u, -0.95, 0.72), em(u * 1.15 + desvio, -1.2, fim), m * 0.26, achatar=0.4)
    # Long spiky ponytail behind, down past the shoulders.
    rabo = cfg['cabelo']['rabo']
    base = em(0, 1.0, -0.15)
    meio = base + Vector((0.01, rabo * 0.25, -rabo * 0.45))
    pesos = {'head': 0.5, 'neck_01': 0.3, 'spine_03': 0.2}
    mecha('rabo', base, base + Vector((0.02, rabo * 0.35, -rabo)), m * 0.42, achatar=0.7, ossos=pesos, seg=8)
    for k, (dx, dz) in enumerate(((-0.05, -0.95), (0.05, -0.85), (0.0, -1.1))):
        mecha(f'rabo_ponta{k}', meio, meio + Vector((dx, rabo * 0.2, rabo * dz * 0.6)), m * 0.2, ossos=pesos)
    # Cap worn backwards: blue crown, red back, bill over the nape.
    bm = esfera(1.0, Vector(), seg=22, aneis=14)
    for v in bm.verts:
        v.co = em(v.co.x * 1.17, v.co.y * 1.2 + 0.05, v.co.z * 1.16)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < c.z + R.z * (0.55 if v.co.y < c.y - R.y * 0.3 else 0.15)], context='VERTS')
    me_bone = bpy.data.meshes.new('bone')
    trás = [f for f in bm.faces if f.calc_center_median().y > c.y + R.y * 0.35]
    for f in bm.faces:
        f.material_index = 1 if f in trás else 0
        f.smooth = True
    bm.to_mesh(me_bone)
    bm.free()
    obj = bpy.data.objects.new('bone', me_bone)
    bpy.context.scene.collection.objects.link(obj)
    me_bone.materials.append(mats['bone'])
    me_bone.materials.append(mats['bone_tras'])
    g = obj.vertex_groups.new(name='head')
    g.add(list(range(len(me_bone.vertices))), 1.0, 'REPLACE')
    pecas.append(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    aba = Matrix.Translation(em(0, 1.25, 0.4)) @ Matrix.Rotation(math.radians(-18), 4, 'X') @ Matrix.Diagonal((R.x * 1.2, R.y * 0.85, 0.007, 1))
    bmesh.ops.transform(bm, matrix=aba, verts=bm.verts)
    pecas.append(peca('bone_aba', bm, 'bone_aba', cab, mats))
    # Big anime eyes (wine red in G-Rev) over the MakeHuman eyeballs, with two highlights.
    t = R.x / 0.075  # sizes were tuned on a 7.5 cm skull radius
    for lado, centro in olhos.items():
        s = 1 if lado == 'l' else -1

        def oval(nome, mat, dy, raio, esc, dx=0.0, dz=0.0, seg=12):
            p = centro + Vector((dx * s, dy, dz)) * t
            pecas.append(peca(nome, esfera(raio * t, p, esc, seg=seg, aneis=max(4, seg - 4)), mat, cab, mats))
        oval(f'olho_{lado}', 'gola', -0.011, 0.0165, (1, 0.35, 1.3))
        oval(f'iris_{lado}', 'olho', -0.0145, 0.0125, (1, 0.3, 1.35), dz=-0.001)
        oval(f'pupila_{lado}', 'contorno', -0.0163, 0.0062, (1, 0.3, 1.35), dz=-0.001, seg=8)
        oval(f'brilho_{lado}', 'gola', -0.0172, 0.0032, (1, 0.3, 1), dx=0.004, dz=0.006, seg=6)
        oval(f'brilho2_{lado}', 'gola', -0.0172, 0.0016, (1, 0.3, 1), dx=-0.004, dz=-0.006, seg=6)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sob = centro + Vector((0, -0.012, 0.027)) * t
        inclina = Matrix.Rotation(math.radians(-12 * s), 4, 'Y')  # a determined frown, higher outside
        bmesh.ops.transform(bm, matrix=Matrix.Translation(sob) @ inclina @ Matrix.Diagonal((0.024 * t, 0.005 * t, 0.0045 * t, 1)), verts=bm.verts)
        pecas.append(peca(f'sobrancelha_{lado}', bm, 'cabelo', cab, mats))
    # Big white popped collar of the jacket.
    pescoco = rig.matrix_world @ rig.data.bones['neck_01'].head_local
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=16, radius1=R.x * 1.05, radius2=R.x * 0.85, depth=R.z * 0.55)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(pescoco + Vector((0, R.y * 0.1, R.z * 0.05))) @ Matrix.Rotation(math.radians(12), 4, 'X'), verts=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < pescoco.y - R.y * 0.75 and abs(v.co.x - pescoco.x) < R.x * 0.35], context='VERTS')
    pecas.append(peca('gola', bm, 'gola', {'spine_03': 0.6, 'neck_01': 0.4}, mats))
    # Launcher in the right hand (grip + body + the bey on the tip), for the anime ready pose.
    mao = rig.matrix_world @ rig.data.bones['hand_r'].tail_local
    for nome, mat, pos, tam in (
        ('lancador', 'lancador', (0, -0.03, 0), (0.035, 0.11, 0.03)),
        ('lancador_cabo', 'lancador', (0, 0.0, -0.035), (0.022, 0.025, 0.06)),
        ('lancador_bey', 'bey', (0, -0.1, 0), (0.045, 0.012, 0.045)),
    ):
        bm = bmesh.new()
        if nome == 'lancador_bey':
            bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=1.0, radius2=1.0, depth=1.0)
            bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(90), 4, 'X'), verts=bm.verts)
        else:
            bmesh.ops.create_cube(bm, size=2.0)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(mao + Vector(pos)) @ Matrix.Diagonal((*tam, 1)), verts=bm.verts)
        pecas.append(peca(nome, bm, mat, {'hand_r': 1.0}, mats))
    # One skinned mesh: joining merges the bone groups by name.
    bpy.ops.object.select_all(action='DESELECT')
    for p in pecas:
        p.select_set(True)
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = corpo
    bpy.ops.object.join()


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


def juntar(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


def animar(rig):
    base = abaixar_bracos(rig)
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
    for q in range(0, 61, 10):
        f = math.sin(q / 60 * 2 * math.pi)
        chave(rig, q, juntar(base, {
            'thigh_l': [((0, 1, 0), -13), ((1, 0, 0), -8)], 'thigh_r': [((0, 1, 0), 13), ((1, 0, 0), -8)],
            'calf_l': [((1, 0, 0), 14 + f)], 'calf_r': [((1, 0, 0), 14 + f)],
            'foot_l': [((0, 1, 0), 10)], 'foot_r': [((0, 1, 0), -10)],
            'spine_02': [((1, 0, 0), 7 + f)],
            'head': [((1, 0, 0), -9)],
            'upperarm_l': [((1, 0, 0), -28), ((0, 0, 1), -10)], 'upperarm_r': [((1, 0, 0), -42), ((0, 0, 1), 12)],
            'lowerarm_l': [((1, 0, 0), -32), ((0, 0, 1), -50)], 'lowerarm_r': [((1, 0, 0), -50), ((0, 0, 1), 24)],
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
    sc.render.resolution_x = 360
    sc.render.resolution_y = 540
    quadros = []
    for nome, acao, quadro, pos, rot in (
        ('frente', 'parado', 0, (0, -3.6, 0.7), (90, 0, 0)),
        ('lado', 'andando', 6, (3.6, 0, 0.7), (90, 0, 90)),
        ('costas', 'comemorando', 30, (0, 3.6, 0.7), (90, 0, 180)),
        ('pronto', 'pronto', 0, (1.6, -3.2, 0.8), (90, 0, 27)),
        ('pronto-frente', 'pronto', 0, (0, -3.6, 0.7), (90, 0, 0)),
        ('pronto-lado', 'pronto', 0, (3.6, 0, 0.7), (90, 0, 90)),
        ('rosto', 'parado', 0, (0, -1.1, 1.42), (90, 0, 0)),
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
             'cabelo', 'bone', 'bone_tras', 'bone_aba', 'gola', 'olho', 'contorno', 'lancador', 'bey')
    mats = {nome: material(nome, cores['gola' if nome == 'punho' else nome]) for nome in nomes}
    vestir(corpo, rig, cfg, {k: mats[k] for k in ('pele', 'camiseta', 'jaqueta', 'punho', 'luva', 'calca', 'tenis', 'sola')})
    acessorios(corpo, rig, cfg, mats, olhos)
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
