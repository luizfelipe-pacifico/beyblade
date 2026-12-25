# Generates a 3D character from scripts/blender/personagens-3d.json (D-059).
# Runs inside Blender (headless), with the MPFB extension installed (D-057):
#   blender -b --python scripts/blender/personagem.py -- --slug tyson-granger \
#       --saida assets/3d/personagens/tyson-granger/tyson-granger.glb [--preview out.png]
# The body comes from MPFB with the game engine rig; clothes are regions of the
# same mesh (painted by the dominant bone and pushed outward), so nothing hides
# under the clothes and nothing clips through; hair, cap and eyes are low poly
# parts skinned to the head bone and joined into the same mesh.
import random
import sys as _sys

import bpy
import numpy as np
import bmesh
import importlib
import json
import math
import os
import sys
from mathutils import Matrix, Quaternion, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
_sys.path.insert(0, AQUI)
_sys.dont_write_bytecode = True
import lancador  # noqa: E402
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


def ruido(n, celulas, semente, m=None, celulas_y=None):
    """Smooth tileable noise, 0 to 1. With m=1 it varies only across (hair strands)."""
    rng = np.random.default_rng(semente)
    m = m or n
    cy = celulas_y or (1 if m == 1 else celulas)
    g = rng.random((cy, celulas))

    def eixo(tam, c):
        x = np.arange(tam) * c / tam
        i = x.astype(int)
        f = x - i
        return i % c, (i + 1) % c, f * f * (3 - 2 * f)
    x0, x1, fx = eixo(n, celulas)
    y0, y1, fy = eixo(m, cy)
    a = g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx
    b = g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx
    return a * (1 - fy[:, None]) + b * fy[:, None]


def pintar(tipo, cores, n=512):
    """Own painted textures (sRGB, tileable): u goes across, v along the piece."""
    rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    base = rgb(cores[0])
    y, x = np.mgrid[0:n, 0:n]
    img = np.tile(base, (n, n, 1))
    if tipo == 'cabelo':
        # Strands in flat tones, plus the jagged band of shine of the anime.
        luz, v = rgb(cores[1]), y / n
        fios = 0.7 * ruido(n, 14, 1, 1) + 0.3 * ruido(n, 40, 2, 1)
        fios = np.repeat(fios, n, 0) + 0.1 * (ruido(n, 7, 3) - 0.5)
        img[fios < 0.36] = base * 0.78
        img[fios < 0.24] = base * 0.55
        meio = 0.4 + 0.16 * (ruido(n, 9, 4, 1) - 0.5)
        meia = 0.02 + 0.13 * ruido(n, 18, 5, 1) ** 2
        faixa = (np.abs(v - meio) < meia) & (np.repeat(ruido(n, 11, 6, 1), n, 0) > 0.5)
        img[faixa] = base * 0.35 + luz * 0.65
        img[(np.abs(v - meio) < meia * 0.45) & faixa] = luz
        img[v < 0.07] = base * 0.5
        return img
    if tipo == 'jeans':
        f = 1 + 0.16 * (ruido(n, 5, 7) - 0.5) + 0.12 * (ruido(n, 60, 8, n, 6) - 0.5)
        f += np.where((x + y) % 10 < 4, -0.07, 0.03)
    elif tipo == 'malha':
        f = 1 + 0.07 * (ruido(n, 4, 9) - 0.5) + np.where(x % 14 < 5, -0.05, 0.015)
    elif tipo == 'lona':
        f = 1 + 0.08 * (ruido(n, 6, 10) - 0.5) + np.where((x // 6 + y // 6) % 2, -0.045, 0.02)
    elif tipo == 'couro':
        f = 1 + 0.22 * (ruido(n, 28, 11) - 0.5) + 0.12 * (ruido(n, 7, 12) - 0.5)
    else:  # tecido
        f = 1 + 0.12 * (ruido(n, 4, 13, n, 7) - 0.5) + 0.06 * (ruido(n, 90, 14) - 0.5) + np.where((x + 2 * y) % 12 < 3, -0.03, 0.01)
    return np.clip(img * f[..., None], 0, 1)


TEXTURAS = {'cabelo': 'cabelo', 'calca': 'lona', 'legging': 'malha', 'faixa': 'malha', 'jaqueta': 'tecido', 'painel': 'tecido', 'tenis': 'lona'}
LADRILHO = 0.24  # meters per texture tile on the clothes


def material(nome, cores, rugosidade=0.75):
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = cor(cores[0])
    bsdf.inputs['Roughness'].default_value = rugosidade
    mat.diffuse_color = cor(cores[0])
    if nome in TEXTURAS:
        n = 512
        rgba = np.ones((n, n, 4), dtype=np.float32)
        rgba[..., :3] = pintar(TEXTURAS[nome], cores, n)
        img = bpy.data.images.new(f'{nome}-textura', n, n)
        img.pixels.foreach_set(rgba.ravel())
        img.pack()
        no = mat.node_tree.nodes.new('ShaderNodeTexImage')
        no.image = img
        mat.node_tree.links.new(no.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def mapear_roupa(corpo):
    """UVs of everything but the hair (its locks bring their own): flat projection in meters
    from the side each face looks at."""
    me = corpo.data
    uv = me.uv_layers['UVMap']
    for f in me.polygons:
        if me.materials[f.material_index].name.startswith('cabelo'):
            continue
        de_lado = abs(f.normal.x) > abs(f.normal.y)
        for li in f.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((co.y if de_lado else co.x) / LADRILHO, co.z / LADRILHO)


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
    olhos = {k: v for k, v in olhos.items() if v is not None}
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
    # The head is ours and has a set height (altura / cabecas): the body fills what is left, so
    # there is always a neck between the shoulders and the chin.
    chao = min((corpo.matrix_world @ v.co).z for v in corpo.data.vertices)
    ombro = (rig.matrix_world @ ossos['upperarm_l'].head_local).z
    q = cfg['cranio']
    k = (cfg['altura'] * (1 - 1 / q['cabecas']) - q['pescoco']) / (ombro - chao)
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
    quadril, joelho = osso('thigh_l')[0].z, osso('calf_l')[0].z
    return {
        'osso': osso,
        'barra_jaqueta': osso('spine_01')[0].z - 0.045,
        'barra_bermuda': joelho + (quadril - joelho) * 0.2,  # just above the knee
        'quadril': quadril,
        'gola': osso('neck_01')[0].z + 0.02,
        'joelho': joelho,
        'tornozelo': osso('foot_l')[0].z,
        'bico': osso('ball_l')[0].y - 0.015,
    }


def ao_longo(ctx, nome, co):
    """0 at the head of the bone, 1 at its tail."""
    a, b = ctx['osso'](nome)
    eixo = b - a
    return (co - a).dot(eixo) / eixo.length_squared


SOLA = 0.025
LINHA = 0.005  # drawn line at the edge of a piece of clothing
MANGA = {'l': 0.9, 'r': 0.06}  # where each sleeve ends along the forearm: one long, one short
FAIXA = (0.66, 0.9)  # sweatband on the bare forearm


def regiao(osso, co, ctx, base_pe):
    if osso == 'neck_01' and co.z < ctx['gola']:
        return 'jaqueta'
    if osso is None or osso in ('head', 'neck_01') or osso.startswith(('hand_', *DEDOS)):
        return 'pele'
    if osso.startswith(('ball_', 'foot_')):
        if co.z > ctx['tornozelo']:
            return 'legging'
        return 'sola' if co.z < base_pe + SOLA or co.y < ctx['bico'] else 'tenis'
    if osso.startswith(('thigh_', 'calf_')):
        return 'calca' if co.z > ctx['barra_bermuda'] else 'legging'
    if osso.startswith(('upperarm_', 'lowerarm_')):
        lado = osso[-1]
        t = ao_longo(ctx, 'lowerarm_' + lado, co)
        if t < MANGA[lado]:
            return 'jaqueta'
        return 'faixa' if lado == 'r' and FAIXA[0] < t < FAIXA[1] else 'pele'
    return 'calca' if co.z < ctx['barra_jaqueta'] else 'jaqueta'


# How far each piece of clothing sits above the skin, in meters (loose clothes, as in the anime).
VOLUME = {'pele': 0.0, 'legging': 0.003, 'faixa': 0.007, 'calca': 0.013, 'tenis': 0.02, 'sola': 0.022, 'jaqueta': 0.018}


def volume(reg, co, ctx):
    v = VOLUME[reg]
    if reg == 'calca' and co.z < ctx['quadril']:
        # Running shorts: they flare toward the hem.
        v += 0.02 * min(1.0, (ctx['quadril'] - co.z) / (ctx['quadril'] - ctx['barra_bermuda']))
    return v


ROUPA_SOLTA = ('jaqueta', 'calca')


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
                    k = 1 + (1 / r - 1) * folga.get(reg, 0.6)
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
            k = folga.get(reg, 0.6)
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
    tronco = [v for v in bm.verts if reg_vert.get(v) == 'jaqueta' and osso(v) in TRONCO]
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
    frente = [v for v in bm.verts if reg_vert.get(v) == 'jaqueta' and osso(v) in TRONCO
              and v.normal.y < -0.35 and v.co.z > ctx['barra_jaqueta'] - 0.01]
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


def painel(bm, ordem, ctx):
    """Diagonal band of the windbreaker, from the right hip to the left shoulder, with drawn
    edges. Cut on the final shape: cutting before draping leaves a zigzag."""
    jaqueta = ordem.index('jaqueta')
    barra, largura, lado = ctx['barra_jaqueta'], 0.075, 0.13
    n = Vector((-0.92, 0, 0.39)).normalized()
    ponto = Vector((-0.045, 0, barra))
    cy = ctx['osso']('spine_03')[0].y
    dentro = lambda f: f.material_index == jaqueta and abs(f.calc_center_median().x) < lado + 0.03
    planos = [(ponto + n * k, n) for k in (-LINHA, 0, largura, largura + LINHA)]
    planos += [(Vector((0, cy, 0)), Vector((0, 1, 0))), (Vector((lado, 0, 0)), Vector((1, 0, 0))), (Vector((-lado, 0, 0)), Vector((1, 0, 0)))]
    for co, no in planos:
        faces = [f for f in bm.faces if dentro(f)]
        geom = list({e for f in faces for e in f.edges}) + list({v for f in faces for v in f.verts}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)
    for f in bm.faces:
        m = f.calc_center_median()
        if f.material_index != jaqueta or m.y > cy or abs(m.x) > lado:
            continue
        d = (m - ponto).dot(n)
        if -LINHA < d < largura + LINHA:
            f.material_index = ordem.index('painel' if 0 < d < largura else 'contorno')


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
        ((0, 0, ctx['barra_jaqueta']), (0, 0, 1), lambda v: tronco(v) or (osso(v) or '').startswith('thigh_')),
        ((0, 0, ctx['barra_bermuda']), (0, 0, 1), lambda v: (osso(v) or '').startswith(('thigh_', 'calf_'))),
    ]
    base_pe = min(v.co.z for v in bm.verts)
    pe = lambda v: (osso(v) or '').startswith(('foot_', 'ball_'))
    cortes += [((0, 0, base_pe + SOLA), (0, 0, 1), pe), ((0, ctx['bico'], 0), (0, 1, 0), pe)]
    for lado in 'lr':
        a, b = ctx['osso'](f'lowerarm_{lado}')
        braco = (f'upperarm_{lado}', f'lowerarm_{lado}', f'hand_{lado}')
        for t in ((MANGA['r'], *FAIXA) if lado == 'r' else (MANGA['l'],)):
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
    painel(bm, ordem, ctx)
    # Hems hang free over what is below, instead of being the same skin in another color.
    ix = ordem.index
    barra_solta(bm, {ix('jaqueta'), ix('painel'), ix('contorno')}, {ix('calca')}, ix('jaqueta'), ix('contorno'), lambda co: abs(co.z - ctx['barra_jaqueta']) < 0.05, 0.03, 0.014)
    for lado in (-1, 1):
        barra_solta(bm, {ix('calca')}, {ix('legging')}, ix('calca'), ix('contorno'), lambda co, lado=lado: co.x * lado > 0 and abs(co.z - ctx['barra_bermuda']) < 0.05, 0.025, 0.012)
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


class Cranio:
    """Skull built from documented human proportions (proporcoes.json), in units of half the face
    width (W): cephalic index -> length, facial index -> face height, gonial ratio -> jaw corners.
    The anime only shortens the face (`rosto`). The features are drawn on its surface."""

    def __init__(self, c, altura, q, prop):
        cm = prop['cm']
        w = cm['largura_rosto'] / 2
        self.q = q
        self.larg = cm['largura_cranio'] / 2 / w
        self.comp = self.larg / (prop['indice_cefalico'][q['cefalico']]['valor'] / 100)
        nuca = cm['orelha_a_nuca'] / (cm['orelha_a_nuca'] + cm['orelha_ao_nariz'])
        self.tras, self.frente_y = 2 * self.comp * nuca, -2 * self.comp * (1 - nuca)
        rosto = 2 * prop['indice_facial'][q['facial']]['valor'] / 100  # sellion to chin
        pupila = 0.08  # the pupils are a little below the sellion
        self.baixo = (rosto - pupila) * q['rosto']
        self.alto = (cm['altura_cabeca'] - cm['altura_rosto_inferior']) / w + pupila
        self.W = altura / (self.baixo + self.alto)
        self.c = Vector((c.x, c.y, c.z))  # between the ears, at eye height
        g, k, f, t = q['gonio'], q['queixo'], self.frente_y, self.tras
        # By depth below the eyes (0) down to the chin (1): half width, front, back and the
        # depth of the widest point. The jaw corner is at 0.62, at the height of the mouth.
        self.t_larg = [(0, 1.02), (0.2, 1.0), (0.42, 0.89), (0.62, g), (0.8, (g + k) / 2 * 1.02), (0.93, k * 1.22), (1, k)]
        self.t_frente = [(0, f * 0.97), (0.35, f * 0.97), (0.6, f * 0.96), (0.8, f * 0.955), (1, f * 0.92)]
        self.t_tras = [(0, t * 0.93), (0.25, t * 0.68), (0.45, t * 0.36), (0.62, t * 0.1), (0.8, f * 0.35), (1, f * 0.68)]
        self.t_meio = [(0, 0.0), (0.4, f * 0.07), (0.62, f * 0.18), (0.8, f * 0.5), (1, f * 0.78)]

    def anel(self, t):
        """Half width, front, back, widest depth and height of the section at t (-1 top, 0 eyes, 1 chin)."""
        if t >= 0:
            return curva(self.t_larg, t), curva(self.t_frente, t), curva(self.t_tras, t), curva(self.t_meio, t), -t * self.baixo
        n = -t

        def arco(meio, expo):
            return max(0.0, 1 - max(0.0, (n - meio) / (1 - meio)) ** expo) ** (1 / expo)
        cresce = min(1.0, n / 0.38)
        cresce = cresce * cresce * (3 - 2 * cresce)
        larg = (1.02 + (self.larg - 1.02) * cresce) * arco(0.38, 2.1)
        return (larg, self.frente_y * (0.97 + 0.03 * cresce) * arco(0.3, 2.2),
                self.tras * (0.93 + 0.07 * cresce) * arco(0.25, 2.2), 0.0, n * self.alto)

    E = 0.86  # flatter than an ellipse: the front of a face is a plane that turns at the cheekbones

    def ponto(self, t, phi):
        """phi: 0 front, pi back."""
        larg, frente, tras, meio, z = self.anel(t)
        co, se = math.cos(phi), math.sin(phi)
        y = meio + (frente - meio if co > 0 else tras - meio) * abs(co) ** self.E
        return self.c + Vector((math.copysign(abs(se) ** self.E, se) * larg, y, z)) * self.W

    def frente(self, x, z):
        """Point on the front surface at (x, z), in W from the eye line."""
        t = max(-0.98, min(1.0, -z / self.alto if z > 0 else -z / self.baixo))
        larg = self.anel(t)[0]
        se = max(-1.0, min(1.0, x / larg))
        return self.ponto(t, math.asin(math.copysign(abs(se) ** (1 / self.E), se)))

    def malha(self, seg=32):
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
        return self.frente(x, z) + Vector((0, -0.0014 * camada, 0))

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


def mecha_curva(base, controle, ponta, largura, fora, espessura=0.45, partes=6, seg=8, u0=0.0):
    """Lock of hair: a flattened tube with ridges along a curve that ends in a point. `fora` is
    where the flat side looks. The UVs run along the lock, so the strands of the texture do too."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    aneis = []
    for i in range(partes):
        t = i / partes
        p = base * (1 - t) ** 2 + controle * 2 * t * (1 - t) + ponta * t * t
        tang = ((controle - base) * (1 - t) + (ponta - controle) * t).normalized()
        lado = tang.cross(fora).normalized()
        face = lado.cross(tang).normalized()
        r = largura / 2 * (1 - t ** 1.7)
        aneis.append([bm.verts.new(p + (lado * math.cos(a) + face * espessura * math.sin(a)) * r * (1.0 if k % 2 == 0 else 0.84))
                      for k, a in ((k, 2 * math.pi * k / seg) for k in range(seg))])
    bico = bm.verts.new(ponta)
    vao = 0.6 / seg

    def face_(vs, uvs):
        f = bm.faces.new(vs)
        for l, c in zip(f.loops, uvs):
            l[uv].uv = c
    for i, (a, b) in enumerate(zip(aneis, aneis[1:])):
        for k in range(seg):
            j = (k + 1) % seg
            face_((a[k], a[j], b[j], b[k]), ((u0 + k * vao, i / partes), (u0 + (k + 1) * vao, i / partes), (u0 + (k + 1) * vao, (i + 1) / partes), (u0 + k * vao, (i + 1) / partes)))
    for k in range(seg):
        face_((aneis[-1][k], aneis[-1][(k + 1) % seg], bico), ((u0 + k * vao, 1 - 1 / partes), (u0 + (k + 1) * vao, 1 - 1 / partes), (u0 + (k + 0.5) * vao, 1)))
    face_(aneis[0][::-1], [(u0, 0)] * seg)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


class Costura:
    """Seams, folds and pockets: pen strokes laid on the finished clothes, following the body."""

    def __init__(self, corpo, rig, por_objeto):
        from mathutils.bvhtree import BVHTree
        self.corpo, self.rig, self.sair = corpo, rig, por_objeto
        me = corpo.data
        self.bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices[:] for p in me.polygons])
        self.nomes = {g.index: g.name for g in corpo.vertex_groups}

    def reto(self, x, z, de=-1):
        """Point of the clothes seen from the front (de=-1) or the back (1)."""
        return self.bvh.ray_cast(Vector((x, de, z)), Vector((0, -de, 0)))

    def no_osso(self, osso, t, graus):
        """Point around a limb: 0 = front, 90 = outer side."""
        b = self.rig.data.bones[osso]
        lado = 1 if osso.endswith('_l') else -1
        a, d = b.head_local, b.tail_local - b.head_local
        eixo = d.normalized()
        fr = (Vector((0, -1, 0)) - eixo * -eixo.y).normalized()
        la = eixo.cross(fr)
        if la.x * lado < 0:
            la.negate()
        r = fr * math.cos(math.radians(graus)) + la * math.sin(math.radians(graus))
        p = a + d * t
        return self.bvh.ray_cast(p + r * 0.16, -r)

    def traco(self, nome, acertos, largura, mat, afina=True):
        acertos = [h for h in acertos if h[0] is not None]
        if len(acertos) < 2:
            return
        bm = bmesh.new()
        me, pares, donos = self.corpo.data, [], []
        n = len(acertos)
        for i, (p, nor, idx, _) in enumerate(acertos):
            tang = (acertos[min(n - 1, i + 1)][0] - acertos[max(0, i - 1)][0]).normalized()
            lado = tang.cross(nor).normalized()
            larg = largura / 2 * (max(0.12, math.sin(math.pi * (i + 0.35) / (n - 0.3))) if afina else 1)
            pares.append([bm.verts.new(p + nor * 0.0022 + lado * k * larg) for k in (1, -1)])
            v = min(me.polygons[idx].vertices, key=lambda j: (me.vertices[j].co - p).length)
            donos += [v, v]
        for (a, b), (c, d) in zip(pares, pares[1:]):
            f = bm.faces.new((a, c, d, b))
            f.normal_update()
        for i, f in enumerate(bm.faces):
            if f.normal.dot(acertos[i][1]) < 0:
                f.normal_flip()
        obj = self.sair(nome, bm, mat)
        for i, v in enumerate(donos):
            for g in me.vertices[v].groups:
                nome_g = self.nomes[g.group]
                vg = obj.vertex_groups.get(nome_g) or obj.vertex_groups.new(name=nome_g)
                vg.add([i], g.weight, 'REPLACE')


def costuras(co, ctx):
    """The drawn detail of the outfit."""
    lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
    hem = ctx['barra_jaqueta']
    for s, l in ((1, 'l'), (-1, 'r')):
        # Shorts: side stripe, pocket and folds from the hip.
        co.traco(f'faixa_bermuda_{l}', [co.no_osso(f'thigh_{l}', t, 90) for t in lin(0.1, 0.74, 10)], 0.012, 'faixa', False)
        co.traco(f'bolso_{l}', [co.no_osso(f'thigh_{l}', t, 60 + 60 * (t - 0.14)) for t in lin(0.14, 0.34, 6)], 0.004, 'calca_linha', False)
        for i, (t0, t1, g0, g1) in enumerate(((0.16, 0.26, -40, 15), (0.3, 0.36, -45, 5), (0.52, 0.62, 45, 10), (0.6, 0.7, -30, -5))):
            co.traco(f'dobra_bermuda{i}_{l}', [co.no_osso(f'thigh_{l}', a, b) for a, b in zip(lin(t0, t1, 7), lin(g0, g1, 7))], 0.006, 'calca_linha')
        # Leggings: a stripe that turns around the calf.
        co.traco(f'listra_{l}', [co.no_osso(f'calf_{l}', t, 110 - 75 * t) for t in lin(0.06, 0.86, 14)], 0.011, 'faixa', False)
        # Windbreaker: armhole, welt pocket, elbow folds.
        co.traco(f'cava_{l}', [co.no_osso(f'upperarm_{l}', 0.16 + 0.05 * math.cos(math.radians(g)), g) for g in range(-70, 251, 20)], 0.0035, 'jaqueta_linha', False)
        co.traco(f'bolso_jaqueta_{l}', [co.reto(s * (0.07 + 0.024 * t), hem + 0.05 + 0.06 * t) for t in lin(0, 1, 5)], 0.005, 'jaqueta_linha', False)
        for i, (t0, t1, g0, g1) in enumerate(((0.45, 0.54, -40, 30), (0.64, 0.74, 40, -35), (0.82, 0.86, -50, 20))):
            co.traco(f'dobra_manga{i}_{l}', [co.no_osso(f'upperarm_{l}', a, b) for a, b in zip(lin(t0, t1, 6), lin(g0, g1, 6))], 0.006, 'jaqueta_linha')
    for i, t in enumerate((0.3, 0.55, 0.86)):  # folds and cuff of the long sleeve
        co.traco(f'manga{i}', [co.no_osso('lowerarm_l', t + (0.03 * math.sin(g / 40) if i < 2 else 0), g) for g in (range(-60, 61, 15) if i < 2 else range(0, 361, 24))], 0.005, 'jaqueta_linha', i < 2)
    # Back: a yoke and a reflective chevron.
    co.traco('pala', [co.reto(x, hem + 0.3 - 0.8 * x * x, 1) for x in lin(-0.1, 0.1, 12)], 0.0035, 'jaqueta_linha', False)
    for i in range(2):
        co.traco(f'divisa{i}', [co.reto(x, hem + 0.17 + 0.045 * i - 0.6 * abs(x), 1) for x in lin(-0.065, 0.065, 11)], 0.014, 'painel', False)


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
        from mathutils.bvhtree import BVHTree
        arv = BVHTree.FromBMesh(lingua)
        por(f'lingua_{lado}', lingua, 'sola', peso)
        for i, f in enumerate((0.33, 0.41, 0.49)):
            y = y0 + comp * f
            alvo = arv.ray_cast(Vector((meio(y), y, 1)), Vector((0, 0, -1)))[0]
            if alvo is not None:
                fio = esfera(1.0, alvo, (comp * 0.115, comp * 0.02, comp * 0.018), seg=8, aneis=5)
                por(f'cadarco{i}_{lado}', fio, 'cadarco', peso)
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


def tirar_cabeca(corpo, gola):
    """Removes the realistic head and the neck above the T-shirt."""
    dom = osso_dominante(corpo)
    idx = {i for i, o in enumerate(dom) if o == 'head'}
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    bm.verts.ensure_lookup_table()
    cabeca_ = [bm.verts[i] for i in idx]
    limite = gola + 0.02
    bmesh.ops.delete(bm, geom=cabeca_ + [bm.verts[i] for i, o in enumerate(dom) if o == 'neck_01' and bm.verts[i].co.z > limite], context='VERTS')
    bm.to_mesh(corpo.data)
    bm.free()


def acessorios(corpo, rig, cfg, mats, prop):
    q = cfg['cranio']
    ossos = rig.data.bones
    pescoco = ossos['neck_01'].head_local.copy()
    tirar_cabeca(corpo, pescoco.z)
    altura = cfg['altura'] / q['cabecas']
    queixo = ossos['upperarm_l'].head_local.z + q['pescoco']
    rosto = Cranio(Vector((0, ossos['head'].head_local.y - 0.008, 0)), altura, q, prop)
    rosto.c.z = queixo + rosto.baixo * rosto.W
    c, W = rosto.c, rosto.W
    R = Vector((rosto.larg, rosto.comp, rosto.alto)) * W
    print(f'MEDIDAS cabeca {altura:.3f} rosto {2 * W:.3f} queixo {queixo:.3f} topo {c.z + R.z:.3f} '
          f'ombros {2 * ossos["upperarm_l"].head_local.x:.3f} pescoco01 {pescoco.z:.3f} punho {(ossos["hand_l"].tail_local - ossos["hand_l"].head_local).length:.3f}')

    def em(u, v, w):
        """Point on the skull: u = side, v = front(-)/back(+), w = up, in skull radii."""
        return c + Vector((u * R.x, v * R.y, w * R.z))

    pecas = []
    cab = {'head': 1.0}

    def por(nome, bm, mat, ossos=cab):
        pecas.append(peca(nome, bm, mat, ossos, mats))

    def mecha(nome, base, controle, ponta, largura, espessura=0.45, ossos=cab, fora=None):
        b, k, p = em(*base), em(*controle), em(*ponta)
        fora = fora or (k - c).normalized()
        rng = random.Random(nome)
        larg = largura * R.x
        por(nome, mecha_curva(b, k, p, larg, fora, espessura, u0=rng.random()), 'cabelo', ossos)
        # Thinner locks split from the main one, so the tip is a bunch of points and not a horn.
        lateral = (p - b).cross(fora).normalized()
        for i, lado in enumerate((-1, 1, rng.choice((-1, 1)))):
            abre = lado * larg * rng.uniform(0.28, 0.5)
            por(f'{nome}_{i}', mecha_curva(
                b + lateral * abre * 0.5, k + lateral * abre * 0.9 + fora * larg * 0.1 * i,
                k.lerp(p, rng.uniform(0.55, 0.9)) + lateral * abre * rng.uniform(1.2, 1.9),
                larg * rng.uniform(0.38, 0.55), fora, espessura, partes=5, seg=6, u0=rng.random()), 'cabelo', ossos)

    tenis(corpo, rig, por)
    por('cabeca', rosto.malha(), 'pele')
    # Neck: from inside the collar up into the skull.
    raio = W * 0.6
    ini, fim = pescoco + Vector((0, 0, -0.03)), Vector((0, c.y + W * 0.1, c.z - W * 0.35))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=18, radius1=raio * 1.1, radius2=raio * 0.95, depth=(fim - ini).length)
    giro = Vector((0, 0, 1)).rotation_difference((fim - ini).normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((ini + fim) / 2) @ giro, verts=bm.verts)
    por('pescoco', bm, 'pele', {'neck_01': 0.7, 'head': 0.3})
    for lado in (-1, 1):
        # From the brow to the base of the nose, at the tragion (the origin of the skull).
        centro = c + Vector((lado * 1.06, -0.02, -0.16)) * W
        por(f'orelha{lado}', esfera(1.0, centro, (W * 0.13, W * 0.24, W * 0.36), seg=12, aneis=9), 'pele')
        por(f'orelha_dentro{lado}', esfera(1.0, centro + Vector((lado * 0.05, -0.06, 0.02)) * W, (W * 0.1, W * 0.15, W * 0.23), seg=10, aneis=7), 'pele_sombra')

    # Face drawn on the surface (units: skull half width, from the eye line).
    for s in (-1, 1):
        ex, k = 0.5, 0.86
        branco = [(s * (ex + dx * 1.12), dz * k) for dx, dz in (
            (-0.21, -0.04), (-0.2, 0.08), (-0.1, 0.18), (0.05, 0.25), (0.18, 0.22), (0.24, 0.08),
            (0.21, -0.1), (0.12, -0.22), (-0.02, -0.26), (-0.14, -0.2))]
        por(f'olho{s}', rosto.mancha(branco, 1), 'gola')
        por(f'iris_borda{s}', rosto.mancha(elipse(s * (ex - 0.01), -0.02 * k, 0.145 * k, 0.215 * k), 2), 'contorno')
        por(f'iris{s}', rosto.mancha(elipse(s * (ex - 0.01), -0.035 * k, 0.12 * k, 0.185 * k), 3), 'olho')
        por(f'iris_luz{s}', rosto.mancha(elipse(s * (ex - 0.01), -0.13, 0.085, 0.07, 12), 4), 'iris_luz')
        por(f'pupila{s}', rosto.mancha(elipse(s * (ex - 0.01), 0.0 * k, 0.065 * k, 0.11 * k, 12), 5), 'contorno')
        # The highlights are on the same side in both eyes: there is one light.
        por(f'brilho{s}', rosto.mancha(elipse(s * (ex - 0.01) - 0.055, 0.07 * k, 0.05 * k, 0.065 * k, 10), 6), 'gola')
        por(f'brilho2{s}', rosto.mancha(elipse(s * (ex - 0.01) + 0.055, -0.1 * k, 0.025 * k, 0.035 * k, 8), 6), 'gola')
        cilio = [(s * (ex + dx * 1.12), dz * k) for dx, dz in ((-0.25, 0.02), (-0.2, 0.1), (-0.1, 0.19), (0.05, 0.265), (0.18, 0.24), (0.26, 0.11))]
        por(f'cilio{s}', rosto.traco(cilio, (0.03, 0.07, 0.08, 0.08, 0.07, 0.02), 7), 'contorno')
        baixo = [(s * (ex + dx * 1.12), dz * k) for dx, dz in ((-0.08, -0.25), (0.03, -0.265), (0.14, -0.21))]
        por(f'cilio_baixo{s}', rosto.traco(baixo, (0.01, 0.028, 0.01), 7), 'contorno')
        # Straight brows, one a little higher: a confident look.
        alto = 0.06 if s > 0 else 0.0
        sobr = [(s * (ex + dx * 1.12), dz + alto) for dx, dz in ((-0.24, 0.33), (-0.05, 0.39), (0.14, 0.41), (0.3, 0.33))]
        por(f'sobrancelha{s}', rosto.traco(sobr, (0.05, 0.085, 0.075, 0.02), 7), 'raspado')
        palpebra = [(s * (ex + dx * 1.12), dz) for dx, dz in ((-0.12, 0.27), (0.04, 0.335), (0.17, 0.315))]
        por(f'palpebra{s}', rosto.traco(palpebra, (0.008, 0.02, 0.008), 1), 'contorno')
    # Nose: the sharp wedge of shadow of the anime; its base at 44% of the face, as measured.
    por('nariz', rosto.mancha([(0.035, -0.36), (0.075, -0.52), (-0.05, -0.555), (0.02, -0.48)], 1), 'contorno')
    por('labio', rosto.traco([(-0.07, -1.075), (0.01, -1.09), (0.08, -1.07)], (0.01, 0.022, 0.01), 1), 'pele_sombra')
    # Closed crooked smile, higher on one side, and freckles.
    por('boca', rosto.traco([(-0.17, -0.8), (-0.05, -0.835), (0.09, -0.815), (0.2, -0.735)], (0.015, 0.03, 0.032, 0.02), 1), 'boca')
    por('covinha', rosto.traco([(0.225, -0.69), (0.245, -0.74), (0.235, -0.79)], (0.008, 0.018, 0.008), 1), 'pele_sombra')
    for i, (x, z) in enumerate(((0.36, -0.4), (0.47, -0.46), (0.58, -0.4), (-0.36, -0.42), (-0.48, -0.46), (-0.57, -0.39))):
        por(f'sarda{i}', rosto.mancha(elipse(x, z, 0.018, 0.016, 8), 1), 'pele_sombra')

    # Undercut: a shaved shell all around, long copper hair combed over to the left (+x).
    def casca(nome, mat, folga, tira, seg=56, linhas=30):
        """Hair lying on the real surface of the skull, `folga` (in W) above it."""
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new('UVMap')
        ts = [-0.995 + 1.45 * i / linhas for i in range(linhas + 1)]
        eixo = c + Vector((0, 0, W * 0.2))
        testa = lambda u: 0.56 - 0.16 * u * u - 0.22 * max(0.0, abs(u) - 0.6)
        acima = lambda p: p + (p - eixo).normalized() * folga * W
        aneis, angulo = [], {}
        for t in ts:
            aneis.append([bm.verts.new(acima(rosto.ponto(t, 2 * math.pi * i / seg))) for i in range(seg)])
            angulo.update({v: 2 * math.pi * i / seg for i, v in enumerate(aneis[-1])})
        for a, b in zip(aneis, aneis[1:]):
            for i in range(seg):
                f = bm.faces.new((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]))
                m = f.calc_center_median() - c
                u, fr, w = m.x / R.x, m.y / R.y, m.z / R.z
                # Forehead line, around the ear and down to the nape.
                fora = w < testa(u) if fr < -0.45 else w < 0.02 if fr < 0.2 else w < -0.2 - 0.2 * fr
                if fora or tira(u, fr, w):
                    bm.faces.remove(f)
                    continue
                for l in f.loops:
                    d = l.vert.co - c
                    l[uv].uv = (d.y / R.y * 1.2, 0.5 - d.x / R.x * 0.4)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        # The forehead line follows a curve, instead of the steps of the grid.
        for v in bm.verts:
            u, fr, w = (v.co.x - c.x) / R.x, (v.co.y - c.y) / R.y, (v.co.z - c.z) / R.z
            if v.is_boundary and fr < -0.4 and abs(w - testa(u)) < 0.12:
                v.co = acima(rosto.ponto(-testa(u), angulo[v]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum((f.calc_center_median() - eixo).dot(f.normal) for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        por(nome, bm, mat)
    casca('raspado', 'raspado', 0.025, lambda u, fr, w: False)
    casca('cabelo', 'cabelo', 0.1, lambda u, fr, w: u < -0.4 or (w < 0.1 and u < 0.35))
    # Three layers of locks from the parting to the left, from the forehead to the crown.
    for i, v in enumerate((-0.82, -0.55, -0.25, 0.08, 0.42, 0.74)):
        alto = 1 - 0.35 * max(0.0, v)
        mecha(f'topo{i}', (-0.5, v, 0.78 - 0.12 * abs(v)), (0.2, v * 1.12 - 0.08, 1.52 * alto), (1.3, v * 1.05 + 0.05, 0.72 * alto), 0.62, 0.4)
        mecha(f'meio{i}', (0.05, v, 0.92 - 0.2 * abs(v)), (0.85, v * 1.1, 1.22 * alto), (1.42, v + 0.18, 0.2), 0.56, 0.38)
        if v > -0.6:
            mecha(f'lado{i}', (0.72, v, 0.55), (1.2, v * 1.1, 0.42), (1.16, v + 0.22, -0.3 - 0.12 * (i % 2)), 0.5, 0.32, fora=Vector((1, 0, 0)))
    # Fringe swept off the forehead, and two rebel locks at the parting.
    mecha('franja0', (-0.45, -0.8, 0.74), (0.05, -1.42, 1.0), (0.72, -1.2, 0.2), 0.6, 0.38)
    mecha('franja1', (-0.1, -0.86, 0.76), (0.5, -1.4, 0.8), (1.02, -1.02, -0.05), 0.55, 0.36)
    mecha('franja2', (-0.48, -0.78, 0.7), (-0.3, -1.32, 0.82), (0.22, -1.24, 0.3), 0.42, 0.36)
    mecha('rebelde0', (-0.38, -0.3, 0.92), (-0.3, -0.45, 1.4), (0.12, -0.5, 1.62), 0.3, 0.45)
    mecha('rebelde1', (-0.3, 0.3, 0.92), (-0.15, 0.4, 1.35), (0.35, 0.62, 1.5), 0.3, 0.45)
    for i, u in enumerate((-0.2, 0.12, 0.42, 0.7)):
        mecha(f'nuca{i}', (u, 0.78, 0.3), (u * 1.1, 1.18, 0.0), (u * 1.2 + 0.08, 0.98, -0.62 + 0.08 * (i % 2)), 0.5, 0.35, fora=Vector((0, 1, 0)))
    for i, (u, w) in enumerate(((-0.3, 0.72), (0.05, 0.8), (0.4, 0.72), (0.7, 0.5))):  # crown, falling over the back
        mecha(f'coroa{i}', (u, 0.55, w), (u * 1.15 + 0.05, 1.3, w * 0.85), (u * 1.2 + 0.12, 1.3, -0.12), 0.6, 0.38, fora=Vector((0, 1, 0.3)).normalized())
    # Two lines shaved into the bare side.
    for i in range(2):
        bm = bmesh.new()
        pares = []
        for j in range(8):
            a = math.radians(-52 - 9 * j)  # from the temple back
            t = -0.44 + 0.02 * j + 0.1 * i
            pares.append([bm.verts.new((q := rosto.ponto(t + k, a)) + (q - c).normalized() * W * 0.045) for k in (-0.016, 0.016)])
        for a, b in zip(pares, pares[1:]):
            f = bm.faces.new((a[0], b[0], b[1], a[1]))
            f.normal_update()
            if f.normal.x > 0:
                f.normal_flip()
        por(f'risco{i}', bm, 'pele')
    # Stand collar, higher on the left, zipped off center; cream inside.
    n = 28
    for nome, mat, folga, avesso in (('gola_fora', 'jaqueta', 0.0, False), ('gola_dentro', 'painel', 0.004, True)):
        bm = bmesh.new()
        aneis = []
        for raio_, alt in ((1.0, -0.4), (0.92, -0.08), (0.88, 0.2), (0.93, 0.5)):
            anel = []
            for i in range(n + 1):
                a = math.radians(-24 + 354 * i / n)  # 0 = front, 90 = left (+x)
                sobe = 1 + 0.35 * math.sin(a)
                r = W * raio_ - folga
                anel.append(bm.verts.new(pescoco + Vector((math.sin(a) * r, -math.cos(a) * r * 0.95, W * (alt * sobe if alt > 0 else alt) - folga * 0.5))))
            aneis.append(anel)
        for a_, b_ in zip(aneis, aneis[1:]):
            for i in range(n):
                bm.faces.new((a_[i], a_[i + 1], b_[i + 1], b_[i]))
        bm.normal_update()
        for f in bm.faces:
            d = f.calc_center_median() - pescoco
            if (f.normal.x * d.x + f.normal.y * d.y < 0) != avesso:
                f.normal_flip()
        pecas.append(peca(nome, bm, mat, {'spine_03': 0.75, 'neck_01': 0.25}, mats))
    costuras(Costura(corpo, rig, lambda nome, bm, mat: (pecas.append(peca(nome, bm, mat, {}, mats)) or pecas[-1])), contexto_roupa(rig, cfg))
    # Launcher held by the grip in the right hand. The bey has a bone of its own, so it can go
    # from the left hand to the launcher (clip `preparo`).
    base = base_lancador(rig)
    ossos_da_bey(rig, base)
    itens = [(n, m, bm, 'hand_r') for n, m, bm in lancador.pecas()]
    for nome, mat, z, r, h in (('bey_disco', 'lancador', -0.034, 0.04, 0.006), ('bey_anel', 'bey', -0.026, 0.031, 0.004), ('bey_ponta', 'contorno', -0.047, 0.01, 0.009)):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r * (0.5 if nome == 'bey_ponta' else 1), radius2=r, depth=2 * h)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector((0, -0.06, z))), verts=bm.verts)
        itens.append((nome, mat, bm, 'bey'))
    for nome, mat, bm, osso in itens:
        bmesh.ops.transform(bm, matrix=base, verts=bm.verts)
        pecas.append(peca(nome, bm, mat, {osso: 1.0}, mats))
    while corpo.data.uv_layers:
        corpo.data.uv_layers.remove(corpo.data.uv_layers[0])
    corpo.data.uv_layers.new(name='UVMap')
    # One skinned mesh: joining merges the bone groups by name.
    bpy.ops.object.select_all(action='DESELECT')
    for p in pecas:
        p.select_set(True)
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = corpo
    for p in pecas:
        if 'UVMap' not in p.data.uv_layers:
            p.data.uv_layers.new(name='UVMap')
    bpy.ops.object.join()
    corpo.data.uv_layers.active = corpo.data.uv_layers['UVMap']
    corpo.data.uv_layers['UVMap'].active_render = True
    mapear_roupa(corpo)


def alisar_normais(corpo, nomes):
    """Cel shading turns every bump of the normals into a stain. The cloth keeps its shape and
    gets normals averaged with its neighbors, so light and shadow meet in one clean line."""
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


BEY = Vector((0, -0.06, -0.034))  # docked bey, in the launcher
ALCA = Vector((0.094, -0.043, 0.006))  # pull loop of the winder, in the launcher


def palma(rig, lado):
    """(center, normal out of the palm, across toward the index, fingers) of a hand at rest."""
    o = rig.data.bones
    m, dedo0 = o[f'hand_{lado}'].head_local, o[f'middle_01_{lado}'].head_local
    dedos = (dedo0 - m).normalized()
    atraves = o[f'index_01_{lado}'].head_local - o[f'pinky_01_{lado}'].head_local
    atraves = (atraves - dedos * atraves.dot(dedos)).normalized()
    n = atraves.cross(dedos).normalized()
    if n.z > 0:  # at rest (A-pose) the palms face down
        n.negate()
    return m.lerp(dedo0, 0.75), n, atraves, dedos


def base_lancador(rig):
    """Launcher frame at rest: aims along the fingers, grip across the palm."""
    centro, n, cima, frente = palma(rig, 'r')
    tras = -frente
    m = Matrix((tras.cross(cima), tras, cima)).transposed().to_4x4()
    return Matrix.Translation(centro + n * 0.022 + cima * 0.012) @ m


def ossos_da_bey(rig, base):
    selecionar(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = rig.data.edit_bones
    b = eb.new('bey')
    b.head, b.tail = base @ BEY, base @ (BEY + Vector((0, 0, 0.05)))
    b.parent = eb['hand_r']
    bpy.ops.object.mode_set(mode='OBJECT')


def bey_na_palma(rig, base):
    """Rest space transform that takes the docked bey to the left palm, top side up."""
    centro, n, _, _ = palma(rig, 'l')
    giro = (base.to_3x3() @ Vector((0, 0, 1))).rotation_difference(n).to_matrix().to_4x4()
    return Matrix.Translation(centro + n * 0.03) @ giro @ Matrix.Translation(-(base @ BEY))


def guardar_bey(rig, quadros, na_palma):
    """Keys the bey bone: following the left hand, or docked (identity)."""
    # Bones without keys keep the pose of the previous clip: back to rest before measuring.
    for osso in rig.pose.bones:
        osso.matrix_basis = Matrix()
    pb = rig.pose.bones['bey']
    pb.rotation_mode = 'QUATERNION'
    antes = None
    for q, na_mao in quadros:
        bpy.context.scene.frame_set(q)
        if na_mao:
            mao = rig.pose.bones['hand_l']
            alvo = mao.matrix @ mao.bone.matrix_local.inverted() @ na_palma @ pb.bone.matrix_local
            pai = pb.parent
            local = (pai.matrix @ pai.bone.matrix_local.inverted() @ pb.bone.matrix_local).inverted() @ alvo
        else:
            local = Matrix()
        loc, rot, _ = local.decompose()
        if antes and antes.dot(rot) < 0:
            rot.negate()
        antes = rot
        pb.location, pb.rotation_quaternion = loc, rot
        pb.keyframe_insert('location', frame=q)
        pb.keyframe_insert('rotation_quaternion', frame=q)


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
        novo = rest.inverted() @ mundo @ rest
        if pb.rotation_quaternion.dot(novo) < 0:
            novo.negate()  # same side as the last key, or the in-betweens go the long way around
        pb.rotation_quaternion = novo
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


def giro_da_mao(rig, lado, dedos, normal):
    """Rotation of a hand from rest: fingers toward `dedos`, palm facing `normal`."""
    _, n, _, d = palma(rig, lado)
    q = d.rotation_difference(dedos.normalized())
    eixo = dedos.normalized()
    plano = lambda v: (v - eixo * v.dot(eixo)).normalized()
    a, b = plano(q @ n), plano(normal)
    ang = math.atan2(eixo.dot(a.cross(b)), a.dot(b))
    return Quaternion(eixo, ang) @ q


def braco(rig, lado, punho, giro):
    """Two-bone IK solved once: rotations (in chave's rest axes) that take the wrist to `punho`
    with the hand turned by `giro`, elbow out and down."""
    o = rig.data.bones
    a, b, m = (o[f'{n}_{lado}'].head_local for n in ('upperarm', 'lowerarm', 'hand'))
    l1, l2 = (b - a).length, (m - b).length
    ida = punho - a
    if ida.length > (l1 + l2) * 0.995:
        print(f'ALTURA fora do alcance: mao {lado}, faltam {ida.length - (l1 + l2) * 0.995:.3f} m')
    dist = min(ida.length, (l1 + l2) * 0.995)
    ida.normalize()
    x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    polo = Vector((1 if lado == 'l' else -1, 0.2, -0.75))
    polo = (polo - ida * polo.dot(ida)).normalized()
    cotovelo = a + ida * x + polo * math.sqrt(max(0.0, l1 * l1 - x * x))
    q1 = (b - a).rotation_difference(cotovelo - a)
    q2 = (m - b).rotation_difference(a + ida * dist - cotovelo)
    pose = {}
    for osso, q in (('upperarm', q1), ('lowerarm', q1.inverted() @ q2), ('hand', q2.inverted() @ giro)):
        eixo, ang = q.to_axis_angle()
        pose[f'{osso}_{lado}'] = [(tuple(eixo), math.degrees(ang))]
    return pose


def juntar(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


PREPARO = {'braco': 13, 'chega': 26, 'encaixa': 33, 'trava': 39, 'desce': 45, 'alca': 56, 'fecha': 60, 'fim': 66}


def lancamento(rig, nova):
    """`preparo`: the launcher arm stretches and stays still, the left hand docks the bey from
    below, twists it to lock, and takes the pull loop. `pronto`: holds that pose for the count."""
    o = rig.data.bones
    base = base_lancador(rig)
    na_palma = bey_na_palma(rig, base)
    t_ = PREPARO
    # Right arm: almost straight, launcher level, in front of the middle of the chest.
    ombro = o['upperarm_r'].head_local
    alcance = (o['lowerarm_r'].head_local - ombro).length + (o['hand_r'].head_local - o['lowerarm_r'].head_local).length
    punho_r = ombro + Vector((0.44, -1, -0.12)).normalized() * alcance * 0.84
    giro_r = giro_da_mao(rig, 'r', Vector((0, -1, 0)), Vector((1, 0, 0)))
    no_mundo = lambda p: punho_r + giro_r @ (base @ p - o['hand_r'].head_local)
    direita = braco(rig, 'r', punho_r, giro_r)
    # Left hand: palm up carrying the bey, then palm down on the loop.
    m_l, cima = o['hand_l'].head_local, Vector((0, 0, 1))
    leva = lambda graus: giro_da_mao(rig, 'l', Vector((-math.sin(math.radians(graus)), -math.cos(math.radians(graus)), 0)), cima)
    bey_l = na_palma @ (base @ BEY)
    sob = lambda g, dz: no_mundo(BEY) + Vector((0, 0, dz)) - leva(g) @ (bey_l - m_l)
    puxa = giro_da_mao(rig, 'l', Vector((-0.75, -0.65, 0)), Vector((-0.2, 0.25, -1)))
    centro_l = palma(rig, 'l')[0]
    dedos_l = o['middle_01_l'].tail_local
    na_alca = lambda folga: no_mundo(ALCA) + Vector((folga, folga * 0.4, 0)) - puxa @ (centro_l.lerp(dedos_l, 0.6) - m_l)
    suave = lambda x: x * x * (3 - 2 * x)

    def esquerda(q):
        """(wrist, hand rotation, finger curl) of the left hand at a frame."""
        chaves = (
            (t_['chega'], sob(35, -0.085), leva(35), 22), (t_['encaixa'], sob(35, 0), leva(35), 26),
            (t_['trava'], sob(48, 0), leva(48), 30), (t_['desce'], sob(42, -0.06), leva(42), 8),
            (t_['alca'], na_alca(0.012), puxa, 14), (t_['fecha'], na_alca(0), puxa, 74), (t_['fim'], na_alca(0.004), puxa, 78),
        )
        for (q0, p0, g0, d0), (q1, p1, g1, d1) in zip(chaves, chaves[1:]):
            if q <= q1:
                k = suave(max(0.0, (q - q0) / (q1 - q0)))
                return p0.lerp(p1, k), g0.slerp(g1, k), d0 + (d1 - d0) * k
        return chaves[-1][1:]

    def corpo(k, f=0.0, cab=0.0):
        """Launch stance, from standing (0) to set (1): front leg bent, back leg firm."""
        return {
            'thigh_l': [((0, 1, 0), -13 * k), ((1, 0, 0), -14 * k)], 'thigh_r': [((0, 1, 0), 11 * k), ((1, 0, 0), 4 * k)],
            'calf_l': [((1, 0, 0), 20 * k)], 'calf_r': [((1, 0, 0), 6 * k)],
            'foot_l': [((0, 1, 0), 10 * k), ((1, 0, 0), -6 * k)], 'foot_r': [((0, 1, 0), -9 * k)],
            'spine_02': [((1, 0, 0), 6 * k + f)],
            'head': [((1, 0, 0), -7 * k + cab)],
        }

    nova('preparo')
    solto = juntar(abaixar_bracos(rig), fechar_maos(rig, {'l': 26, 'r': 62}))
    chave(rig, 0, juntar(solto, corpo(0.0), {'hand_l': [((1, 0, 0), 0)], 'hand_r': [((1, 0, 0), 0)], 'lowerarm_l': [((1, 0, 0), -14)], 'lowerarm_r': [((1, 0, 0), -20)]}))
    # Anticipation: a small dip and the arm goes back before it shoots forward.
    chave(rig, 5, juntar(solto, corpo(0.12, 4), {'upperarm_r': [((1, 0, 0), 14)], 'lowerarm_l': [((1, 0, 0), -30)], 'lowerarm_r': [((1, 0, 0), -34)]}))
    dedos = lambda e: fechar_maos(rig, {'l': e, 'r': 62})
    chave(rig, t_['braco'] - 2, juntar(direita, corpo(1.1)))  # past the pose, then it settles
    chave(rig, t_['braco'] + 3, juntar(direita, corpo(1.0)))
    for q in range(t_['chega'], t_['fim'] + 1):
        p, g, d = esquerda(q)
        toque = 1.2 * max(0.0, 1 - abs(q - t_['encaixa']) / 3)  # the body gives a little at the click
        olha = 5 * max(0.0, 1 - abs(q - 36) / 14)  # eyes on the bey while it docks, then ahead
        chave(rig, q, juntar(direita, braco(rig, 'l', p, g), dedos(d), corpo(1.0, -toque, olha)))
    guardar_bey(rig, [(q, True) for q in range(0, t_['encaixa'] + 1)] + [(q, False) for q in (t_['encaixa'] + 1, t_['fim'])], na_palma)

    nova('pronto')
    p, g, d = esquerda(t_['fim'])
    fim = juntar(direita, braco(rig, 'l', p, g), dedos(d))
    for q in range(0, 61, 10):
        f = math.sin(q / 60 * 2 * math.pi)
        chave(rig, q, juntar(fim, corpo(1.0, f, -f * 0.6)))
    guardar_bey(rig, [(0, False), (60, False)], na_palma)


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

    # Animation rules in docs/ANIMACAO.md: parts arrive late, held poses stay alive, no twins.
    onda = lambda q, ciclo, atraso=0: math.sin((q - atraso) / ciclo * 2 * math.pi)
    # parado: 2 s, breathing with the weight on one leg; head and forearms follow the torso.
    nova('parado')
    for q in range(0, 61, 5):
        f, cab, ant = onda(q, 60), onda(q, 60, 5), onda(q, 60, 8)
        chave(rig, q, juntar(base, {
            'spine_01': [((0, 1, 0), 1.5)],
            'spine_02': [((1, 0, 0), -2 * f)],
            'spine_03': [((0, 1, 0), -2)],
            'head': [((1, 0, 0), 1.5 * cab), ((0, 0, 1), 3 + 2 * cab)],
            'thigh_l': [((0, 1, 0), -3)], 'thigh_r': [((1, 0, 0), -5), ((0, 1, 0), 2)], 'calf_r': [((1, 0, 0), 8)],
            'lowerarm_l': [((1, 0, 0), -14 - 2 * ant)], 'lowerarm_r': [((1, 0, 0), -20 - 2 * ant)],
        }))
    # andando: one cycle (two steps) in 1 s; in the game the phase follows the distance walked.
    nova('andando')
    for q in range(0, 31, 3):
        fase = q / 30 * 2 * math.pi
        s, ant, cab = math.sin(fase), onda(q, 30, 3), onda(q, 30, 2)
        chave(rig, q, juntar(base, {
            'thigh_l': [((1, 0, 0), -28 * s)], 'thigh_r': [((1, 0, 0), 28 * s)],
            'calf_l': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2)))],
            'calf_r': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2 + math.pi)))],
            'upperarm_l': [((1, 0, 0), 22 * s)], 'upperarm_r': [((1, 0, 0), -22 * s)],
            'lowerarm_l': [((1, 0, 0), -26 + 10 * ant)], 'lowerarm_r': [((1, 0, 0), -26 - 10 * ant)],
            'spine_01': [((0, 0, 1), 4 * s)], 'spine_03': [((0, 0, 1), -5 * s)],
            'head': [((0, 0, 1), 2 * cab)],
        }))
    # comemorando: pull back, punch up past the pose, settle, then a hold that still breathes.
    nova('comemorando')
    for q, braco, corpo_, cab in ((0, 0, 0, 0), (5, -0.14, -1.6, -0.6), (8, -0.16, -1.8, -1.2), (13, 0.8, 0.8, -0.4), (16, 1.07, 1.4, 0.8),
                                  (21, 0.97, 0.9, 1.3), (26, 1.0, 1.0, 1.0), (43, 0.985, 1.25, 1.15), (60, 1.0, 1.0, 1.0)):
        chave(rig, q, juntar(base, {
            'upperarm_r': [((0, 1, 0), 150 * braco)],
            'lowerarm_r': [((0, 1, 0), 40 * max(0, braco))],
            'lowerarm_l': [((1, 0, 0), -12 - 25 * max(0, braco))],
            'spine_02': [((1, 0, 0), -5 * corpo_)],
            'head': [((1, 0, 0), -6 * cab)],
        }))
    lancamento(rig, nova)
    # Outside the launch sequence the bey rides in the left hand.
    na_palma = bey_na_palma(rig, base_lancador(rig))
    for acao in acoes:
        if acao.name in ('parado', 'andando', 'comemorando'):
            rig.animation_data.action = acao
            guardar_bey(rig, [(q, True) for q in range(0, int(acao.frame_range[1]) + 1, 2)], na_palma)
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
    sc.display.shading.color_type = 'TEXTURE'
    sc.display.shading.light = 'STUDIO'
    sc.render.resolution_x = 720
    sc.render.resolution_y = 1080
    quadros = []
    for nome, acao, quadro, pos, rot in (
        ('frente', 'parado', 0, (0, -3.6, 0.7), (90, 0, 0)),
        ('p1', 'preparo', 5, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('p2', 'preparo', 20, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('p3', 'preparo', 27, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('p4', 'preparo', 33, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('p5', 'preparo', 45, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('p6', 'preparo', 66, (2.6, -2.5, 0.8), (90, 0, 46)),
        ('pfrente', 'pronto', 0, (0, -3.6, 0.7), (90, 0, 0)),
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
    with open(os.path.join(AQUI, 'proporcoes.json'), encoding='utf-8') as f:
        prop = json.load(f)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    corpo, rig = criar_corpo(cfg['corpo'])
    olhos = limpar_corpo(corpo)
    olhos = estilizar(corpo, rig, cfg, olhos)
    cores = cfg['cores']
    mats = {nome: material(nome, (hexa, cores['cabelo_luz'])) for nome, hexa in cores.items() if nome != 'cabelo_luz'}
    vestir(corpo, rig, cfg, {k: mats[k] for k in ('pele', 'jaqueta', 'painel', 'faixa', 'calca', 'legging', 'tenis', 'sola', 'contorno')})
    acessorios(corpo, rig, cfg, mats, prop)
    alisar_normais(corpo, ('jaqueta', 'painel', 'calca', 'legging'))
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
