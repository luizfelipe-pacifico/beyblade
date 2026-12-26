# Generates a 3D character from scripts/blender/personagens-3d.json (D-059).
# Runs inside Blender (headless), with the MPFB extension installed (D-057):
#   blender -b --python scripts/blender/personagem.py -- --slug <slug> \
#       --saida assets/3d/personagens/<slug>/<slug>.glb [--preview out.png]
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
from mathutils.bvhtree import BVHTree

AQUI = os.path.dirname(os.path.abspath(__file__))
_sys.path.insert(0, AQUI)
_sys.dont_write_bytecode = True
import acabamento  # noqa: E402
import bey as bey_  # noqa: E402
import cabelos  # noqa: E402
import caimento  # noqa: E402
import detalhe  # noqa: E402
import adereco  # noqa: E402
import corpo as corpo_nu_  # noqa: E402
import expressao  # noqa: E402
import figurino  # noqa: E402
import lancador  # noqa: E402
import mecanica  # noqa: E402
import pano  # noqa: E402
import poses as poses_  # noqa: E402
import soltos  # noqa: E402
# Whole character, before the optimizer (budget in docs/personagens-3d/PERSONAGENS_3D.md).
ALVO_TRIANGULOS_CORPO = 8350
FPS = 30


def argumentos():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    saida = {'preview': None, 'config': os.path.join(AQUI, 'personagens-3d.json')}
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


RASCUNHO = None  # 'rascunho' or 'rosto': shape first, with no textures and one clip (D-118)
LADRILHO = 0.24  # meters per texture tile on the clothes


def material(nome, cores, rugosidade=0.75):
    mat = bpy.data.materials.new(nome)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = cor(cores[0])
    bsdf.inputs['Roughness'].default_value = rugosidade
    mat.diffuse_color = cor(cores[0])
    if nome in detalhe.TECIDO and not RASCUNHO:
        tipo, forca, relevo = detalhe.TECIDO[nome]
        rgb = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        n = detalhe.N
        nos, liga = mat.node_tree.nodes, mat.node_tree.links

        def imagem(sufixo, px, dados):
            rgba = np.ones((n, n, 4), dtype=np.float32)
            rgba[..., :3] = px
            img = bpy.data.images.new(f'{nome}-{sufixo}', n, n)
            if dados:
                img.colorspace_settings.name = 'Non-Color'
            img.pixels.foreach_set(rgba.ravel())
            img.pack()
            no = nos.new('ShaderNodeTexImage')
            no.image = img
            return no
        liga.new(imagem('cor', detalhe.cor_do_tecido(tipo, forca, rgb(cores[0]), rgb(cores[1])), False).outputs['Color'], bsdf.inputs['Base Color'])
        if relevo:
            mapa = nos.new('ShaderNodeNormalMap')
            liga.new(imagem('relevo', detalhe.normal_do_tecido(tipo, relevo), True).outputs['Color'], mapa.inputs['Color'])
            liga.new(mapa.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mapear_roupa(corpo):
    """UVs of everything but the hair and the machined parts (they bring their own): flat projection in meters
    from the side each face looks at."""
    me = corpo.data
    uv = me.uv_layers['UVMap']
    for f in me.polygons:
        if me.materials[f.material_index].name.startswith(('cabelo', *mecanica.DUROS)):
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
    # The hands keep most of their mesh: simplified, a closed fist turned into spikes.
    dom = osso_dominante(corpo)
    da_mao = [d is not None and d.startswith(('hand_', *DEDOS)) for d in dom]
    for poly in corpo.data.polygons:
        poly.select = not any(da_mao[i] for i in poly.vertices)
    for e in corpo.data.edges:
        e.select = not any(da_mao[i] for i in e.vertices)
    for v in corpo.data.vertices:
        v.select = not da_mao[v.index]
    tris = sum(len(p.vertices) - 2 for p in corpo.data.polygons if p.select)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.decimate(ratio=min(1.0, ALVO_TRIANGULOS_CORPO / tris))
    bpy.ops.mesh.select_all(action='INVERT')
    bpy.ops.mesh.decimate(ratio=0.7)
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    print('MAOS', sum(len(p.vertices) - 2 for p in corpo.data.polygons) - ALVO_TRIANGULOS_CORPO, 'triangulos')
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
        for n in DEDOS:
            for k in (1, 2, 3):
                pb[f'{n}0{k}_{lado}'].scale = (e['dedo'], 1, e['dedo'])
    pb['pelvis'].scale = (e['quadril'], 1, e['quadril'])
    for n in ('spine_01', 'spine_02', 'spine_03'):
        pb[n].scale = (e['tronco_largura'], e.get('tronco_altura', 1), e['tronco_fundo'])
    # MPFB stands with the chest behind the hips: ear, shoulder, hip and ankle share a plumb line.
    for nome, graus in e['postura'].items():
        rest = pb[nome].bone.matrix_local.to_quaternion()
        pb[nome].rotation_mode = 'QUATERNION'
        pb[nome].rotation_quaternion = rest.inverted() @ Quaternion((1, 0, 0), math.radians(graus)) @ rest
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


def alongar_mindinho(corpo, rig, k=1.17):
    """The little finger of the base is 70% of the ring finger, and on the grip its tip disappeared. A real
    one reaches about the last joint of the ring finger, 80% of it."""
    nomes = {g.index: g.name for g in corpo.vertex_groups}
    for lado in 'lr':
        ossos = [f'pinky_0{j}_{lado}' for j in (1, 2, 3)]
        a = rig.data.bones[ossos[0]].head_local.copy()
        d = (rig.data.bones[ossos[2]].tail_local - a).normalized()
        estica = lambda p: d * max(0.0, (p - a).dot(d)) * (k - 1)
        for v in corpo.data.vertices:
            w = sum(g.weight for g in v.groups if nomes.get(g.group) in ossos)
            if w > 0:
                v.co += estica(v.co) * min(1.0, w)
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode='EDIT')
        eb = rig.data.edit_bones
        novos = {n: (eb[n].head + estica(eb[n].head), eb[n].tail + estica(eb[n].tail)) for n in ossos}
        for n, (h, t_) in novos.items():
            eb[n].head, eb[n].tail = h, t_
        bpy.ops.object.mode_set(mode='OBJECT')


TRONCO = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r')
DEDOS = ('index_', 'middle_', 'pinky_', 'ring_', 'thumb_')


def palma_do(rig, l):
    """Side to side of the palm: from the root of the little finger to the root of the index."""
    b = rig.data.bones
    eixo = (b[f'hand_{l}'].head_local - b[f'lowerarm_{l}'].head_local).normalized()
    d = b[f'index_01_{l}'].head_local - b[f'pinky_01_{l}'].head_local
    return (d - eixo * d.dot(eixo)).normalized()


def contexto_roupa(rig, cfg):
    def osso(n):
        b = rig.data.bones[n]
        return rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local
    quadril, joelho = osso('thigh_l')[0].z, osso('calf_l')[0].z
    traje = cfg['traje']
    barra = joelho + (quadril - joelho if traje['bermuda'] > 0 else joelho - osso('foot_l')[0].z) * traje['bermuda']
    curta = traje.get('perna_curta')  # one leg cut short: `lado`, `ate` as a share of the thigh
    return {
        'traje': traje,
        # Build: how marked the muscles are, volume of the upper chest, width of the wrist, and how much
        # of the chest shows through the shirt.
        'porte': {'definicao': 1.0, 'peito': 1.0, 'pulso': 1.0, 'braco': 1.0, 'justa': 1.0, 'coxa': 1.0, 'panturrilha': 1.0, 'cintura': 1.0, 'costas': 1.0, **cfg.get('porte', {})},
        'palma': lambda l: palma_do(rig, l),
        'tecido': cfg['roupa'].get('tecido', {}),
        'dobras': cfg['roupa'].get('dobras', {}),
        'perna_nua': lambda x: bool(traje.get('canela_nua')) or bool(curta) and x * figurino.LADO[curta['lado']] > 0,
        'barra_da_perna': lambda x: joelho + (quadril - joelho) * curta['ate'] if curta and x * figurino.LADO[curta['lado']] > 0 else barra,
        'manga': traje['manga'],  # where the sleeve ends along the forearm
        'munhequeira': traje.get('munhequeira'),  # sweatband on the bare forearm: side, from, to
        'osso': osso,
        'barra_jaqueta': osso('spine_01')[0].z - 0.02,
        # Above the knee as a share of the thigh, or below it (negative) as a share of the shin: -1 is the ankle.
        'barra_bermuda': barra,
        'queda': traje.get('queda', QUEDA_CAMISA),
        'luvas': traje.get('luvas'),  # fingerless gloves: `punho` along the forearm, `dedos` along the first phalanx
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


def regiao(osso, co, ctx, base_pe):
    if osso in ('neck_01', 'head'):  # what is left of them is hidden inside the collar
        return 'jaqueta'
    luvas = ctx['luvas']
    if ctx['manga'] < 0 and osso and osso.startswith(('upperarm_', 'clavicle_', 'spine_')):
        lado = 'l' if co.x > 0 else 'r'
        ponto, normal, cava = figurino.corte_da_manga(ctx, lado, ctx['manga'])
        if (co - ponto).dot(normal) > 0 and (figurino.no_ombro(ctx, lado, co) if cava else osso.startswith('upperarm_')) or (cava and osso.startswith('upperarm_') and co.z < ponto.z - 0.05):
            return 'pele'
        if osso.startswith('upperarm_'):
            return 'jaqueta'
    if osso is None or osso.startswith(('hand_', *DEDOS)):
        if luvas and osso and (osso.startswith('hand_') or ('_01_' in osso and ao_longo(ctx, osso, co) < luvas['dedos'])):
            return 'luva'
        return 'pele'
    if osso.startswith(('ball_', 'foot_')):
        if co.z > ctx['tornozelo']:
            return 'pele' if ctx['perna_nua'](co.x) else 'legging'
        return 'sola' if co.z < base_pe + SOLA or co.y < ctx['bico'] else 'tenis'
    if osso.startswith(('thigh_', 'calf_')):
        return 'calca' if co.z > ctx['barra_da_perna'](co.x) else 'pele' if ctx['perna_nua'](co.x) else 'legging'
    if osso.startswith(('upperarm_', 'lowerarm_')):
        lado = osso[-1]
        t = ao_longo(ctx, 'lowerarm_' + lado, co)
        if t < ctx['manga'] and ctx['manga'] >= 0:
            return 'jaqueta'
        if luvas and t > luvas['punho']:
            return 'luva'
        faixa = ctx['munhequeira']
        return 'faixa' if faixa and lado == faixa['lado'] and faixa['de'] < t < faixa['ate'] else 'pele'
    return 'calca' if co.z < ctx['barra_jaqueta'] else 'jaqueta'


# How far each piece of clothing sits above the skin, in meters (loose clothes, as in the anime).
VOLUME = {'pele': 0.0, 'luva': 0.0018, 'legging': 0.003, 'faixa': 0.004, 'calca': 0.013, 'tenis': 0.02, 'sola': 0.022, 'jaqueta': 0.018}


def volume(reg, co, ctx):
    v = VOLUME[reg]
    if reg == 'calca' and co.z < ctx['quadril']:
        # Running shorts: they flare toward the hem.
        v += 0.02 * min(1.0, (ctx['quadril'] - co.z) / (ctx['quadril'] - ctx['barra_da_perna'](co.x)))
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
            topo = ctx['osso']('upperarm_l')[0].z
            for v, reg in itens:
                r = math.hypot(v.co.x / ax, (v.co.y - cy) / ay)
                if 1e-6 < r < 1:
                    k = 1 + (1 / r - 1) * folga.get(reg, 0.6)
                    v.co.x *= k
                    v.co.y = cy + (v.co.y - cy) * k
                if reg == 'jaqueta':  # a boxy jacket stands off the body, more toward the hem
                    k = 1 + folga.get('caixa', 0.0) * min(1.0, max(0.0, (topo - v.co.z) / (0.35 * (topo - ctx['quadril']))))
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
            sobra = SOBRA_MANGA * (1 + 3 * folga.get('caixa', 0.0)) * min(1.0, max(0.0, ao_longo(ctx, b, v.co) / 0.35)) if b.startswith('upperarm_') else 0.0
            v.co = eixo(v.co) + radial * (r + (alvo - r) * k + sobra)
    cair(bm, osso, reg_vert, ctx)
    pendurar(bm, osso, reg_vert, ctx)
    cortar_camisa(bm, osso, reg_vert, ctx)
    if ctx['traje'].get('calca'):
        figurino.largar_calca(bm, osso, reg_vert, ctx, ctx['traje']['calca']['largura'])
    pano = [v for v in bm.verts if reg_vert.get(v) in ROUPA_SOLTA
            and all(reg_vert.get(o) in ROUPA_SOLTA for e in v.link_edges for o in e.verts)]
    for _ in range(8):
        bmesh.ops.smooth_vert(bm, verts=pano, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)


QUEDA_CAMISA = 0.058  # how far the shirt hangs over the shorts, below the cut at the waist
SOBRA_MANGA = 0.008  # meters added to the radius of the sleeve
# Cut of the shirt: how much wider than the draped shape, by height above the hem. Loose at the
# chest and as wide at the waist as at the hem: it falls straight, without gripping the waist (D-081).
CORTE_CAMISA = ((-0.05, 1.0), (0.0, 1.0), (0.05, 1.08), (0.1, 1.17), (0.15, 1.2), (0.2, 1.15), (0.28, 1.09), (0.34, 1.05), (0.4, 1.0))


def cortar_camisa(bm, osso, reg_vert, ctx):
    tronco = [v for v in bm.verts if reg_vert.get(v) == 'jaqueta' and osso(v) in TRONCO]
    cy = sum(v.co.y for v in tronco) / len(tronco)
    for v in tronco:
        k = curva(CORTE_CAMISA, v.co.z - ctx['barra_jaqueta'])
        v.co.x *= k
        v.co.y = cy + (v.co.y - cy) * k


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
                k = 0.7 * (maior - r) / r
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
        atual = mais_a_frente[k] if atual is None else min(atual + 0.0022, mais_a_frente[k])  # the waist tapers slowly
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
    barra, largura, lado = ctx['barra_jaqueta'], 0.075, 0.135
    n = Vector((-1, 0, 0.3)).normalized()  # it ends inside the shoulder seam: cut by the armhole, its edge broke in the middle of the chest
    cy = ctx['osso']('spine_03')[0].y
    ponto = Vector((-0.022, 0, barra - 0.03))
    dentro = lambda f: f.material_index == jaqueta and -0.2 < f.calc_center_median().x < lado + 0.03
    planos = [(ponto + n * k, n) for k in (-LINHA, 0, largura, largura + LINHA)]
    planos.append((Vector((lado - LINHA, 0, 0)), Vector((1, 0, 0))))
    planos += [(Vector((0, cy - 0.012, 0)), Vector((0, 1, 0))), (Vector((lado, 0, 0)), Vector((1, 0, 0)))]
    for co, no in planos:
        faces = [f for f in bm.faces if dentro(f)]
        geom = list(dict.fromkeys(e for f in faces for e in f.edges)) + list(dict.fromkeys(v for f in faces for v in f.verts)) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)
    for f in bm.faces:
        m = f.calc_center_median()
        if f.material_index != jaqueta or m.y > cy - 0.012 or not -0.2 < m.x < lado:
            continue
        d = (m - ponto).dot(n)
        if -LINHA < d < largura + LINHA:
            f.material_index = ordem.index('painel' if 0 < d < largura and m.x < lado - LINHA else 'contorno')


def barra_solta(bm, cima, baixo, material_, linha, perto, queda, perfil, reta, justa=1.0):
    """Opens the seam between two pieces and lets the upper one hang over the lower one."""
    borda = [e for e in bm.edges if len(e.link_faces) == 2 and perto((e.verts[0].co + e.verts[1].co) / 2)
             and {f.material_index in cima for f in e.link_faces} == {True, False}
             and any(f.material_index in baixo for f in e.link_faces)]
    if not borda:
        raise RuntimeError('hem not found')
    zs = sorted(v.co.z for e in borda for v in e.verts)
    fim = zs[len(zs) // 2] - queda
    centro = sum((v.co for e in borda for v in e.verts), Vector()) / len(zs)
    # Even hem: an ellipse as wide and deep as the cloth, not the bumps of the mesh.
    # The cloth right above it (`reta`, in meters) falls straight instead of pinching in.
    bmesh.ops.split_edges(bm, edges=borda)
    acima = dict.fromkeys(v for f in bm.faces if f.material_index in cima for v in f.verts if perto(v.co + Vector((0, 0, -max(0.0, v.co.z - zs[0])))) and v.co.z < zs[-1] + reta)
    ax, ay = (justa * max(abs(v.co[i] - centro[i]) for v in acima) for i in (0, 1))
    if justa >= 1:  # it hangs outside of what is below: on a wider body the shorts came out through it
        sob = [v.co for f in bm.faces if f.material_index in baixo for v in f.verts if perto(v.co) and fim - 0.01 < v.co.z < zs[-1] + 0.01]
        ax, ay = (max(a, max((abs(co[i] - centro[i]) for co in sob), default=0) + 0.006) for i, a in enumerate((ax, ay)))
    for v in acima:
        r = Vector((v.co.x - centro.x, v.co.y - centro.y, 0))
        k = 1 - max(0.0, v.co.z - zs[0]) / (reta + zs[-1] - zs[0])
        alvo = centro + r.normalized() / math.hypot(r.normalized().x / ax, r.normalized().y / ay)
        v.co.x += (alvo.x - v.co.x) * k
        v.co.y += (alvo.y - v.co.y) * k
    soltas = [e for e in bm.edges if len(e.link_faces) == 1 and e.link_faces[0].material_index in cima
              and perto((e.verts[0].co + e.verts[1].co) / 2)]
    for passo, abre in (*perfil, (0, 0)):  # the last one is the drawn line
        novo = bmesh.ops.extrude_edge_only(bm, edges=soltas)['geom']
        for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
            r = Vector((v.co.x - centro.x, v.co.y - centro.y, 0)).normalized()
            if passo:
                raio = 1 / math.hypot(r.x / ax, r.y / ay) + abre
                v.co = Vector((centro.x + r.x * raio, centro.y + r.y * raio, v.co.z + (fim - v.co.z) * passo))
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

    ctx['so_corpo'] = bool(cfg.get('so_corpo'))
    detalhe.esculpir_corpo(bm, osso, ctx)
    if cfg.get('so_corpo'):
        if RASCUNHO == 'rosto':  # only the head is measured
            for f in bm.faces:
                f.material_index, f.smooth = ordem.index('pele'), True
        else:
            corpo_nu_.vestir_short(bm, osso, ordem, ctx)
        bm.to_mesh(corpo.data)
        bm.free()
        return
    corpo_nu = caimento.copia(bm)

    # Straight cuts where the clothes change, so the edges are lines and not the
    # zigzag of the decimated triangles.
    tronco = lambda v: osso(v) in TRONCO
    cortes = [
        ((0, 0, ctx['barra_jaqueta']), (0, 0, 1), lambda v: tronco(v) or (osso(v) or '').startswith('thigh_')),
        *(((0, 0, ctx['barra_da_perna'](x)), (0, 0, 1), lambda v, x=x: v.co.x * x > 0 and (osso(v) or '').startswith(('thigh_', 'calf_'))) for x in (-1, 1)),
    ]
    base_pe = min(v.co.z for v in bm.verts)
    pe = lambda v: (osso(v) or '').startswith(('foot_', 'ball_'))
    cortes += [((0, 0, base_pe + SOLA), (0, 0, 1), pe), ((0, ctx['bico'], 0), (0, 1, 0), pe)]
    for lado in 'lr':
        a, b = ctx['osso'](f'lowerarm_{lado}')
        braco = (f'upperarm_{lado}', f'lowerarm_{lado}', f'hand_{lado}')
        faixa = ctx['munhequeira']
        for t in ((ctx['manga'], faixa['de'], faixa['ate']) if faixa and lado == faixa['lado'] else (ctx['manga'],)):
            if t < 0:
                ponto_, normal_, cava_ = figurino.corte_da_manga(ctx, lado, t)
                cortes.append((ponto_, normal_, (lambda v, lado=lado: figurino.no_ombro(ctx, lado, v.co)) if cava_ else (lambda v, lado=lado, ponto_=ponto_: (osso(v) or '').endswith('arm_' + lado) or (osso(v) in TRONCO and v.co.x * figurino.LADO[lado] > ponto_.x * figurino.LADO[lado] - 0.03))))
                continue
            cortes.append((a + (b - a) * t, b - a, lambda v, braco=braco: osso(v) in braco))
        if ctx['luvas']:
            cortes.append((a + (b - a) * ctx['luvas']['punho'], b - a, lambda v, braco=braco: osso(v) in braco))
            for d in DEDOS:
                c, f_ = ctx['osso'](f'{d}01_{lado}')
                cortes.append((c + (f_ - c) * ctx['luvas']['dedos'], f_ - c, lambda v, d=d, lado=lado: (osso(v) or '').startswith(d) and osso(v).endswith(lado)))
    for ponto, normal, filtro in cortes:
        faces = [f for f in bm.faces if all(filtro(v) for v in f.verts)]
        geom = list(dict.fromkeys(e for f in faces for e in f.edges)) + list(dict.fromkeys(v for f in faces for v in f.verts)) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=ponto, plane_no=normal)
    bm.normal_update()
    vol_face = {}
    for f in bm.faces:
        votos = [osso(v) for v in f.verts]
        dominante = max(dict.fromkeys(votos), key=votos.count)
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
            reg_vert[v] = max(dict.fromkeys(regs), key=regs.count)
    soltar(bm, osso, reg_vert, ctx, cfg['roupa'].get('folga', {}))
    bm.normal_update()
    # Each vertex rises by the average of its faces, so seams stay closed.
    for v in bm.verts:
        vols = [vol_face[f] for f in v.link_faces] or [0.0]
        v.co += v.normal * (sum(vols) / len(vols))
    # Hems hang free over what is below, instead of being the same skin in another color.
    ix = ordem.index
    vira = (ctx['traje'].get('calca') or {}).get('vira', 0.006)  # turned up cuff, or a plain hem
    passos = max(3, round(ctx['queda'] / 0.03))
    roda = ctx['traje'].get('roda', 0.0)  # how much a long hem flares
    perfil = [((i + 1) / passos, 0.004 + roda * (i + 1) / passos) for i in range(passos)]
    barra_solta(bm, {ix('jaqueta')}, {ix('calca')}, ix('jaqueta'), ix('contorno'), lambda co: abs(co.z - ctx['barra_jaqueta']) < 0.05 and abs(co.x) < 0.19, ctx['queda'], perfil, 0.05, 1.0)
    for lado in (-1, 1):
        barra_solta(bm, {ix('calca')}, {ix('legging'), ix('pele')}, ix('calca'), ix('contorno'), lambda co, lado=lado: co.x * lado > 0 and abs(co.x) < 0.32 and abs(co.z - ctx['barra_da_perna'](lado)) < 0.05, (ctx['traje'].get('calca') or {}).get('queda', 0.034), ((0.12, 0.0), (0.13, vira), (1.0, vira)), 0.07, (ctx['traje'].get('calca') or {}).get('barra', 0.86))
    if ctx['barra_bermuda'] < ctx['tornozelo'] + 0.12:  # the hem of long trousers goes around the heel of the shoe
        calcanhar = ctx['osso']('foot_l')[0].y
        for v in bm.verts:
            if v.co.z < ctx['tornozelo'] + 0.09 and v.co.y > calcanhar and v.link_faces and all(f.material_index in (ix('calca'), ix('contorno')) for f in v.link_faces):
                v.co.y += 0.028 * figurino.suave((ctx['tornozelo'] + 0.09 - v.co.z) / 0.08) * figurino.suave((v.co.y - calcanhar) / 0.03)
    if ctx['queda'] > 0.12:
        figurino.pesos_da_saia(bm, ordem, deform, {g.name: g.index for g in corpo.vertex_groups}, ctx)
    detalhe.dobras(bm, osso, lambda f: ordem[f.material_index], ctx, ao_longo, corpo_nu)
    if ctx['traje'].get('rasgo'):
        adereco.rasgar(bm, ordem, ctx['traje']['rasgo'])
    if ctx['traje'].get('faixa_peito'):  # cut on the cloth that already hangs: before it, the straight edges came out wavy
        painel(bm, ordem, ctx)
    if ctx['queda'] > 0.12:
        figurino.armar_saia(bm, ordem, ctx)
        if 'abertura' not in ctx['traje']:
            figurino.nivelar_barra(bm, ordem, ctx)
    if ctx['traje'].get('abertura'):
        figurino.abrir(bm, ordem, ctx, ctx['traje']['abertura'])
        if ctx['traje']['abertura'].get('vivo'):
            adereco.vivo_da_abertura(bm, ordem, ctx, ctx['traje']['abertura'])
    if ctx['traje'].get('mangas_de_cor'):
        figurino.recolorir_mangas(bm, ordem, osso, ctx)
    if ctx['traje']['gola'].get('ribana'):
        figurino.gola_de_ribana(bm, ordem, ctx)
    for faixa_ in ctx['traje'].get('faixas_manga', ()):
        figurino.faixa_na_manga(bm, ordem, osso, ctx, faixa_)
    if ctx['traje'].get('vivo_barra'):
        figurino.vivo_da_barra(bm, ordem, ctx, ctx['traje']['vivo_barra']['cor'], ctx['traje']['vivo_barra']['alto'], ctx['traje']['vivo_barra'].get('sob', 0))
    if ctx['traje'].get('vivo_cava'):
        figurino.vivo_da_cava(bm, ordem, ctx, ctx['manga'])
    if ctx['traje'].get('cintura'):
        figurino.apertar_cintura(bm, ordem, osso, ctx, ctx['traje']['cintura'])
    if ctx['traje'].get('recortes'):
        figurino.recortes(bm, ordem, ctx, ctx['traje']['recortes'], {g.name: g.index for g in corpo.vertex_groups})
        for r_ in ctx['traje']['recortes']:
            if r_.get('abre'):
                corpo['fenda'] = 1  # pano.py: the hem has two ends at the front
    if ctx['traje'].get('bico'):
        figurino.barra_em_bico(bm, ordem, ctx, ctx['traje']['bico'])
    if ctx['traje'].get('zonas'):
        acabamento.zonas(bm, ordem, osso, ctx, ctx['traje']['zonas'])
    caimento.sobre_o_corpo(bm, corpo_nu, ordem, osso, ctx['barra_jaqueta'] + 0.01 if ctx['queda'] > 0.12 else None)
    bm.to_mesh(corpo.data)
    bm.free()


def peca(nome, bm, mat_nome, ossos, mats_ordem):
    """bmesh → object skinned 100% to the given bone, with one material."""
    me = bpy.data.meshes.new(nome)
    for f in bm.faces:
        f.material_index = 0
        f.smooth = True
    if mat_nome in mecanica.DUROS:  # plastic and metal have corners; skin and cloth do not (D-083)
        mecanica.quinas(bm)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(obj)
    me.materials.append(mats_ordem[mat_nome])
    for osso, peso in ossos.items():
        g = obj.vertex_groups.new(name=osso)
        g.add(list(range(len(me.vertices))), peso, 'REPLACE')
    return obj


def pendurado(obj, topo):
    """Something long that hangs down the back: held by the shoulders, then by the hips."""
    for v in obj.data.vertices:
        k = max(0.0, min(1.0, (topo - v.co.z) / 0.35))
        for b, w in (('spine_03', 1 - k), ('pelvis', k)):
            (obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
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


def arredondar(pontos, partes, fechado=False):
    """Catmull-Rom through the points: strokes and shapes of the face without straight segments."""
    n = len(pontos)
    pega = (lambda i: pontos[i % n]) if fechado else (lambda i: pontos[max(0, min(n - 1, i))])
    saida = []
    for i in range(n if fechado else n - 1):
        a, b, c, d = (pega(i + k) for k in (-1, 0, 1, 2))
        for j in range(partes):
            x = j / partes
            saida.append(tuple(0.5 * (2 * q + (r - p) * x + (2 * p - 5 * q + 4 * r - s_) * x * x + (3 * q - p - 3 * r + s_) * x ** 3) for p, q, r, s_ in zip(a, b, c, d)))
    return saida if fechado else saida + [tuple(pontos[-1])]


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

    OCCIPITAL = 0.925  # depth of the back at eye height, of the fullest point above it

    def __init__(self, c, altura, q, prop):
        cm = prop['cm']
        w = cm['largura_rosto'] / 2
        self.q = q
        self.larg = cm['largura_cranio'] / 2 / w
        # `fundo`: the drawn style shortens the skull front to back; `topo` raises the vault.
        self.comp = q['fundo'] * self.larg / (prop['indice_cefalico'][q['cefalico']]['valor'] / 100)
        nuca = q['nuca']  # share of the length behind the ear
        self.tras, self.frente_y = 2 * self.comp * nuca, -2 * self.comp * (1 - nuca)
        rosto = 2 * prop['indice_facial'][q['facial']]['valor'] / 100  # sellion to chin
        pupila = 0.08  # the pupils are a little below the sellion
        self.baixo = (rosto - pupila) * q['rosto']
        self.alto = ((cm['altura_cabeca'] - cm['altura_rosto_inferior']) / w + pupila) * q['topo']
        self.W = altura / (self.baixo + self.alto)
        self.c = Vector((c.x, c.y, c.z))  # between the ears, at eye height
        g, k, f, t = q['gonio'], q['queixo'], self.frente_y, self.tras
        # `masseter`: how much the muscle swells over the corner of the jaw; `angulo`: how low that corner is.
        self.masseter, a = q.get('masseter', 1.0), q.get('angulo', 0.0)
        # `bochecha`: soft cheek (0 lean, 1 chubby). It is not the jaw: it sits higher, between the cheekbone and the mouth.
        self.bochecha = q.get('bochecha', 0.0)
        self.sobe = q.get('boca_sobe', 0.0)  # raises the mouth, and the nose with it: on a short face they sat on the chin
        self.nariz_sobe = q.get('nariz_sobe', 0.7 * self.sobe)  # the nose alone, when the drawing asks
        self.nariz = q.get('nariz', 1.0)  # how far the nose stands out: the anime draws it small
        self.maca = q.get('maca', 1.0)  # how hard the cheekbone and the hollow under it are: less is younger
        # By depth below the eyes (0) down to the chin (1): half width, front, back and the
        # depth of the widest point. The jaw corner is at 0.62, at the height of the mouth.
        # The corner stays wide (masseter): seen from the front the jaw is square, not a funnel.
        self.t_larg = [(0, 1.02), (0.2, 1.0), (0.4, 0.97), (0.56 + a, g * 1.12), (0.67 + a, g * 1.02), (0.76 + a, g * 0.86), (0.86 + a * 0.6, (g + k) / 2 * 0.98), (0.93, k * 1.36), (0.97, k * 0.88), (1, k * 0.2)]
        if q.get('triangulo'):  # drawn face: from the cheek to the chin in one even V, with no corner to stick out
            self.t_larg = [(0, 1.02), (0.2, 1.01), (0.35, 0.975), (0.5, 0.905), (0.62, 0.795), (0.74, 0.635), (0.84, 0.47), (0.92, 0.315), (0.97, 0.19), (1, 0.06)]
            # `gonio` and `queixo` do nothing here: a number below 1 sharpens the V, more and more down to the chin.
            fino = 1 - float(q['triangulo'])
            self.t_larg = [(t, v * (1 - fino * max(0.0, min(1.0, (t - 0.35) / 0.5)))) for t, v in self.t_larg]
        self.t_frente = [(0, f * 0.96), (0.35, f * 0.965), (0.6, f * 0.966), (0.7, f * 0.95), (0.8, f * 0.9), (0.92, f * 0.862), (0.97, f * 0.815), (1, f * 0.735)]  # the lower third goes back: level with the brow, the jaw looked pushed out
        # The sides of the face go down almost straight to the corner of the jaw (gonion), at the
        # height of the mouth and about 90% as wide as the face: it is the jaw, not the cheek, that
        # makes the corner seen from the front. `macio` rounds every turn, as flesh does over the bone.
        # The back is fullest above the ear, turns in below it and the skull is over at the earlobe,
        # higher than the jaw: going straight down to the jaw line, the head was a box. It starts
        # from the same depth where the vault ends (`anel`), or a ring shows around the head.
        self.t_tras = [(0, t * self.OCCIPITAL), (0.05, t * 0.903), (0.1, t * 0.874), (0.2, t * 0.8), (0.3, t * 0.71), (0.39, t * 0.35), (0.45, 0.06), (0.56, 0.0), (0.68, -0.06), (0.76, -0.16), (0.82, f * 0.29), (0.89, f * 0.47), (0.95, f * 0.57), (1, f * 0.685)]
        self.t_meio = [(0, 0.0), (0.4, f * 0.05), (0.6, f * 0.1), (0.75, f * 0.19), (0.86, f * 0.44), (1, f * 0.735)]

    def anel(self, t):
        """Half width, front, back, widest depth and height of the section at t (-1 top, 0 eyes, 1 chin)."""
        if t >= 0:
            return self.macio(self.t_larg, t), curva(self.t_frente, t), self.macio(self.t_tras, t), self.macio(self.t_meio, t), -t * self.baixo
        n = -t

        def arco(meio, expo):
            return max(0.0, 1 - max(0.0, (n - meio) / (1 - meio)) ** expo) ** (1 / expo)
        cresce = min(1.0, n / 0.38)
        cresce = cresce * cresce * (3 - 2 * cresce)
        larg = (1.02 + (self.larg - 1.02) * cresce) * arco(0.38, 2.1)
        return (larg, self.frente_y * (0.97 + 0.03 * cresce) * arco(0.3, 2.2),
                self.tras * (self.OCCIPITAL + (1 - self.OCCIPITAL) * math.sin(math.pi / 2 * min(1.0, n / 0.38))) * arco(0.25, 2.2), 0.0, n * self.alto)

    @staticmethod
    def macio(tabela, t, raio=0.075):
        """The table with its corners rounded; the window closes at both ends, to keep the chin and the eye line."""
        r = min(raio, t, max(0.02, 1 - t))
        pesos = ((-1, 1), (-0.66, 2), (-0.33, 3), (0, 3), (0.33, 3), (0.66, 2), (1, 1))
        return sum(p * curva(tabela, max(0.0, min(1.0, t + r * k))) for k, p in pesos) / 15

    def relevo(self, x, z):
        """How far the features stand out of the face at (x, z), in W: brow, nose, lips and chin.
        Without them the profile was a straight wall."""
        g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
        passo = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (v - a) / (b - a))))
        # The bridge is born between the eyes, right under the brows, and goes down in a straight line
        # to the tip, with a side plane next to each eye; starting below the eyes it was just a lump.
        zr, z = z, z if z > 0 else z * 0.64 / (0.64 - self.nariz_sobe)  # the nose, shorter
        desce = max(0.0, min(1.0, (0.2 - z) / 0.74))
        dorso = (0.055 + 0.165 * desce) * passo(-z, -0.36, -0.14) * (1 - passo(-z, 0.54, 0.68))
        nariz = self.nariz * dorso * math.exp(-abs(x / (0.105 + 0.045 * desce)) ** 2.6)
        nariz += 0.045 * g(abs(x), 0.13, 0.055) * g(z, -0.56, 0.07)  # wings
        z = zr
        # The eye sits inside its socket, behind the brow and the forehead: all in one plane, the
        # eyes looked like stickers. The ridge of the brow is one soft bar from temple to temple.
        cova = 0.12 * g(z, -0.03, 0.24) * passo(abs(x), 0.12, 0.34) * (1 - passo(abs(x), 0.66, 1.0))
        arco = 0.075 * g(z, 0.42, 0.2) * (1 - passo(abs(x), 0.45, 0.98))
        k = self.baixo / 1.33
        # A face is not a flat wall: the cheekbones and the mouth stand out, the cheeks go in.
        maca = 0.075 * self.maca * g(abs(x), 0.62, 0.22) * g(z, -0.38, 0.16)
        bochecha = 0.085 * self.maca * (1 - 1.5 * self.bochecha) * g(abs(x), 0.6, 0.2) * g(z, -0.84, 0.22) - 0.07 * self.bochecha * g(abs(x), 0.6, 0.24) * g(z, -0.62, 0.24)
        boca = 0.035 * g(x, 0, 0.3) * g(z, -0.92 + self.sobe, 0.2)
        return (nariz + arco - cova + maca - bochecha + boca
                + 0.02 * g(z, -0.83 * k, 0.08) * g(x, 0, 0.24) - 0.035 * g(z, -0.98 * k, 0.07) * g(x, 0, 0.32)
                + 0.06 * g(z, -1.2 * k, 0.13) * g(x, 0, 0.27))

    @staticmethod
    def afundado(x, z):
        """How much a point of the face lies in a hollow (0 to 1), for the painted shade."""
        g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
        x = abs(x)
        return min(1.0, 0.45 * g(x, 0.7, 0.2) * g(z, -0.8, 0.27) + 0.55 * g(x, 0.24, 0.1) * g(z, 0.12, 0.16)
                   + 0.5 * g(x, 0.92, 0.12) * g(z, 0.35, 0.25) + 0.45 * g(x, 0, 0.16) * g(z, -1.13, 0.06)
                   + 0.35 * g(x, 0.33, 0.07) * g(z, -0.86, 0.16))

    E = 0.86  # flatter than an ellipse: the front of a face is a plane that turns at the cheekbones

    def ponto(self, t, phi):
        """phi: 0 front, pi back."""
        larg, frente, tras, meio, z = self.anel(t)
        co, se = math.cos(phi), math.sin(phi)
        y = meio + (frente - meio if co > 0 else tras - meio) * abs(co) ** self.E
        x = math.copysign(abs(se) ** self.E, se) * larg
        if t > 0.3:  # masseter: the muscle swells out over the corner, and the cheek ahead of it goes in
            g = lambda v, m, s: math.exp(-((v - m) / s) ** 2)
            x *= 1 + 0.04 * self.masseter * g(t, 0.63, 0.11) * abs(se) ** 6 - 0.05 * self.masseter * g(t, 0.6, 0.14) * g(co, 0.62, 0.22)
            x *= 1 + 0.07 * self.bochecha * g(t, 0.48, 0.13) * g(co, 0.45, 0.35)
        if co > 0:
            x *= 1 - 0.05 * math.exp(-((z - 0.32) / 0.24) ** 2 - ((co - 0.42) / 0.24) ** 2)  # temples
            y -= self.relevo(x, z) * min(1.0, co * 2)
        return self.c + Vector((x, y, z)) * self.W

    def frente(self, x, z):
        """Point on the front surface at (x, z), in W from the eye line."""
        t = max(-0.98, min(1.0, -z / self.alto if z > 0 else -z / self.baixo))
        larg = self.anel(t)[0]
        se = max(-1.0, min(1.0, x / larg))
        return self.ponto(t, math.asin(math.copysign(abs(se) ** (1 / self.E), se)))

    def malha(self, seg=40):
        bm = bmesh.new()
        ts = [-math.cos(math.radians(a)) for a in range(12, 65, 13)] + [-0.36, -0.31, -0.27, -0.23, -0.19, -0.15, -0.11, -0.07, -0.03] + [i / 30 for i in range(2, 28)] + [0.925, 0.945, 0.96, 0.975, 0.988, 0.996, 1.0]
        # Denser at the front, where the nose and the mouth are.
        angulo = lambda i: (lambda a: a - 0.72 * math.sin(a))(2 * math.pi * i / seg)
        aneis = [[bm.verts.new(self.ponto(t, angulo(i))) for i in range(seg)] for t in ts]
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
        return self.frente(x, z) + Vector((0, -0.0008 - 0.0014 * camada, 0))

    def _sobre(self, x, z, camada):
        """Like `_camada`, but off the skin along its normal: on the side of the cheek, straight ahead was almost along it."""
        e = 0.03
        n = (self.frente(x + e, z) - self.frente(x - e, z)).cross(self.frente(x, z + e) - self.frente(x, z - e)).normalized()
        return self.frente(x, z) + n * (0.0008 + 0.0014 * camada)

    def mancha(self, contorno, camada, fina=False):
        """Filled shape lying on the face; the contour is star shaped around its middle."""
        if fina:  # a big shape follows the cheek: with few points the skin came through it
            contorno = [(a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8) for a, b in zip(contorno, contorno[1:] + contorno[:1]) for k in range(8)]
        elif len(contorno) < 16:
            contorno = arredondar(contorno, 3, fechado=True)
        bm = bmesh.new()
        mx, mz = (sum(p[k] for p in contorno) / len(contorno) for k in (0, 1))
        na_pele = self._sobre if fina else self._camada
        meio = bm.verts.new(na_pele(mx, mz, camada))
        n, ant = len(contorno), None
        for k in [i / 9 for i in range(1, 10)] if fina else (0.35, 0.7, 1.0):
            anel = [bm.verts.new(na_pele(mx + (x - mx) * k, mz + (z - mz) * k, camada)) for x, z in contorno]
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((meio, anel[i], anel[j]) if ant is None else (ant[i], anel[i], anel[j], ant[j]))
            ant = anel
        return para_frente(bm)

    def traco(self, pontos, larguras, camada):
        """Pen stroke of variable width along the points, drawn as a curve."""
        if len(pontos) > 2:
            trio = arredondar([(x, z, l) for (x, z), l in zip(pontos, larguras)], 4)
            pontos, larguras = [p[:2] for p in trio], [max(0.004, p[2]) for p in trio]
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


def sob_o_cabelo(rosto, pecas, sobre=False):
    """Layers of the head (D-122): skin, brow, hair. The brow stood 1 cm out of the skin and came through the locks,
    whose roots lie closer to it. Under a lock it goes behind it; next to one, it lies low, for the brow moves.
    `sobre`: drawn over the hair of the temple instead (D-125), but not over a loose lock that hangs ahead of the face."""
    verts, faces = [], []
    for p in pecas:
        if p.data.materials and p.data.materials[0].name.startswith('cabelo'):
            n = len(verts)
            verts += [v.co.copy() for v in p.data.vertices]
            faces += [[n + i for i in f.vertices] for f in p.data.polygons]
    if not faces:
        return
    cabelo = BVHTree.FromPolygons(verts, faces)

    def mecha(x, z):  # the outermost hair seen from the front
        return cabelo.ray_cast(Vector((x, rosto.c.y - 5 * rosto.W, z)), Vector((0, 1, 0)))[0]
    for p in pecas:
        if not p.name.startswith('sobrancelha'):
            continue
        bm = bmesh.new()
        bm.from_mesh(p.data)  # finer, to follow the edge of the lock
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
        for v in bm.verts:
            pele = rosto._camada((v.co.x - rosto.c.x) / rosto.W, (v.co.z - rosto.c.z) / rosto.W, 0).y
            if sobre:
                y = pele - 0.4 * rosto.W
                h = cabelo.ray_cast(Vector((v.co.x, y, v.co.z)), Vector((0, 1, 0)))[0]
                if h and h.y < pele + 0.002:
                    v.co.y = min(v.co.y, h.y - 0.0015)
                continue
            perto = [(dx, dz, 0.0) for dx, dz in ((0.03, 0), (-0.03, 0), (0, 0.03), (0, -0.03))]
            for dx, dz, camada in perto + [(0, 0.1, 1.5), (0.06, 0.05, 1.5), (-0.06, 0.05, 1.5)]:
                h = mecha(v.co.x + dx * rosto.W, v.co.z + dz * rosto.W)
                if h and h.y < pele + 0.0008:
                    v.co.y = max(v.co.y, min(pele - 0.0014 * camada, h.y + 0.0008))
            h = mecha(v.co.x, v.co.z)
            if h and h.y < pele + 0.0008:
                v.co.y = max(v.co.y, h.y + 0.0008)
        bm.to_mesh(p.data)
        bm.free()


def para_frente(bm):
    bm.normal_update()
    bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.y > 0])
    return bm


def elipse(x, z, rx, rz, n=18):
    return [(x + rx * math.cos(2 * math.pi * i / n), z + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]


def mecha_curva(base, controle, ponta, largura, fora, espessura=0.45, partes=8, seg=10, u0=0.0, raiz=1.0, folha=0.0):
    """Lock of hair: a flattened tube with ridges along a curve that ends in a point. `fora` is
    where the flat side looks. The UVs run along the lock, so the strands of the texture do too.
    `folha` draws a leaf instead of a cone: widest near the middle, with the tip flicked outwards by that much of the width."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    aneis = []
    # The curve lies in one plane, and the width of the lock crosses it. Taken from `fora` at each ring, it turned
    # around where the curve ran along `fora`: every lock that left the side of the head was pinched into a lump.
    plano = (controle - base).cross(ponta - controle)
    reta = plano.length < 0.05 * (controle - base).length * (ponta - controle).length
    lado = ((ponta - base).cross(fora) if reta else plano).normalized()
    for i in range(partes):
        t = i / partes
        p = base * (1 - t) ** 2 + controle * 2 * t * (1 - t) + ponta * t * t
        tang = ((controle - base) * (1 - t) + (ponta - controle) * t).normalized()
        face = lado.cross(tang).normalized()
        if folha:
            p = p + face * (math.copysign(1, face.dot(fora)) * folha * largura * t ** 3)
        r = largura / 2 * (1 - t ** (1.8 if folha else 1.35)) * (raiz + (1 - raiz) * math.sin(math.pi / 2 * min(1.0, t / (0.45 if folha else 0.3))))
        aneis.append([bm.verts.new(p + (lado * math.cos(a) + face * espessura * math.sin(a)) * r * (1.0 if k % 2 == 0 else 0.9))
                      for k, a in ((k, 2 * math.pi * k / seg) for k in range(seg))])
    bico = bm.verts.new(ponta + (face * (math.copysign(1, face.dot(fora)) * folha * largura) if folha else Vector()))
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
    for a, b in zip(aneis, aneis[1:]):  # regression of the lump: no ring faces away from the one before
        if (a[0].co - a[seg // 2].co).dot(b[0].co - b[seg // 2].co) < 0:
            raise SystemExit('mecha_curva: the lock is twisted')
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

    def no_osso(self, osso, t, graus, de=0.16):
        """Point around a limb: 0 = front, 90 = outer side."""
        b = self.rig.data.bones[osso]
        a, d = b.head_local, b.tail_local - b.head_local
        r = self.radial(osso, graus)
        p = a + d * t
        return self.bvh.ray_cast(p + r * de, -r)

    def pano_do_membro(self, osso, t, graus, perto):
        """Outer cloth of this limb at an angle, looking from the bone outward: from outside, the inner side of a thigh
        met the other leg, and the strap sank and followed the wrong one. `perto` is the usual distance."""
        b = self.rig.data.bones[osso]
        r, a = self.radial(osso, graus), b.head_local + (b.tail_local - b.head_local) * t
        de, achado = 0.0, None
        while de < perto * 1.6:
            h = self.bvh.ray_cast(a + r * de, r, perto * 1.6 - de)
            if h[0] is None:
                break
            d = (h[0] - a).length
            if h[1].dot(r) > 0:
                achado = h
            elif achado and d - (achado[0] - a).length > 0.012:
                break  # the near face of the other leg
            de = d + 1e-4
        return achado

    def radial(self, osso, graus):
        """Direction out of a limb at that angle."""
        b = self.rig.data.bones[osso]
        eixo = (b.tail_local - b.head_local).normalized()
        fr = (Vector((0, -1, 0)) - eixo * -eixo.y).normalized()
        la = eixo.cross(fr)
        if la.x * (1 if osso.endswith('_l') else -1) < 0:
            la.negate()
        return fr * math.cos(math.radians(graus)) + la * math.sin(math.radians(graus))

    def ao_redor(self, z, graus):
        """Point of the torso at a height: 0 = front, 90 = left side."""
        eixo = Vector((0, self.rig.data.bones['spine_02'].head_local.y, z))
        r = Vector((math.sin(math.radians(graus)), -math.cos(math.radians(graus)), 0))
        # A loose tunic stands more than 17 cm in front of the spine: the ray began inside it and the sash had no front.
        return self.bvh.ray_cast(eixo + r * (0.32 if abs(r.y) > 0.6 else 0.17), -r)

    def de_cima(self, x, y, z):
        """Point of the clothes seen from above: the top of the shoulders."""
        return self.bvh.ray_cast(Vector((x, y, z)), Vector((0, 0, -1)))

    def de_dentro(self, p, direcao, ate=0.13):
        """First cloth met going out of the body. From the outside the chest hides the armpit."""
        return self.bvh.ray_cast(p, direcao, ate)

    def pesponto(self, nome, acertos, mat):
        """Topstitching: thread in dashes."""
        self.traco(nome, acertos, 0.0024, mat, False, True)

    def retalho(self, nome, linhas, alto, mat):
        """Patch sewn on the clothes: rows of hits, raised by `alto`, with its edges folded down to the cloth."""
        if any(h[0] is None for l in linhas for h in l):
            linhas = [[h for h in l] for l in linhas if all(h[0] is not None for h in l)]
        if len(linhas) < 2:
            print(f'RETALHO {nome}: fora da roupa')
            return
        n, m = len(linhas), len(linhas[0])
        bm, me, donos = bmesh.new(), self.corpo.data, []

        def ponto(i, j, h):
            p, nor, idx, _ = linhas[i][j]
            donos.append(self.dono(idx, p))
            return bm.verts.new(p + nor * h)
        vs = [[ponto(i, j, alto) for j in range(m)] for i in range(n)]
        lados = [[(0, j) for j in range(m)], [(n - 1, j) for j in range(m)], [(i, 0) for i in range(n)], [(i, m - 1) for i in range(n)]]
        meio = sum((linhas[i][j][0] for i in range(n) for j in range(m)), Vector()) / (n * m)
        for i in range(n - 1):
            for j in range(m - 1):
                f = bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
                f.normal_update()
                if f.normal.dot(linhas[i][j][1]) < 0:
                    f.normal_flip()
        for lado in lados:
            baixo = [ponto(i, j, -0.001) for i, j in lado]
            for k in range(len(lado) - 1):
                (a, b), (c, d) = lado[k], lado[k + 1]
                f = bm.faces.new((vs[a][b], vs[c][d], baixo[k + 1], baixo[k]))
                f.normal_update()
                q = f.calc_center_median()
                para = q - sum((linhas[i][j][0] for i, j in ((a, m // 2), (n // 2, b))), Vector()) / 2 if lado[0][0] == lado[-1][0] else q - linhas[a][m // 2][0]
                if f.normal.dot(para) < 0:
                    f.normal_flip()
        self.pesar(self.sair(nome, bm, mat), donos)

    def dono(self, idx, p):
        """Weights of the cloth right under a point, blended over the face: with the ones of the nearest
        vertex a strap sank in the cloth as soon as the leg moved."""
        me = self.corpo.data
        perto = [(k, 1 / (1e-4 + (me.vertices[k].co - p).length)) for k in me.polygons[idx].vertices]
        total = sum(w for _, w in perto)
        return [(k, w / total) for k, w in perto]

    def no_braco(self, dono):
        """How much of a point follows the arm, from 0 (trunk) to 1."""
        return sum(g.weight * w for k, w in dono for g in self.corpo.data.vertices[k].groups if self.nomes[g.group].startswith(('upperarm_', 'lowerarm_')))

    def pesar(self, obj, donos):
        me = self.corpo.data
        for i, v in enumerate(donos):
            soma = {}
            for k, w in v if isinstance(v, list) else [(v, 1.0)]:
                for g in me.vertices[k].groups:
                    soma[g.group] = soma.get(g.group, 0.0) + g.weight * w
            for g, w in soma.items():
                nome_g = self.nomes[g]
                vg = obj.vertex_groups.get(nome_g) or obj.vertex_groups.new(name=nome_g)
                vg.add([i], w, 'REPLACE')

    def traco(self, nome, acertos, largura, mat, afina=True, tracejado=False):
        acertos = [h for h in acertos if h[0] is not None]
        if len(acertos) < 2:
            return
        bm = bmesh.new()
        pares, donos = [], []
        n = len(acertos)
        for i, (p, nor, idx, _) in enumerate(acertos):
            tang = (acertos[min(n - 1, i + 1)][0] - acertos[max(0, i - 1)][0]).normalized()
            lado = tang.cross(nor).normalized()
            larg = largura / 2 * (max(0.12, math.sin(math.pi * (i + 0.35) / (n - 0.3))) if afina else 1)
            pares.append([bm.verts.new(p + nor * 0.0026 + lado * k * larg) for k in (1, -1)])
            donos += [self.dono(idx, p)] * 2  # as the cloth under it: from one vertex alone, it stretched twice as much
        braco = [self.no_braco(d) for d in donos[::2]]
        for i, ((a, b), (c, d)) in enumerate(zip(pares, pares[1:])):
            if tracejado and i % 2:
                continue
            # In the hollow of the armpit it jumps from the trunk to the sleeve: joined, it was a string with the arm up.
            if abs(braco[i] - braco[i + 1]) > 0.4:
                continue
            f = bm.faces.new((a, c, d, b))
            f.normal_update()
            if f.normal.dot(acertos[i][1]) < 0:
                f.normal_flip()
        self.pesar(self.sair(nome, bm, mat), donos)


def emblema(qual):
    """Strokes of the emblem: [([(x, up)] in shares of its width, line width in meters, material)],
    written in the JSON."""
    return [([tuple(p) for p in q['pontos']], q.get('largura', 0.005), q.get('cor', 'painel')) for q in qual or ()]


def costuras_do_molde(co, ctx):
    """The seams that join the panels of a top (D-096), as in the flat drawing of a T-shirt: over the shoulder from the
    neck to its tip; the armhole, from that tip down to the armpit, right where the color of the sleeve begins (D-107); the side seam, from the armpit to
    the hem; and the one under the sleeve. All of them meet, and none goes on over the chest."""
    lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
    acha = lambda pontos: [h for h in pontos if h[0] is not None]
    hem_, linha = ctx['barra_jaqueta'], 0.0028
    for s, l in ((1, 'l'), (-1, 'r')):
        a, b = ctx['osso'](f'upperarm_{l}')
        lado = Vector((s, 0, 0))
        lados = [abs(h[0].x) for h in (co.ao_redor(hem_ + z, s * 90) for z in (0.12, 0.15, 0.18)) if h[0] is not None]
        lateral = min(sorted(lados)[len(lados) // 2] if lados else abs(a.x), abs(a.x) + 0.004)
        # Armpit: going up the side, the first height where the cloth goes on into the sleeve.
        axila = a.z - 0.09
        for z in lin(a.z - 0.17, a.z - 0.04, 40):
            h = co.de_dentro(Vector((0, a.y, z)), lado, 0.4)
            if h[0] is not None and abs(h[0].x) > lateral + 0.025:
                axila = z
                break
        topo = a.z + 0.05
        centro, normal = figurino.plano_da_cava(ctx, l)
        ponta = abs(centro.x) + 0.02 if ctx['manga'] > -0.85 else abs(a.x) - 0.006
        no_tronco = lambda h: ctx['manga'] <= -0.85 or (h[0] - centro).dot(normal) < 0.001
        # Shoulder seam, on the ridge: it ends at the armhole.
        pts = [h for h in acha(co.de_cima(x * s, a.y + 0.004, a.z + 0.16) for x in lin(0.052, ponta, 30)) if h[1].z > 0.2 and no_tronco(h)]
        if not ctx['traje'].get('raglan'):  # there the sleeve takes the shoulder
            co.traco(f'costura_ombro_{l}', pts, linha, 'jaqueta_linha', False)
        # Side seam, from the hem to the armpit.
        co.traco(f'lateral_{l}', [co.de_dentro(Vector((0, a.y, z)), lado, 0.4) for z in lin(hem_ + 0.005, axila - 0.004, 40)], linha, 'jaqueta_linha', False)
        if ctx['manga'] <= -0.85:  # sleeveless: the armhole is an edge, with its own trim
            continue
        pts = []
        sobe = Vector((0, 1, 0)).cross(normal) * -s
        longe = 0.2 if ctx['traje'].get('raglan') else 0.16
        for q in lin(math.radians(-175), math.radians(175), 90):  # every ray in the plane of the cut
            h = co.de_dentro(centro, Vector((0, -math.sin(q), 0)) + sobe * math.cos(q), longe)
            if h[0] is not None and h[0].z > axila - 0.01 and not figurino.na_ribana(ctx, h[0]):
                pts.append(h)
        co.traco(f'cava_{l}', pts, linha, 'jaqueta_linha', False)
        # Under the sleeve, from the armpit to the cuff.
        dentro = -co.radial(f'upperarm_{l}', 90)
        fim = 0.92 if ctx['manga'] > 0 else max(0.4, 1 + ctx['manga'] * 0.9)
        co.traco(f'costura_manga_{l}', [h for h in acha(co.de_dentro(a + (b - a) * t, dentro, 0.07) for t in lin(0.4, fim, 16)) if h[1].dot(dentro) > 0.5 and abs(h[0].x) > abs(a.x) * 0.92], 0.0024, 'jaqueta_linha', False)


def costuras(co, ctx):
    """The drawn detail of the outfit."""
    lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
    hem = ctx['barra_jaqueta']
    costuras_do_molde(co, ctx)
    # Seat of the shorts: the seam that joins the two halves behind.
    co.traco('gancho', [h for h in (co.reto(0.0, z, 1) for z in lin(hem - ctx['queda'] - 0.012, hem - ctx['queda'] - 0.07, 10)) if h[0] is not None], 0.0024, 'calca_linha', False)
    for s, l in ((1, 'l'), (-1, 'r')):
        # Shorts: side stripe between two seams, pocket and cuff.
        if ctx['traje'].get('listra_bermuda'):
            co.traco(f'faixa_bermuda_{l}', [co.no_osso(f'thigh_{l}', t, 90) for t in lin(0.13, 0.64, 26)], 0.013, 'faixa', False)
        for i, g in enumerate((80, 100)):
            longa = ctx['barra_da_perna'](s) < ctx['joelho']
            co.pesponto(f'costura_bermuda{i}_{l}', [co.no_osso(f'thigh_{l}', t, g) for t in lin(0.14, 0.96 if longa else 0.64, 100 if longa else 60)], 'calca_ponto')
            if longa:
                co.pesponto(f'costura_canela{i}_{l}', [co.no_osso(f'calf_{l}', t, g) for t in lin(0.02, 0.84, 90)], 'calca_ponto')
        if ctx['queda'] < 0.1:  # a long hem covers the pockets
            co.traco(f'bolso_{l}', [co.no_osso(f'thigh_{l}', t, 48 + 90 * (t - 0.1)) for t in lin(0.16, 0.36, 14)], 0.004, 'calca_linha', False)
            co.pesponto(f'bolso_ponto_{l}', [co.no_osso(f'thigh_{l}', t, 42 + 90 * (t - 0.1)) for t in lin(0.16, 0.36, 30)], 'calca_ponto')
        # Leggings: a stripe down the side and the seams of the knee panel.
        if ctx['traje'].get('listra_legging'):
            co.traco(f'listra_{l}', [co.no_osso(f'calf_{l}', t, 95 - 15 * t) for t in lin(0.0, 0.9, 26)], 0.011, 'faixa', False)
    # Hem of the windbreaker, and the fly of the shorts.
    def volta_(z):
        volta = [co.ao_redor(z, g) for g in lin(0, 360, 150)]
        if not ctx['traje'].get('abertura'):
            return volta
        # It stops at the opening, or it is sewn on the shirt.
        vao = [i for i, h in enumerate(volta) if h[0] is None or (abs(h[0].x) < ctx['traje']['abertura']['barra'] + 0.004 and h[0].y < ctx['osso']('spine_01')[0].y)]
        corte = next((i for i in vao if (i + 1) % len(volta) not in vao), -1) + 1
        return [h for i, h in ((i % len(volta), volta[i % len(volta)]) for i in range(corte, corte + len(volta))) if i not in vao]
    if not ctx['traje'].get('bico'):  # a hem in points is not level: the stitches crossed the coat
        co.pesponto('barra_ponto', volta_(hem - ctx['queda'] + 0.018), 'jaqueta_ponto')
    # Quilted jacket: seams across the body and around the sleeves, evenly apart.
    def no_braco_(h):
        return co.no_braco(co.dono(h[2], h[0])) > 0.5

    def pedacos_(acertos, serve):
        """A seam stays on its own part: from the sleeve to the trunk it stretched like a string with the arm up."""
        partes = [[]]
        for h in acertos:
            if h[0] is None or not serve(h):
                partes.append([])
            else:
                partes[-1].append(h)
        return [q for q in partes if len(q) > 2]
    for i in range(ctx['traje'].get('gomos', 0)):
        k = (i + 1) / (ctx['traje']['gomos'] + 1)
        z0 = hem - ctx['queda'] + 0.018
        volta = volta_(z0 + (ctx['osso']('upperarm_l')[0].z - 0.05 - z0) * k)
        for j, pedaco in enumerate(pedacos_(volta, lambda h: not no_braco_(h))):
            co.traco(f'gomo{i}_{j}', pedaco, 0.005, 'jaqueta_linha', False)
        for l in 'lr':
            anel_ = [co.no_osso(f'upperarm_{l}', 0.42 + 0.5 * k, g) for g in lin(0, 360, 60)]
            for j, pedaco in enumerate(pedacos_(anel_, no_braco_)):
                co.traco(f'gomo_manga{i}_{l}{j}', pedaco, 0.005, 'jaqueta_linha', False)
    co.pesponto('braguilha', [co.reto(0.016 - 0.012 * max(0, t - 0.6) / 0.4, hem - ctx['queda'] - 0.012 - 0.05 * t) for t in lin(0, 1, 22)], 'calca_ponto')
    # Own emblem on the chest.
    for i, (pontos, larg, mat) in enumerate(emblema(ctx['traje'].get('emblema'))):
        co.traco(f'emblema{i}', [co.reto(-0.064 + 0.034 * x, hem + 0.251 + 0.034 * z) for x, z in pontos], larg, mat)
    if ctx['traje'].get('faixa_peito'):  # stitches along both sides of the band
        nx, nz = -0.958, 0.287  # across the band (painel)
        for i, k in enumerate((0.007, 0.068)):
            co.pesponto(f'faixa_ponto{i}', [co.reto(-0.022 + nx * k + 0.287 * t, hem - 0.03 + nz * k + 0.958 * t) for t in lin(0.05 if i else 0.03, 0.33, 80)], 'jaqueta_ponto')
    # Back: a reflective chevron. The yoke was dropped: its two ends stuck out of the back as thorns.
    for i in range(2 if ctx['traje'].get('divisas') else 0):
        co.traco(f'divisa{i}', [co.reto(x, hem + 0.15 + 0.045 * i - 0.55 * abs(x), 1) for x in lin(-0.06, 0.06, 11)], 0.016, 'painel', False)


def punhos(corpo, rig, por, manga, mat='jaqueta', vira=0):
    """Rolled up sleeves: a thick cuff around the arm, where the sleeve ends (`manga`: 0 is the elbow, 1 the
    wrist, negative above the elbow)."""
    dom = osso_dominante(corpo)
    pele = BVHTree.FromPolygons([v.co for v in corpo.data.vertices], [p.vertices[:] for p in corpo.data.polygons])
    for lado in 'lr':
        osso, fim = f'lowerarm_{lado}', manga
        if manga < 0:
            osso = f'upperarm_{lado}'
            fim = 1 + manga * rig.data.bones[f'lowerarm_{lado}'].length / rig.data.bones[osso].length
        b = rig.data.bones[osso]
        a, d = b.head_local, b.tail_local - b.head_local
        eixo = d.normalized()
        u = eixo.orthogonal().normalized()
        w = eixo.cross(u)
        N = 20
        raio_dir = [u * math.cos(2 * math.pi * i / N) + w * math.sin(2 * math.pi * i / N) for i in range(N)]
        # At the elbow only the back of the arm belongs to this bone: the middle is measured below it.
        de, ate = (fim - 0.12, fim) if not vira else (fim + 0.08, fim + 0.3) if manga >= 0 else (fim - 0.35, fim - 0.05)
        perto = [v.co for v, o in zip(corpo.data.vertices, dom) if o == osso and de < (v.co - a).dot(d) / d.length_squared < ate]
        meio = sum(perto, Vector()) / max(1, len(perto)) - a
        meio = a + meio - eixo * meio.dot(eixo)

        def contorno(t):
            """Radius of the arm around it, measured on the mesh and evened: the cuff never cuts the skin."""
            r = []
            for v in raio_dir:
                hit = pele.ray_cast(meio + d * t + v * 0.11, -v, 0.11)
                r.append(0.11 - hit[3] if hit[0] is not None else 0.03)
            teto = sorted(r)[N // 3] * 1.2  # toward the chest the ray meets the shirt, not the arm
            r = [min(x, teto) for x in r]
            r = [max(r[i - 1], r[i], r[(i + 1) % N]) for i in range(N)]
            for _ in range(3):
                r = [(r[i - 1] + 2 * r[i] + r[(i + 1) % N]) / 4 for i in range(N)]
            return r
        bm = bmesh.new()
        aneis = []
        perfil = ((-0.19, -0.003), (-0.165, 0.004), (-0.13, 0.008), (-0.09, 0.009), (-0.045, 0.0065), (-0.005, 0.0095), (0.03, 0.0085), (0.042, 0.005), (0.03, -0.002))
        if manga < 0:  # a short sleeve ends in a flat stitched hem, hanging straight
            perfil = ((-0.115, -0.002), (-0.108, 0.0014), (-0.05, 0.0015), (0.0, 0.0015), (0.03, 0.0015), (0.036, 0.0), (0.03, -0.004), (-0.03, -0.006))
        if vira:  # `punho_vira`: the lining folded back in a broad, loose band
            perfil = ((-0.09, 0.0), (-0.08, 0.012), (-0.05, 0.016), (vira * 0.4, 0.015), (vira * 0.9, 0.018), (vira, 0.016), (vira + 0.012, 0.011), (vira - 0.03, -0.001))
        reto = contorno(fim - 0.06) if manga < 0 else None
        if vira:  # one loose ring outside the sleeve: following the arm, the front of it sank in the cloth
            aneis_ = [contorno(fim + t) for t in (-0.12, -0.08, -0.04, 0.0)]
            reto = [max(rs) + 0.002 for rs in zip(*aneis_)]
            reto = [max(r, 0.93 * max(reto)) for r in reto]
        for t, sobra in perfil:
            aneis.append([bm.verts.new(meio + d * (fim + t) + v * (r + sobra)) for v, r in zip(raio_dir, reto or contorno(fim + t))])
        for x, y in zip(aneis, aneis[1:]):
            for i in range(N):
                bm.faces.new((x[i], x[(i + 1) % N], y[(i + 1) % N], y[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        obj = por(f'punho_{lado}', bm, mat, {osso: 1.0})
        if vira:  # it bends with the skin inside it: held by one bone, the elbow came out through the front
            braco = (f'upperarm_{lado}', f'lowerarm_{lado}')
            nomes = {g.index: g.name for g in corpo.vertex_groups}
            pele_ = [((v.co - a).dot(d) / d.length_squared, v) for v, o in zip(corpo.data.vertices, dom) if o in braco]
            grupos = {b_: obj.vertex_groups.get(b_) or obj.vertex_groups.new(name=b_) for b_ in braco}
            for j, (t, _) in enumerate(perfil):
                soma = dict.fromkeys(braco, 1e-6)
                for t_, v in pele_:
                    if abs(t_ - fim - t) < 0.05:
                        for g in v.groups:
                            if nomes[g.group] in soma:
                                soma[nomes[g.group]] += g.weight
                for b_, w_ in soma.items():
                    grupos[b_].add(list(range(j * N, (j + 1) * N)), w_ / sum(soma.values()), 'REPLACE')


# Casual sneaker, measured on photos of real ones (D-077), in shares of its length from the toe (0)
# to the heel (1): round toe, widest at a third, narrow waist, oval heel; the upper is a low dome that
# climbs at the laces, and the collar dips at the ankle and rises again behind.
TENIS_LARGURA = ((0.0, 0.196), (0.2, 0.204), (0.34, 0.206), (0.5, 0.182), (0.64, 0.158), (0.8, 0.15), (1.0, 0.15))
TENIS_ALTURA = ((0.0, 0.18), (0.05, 0.195), (0.14, 0.215), (0.25, 0.235), (0.34, 0.27), (0.46, 0.34), (0.58, 0.41), (0.64, 0.405), (0.78, 0.35), (0.9, 0.39), (0.96, 0.4), (1.0, 0.375))
TENIS_SOLA = 0.105
TENIS_BOCA = 0.6  # where the opening for the ankle starts; it ends right behind the leg


class Forma:
    """The shape of one shoe: `sup(t, s)` is the point of the upper at `t` from the toe to the heel and
    `s` across it (-1 and 1 on the sole, 0 on top)."""

    def __init__(self, y0, comp, eixo, chao, dentro, perna):
        self.y0, self.comp, self.eixo, self.chao, self.dentro = y0, comp, eixo, chao, dentro
        # Leg at the collar (middle, half width, front and back): the opening is cut to its measure.
        self.perna_x, self.perna_l, frente, tras = perna
        self.perna_t = tuple((y - y0) / comp for y in (frente, tras))
        self.boca = (TENIS_BOCA, self.perna_t[1] + 0.004)

    def aba(self, t):
        """Half width of the collar: the leg plus its padding."""
        a, b = self.perna_t
        x = (t - (a + b) / 2) / ((b - a) / 2 + 0.006)
        return (self.perna_l + 0.0012) * max(0.34, math.sqrt(max(0.0, 1 - x * x)))

    def meia(self, t):
        w = curva(TENIS_LARGURA, t)
        if t < 0.24:
            w *= max(0.0, 1 - ((0.24 - t) / 0.24) ** 2.3) ** (1 / 2.1)
        if t > 0.86:
            w *= max(0.0, 1 - ((t - 0.86) / 0.14) ** 2.2) ** (1 / 2.1)
        return w * self.comp

    def centro(self, t):
        # The big toe leads: the front of the print leans to the inner side.
        return self.eixo(self.y0 + t * self.comp) + self.dentro * self.comp * 0.022 * (1 - min(1.0, t / 0.4)) ** 2 * min(1.0, t / 0.08)

    def ponta(self, t):  # toe spring
        return self.comp * 0.03 * max(0.0, 1 - t / 0.28) ** 2

    def sup(self, t, s):
        c, w = self.comp, self.meia(t)
        base = TENIS_SOLA * c - 0.004
        h = curva(TENIS_ALTURA, t) * c
        if t < 0.07:  # the toe rounds over instead of ending in a ridge
            h = base + (h - base) * max(0.0, 1 - ((0.07 - t) / 0.07) ** 2.4) ** 0.5
        a = abs(s)
        # Low dome at the toes and the laces.
        g = (1 - a) * math.pi / 2
        cheio = curva(((0.0, 0.62), (0.3, 0.7), (0.5, 0.95), (1.0, 1.0)), t)  # box at the toe, slope at the laces
        x, z = w * 0.97 * max(0.0, math.cos(g)) ** cheio, base + (h - base) * math.sin(g) ** 0.86
        # Around the ankle: a wall that leans in up to the edge of the collar. One turns into the
        # other slowly; at once, the collar ended in spikes.
        muda = max(0.0, min(1.0, (t - 0.42) / (self.boca[0] - 0.42)))
        meio, y = self.centro(t), t
        if muda > 0:
            muda = muda * muda * (3 - 2 * muda)
            aba = min(self.aba(t), w * 0.9)
            k = min(1.0, (1 - a) / 0.58)
            # Going up, the shoe closes over the ankle: its middle moves to the leg and the heel leans to it.
            meio += (self.perna_x - meio) * muda * k ** 1.5
            y -= 0.56 * max(0.0, t - self.boca[1]) * k ** 1.6
            px = w * 0.97 + (aba - w * 0.97) * k ** 1.5 + 0.012 * c * math.sin(math.pi * k) * min(1.0, w / (0.14 * c))
            pz = base + (h - base) * k ** 0.85
            if a < 0.42:
                dentro = (0.42 - a) / 0.42
                px = aba * (1 - dentro)
                if self.boca[0] < t < self.boca[1]:  # lining, from the padded edge down into the shoe
                    pz = h - (h - base) * min(1.0, dentro * 1.8)
                    px = aba * 0.93 * (1 - dentro)
                else:
                    pz = h + 0.01 * c * math.sin(math.pi / 2 * dentro) * (t < 0.8)
            x, z = x + (px - x) * muda, z + (pz - z) * muda
        return Vector((meio + math.copysign(x, s), self.y0 + y * c, self.chao + self.ponta(t) + z))

    def fora(self, t, s, dist):
        """The same point, `dist` meters out of the upper."""
        e = 0.012
        n = (self.sup(min(1, t + e), s) - self.sup(max(0, t - e), s)).cross(self.sup(t, min(1, s + e)) - self.sup(t, max(-1, s - e))).normalized()
        p = self.sup(t, s)
        if n.dot(p - Vector((self.centro(t), p.y, self.chao + TENIS_SOLA * self.comp))) < 0:
            n.negate()
        return p + n * dist

    def contorno(self, k, z, sobra=0.0):
        """Outline of the sole at height `z`."""
        n = 15
        ts = [(1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]
        lado = lambda t, s: Vector((self.centro(t) + s * (self.meia(t) * k + sobra * min(1.0, self.meia(t) / (0.05 * self.comp))),
                                    self.y0 + t * self.comp + sobra * (2 * t - 1) + (k - 1) * (t - 0.5) * self.comp, self.chao + z + self.ponta(t)))
        return [lado(t, 1) for t in ts] + [lado(t, -1) for t in ts[-2:0:-1]]


def tubo(pontos, raio, lados=6, achatar=1.0):
    """Round cord along a list of points."""
    bm = bmesh.new()
    aneis = []
    for i, p in enumerate(pontos):
        d = (pontos[min(len(pontos) - 1, i + 1)] - pontos[max(0, i - 1)]).normalized()
        u = d.cross(Vector((0, 0, 1)))
        if aneis and achatar == 1.0:  # a round cord carries its frame along: a hanging one crossed the vertical, turned at once and pinched
            u = antes - d * antes.dot(d)
        u = (u if u.length > 1e-3 else Vector((1, 0, 0))).normalized()
        antes = u
        w = d.cross(u)
        aneis.append([bm.verts.new(p + (u * math.cos(a) + w * math.sin(a) * achatar) * raio) for a in (2 * math.pi * k / lados for k in range(lados))])
    for a, b in zip(aneis, aneis[1:]):
        for k in range(lados):
            bm.faces.new((a[k], a[(k + 1) % lados], b[(k + 1) % lados], b[k]))
    bm.faces.new(aneis[0])
    bm.faces.new(aneis[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def medida(verts, dom, lado, z):
    """Leg at a height: middle, half width, front and back."""
    ps = [v.co for v, o in zip(verts, dom) if o in (f'calf_{lado}', f'foot_{lado}') and abs(v.co.z - z) < 0.012]
    xs, ys = [p.x for p in ps], [p.y for p in ps]
    print(f'CANELA {lado}: {(max(xs) - min(xs)) * 100:.1f} x {(max(ys) - min(ys)) * 100:.1f} cm')
    return (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2, min(ys), max(ys)


def acolchoado(fo, verts, dom, lado):
    """Padded roll that fills the opening of the shoe from the edge of the collar to the leg, all
    around: it is what holds a shoe on the foot. It presses 1.5 mm into both (D-081)."""
    n = 20
    centro = Vector((fo.perna_x, fo.y0 + sum(fo.perna_t) / 2 * fo.comp, 0))
    ts = [fo.boca[0] + (fo.boca[1] - fo.boca[0]) * i / 14 for i in range(15)]
    borda = [fo.sup(t, 0.42) for t in ts] + [fo.sup(t, -0.42) for t in reversed(ts)]
    perna = [v.co for v, o in zip(verts, dom) if o in (f'calf_{lado}', f'foot_{lado}')]
    aneis = []
    for i in range(n):
        g = 2 * math.pi * i / n
        d = Vector((math.cos(g), math.sin(g), 0))
        # Edge of the collar in this direction.
        p = max((a.lerp(b, x / 8) for a, b in zip(borda, borda[1:] + borda[:1]) for x in range(9)),
                key=lambda p: (p - centro).to_2d().normalized().dot(d.to_2d()))
        fora = (p - centro).to_2d().length
        # Skin of the leg at that height, averaged so the roll has no bumps.
        soma = peso = 0.0
        for v in perna:
            r = (v - centro).to_2d()
            w = math.exp(-((v.z - p.z) / 0.008) ** 2 - (r.angle(d.to_2d()) / 0.25) ** 2) if r.length > 1e-4 else 0
            soma, peso = soma + r.length * w, peso + w
        dentro = min(fora, soma / max(peso, 1e-9))
        aneis.append((d, dentro - 0.0015, max(fora, dentro) + 0.0015, p.z))
    for _ in range(2):
        aneis = [(b[0], *((a[k] + 2 * b[k] + c[k]) / 4 for k in (1, 2, 3))) for a, b, c in zip(aneis[-1:] + aneis, aneis, aneis[1:] + aneis[:1])]
    bm = bmesh.new()
    voltas = []
    for d, dentro, fora, z in aneis:
        meio, meia = (dentro + fora) / 2, (fora - dentro) / 2
        voltas.append([bm.verts.new(Vector((centro.x, centro.y, z - 0.0015)) + d * (meio + meia * math.cos(h)) + Vector((0, 0, 0.0045 * math.sin(h))))
                       for h in (math.pi * (-0.25 + 1.5 * k / 4) for k in range(5))])
    for a, b in zip(voltas, voltas[1:] + voltas[:1]):
        for k in range(4):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if max(bm.faces, key=lambda f: f.calc_center_median().z).normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm


def tenis(corpo, rig, por, bico='sola', calcado=None):
    """Casual sneakers in place of the bare feet, lofted along the foot (D-077). Built from rings
    stacked up to the ankle they were a pyramid."""
    dom = osso_dominante(corpo)
    verts = corpo.data.vertices
    pano = {corpo.data.materials.find(n) for n in ('calca', 'contorno')}  # long trousers are not the ankle: the shoe grew to their size
    for p in corpo.data.polygons:
        if p.material_index in pano:
            for i in p.vertices:
                dom[i] = None
    for lado in 'lr':
        idx = [i for i, o in enumerate(dom) if o in (f'foot_{lado}', f'ball_{lado}')]
        cos = [verts[i].co.copy() for i in idx]
        chao = min(v.z for v in cos)
        baixo = [v for v in cos if v.z < chao + 0.05]
        y0, y1 = min(v.y for v in baixo) - 0.01, max(v.y for v in baixo) + 0.014
        comp = y1 - y0
        cx = lambda y: (sum(v.x * w for v, w in ((v, 1 / (0.01 + abs(v.y - y))) for v in baixo))
                        / sum(1 / (0.01 + abs(v.y - y)) for v in baixo))
        xa, xb = cx(y0), cx(y1)
        fo = Forma(y0, comp, lambda y: xb + (xa - xb) * (y1 - y) / comp, chao, -1 if lado == 'l' else 1, medida(verts, dom, lado, chao + 0.36 * comp))
        peso = {f'foot_{lado}': 1.0}

        def fechar(aneis, tampas=True):
            bm = bmesh.new()
            aneis = [[bm.verts.new(p) for p in a] for a in aneis]
            n = len(aneis[0])
            for a, b in zip(aneis, aneis[1:]):
                for i in range(n):
                    bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            if tampas:
                bm.faces.new(aneis[0])
                bm.faces.new(aneis[-1])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            return bm

        h = TENIS_SOLA * comp
        por(f'sola_{lado}', fechar([fo.contorno(0.95, 0), fo.contorno(1.0, h * 0.1, 0.002), fo.contorno(1.0, h * 0.24, 0.004), fo.contorno(1.0, h * 0.84, 0.0035), fo.contorno(1.0, h, 0.0015), fo.contorno(0.94, h)]), 'sola', peso)
        # A groove around the sole, and the stitched line where the upper meets it.
        por(f'sola_friso_{lado}', fechar([fo.contorno(1.0, h * 0.3, 0.0044), fo.contorno(1.0, h * 0.38, 0.0044)], False), 'sola_linha', peso)
        por(f'sola_linha_{lado}', fechar([fo.contorno(1.0, h * 0.97, 0.0022), fo.contorno(0.99, h * 1.05, 0.001)], False), 'contorno', peso)

        ts = sorted({*((1 - math.cos(math.pi * i / 16)) / 2 for i in range(17)), 0.004, fo.boca[0], fo.boca[0] + 0.004, fo.boca[1] - 0.004, fo.boca[1]})
        ss = [-1, -0.86, -0.7, -0.55, -0.46, -0.421, -0.4, -0.2]
        ss = ss + [0.0] + [-x for x in reversed(ss)]
        bm = bmesh.new()
        malha = [[bm.verts.new(fo.sup(t, s)) for s in ss] for t in ts]
        marca = bm.faces.layers.int.new('parte')
        for a, b, t0, t1 in zip(malha, malha[1:], ts, ts[1:]):
            for i in range(len(ss) - 1):
                s_ = abs(ss[i] + ss[i + 1]) / 2
                boca = fo.boca[0] < (t0 + t1) / 2 < fo.boca[1]
                f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
                f[marca] = 2 if (boca and s_ < 0.42) or (calcado == 'alpargata' and 0.36 < (t0 + t1) / 2 < 0.6 and s_ < 0.5) else 1 if t0 > 0.9 and s_ < 0.6 else 0
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        topo = max(bm.faces, key=lambda f: f.calc_center_median().z if ts[4] < (f.calc_center_median().y - y0) / comp < 0.5 else -1)
        if topo.normal.z < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        # Toe cap: cut by a slanted plane, so its edge curves back along the sides.
        ponto, normal = Vector((0, y0 + comp * 0.27, chao + comp * 0.24)), Vector((0, 1, 0.75)).normalized()
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=ponto, plane_no=normal)
        for f in bm.faces:
            if (f.calc_center_median() - ponto).dot(normal) < 0:
                f[marca] = 3
        for k, mat in enumerate(('tenis', 'sola', None, bico)):
            if mat is None:  # under the padding, never seen
                continue
            parte = bm.copy()
            c_ = parte.faces.layers.int['parte']
            bmesh.ops.delete(parte, geom=[f for f in parte.faces if f[c_] != k], context='FACES')
            por(f'{("tenis", "talao", "forro", "bico")[k]}_{lado}', parte, mat, peso)
        bm.free()
        por(f'forro_{lado}', acolchoado(fo, verts, dom, lado), 'sola_linha', peso)

        def fita(caminho, larg, alto, mat, nome):
            """Strip laid on the upper along [(t, s)], `larg` wide in s."""
            bm = bmesh.new()
            linhas = []
            for i, (t, s) in enumerate(caminho):
                (ta, sa), (tb, sb) = caminho[max(0, i - 1)], caminho[min(len(caminho) - 1, i + 1)]
                n = Vector((-(sb - sa) * 0.45, (tb - ta) / 0.45)).normalized()  # across, with s about as long as 0.45 t
                w = larg(i / (len(caminho) - 1)) / 2
                linhas.append([bm.verts.new(fo.fora(t + n.x * w * k * 0.45, max(-0.99, min(0.99, s + n.y * w * k)), alto if abs(k) < 1 else 0.0)) for k in (-1, -0.8, 0, 0.8, 1)])
            for a, b in zip(linhas, linhas[1:]):
                for k in range(4):
                    bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            f = bm.faces[:][len(bm.faces) // 2]
            m = f.calc_center_median()
            if f.normal.dot(m - Vector((fo.centro((m.y - y0) / comp), m.y, chao + h))) < 0:
                bmesh.ops.reverse_faces(bm, faces=bm.faces)
            por(f'{nome}_{lado}', bm, mat, peso)

        linha = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
        for s_ in (-1, 1):
            if calcado == 'alpargata':
                break
            # Eyestay beside the laces, and the wave of the character on the side (never stripes).
            fita([(t, s_ * (0.2 + 0.1 * (t - 0.3))) for t in linha(0.29, 0.595, 9)], lambda x: 0.15, 0.0022, 'tenis', f'ilhoseira{s_}')
            if calcado:
                continue
            fita([(0.44 + 0.4 * x, s_ * (0.86 - 0.2 * x - 0.1 * math.sin(x * 2 * math.pi))) for x in linha(0, 1, 15)], lambda x: 0.035 + 0.13 * math.sin(math.pi * min(1.0, x * 0.85 + 0.1)), 0.0016, 'sola', f'onda{s_}')
        # Tongue: a padded slab between the eyestays that comes out of the collar.
        bm = bmesh.new()
        aneis = []
        a_, b_ = fo.sup(0.5, 0), fo.sup(0.595, 0)
        sobe = (b_ - a_).normalized()
        for k, larg, grosso in ((0.0, 0.07, 0.004), (0.35, 0.078, 0.007), (0.7, 0.084, 0.008), (0.95, 0.08, 0.007), (1.05, 0.066, 0.003)):
            c = a_ + sobe * comp * 0.2 * k + Vector((0, 0, 0.002))
            n = Vector((0, -sobe.z, sobe.y))
            n = n if n.z > 0 else -n
            aneis.append([bm.verts.new(c + Vector((math.cos(g) * larg * comp, 0, -abs(math.cos(g)) ** 2 * 0.012 * comp)) + n * math.sin(g) * grosso) for g in (2 * math.pi * i / 12 for i in range(12))])
        for a, b in zip(aneis, aneis[1:]):
            for i in range(12):
                bm.faces.new((a[i], a[(i + 1) % 12], b[(i + 1) % 12], b[i]))
        bm.faces.new(aneis[0])
        bm.faces.new(aneis[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        por(f'lingua_{lado}', bm, 'pele' if calcado == 'alpargata' else 'tenis' if calcado and calcado != 'tira' else 'sola', peso)
        # Laces: a bar over each pair of eyelets, the crossing between them, and a small bow.
        if calcado == 'alpargata':  # low slip-on: the instep is bare
            fita([(t, 0) for t in linha(0.33, 0.61, 17)], lambda x: 1.35 * math.sin(math.pi / 2 * min(1.0, x * 1.6 + 0.12)), 0.0055, 'pele', 'peito')
            continue
        if calcado in ('sapatilha', 'bota'):  # slip-on
            continue
        if calcado == 'tira':  # one wide strap over the white tongue, instead of laces
            fita([(0.43, 0.8 * s_) for s_ in linha(-1, 1, 17)], lambda x: 0.34, 0.006, 'cadarco', 'tira')
            continue
        if calcado == 'velcro':  # one broad strap over the instep
            fita([(0.45, s) for s in linha(-0.66, 0.66, 15)], lambda x: 0.36, 0.006, 'cadarco', 'velcro')
            continue
        furos = linha(0.315, 0.565, 6)
        r = comp * 0.0105
        for i, t in enumerate(furos):
            por(f'cadarco{i}_{lado}', tubo([fo.fora(t, s, 0.0035 + 0.002 * (1 - abs(s) / 0.22)) for s in linha(-0.22, 0.22, 5)], r, 5, 0.6), 'cadarco', peso)
            if i:
                for s_ in (-1, 1):
                    por(f'cruza{i}{s_}_{lado}', tubo([fo.fora(furos[i - 1] + (t - furos[i - 1]) * (x + 1) / 2, s_ * 0.2 * x, 0.003) for x in linha(-1, 1, 4)], r * 0.85, 4, 0.7), 'cadarco', peso)
        no = fo.fora(0.575, 0, 0.007)
        por(f'no_{lado}', esfera(1.0, no, (comp * 0.022, comp * 0.017, comp * 0.015), seg=8, aneis=6), 'cadarco', peso)
        for s_ in (-1, 1):
            laco = [Vector((s_ * x, y, z)) * comp for x, y, z in ((0.0, 0, 0), (0.045, -0.02, 0.018), (0.095, -0.03, 0.006), (0.115, -0.03, -0.02), (0.085, -0.035, -0.025), (0.04, -0.025, -0.006), (0.0, 0, 0))]
            por(f'laco{s_}_{lado}', tubo([no + p for p in laco], r * 0.9, 4), 'cadarco', peso)
            por(f'pontas{s_}_{lado}', tubo([no + Vector((s_ * x, y, z)) * comp for x, y, z in ((0, 0, 0), (0.03, -0.045, 0.004), (0.055, -0.085, -0.03))], r * 0.8, 4), 'cadarco', peso)
        print(f'TENIS {lado}: comprimento {comp:.3f}, chao {chao:.3f}, tornozelo {rig.data.bones["foot_" + lado].head_local}, y {y0:.3f} a {y1:.3f}')
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    bm.verts.ensure_lookup_table()
    tornozelo = rig.data.bones['foot_l'].head_local.z
    corte = tornozelo + 0.03
    pano_ = {corpo.data.materials.find(n) for n in ('calca', 'contorno')}  # long trousers go on over the shoe
    calca_ = {v for f in bm.faces if f.material_index in pano_ for v in f.verts}
    perna_ = [f for f in bm.faces if f.material_index not in pano_]
    bmesh.ops.bisect_plane(bm, geom=perna_ + list(dict.fromkeys(e for f in perna_ for e in f.edges)) + list(dict.fromkeys(v for f in perna_ for v in f.verts)), plane_co=(0, 0, corte), plane_no=(0, 0, 1))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < corte - 1e-5 and v not in calca_], context='VERTS')
    longa = any(v.co.z < tornozelo + 0.06 for v in calca_)
    # What is left of the bare foot (its heel came out behind the shoe under long trousers).
    pe_ = {corpo.data.materials.find(n) for n in ('tenis', 'sola')}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in pe_], context='FACES')
    # Pant legs: an even hem that falls over the shoe.
    barra = [e for e in bm.edges if e.is_boundary and (e.verts[0].co.z + e.verts[1].co.z) / 2 < tornozelo + 0.06 and e.link_faces[0].material_index not in pano_]
    for sinal in (-1, 1):
        perna = [e for e in barra if e.verts[0].co.x * sinal > 0]
        if not perna:
            continue
        vs = dict.fromkeys(v for e in perna for v in e.verts)
        meio = sum((v.co for v in vs), Vector()) / len(vs)
        material_ = perna[0].link_faces[0].material_index
        novo = bmesh.ops.extrude_edge_only(bm, edges=perna)['geom']
        for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
            r = Vector((v.co.x - meio.x, v.co.y - meio.y, 0))
            v.co = Vector((meio.x, meio.y, tornozelo - 0.05)) + r * (0.6 if longa else 0.95)
        for f in (g for g in novo if isinstance(g, bmesh.types.BMFace)):
            f.material_index, f.smooth = material_, True
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - meio) < 0:
                f.normal_flip()
    bm.to_mesh(corpo.data)
    bm.free()


def recortar(bm, vale, campo):
    """Takes out of the faces in `vale` what lies where `campo` is negative, cutting the faces along the line."""
    figurino.riscar(bm, vale, campo)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if vale(f) and campo(f.calc_center_median()) < 0], context='FACES')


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
    if cfg['traje']['gola'].get('fecha'):
        adereco.tapar_nuca(corpo, pescoco, altura / 3.3)
    if cfg['traje'].get('abertura'):  # with the collar open, the rest of the jacket around the throat would show
        bm = bmesh.new()
        bm.from_mesh(corpo.data)
        fica = {corpo.data.materials.find(n) for n in ('jaqueta', 'contorno', 'pele', 'camiseta')}
        raio_ = altura / 3.3 * 1.02
        pano_ = {corpo.data.materials.find(n) for n in ('jaqueta', 'contorno')}
        abre_ = math.radians((cfg['traje'].get('gola') or {}).get('abre', 38))  # behind the standing collar more of it goes
        # Cut along one even line: with whole faces taken out, the edge was torn and showed as scraps by the neck.
        def dentro(co, da_jaqueta):
            r, lado_ = math.hypot(co.x, co.y - pescoco.y), abs(math.atan2(co.x, pescoco.y - co.y))
            raio = raio_ * (1 + 0.16 * soltos.suave((lado_ - abre_) / 0.2 + 0.5)) if da_jaqueta else raio_
            return max(r - raio, pescoco.z - (0.02 if da_jaqueta else 0.035) - co.z, co.y - pescoco.y)
        for jq in (True, False):
            recortar(bm, lambda f: f.material_index in fica and (f.material_index in pano_) == jq, lambda co: dentro(co, jq))
        bm.to_mesh(corpo.data)
        bm.free()
    # The cut edge of the jacket goes inside the collar, or it shows as torn cloth around it.
    w_ = altura / 3.3
    for v in corpo.data.vertices:
        r = Vector((v.co.x, v.co.y - pescoco.y, 0))
        k = max(0.0, min(1.0, (v.co.z - pescoco.z + 0.4 * w_) / (0.3 * w_)))
        if cfg.get('so_corpo') and r.length > 1e-6:  # bare, the sides and the back are the trapezius: only the throat goes in
            k *= max(0.0, min(1.0, -1.8 * r.y / r.length - 0.4))
        if not k or r.length > 4 * w_:
            continue
        lim = w_ * (1.1 - (0.6 if cfg['traje']['gola'].get('decote') else 0.4 + 0.66 * (1 - q.get('pescoco_fino', 1.0))) * k) * (1 + 1.6 * (r.x / r.length) ** 2 * (1 - k))
        if r.length > lim:
            v.co -= r * (1 - lim / r.length)
    if cfg.get('so_corpo') and cfg.get('porte', {}).get('garganta_lisa', True):
        # The cut rim of the trunk sinks into the neck, front and sides: left outside it, it showed as torn skin.
        for v in corpo.data.vertices:
            r = Vector((v.co.x, v.co.y - pescoco.y, 0))
            k = soltos.suave((v.co.z - pescoco.z + 0.05) / 0.06)
            if r.length > 1e-6:  # only the throat: at the sides it left a flap between the neck and the shoulder
                k *= soltos.suave((-r.y / r.length - 0.55) / 0.3)
            if not k or not 1e-6 < r.length < 1.6 * w_ or r.y > 0.35 * r.length:
                continue
            r_ = r.length * (1 - k) + min(r.length, 0.34 * w_) * k
            v.co -= r * (1 - r_ / r.length)
    if cfg['traje']['gola'].get('decote'):
        adereco.decote_rasgado(corpo, pescoco, w_, cfg['traje']['gola']['decote'])
    queixo = ossos['upperarm_l'].head_local.z + q['pescoco']
    rosto = Cranio(Vector((0, pescoco.y + q['avanco'], 0)), altura, q, prop)
    rosto.boca = cfg.get('rosto', {}).get('boca', 1.0)  # width of the mouth
    rosto.olho_x = cfg.get('rosto', {}).get('olho_x', 0.52)  # middle of the eye: the bones of the look and of the brow follow it
    rosto.dentes = cfg.get('rosto', {}).get('dentes', 1.0)  # how much of the teeth shows; the tongue takes the rest
    rosto.queixo_fica = 0.7  # how much of the opening the chin does not follow
    rosto.c.z = queixo + rosto.baixo * rosto.W
    print('MEDIDAS prumo y', {n: round(ossos[n].head_local.y, 3) for n in ('foot_l', 'calf_l', 'thigh_l', 'spine_01', 'spine_03', 'upperarm_l', 'neck_01', 'head')}, 'orelha', round(rosto.c.y, 3))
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
        return pecas[-1]

    if not cfg.get('so_corpo'):
        tenis(corpo, rig, por, 'bico' if 'bico' in cfg['cores'] else 'sola', cfg['traje'].get('calcado'))
    if cfg['traje'].get('punho', True):
        punhos(corpo, rig, por, cfg['traje']['manga'], cfg['traje'].get('punho_cor', 'jaqueta'), cfg['traje'].get('punho_vira', 0))
    soltos.limpar()
    expressao.ossos(rosto)
    por('cabeca', rosto.malha(), 'pele')
    soltos.pesar(pecas[-1], expressao.pesos(rosto))
    # Neck: wide where it leaves the shoulders (trapezius), up into the skull behind the jaw. The
    # back half opens towards the top (nape and the muscle behind the ear) and meets the skull in one
    # shallow curve: the head must not end in a step over the neck.
    ini, fim = pescoco + Vector((0, 0, -0.045)), Vector((0, c.y + W * 0.16, c.z - W * 0.38))
    nu = cfg.get('so_corpo')  # no collar to hide its base: it narrows and ends inside the trunk
    colunas = {  # by height along the neck: half width, then depth of the front and of the back
        'rx': [(0, 0.5), (0.2, 0.62), (0.42, 0.73), (0.7, 0.71), (1, 0.72)] if nu or cfg['traje']['gola'].get('decote') else [(0, 0.86), (0.2, 0.78), (0.42, 0.73), (0.7, 0.71), (1, 0.72)],
        'ry': [(0, 0.25), (0.2, 0.42), (0.42, 0.62), (0.7, 0.64), (1, 0.66)] if nu or cfg['traje']['gola'].get('decote') else [(0, 0.64), (0.2, 0.63), (0.42, 0.63), (0.7, 0.64), (1, 0.66)],
        'ty': [(0, 0.42), (0.2, 0.5), (0.42, 0.63), (1, 0.68)] if nu or cfg['traje']['gola'].get('fecha') else [(0, 0.66), (0.2, 0.65), (0.42, 0.65), (1, 0.68)]}
    # The top of its back half is the surface of the skull itself, so there is no crease between them.
    t_borda = (c.z - fim.z) / (rosto.baixo * W)
    borda = [rosto.ponto(t_borda, 2 * math.pi * i / 240) - fim for i in range(240)]
    # How it leans at that height: the neck leaves it at the same angle, or the light shows the joint.
    inclina = [(rosto.ponto(t_borda - 0.05, 2 * math.pi * i / 240) - fim - b) / (0.05 * rosto.baixo * W) for i, b in enumerate(borda)]

    # The nape leaves the back and goes up to the skull in one even line: with a depth of its own, the bare neck
    # stood 2 to 3 cm behind the back and came in again under the hair, a lump (D-119).
    nas_costas = max((v.co.y for v in corpo.data.vertices if abs(v.co.x) < 0.03 and abs(v.co.z - ini.z) < 0.012), default=None) if nu else None

    def no_pescoco(k, a, folga=0.0):
        rx, ry, ty = (curva(colunas[n], k) for n in ('rx', 'ry', 'ty'))
        fino = 1 - (1 - q.get('pescoco_fino', 1.0)) * min(1.0, k / 0.25)  # the shoulders keep their width
        rx, ry = rx * fino, ry * fino
        tras_ = max(0.0, math.sin(a))
        p = Vector((math.cos(a) * rx, math.sin(a) * (ty if tras_ else ry), 0)) * W
        x = max(0.0, min(1.0, (k - 0.3) / 0.7))  # long, so that the nape is one even curve
        if x and tras_:
            d = p.normalized()
            n_ = max(range(240), key=lambda i: borda[i].normalized().dot(d))
            alvo = borda[n_] * 1.004 - inclina[n_] * 0.22 * W * (1 - math.exp(-(fim.z - ini.z) * (1 - k) / (0.22 * W)))
            p = p.lerp(Vector((alvo.x, alvo.y, 0)), x * x * (3 - 2 * x) * min(1.0, tras_ * 2.2) ** 0.8)
        if nas_costas is not None and tras_:
            meio = ini.lerp(fim, k)
            reta = (nas_costas - 0.004) * (1 - k) + (fim.y + topo_nuca) * k
            fundo = no_eixo(k)
            p.y = (reta - meio.y) * (p.y / fundo if fundo > 0.2 * W else tras_)
        return ini.lerp(fim, k) + p + p.normalized() * folga * W

    def no_eixo(k):
        """How far back the middle of the nape goes at this height, before it is set straight."""
        nonlocal nas_costas
        guarda, nas_costas = nas_costas, None
        y = (no_pescoco(k, math.pi / 2) - ini.lerp(fim, k)).y
        nas_costas = guarda
        return y
    topo_nuca = no_eixo(1.0)
    if nu:  # under a big low head the skull starts far ahead: the nape does not follow it there, it goes on up into it
        topo_nuca = max(topo_nuca, nas_costas - 0.3 * (fim.z - ini.z) - fim.y)

    def dentro_do_pescoco(p):
        k = (p.z - ini.z) / (fim.z - ini.z)
        if not 0 <= k <= 1:
            return False
        r = p - ini.lerp(fim, k)
        n_ = max((no_pescoco(k, math.pi * i / 60) - ini.lerp(fim, k) for i in range(61)), key=lambda v: v.normalized().dot(r.normalized()))
        return r.y > 0 and r.length < n_.length - 0.07 * W  # keeps an overlap

    # Hairline of the nape, in W from the ear: from behind the ear down to the nape in an even curve, level at both ends.
    linha_nuca = lambda y: -0.42 - 0.6 * (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (y - 0.16) / 0.66)))
    bm = bmesh.new()
    aneis = [[bm.verts.new(no_pescoco(k, 2 * math.pi * i / 32)) for i in range(32)] for k in [i / 14 for i in range(15)]]
    if nu:
        aneis.append([bm.verts.new(v.co + Vector((0, 0, 0.4 * W * max(0.0, math.sin(2 * math.pi * i / 32))))) for i, v in enumerate(aneis[-1])])
    for a_, b_ in zip(aneis, aneis[1:]):
        for i in range(32):
            bm.faces.new((a_[i], a_[(i + 1) % 32], b_[(i + 1) % 32], b_[i]))
    por('pescoco', bm, 'pele', {'neck_01': 0.7, 'head': 0.3})
    # Its base stays with the trunk: turning with the head, it came out over the jacket in the launch.
    grupo = {n: pecas[-1].vertex_groups.get(n) or pecas[-1].vertex_groups.new(name=n) for n in ('spine_03', 'neck_01', 'head')}
    for v in pecas[-1].data.vertices:
        tronco = 0.85 * (1 - soltos.suave((v.co.z - ini.z) / (fim.z - ini.z) / 0.4))
        for n, k in (('spine_03', tronco), ('neck_01', 0.7 * (1 - tronco)), ('head', 0.3 * (1 - tronco))):
            grupo[n].add([v.index], k, 'REPLACE')
    ponta_ = cfg.get('rosto', {}).get('orelha_ponta', 0.0)  # pointed ear: how far the top goes up and back, in W

    def afinar_orelha(bm, lado):
        for v in bm.verts if ponta_ else ():
            t = max(0.0, v.co.z / (0.45 * W)) ** 2
            v.co.y = v.co.y * (1 - 0.8 * min(1.0, t)) + 0.9 * ponta_ * t * W
            v.co.x += lado * 0.7 * ponta_ * t * W  # clear of the hair
            v.co.z += ponta_ * t * W

    for lado in (-1, 1):
        # From the brow to the base of the nose, at the tragion (the origin of the skull).
        centro = c + Vector((lado * 1.07, 0.06, -0.12)) * W
        tomba = Matrix.Translation(centro) @ Matrix.Rotation(math.radians(-14), 4, 'X') @ Matrix.Rotation(math.radians(-lado * 34), 4, 'Z')  # the back edge stands off the head
        for nome, desvio, esc, mat in (('orelha', (0, 0, 0), (0.11, 0.33, 0.45), 'pele'), ('orelha_dentro', (lado * 0.055, -0.07, -0.03), (0.07, 0.1, 0.15), 'pele_sombra')):
            bm = esfera(1.0, Vector(), [k * W for k in esc], seg=14, aneis=9)
            for v in bm.verts:  # narrower at the lobe
                v.co.y *= 1 + 0.35 * v.co.z / (esc[2] * W)
            bmesh.ops.translate(bm, vec=Vector(desvio) * W, verts=bm.verts)
            afinar_orelha(bm, lado)
            bmesh.ops.transform(bm, matrix=tomba, verts=bm.verts)
            por(f'{nome}{lado}', bm, mat)
        # Helix: the rim of the ear.
        for nome, ry, rz, de, ate, r_, sai in (('helice', 0.27, 0.38, -60, 200, 0.055, 0.05),):
            bm, aneis = bmesh.new(), []
            for i in range(13):
                a = math.radians(de + (ate - de) * i / 12)
                eixo_ = Vector((0, -math.cos(a), math.sin(a)))
                m = Vector((lado * sai, -math.cos(a) * ry * -1, math.sin(a) * rz))
                fino = r_ * (0.45 + 0.55 * math.sin(math.pi * (i + 0.5) / 13))
                aneis.append([bm.verts.new((m + (Vector((lado, 0, 0)) * math.cos(b_) + Vector((0, -eixo_.y, eixo_.z)) * math.sin(b_)) * fino) * W) for b_ in (2 * math.pi * q_ / 6 for q_ in range(6))])
            for x_, y_ in zip(aneis, aneis[1:]):
                for i in range(6):
                    bm.faces.new((x_[i], x_[(i + 1) % 6], y_[(i + 1) % 6], y_[i]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            afinar_orelha(bm, lado)
            bmesh.ops.transform(bm, matrix=tomba, verts=bm.verts)
            por(f'{nome}{lado}', bm, 'pele')
        # The pen line inside the ear: the inner edge of the helix and the hollow, as the anime draws it.
        for nome, linha in (('concha', [(0.03 + 0.17 * math.cos(math.radians(g_)), 0.03 + 0.28 * math.sin(math.radians(g_))) for g_ in range(-30, 176, 9)]), ('antelice', arredondar([(-0.02, 0.13), (0.06, 0.08), (0.075, -0.04), (0.03, -0.16), (-0.06, -0.2)], 5))):
            pts = [Vector((lado * (0.012 + 0.11 * math.sqrt(max(0.0, 1 - (y / 0.33) ** 2 - (z / 0.45) ** 2))), y * (1 + 0.35 * z / 0.45), z)) * W for y, z in linha]
            bm = tubo(pts, 0.011 * W, 5)
            afinar_orelha(bm, lado)
            bmesh.ops.transform(bm, matrix=tomba, verts=bm.verts)
            por(f'{nome}{lado}', bm, 'traco_pele')

    # Face drawn on the surface (units: skull half width, from the eye line).
    exp = cfg.get('rosto', {})
    sob_dentro, sob_fora = exp.get('sobrancelha') or (0.0, 0.0)  # raises the inner and the outer end
    grossa, alto_olho = exp.get('sobrancelha_largura', 1.0), exp.get('olho', 1.0)
    ir = exp.get('iris', 1.0)
    inclina_ = exp.get('inclina', 0.0)  # slant of the eyes: the outer corner higher than the inner one
    brilho_ = exp.get('brilho', 1.0)  # size of the highlights: a cold look has almost none
    fina = exp.get('iris_fina', 1.0)  # below 1, the tall iris of the anime

    def no_olho(contorno, branco):
        """The iris stays between the lids: in a narrow eye the lids cut it, it does not spill over them."""
        fechado = arredondar(branco, 3, fechado=True)
        saida = []
        for x, z in contorno:
            zs = [p[1] + (q_[1] - p[1]) * (x - p[0]) / (q_[0] - p[0]) for p, q_ in zip(fechado, fechado[1:] + fechado[:1]) if (p[0] - x) * (q_[0] - x) <= 0 and p[0] != q_[0]]
            saida.append((x, max(min(zs), min(max(zs), z))) if zs else (x, z))
        return saida
    for s in (-1, 1):
        ex, k = rosto.olho_x, alto_olho
        lg = 1.26 * exp.get('olho_largura', 1.0)
        branco = [(s * (ex + dx * lg), dz * k) for dx, dz in (
            (-0.21, -0.04), (-0.2, 0.08), (-0.1, 0.18), (0.05, 0.25), (0.18, 0.22), (0.24, 0.08),
            (0.21, -0.1), (0.12, -0.22), (-0.02, -0.26), (-0.14, -0.2))]
        por(f'olho{s}', rosto.mancha(branco, 1), 'olho_branco')
        # The upper lid casts a shadow on the white of the eye.
        teto = [(s * (ex + dx * lg), dz * k) for dx, dz in ((-0.2, 0.06), (-0.1, 0.17), (0.05, 0.24), (0.18, 0.21), (0.23, 0.08), (0.15, 0.12), (0.04, 0.14), (-0.09, 0.08))]
        por(f'olho_sombra{s}', rosto.mancha(teto, 1.5), 'olho_sombra')
        por(f'iris_borda{s}', rosto.mancha(no_olho(elipse(s * (ex - 0.01), -0.02 * k, 0.192 * ir * fina, 0.224 * ir, 26), branco), 2), 'contorno')
        por(f'iris{s}', rosto.mancha(no_olho(elipse(s * (ex - 0.01), -0.035 * k, 0.168 * ir * fina, 0.2 * ir, 26), branco), 3), 'olho')
        por(f'iris_escura{s}', rosto.mancha(no_olho(elipse(s * (ex - 0.01), 0.055 * min(k, ir), 0.15 * ir * fina, 0.105 * ir, 22), branco), 3.5), 'iris_escura')  # the lid shades the top of the iris
        por(f'iris_luz{s}', rosto.mancha(no_olho(elipse(s * (ex - 0.01), -0.14 * min(k, ir), 0.12 * ir * fina, 0.08 * ir, 18), branco), 4), 'iris_luz')
        por(f'pupila{s}', rosto.mancha(no_olho(elipse(s * (ex - 0.01), -0.01 * k, *((0.024 * ir, 0.165 * ir, 18) if exp.get('pupila') == 'fenda' else (0.078 * ir, 0.105 * ir, 18))), branco), 5), 'contorno')
        # The highlights are on the same side in both eyes: there is one light.
        por(f'brilho{s}', rosto.mancha(elipse(s * (ex - 0.01) - 0.075 * ir, 0.09 * min(k, ir), 0.08 * ir * brilho_, 0.09 * min(k, ir) * brilho_, 14), 6), 'olho_branco')
        por(f'brilho2{s}', rosto.mancha(elipse(s * (ex - 0.01) + 0.075 * ir, -0.11 * min(k, ir), 0.034 * ir * brilho_, 0.042 * ir * brilho_, 10), 6), 'olho_branco')
        for p_ in pecas:  # the iris and its lights go together where he looks
            if p_.name in {f'{n_}{s}' for n_ in ('iris_borda', 'iris', 'iris_escura', 'iris_luz', 'pupila', 'brilho', 'brilho2')}:
                soltos.pesar(p_, lambda co, l='l' if s > 0 else 'r': {f'face_olhar_{l}': 1.0})
        cilio = [(s * (ex + dx * lg), dz * k) for dx, dz in ((-0.25, 0.02), (-0.2, 0.1), (-0.1, 0.19), (0.05, 0.265), (0.18, 0.24), (0.26, 0.11))]
        # `cauda`: the line of the lashes goes on past the outer corner, up, as in the narrow eyes of the anime.
        cauda = exp.get('cauda', 0)
        risco_ = [*cilio[:-1], (s * (ex + 0.23 * lg), 0.2 * k), (s * (ex + 0.27 * lg + cauda), 0.22 * k + cauda)] if cauda else cilio
        por(f'cilio{s}', rosto.traco(risco_, (0.03, 0.075, 0.09, 0.09, 0.085, 0.07, 0.01) if cauda else (0.03, 0.075, 0.09, 0.09, 0.08, 0.02), 7.8), 'contorno')
        fecha = expressao.palpebra(rosto, por, pecas, s, 'l' if s > 0 else 'r', cilio, [(s * (ex + dx * lg), dz * k) for dx, dz in ((-0.25, 0.0), (-0.14, -0.18), (-0.02, -0.235), (0.12, -0.2), (0.21, -0.1), (0.26, 0.1))])
        soltos.pesar(next(p for p in pecas if p.name == f'cilio{s}'), fecha)
        dobra = [(s * (ex + dx * lg), dz - 0.25 * (1 - k)) for dx, dz in ((-0.14, 0.255), (0.03, 0.335), (0.19, 0.3))]
        por(f'dobra_olho{s}', rosto.traco(dobra, (0.01, 0.03, 0.01), 1), 'pele_sombra')
        baixo = [(s * (ex + dx * lg), dz * k) for dx, dz in ((-0.08, -0.25), (0.03, -0.265), (0.14, -0.21))]
        por(f'cilio_baixo{s}', rosto.traco(baixo, (0.01, 0.028, 0.01), 7), 'contorno')
        if exp.get('sobrancelha') is False:  # none in the drawing (Robert); its bones stay, for the head is measured by them
            continue
        # Straight brows, one a little higher: a confident look.
        alto = 0.03 if s > 0 else 0.0
        sobr = [(s * (ex + 0.02 + exp.get('sobrancelha_x', 0.0) + dx * 1.26 * exp.get('sobrancelha_compr', 1.0)), dz + alto + sobe_ - 0.2 * (1 - k)) for dx, dz, sobe_ in (((-0.31, 0.27, sob_dentro), (-0.1, 0.37, sob_dentro * 0.6), (0.14, 0.48, sob_fora * 0.6), (0.36, 0.6, sob_fora)) if exp.get('sobrancelha_reta') else ((-0.29, 0.27, sob_dentro), (-0.05, 0.39, sob_dentro * 0.5), (0.14, 0.45, sob_fora * 0.6), (0.31, 0.36, sob_fora)))]
        tracos_ = [(sobr, exp.get('sobrancelha_larguras', (0.07, 0.125, 0.105, 0.03)))]  # from the inner end to the outer one
        if exp.get('sobrancelha_dente'):  # the outer end splits in two points: how far the lower one opens
            (x2, z2), (x3, z3) = sobr[2], sobr[3]
            tracos_.append(([(x2 - s * 0.06, z2 - 0.02), ((x2 + x3) / 2, (z2 + z3) / 2 - 0.45 * exp['sobrancelha_dente']), (x3 + s * 0.02, z3 - exp['sobrancelha_dente'])], (0.1, 0.085, 0.01)))
        for i, (pts, larguras) in enumerate(tracos_):
            por(f'sobrancelha{s}{i or ""}', rosto.traco(pts, [l * grossa for l in larguras], 7), 'sobrancelha')
            soltos.pesar(pecas[-1], lambda co, l='l' if s > 0 else 'r': {f'face_sobrancelha_{l}': 1.0})
    for i, m in enumerate(exp.get('marcas', ())):  # scars, freckles, war paint
        for s in ((1, -1) if m.get('espelho') else (1,)):
            pts = [(s * x, z) for x, z in m['pontos']]
            por(f'marca{i}{s}', rosto.traco(pts, [m['larg']] * len(pts), 3) if 'larg' in m else rosto.mancha(pts, 3, m.get('fina', False)), m.get('cor', 'marca'))
            soltos.pesar(pecas[-1], expressao.pesos(rosto))
    # Nose: the sharp wedge of shadow of the anime; its base at 44% of the face, as measured.
    por('nariz', rosto.traco([(x * min(1.0, 0.1 + rosto.nariz), z + rosto.nariz_sobe) for x, z in ((-0.13, -0.6), (-0.05, -0.645), (0.05, -0.645), (0.13, -0.6))], (0.02, 0.035, 0.035, 0.02), 1), 'pele_sombra')
    # Side plane of the bridge, from under the brow, next to the eye, to the wing: the light of the
    # game is soft and seen from the front the straight line of the nose vanished.
    for s, forca in ((1, 1.0), (-1, 0.4)):
        lateral = [(s * x, z) for x, z in ((0.2, 0.2), (0.145, 0.06), (0.13, -0.12), (0.135, -0.32), (0.15, -0.5))]
        if rosto.nariz >= 0.7:  # the small nose of the anime has no line down its sides
            por(f'nariz_lado{s}', rosto.traco(lateral, [l * forca * rosto.nariz ** 2 for l in (0.008, 0.024, 0.022, 0.016, 0.006)], 1), 'pele_sombra')
    por('labio', rosto.traco([(x, z + rosto.sobe) for x, z in ((-0.1, -1.09), (0.01, -1.11), (0.11, -1.085))], (0.01, 0.022, 0.01), 1), 'pele_sombra')
    soltos.pesar(pecas[-1], expressao.pesos(rosto))
    # Closed crooked smile, higher on one side.
    expressao.boca(rosto, por, pecas, exp.get('boca_canto', 0.0))

    # Undercut: a shaved shell all around, long copper hair combed over to the left (+x).
    def casca(nome, mat, folga, tira, seg=72, linhas=29):
        """Hair lying on the real surface of the skull, `folga` (in W) above it."""
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new('UVMap')
        ts = [-0.995 + 1.45 * i / linhas for i in range(linhas + 1)]
        eixo = c + Vector((0, 0, W * 0.2))
        linha_ = cfg['cabelo'].get('testa')  # hairline: [[side 0 to 1, height]]
        dentes_ = cfg['cabelo'].get('linha')  # drawn edge of the fringe, [[side, height]] in skull radii: teeth, a widow's peak
        if dentes_:
            linha_ = dentes_
            seg, linhas = 168, 44
            ts = [-0.995 + 1.45 * i / linhas for i in range(linhas + 1)]
        tempora = cfg['cabelo'].get('tempora', 0.02)  # height of the hair between the forehead and the ear
        testa = (lambda u: acabamento.tabela(linha_, u)) if dentes_ else (lambda u: curva(linha_, abs(u))) if linha_ else lambda u: 0.56 - 0.16 * u * u - 0.22 * max(0.0, abs(u) - 0.6)
        # Thins out where the hair of the neck comes over it, so that no lip shows.
        acima = lambda p: p + (p - eixo).normalized() * W * folga * (0.55 + 0.45 * max(0.0, min(1.0, ((p.z - c.z) / W + 0.42) / 0.26)))
        aneis, angulo = [], {}
        for t in ts:
            aneis.append([bm.verts.new(acima(rosto.ponto(t, 2 * math.pi * i / seg))) for i in range(seg)])
            angulo.update({v: 2 * math.pi * i / seg for i, v in enumerate(aneis[-1])})
        if dentes_:  # the edge is cut along the drawing: whole squares left out made crumbs of hair at the temple (D-131)
            def sobra(v):
                d = v.co - c
                u, fr, w = d.x / R.x, d.y / R.y, d.z / R.z
                k = figurino.suave((fr + 0.5) / 0.25)
                return w - (testa(u) * (1 - k) + tempora * k) if fr < 0.2 else 1.0
            altos, meios = {v: sobra(v) for a in aneis for v in a}, {}

            def borda_em(p, q):
                chave = frozenset((p, q))
                if chave not in meios:
                    k = altos[p] / (altos[p] - altos[q])
                    v = meios[chave] = bm.verts.new(p.co.lerp(q.co, k))
                    altos[v], da = 0.0, (angulo[q] - angulo[p] + math.pi) % (2 * math.pi) - math.pi
                    angulo[v] = angulo[p] + da * k
                return meios[chave]
        def quadrados():
            """The squares of the grid; those the drawn edge goes through come in 4 x 4, so that a tooth keeps its point."""
            for r_, (a, b) in enumerate(zip(aneis, aneis[1:])):
                for i in range(seg):
                    quina = [a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]]
                    if not dentes_ or len({altos[v] >= 0 for v in quina}) == 1:
                        yield quina
                        continue
                    miudo = {}
                    for p in range(5):
                        for q in range(5):
                            t_, g_ = ts[r_] + (ts[r_ + 1] - ts[r_]) * p / 4, 2 * math.pi * (i + q / 4) / seg
                            v = miudo[p, q] = bm.verts.new(acima(rosto.ponto(t_, g_)))
                            angulo[v], altos[v] = g_, sobra(v)
                    for p in range(4):
                        for q in range(4):
                            yield [miudo[p, q], miudo[p + 1, q], miudo[p + 1, q + 1], miudo[p, q + 1]]
        for quina in quadrados():
            if dentes_:
                corte_ = []
                for p, q in zip(quina, quina[1:] + quina[:1]):
                    if altos[p] >= 0:
                        corte_.append(p)
                    if (altos[p] >= 0) != (altos[q] >= 0):
                        corte_.append(borda_em(p, q))
                quina = list(dict.fromkeys(corte_))
                if len(quina) < 3:
                    continue
            f = bm.faces.new(quina)
            m = f.calc_center_median() - c
            u, fr, w = m.x / R.x, m.y / R.y, m.z / R.z
            # Forehead line, around the ear and down to the nape.
            fora = (not dentes_ and w < testa(u)) if fr < -0.45 else (not dentes_ and w < tempora) if fr < 0.2 else m.z / W < linha_nuca(m.y / W) or dentro_do_pescoco(m + c)
            if fora or tira(u, fr, w):
                bm.faces.remove(f)
                continue
            for l in f.loops:
                d = l.vert.co - c
                l[uv].uv = (d.y / R.y * 1.2, 0.5 - d.x / R.x * 0.4)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        if dentes_:
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        # The forehead line follows a curve, instead of the steps of the grid.
        for v in bm.verts:
            u, fr, w = (v.co.x - c.x) / R.x, (v.co.y - c.y) / R.y, (v.co.z - c.z) / R.z
            if not dentes_ and v.is_boundary and fr < -0.4 and abs(w - testa(u)) < (0.2 if linha_ else 0.12):
                v.co = acima(rosto.ponto(-testa(u), angulo[v]))
        for _ in range(5):  # rounds the steps of the grid around the ear and the nape
            novo = {}
            for v in bm.verts:
                viz = [e.other_vert(v).co for e in v.link_edges if e.is_boundary]
                if len(viz) == 2 and not (dentes_ and (v.co.y - c.y) / R.y < 0.1):
                    novo[v] = v.co * 0.4 + (viz[0] + viz[1]) * 0.3
            for v, co in novo.items():
                v.co = co
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum((f.calc_center_median() - eixo).dot(f.normal) for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        por(nome, bm, mat)
    casca('raspado', 'raspado', 0.025, lambda u, fr, w: False)
    # The shaved hair goes on over the neck and ends exactly on the hairline, without a step.
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    fitas = []
    for i in range(37):
        a = math.radians(8 + 164 * i / 36)
        baixo_, cima = 0.3, 1.0
        for _ in range(18):
            k = (baixo_ + cima) / 2
            d = (no_pescoco(k, a) - c) / W
            baixo_, cima = (k, cima) if d.z < linha_nuca(d.y) else (baixo_, k)
        coluna = [no_pescoco(cima + (1 - cima) * q_ / 8, a, 0.004 + 0.018 * min(1.0, q_ / 4)) for q_ in range(9)]
        # It goes on up the skull, under the shell of the head, so that the two overlap without a seam.
        d = (coluna[-1] - fim).normalized()
        phi = 2 * math.pi * max(range(240), key=lambda n_: borda[n_].normalized().dot(d)) / 240
        for t_, alto_ in ((0.19, 0.02), (0.14, 0.013), (0.09, 0.006)):
            p = rosto.ponto(t_, phi)
            coluna.append(p + (p - c).normalized() * alto_ * W)
        fitas.append([bm.verts.new(p) for p in coluna])
    for a_, b_ in zip(fitas, fitas[1:]):
        for q_ in range(11):
            f = bm.faces.new((a_[q_], b_[q_], b_[q_ + 1], a_[q_ + 1]))
            for l in f.loops:
                # The hair falls straight: the whole strip takes the texture of its top.
                d = (a_ if l.vert in a_ else b_)[8].co - c
                l[uv].uv = (d.y / R.y * 1.2, 0.5 - d.x / R.x * 0.4)
    bm.normal_update()
    if sum(f.normal.y for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    por('raspado_nuca', bm, 'raspado', {'neck_01': 0.7, 'head': 0.3})
    cabelo = cfg['cabelo']
    lado_cabelo = cabelo.get('lado', 1)
    # Under the locks, long hair: mostly hidden. With a shaved side it stops at the parting.
    raspa = lambda u, fr, w: u * lado_cabelo < -0.4 or (w < 0.1 and u * lado_cabelo < 0.35)
    casca('cabelo', 'cabelo', 0.1, raspa if cabelo.get('lado_raspado') else lambda u, fr, w: w < 0.1 and fr > 0.2, seg=48, linhas=26)
    # Thick curved locks, each leaving the skull along its normal and bending to the tip (cabelos.py).
    def raiz(x, graus):
        """Point of the skull at a side offset, over the head: 0 = front, 90 = top, 180 = back."""
        k = math.sqrt(max(0.05, 1 - (x / (rosto.larg * 1.04)) ** 2))
        a = math.radians(graus)
        return Vector((x, (-rosto.frente_y if a > math.pi / 2 else rosto.frente_y) * math.cos(a) * k * (-1 if a > math.pi / 2 else 1) * (rosto.tras / -rosto.frente_y if a > math.pi / 2 else 1), math.sin(a) * rosto.alto * k))

    gorro = cfg['traje'].get('bone')
    folha = cabelo.get('folha', 0.0)

    def espeto(nome, r, ponta, larg, solta=0.5, preso=False, graus=0):
        """r, ponta: in W from the center of the skull (x = left, y = back, z = up)."""
        n = Vector((r.x / rosto.larg ** 2, r.y / rosto.comp ** 2, r.z / rosto.alto ** 2)).normalized()
        comp = (ponta - r).length
        # `solta` as a point: the lock goes that way first, as the two that rise from the forehead and fall in an arch.
        k = solta if isinstance(solta, Vector) else r + n * comp * solta + (ponta - r) * 0.18
        bm = mecha_curva(c + r * 0.88 * W, c + k * W, c + ponta * W, larg * W, n, cabelo.get('achata', 0.62), 24 if isinstance(solta, Vector) else 12 if 'achata' in cabelo else 8, u0=random.Random(nome).random(), raiz=0.12 if isinstance(solta, Vector) else 0.4 if 'achata' in cabelo else 1.0, folha=folha)
        if preso:
            figurino.sob_o_bone(rosto, gorro, bm)
        mecha_ = 'cabelo_tras' if graus >= cabelo.get('tras_de', 999) else 'cabelo'
        por(nome, bm, mecha_)
        soltos.mecha(pecas[-1], c + r * 0.88 * W, c + ponta * W)
        # Loose hairs around the lock: hair is made of strands, not of solid spikes.
        sorte = random.Random(nome + ' fios')
        for i in range(cabelo.get('fios', 2)):  # drawn hair (`fios` 0) has clean points
            solto = Vector([sorte.uniform(-1, 1) for _ in range(3)])
            lado_ = (solto - n * solto.dot(n)).normalized() * larg
            fim_ = ponta + lado_ * sorte.uniform(0.2, 0.42) + (r - ponta) * sorte.uniform(-0.04, 0.2)
            bm = mecha_curva(c + (r * 0.95 + lado_ * 0.3) * W, c + (k + lado_ * 0.42 + n * larg * 0.1) * W, c + fim_ * W, larg * 0.11 * W, n, 0.8, 4, 3, sorte.random())
            if preso:
                figurino.sob_o_bone(rosto, gorro, bm)
            por(f'fio {nome} {i}', bm, mecha_)
            soltos.mecha(pecas[-1], c + r * 0.88 * W, c + ponta * W)

    for nome, x, graus, ponta, larg, solta in cabelos.mechas(cabelo):
        espeto(nome, raiz(x, graus), ponta, larg, solta, gorro is not None and graus > 55, graus)  # the fringe comes out of the gap
    if cabelo.get('topete'):
        adereco.topete(c, W, cabelo['topete'], por)
    if cabelo.get('reflexo') or cabelo.get('reflexo_forma'):
        adereco.reflexo_no_cabelo(pecas, c, W, cabelo.get('reflexo') or [], por, cabelo.get('reflexo_forma'))
    sob_o_cabelo(rosto, pecas, cfg.get('rosto', {}).get('sobrancelha_sobre', False))
    if cabelo.get('rabo'):  # ponytail, from the nape down
        rb = cabelo['rabo']
        base_ = rosto.ponto(rb.get('t', 0.3), math.pi)
        for i, (x, y, z, larg) in enumerate(rb['mechas']):
            ponta_ = base_ + Vector((x, y, z)) * W
            meio_ = base_ + Vector((x * 0.45, max(y, 0.0) + rb.get('sai', 0.55), z * 0.3)) * W
            por(f'rabo{i}', mecha_curva(base_ + Vector((x * 0.15, -0.2, 0.1)) * W, meio_, ponta_, larg * W, Vector((x * 0.3, 1, 0.1)).normalized(), 0.6, 12, u0=random.Random(i).random()), 'cabelo', {'head': 1.0})
        x, y, z, _ = max(rb['mechas'], key=lambda m: -m[2])
        sai_ = max(y, 0.0) + rb.get('sai', 0.55)
        caminho_ = [base_ + (Vector((0, -0.2, 0.1)) * (1 - t) ** 2 + Vector((x * 0.45, sai_, z * 0.3)) * 2 * t * (1 - t) + Vector((x, y, z)) * t * t) * W for t in (0.12, 0.42, 0.72, 1.0)]
        soltos.cadeia('rabo', pecas[-len(rb['mechas']):], caminho_, 'head', 'rabo', 0.5)
    if cfg['traje'].get('bone') is not None:
        figurino.bone(rosto, cfg['traje']['bone'], por, tubo, esfera)
    pende = lambda nome, bm, mat: pecas.append(pendurado(peca(nome, bm, mat, {}, mats), pescoco.z))
    por_dentro = lambda nome, de: [p for p in pecas if p.name.startswith(nome) and p.name not in de]
    if cabelo.get('tranca'):
        eixo_ = figurino.tranca(rosto, pescoco.y, cabelo['tranca'], tubo, mecha_curva, lambda nome, bm, mat: por(nome, bm, mat))
        soltos.cadeia('tranca', por_dentro('tranca_', ()), eixo_, 'head', 'tranca', 0.3)
    if cfg['traje'].get('testeira'):
        figurino.testeira(rosto, cfg['traje']['testeira'], por, None)
    for l in cfg['traje'].get('brincos', ()):
        figurino.brinco(rosto, figurino.LADO[l], por, tubo, cfg['traje'].get('brinco_forma', 'argola'))
    # Lines shaved into the bare side.
    for i in range(cabelo.get('riscos', 0) if cabelo.get('lado_raspado') else 0):
        bm = bmesh.new()
        pares = []
        for j in range(8):
            a = math.radians(-62 - 8 * j)  # from the temple back
            t = -0.44 + 0.02 * j + 0.1 * i
            pares.append([bm.verts.new((q := rosto.ponto(t + k, a)) + (q - c).normalized() * W * 0.045) for k in (-0.016, 0.016)])
        for a, b in zip(pares, pares[1:]):
            f = bm.faces.new((a[0], b[0], b[1], a[1]))
            f.normal_update()
            if f.normal.x > 0:
                f.normal_flip()
        if lado_cabelo < 0:
            for v in bm.verts:
                v.co.x *= -1
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        por(f'risco{i}', bm, 'pele')
    # Stand collar, higher on the left, zipped off center; cream inside. `gola.altura` below 0.5 is a crew neck.
    gola = cfg['traje']['gola']
    if gola.get('decote') or gola.get('ribana'):
        pass  # the torn neckline is cut on the cloth itself
    elif 'abre' in gola:
        figurino.gola_aberta(pescoco, W, (fim.y - ini.y) * W / (fim.z - ini.z), gola, por)
    else:
        n = 28
        ga = gola['altura'] * (0.1 if gola.get('fecha') else 1)  # `fecha`: a flat crew neck
        volta = 354 if gola.get('ziper') else 360
        for nome, mat, folga, avesso in (('gola_fora', cfg['traje'].get('gola_cor', 'jaqueta'), 0.0, False), ('gola_dentro', cfg['traje'].get('gola_dentro_cor', 'painel'), 0.004, True)):
            bm = bmesh.new()
            aneis = []
            for raio_, alt in (((gola.get('pe', 1.08), -0.4), (0.95, -0.12), (0.9, 0.2), (0.96, 0.66)) if not avesso else ((0.93, 0.0), (0.9, 0.2), (0.96, 0.66))):
                anel = []
                for i in range(n + 1):
                    a = math.radians(-24 + volta * i / n)  # 0 = front, 90 = left (+x)
                    sobe = 1 - 0.2 * math.cos(a)
                    # Behind, the foot goes under the cloth: straight down it hung over the back as a loose flap.
                    r = W * (raio_ - 0.5 * max(0.0, -math.cos(a)) * (alt < -0.3)) * gola.get('raio', 1) - folga * (1 if alt < 0.6 else 0.4)
                    anel.append(bm.verts.new(pescoco + Vector((0, (fim.y - ini.y) * ((alt * ga if alt > 0 else alt) + 0.42) * W / (fim.z - ini.z), 0)) + Vector((math.sin(a) * r, -math.cos(a) * r * 0.86, W * (alt * ga * sobe if alt > 0 else alt) - folga * 0.5))))
                aneis.append(anel)
            for a_, b_ in zip(aneis, aneis[1:]):
                for i in range(n):
                    bm.faces.new((a_[i], a_[i + 1], b_[i + 1], b_[i]))
            bm.normal_update()
            for f in bm.faces:
                d = f.calc_center_median() - pescoco
                if (f.normal.x * d.x + f.normal.y * d.y < 0) != avesso:
                    f.normal_flip()
            if gola.get('frente') and not avesso:  # placket of another color, with a line down its middle
                abre_ = math.radians(gola['frente']['abre'])
                na_frente = lambda f: (lambda d: d.y < 0 and abs(math.atan2(d.x, -d.y / 0.86)) < abre_)(f.calc_center_median() - pescoco)
                for sobra, nome_, mat_ in ((True, 'gola_frente', gola['frente']['cor']), (False, nome, mat)):
                    parte = bm.copy()
                    bmesh.ops.delete(parte, geom=[f for f in parte.faces if na_frente(f) != sobra], context='FACES')
                    pecas.append(peca(nome_, parte, mat_, {'spine_03': 0.75, 'neck_01': 0.25}, mats))
                if gola['frente'].get('risco'):
                    meio_ = [min(l, key=lambda v: abs(math.atan2(v.co.x - pescoco.x, -(v.co.y - pescoco.y)))).co + Vector((0, -0.0015, 0)) for l in aneis]
                    por('gola_risco', tubo(meio_, 0.0035, 6), gola['frente']['risco'], {'spine_03': 0.75, 'neck_01': 0.25})
                bm.free()
                continue
            pecas.append(peca(nome, bm, mat, {'spine_03': 0.75, 'neck_01': 0.25}, mats))
        # Piping where the collar meets the jacket.
        bm = bmesh.new()
        aneis = []
        for i in range(n + 1):
            a = math.radians(-24 + 354 * i / n)
            r = Vector((math.sin(a), -math.cos(a) * 0.86, 0))
            m = pescoco + r * W * 0.99 + Vector((0, (fim.y - ini.y) * 0.24 * W / (fim.z - ini.z), W * (-0.17 + 0.05 * math.cos(a))))
            aneis.append([bm.verts.new(m + (r * math.cos(k) + Vector((0, 0, 1)) * math.sin(k)) * W * gola.get('vivo', 0.065)) for k in (2 * math.pi * q_ / 8 for q_ in range(8))])
        for x_, y_ in zip(aneis, aneis[1:]):
            for i in range(8):
                bm.faces.new((x_[i], x_[(i + 1) % 8], y_[(i + 1) % 8], y_[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        pecas.append(peca('vivo', bm, cfg['traje'].get('vivo_cor', 'jaqueta'), {'spine_03': 0.75, 'neck_01': 0.25}, mats))
        # Zipper of the collar: teeth along the opening and a puller; cord ends under the hem.
        abre = math.radians(-27)
        for i in range(11 if gola.get('ziper') else 0):
            alt = -0.3 + 0.8 * i / 10
            rz = W * (0.9 if alt > 0.1 else 0.97) + 0.001
            p = pescoco + Vector((math.sin(abre) * rz, (fim.y - ini.y) * (alt + 0.42) * W / (fim.z - ini.z) - math.cos(abre) * rz * 0.86, W * alt))
            por(f'dente{i}', esfera(1.0, p, (0.0042, 0.003, 0.0022), seg=6, aneis=4), 'painel', {'spine_03': 0.75, 'neck_01': 0.25})
            if i == 8:
                por('puxador', esfera(1.0, p + Vector((0, -0.006, -0.011)), (0.0045, 0.003, 0.012), seg=8, aneis=6), 'faixa', {'spine_03': 0.75, 'neck_01': 0.25})
    co = Costura(corpo, rig, lambda nome, bm, mat: (pecas.append(peca(nome, bm, mat, {}, mats)) or pecas[-1]))
    estojo(rig, co, por, cfg['traje'].get('emblema_estojo', cfg['traje'].get('emblema')), cfg['traje']['manga'], cfg['traje'].get('estojo', True))
    ctx = contexto_roupa(rig, cfg)
    if not cfg.get('so_corpo'):
        costuras(co, ctx)
        figurino.vestir_por_cima(co, ctx, cfg['traje'], W)
        acabamento.por_cima(co, ctx, cfg['traje'], por, pescoco, W, (fim.y - ini.y) / (fim.z - ini.z))
    if gola.get('ribana') and not cfg.get('so_corpo'):
        figurino.costura_da_ribana(co, ctx, por, tubo)
    if cfg['traje'].get('friso_cava'):
        adereco.friso_da_cava(co, ctx, ctx['osso'], cfg['traje']['friso_cava'], cfg['traje'].get('friso_cava_fora', 0.006))
    if cfg['traje'].get('barriga'):
        adereco.barriga(co, ctx, por)
    if cfg['traje'].get('abertura'):  # ribbed neck of the T-shirt
        ponto, normal = figurino.plano_decote(ctx, cfg['traje']['abertura'])
        larg = cfg['traje']['abertura']['topo'] - 0.003
        aro = []
        for i in range(15):
            x = larg * (i / 7 - 1)
            zs = [co.reto(x, ponto.z + 0.05 - 0.003 * j) for j in range(90)]
            h = min((h for h in zs if h[0] is not None), key=lambda h: abs((h[0] - ponto).dot(normal)))
            aro.append(h[0] + h[1] * 0.003)
        for _ in range(3):
            aro = aro[:1] + [(p + 2 * q_ + r) / 4 for p, q_, r in zip(aro, aro[1:], aro[2:])] + aro[-1:]
        por('gola_camiseta', tubo(aro, 0.0048, 8, 0.8), 'camiseta', {'spine_03': 1.0})
    if cfg['traje'].get('colar'):
        adereco.colar(co, pescoco, W, cfg['traje']['colar'], por, tubo)
    if cfg['traje'].get('cachecol'):
        for nome, bm, mat_ in figurino.cachecol(pescoco, W, (fim.y - ini.y) * W / (fim.z - ini.z), cfg['traje']['cachecol'], por, cfg['traje']['cachecol']['comprimento'], co.bvh):
            pende(nome, bm, mat_)
        for s_ in (-1, 1):
            for p_ in (partes_ := por_dentro(f'cachecol_cauda{s_}', ()) + por_dentro(f'cachecol_listra{s_}', ())):
                p_.vertex_groups.clear()
                p_.vertex_groups.new(name='spine_03').add(list(range(len(p_.data.vertices))), 1.0, 'REPLACE')
            soltos.cadeia(f"cachecol_{'l' if s_ > 0 else 'r'}", partes_, figurino.meio_da_cauda(pescoco, cfg['traje']['cachecol'], s_, 5), 'spine_03', 'cachecol', 0.4)
    if (cfg['traje'].get('pelo') or {}).get('cheio'):  # thick fur, on the path of the opening
        acabamento.pelos(co, pescoco, W, cfg['traje']['pelo'], por)
    elif cfg['traje'].get('pelo'):
        inclina_ = (fim.y - ini.y) * W / (fim.z - ini.z)
        figurino.pelo(figurino.anel_do_pescoco(pescoco, W, inclina_), random.Random(3), 'pelo', por, 'pelo_gola', {'spine_03': 0.9, 'neck_01': 0.1}, 0.042)
        for l_ in 'lr' if cfg['traje']['pelo'].get('canela') else '':
            b_ = ossos[f'calf_{l_}']
            t_ = cfg['traje']['pelo']['canela']
            volta_ = [co.no_osso(f'calf_{l_}', t_, g_) for g_ in range(0, 360, 20)]
            figurino.pelo([(h[0], h[1]) for h in volta_ if h[0] is not None], random.Random(4), 'pelo', por, f'pelo_canela_{l_}', {f'calf_{l_}': 1.0}, 0.04)
    # Launcher held by the grip in the left hand (D-079). The bey has a bone of its own, so it can go
    # from the left hand to the launcher (clip `preparo`).
    soltos.juntar_mechas(rosto.c, rosto.W)
    base = base_lancador(rig, LANCA)
    ossos_da_bey(rig, base)
    itens = [(n, m, bm, f'hand_{LANCA}') for n, m, bm in lancador.pecas() + (adereco.lancador_sino(BEY) if cfg['traje'].get('lancador') == 'sino' else [])]
    itens += [(nome, mat, mecanica.mover(bm, (0, BEY.y, 0)), 'bey') for nome, mat, bm in bey_.pecas(cfg.get('bey'))]
    for nome, mat, bm, osso in [] if cfg.get('so_corpo') else itens:
        if nome.startswith(('lancador_regua', 'lancador_alca')):  # stiff: loop and strip move as one piece
            osso = 'cordao'
        mecanica.mapear(bm)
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
    # The sneaker bends at the ball of the foot, where the toes do.
    for lado in 'lr':
        pe = corpo.vertex_groups[f'foot_{lado}']
        dedos_ = corpo.vertex_groups.get(f'ball_{lado}') or corpo.vertex_groups.new(name=f'ball_{lado}')
        y = rig.data.bones[f'ball_{lado}'].head_local.y
        for v in corpo.data.vertices:
            w = next((g.weight for g in v.groups if g.group == pe.index), 0)
            x = max(0.0, min(1.0, (y + 0.022 - v.co.y) / 0.044))
            if w > 0.9 and x > 0:
                x = x * x * (3 - 2 * x)
                pe.add([v.index], 1 - x, 'REPLACE')
                dedos_.add([v.index], x, 'REPLACE')
    if not cfg.get('so_corpo'):
        pano.preparar(corpo, rig)
    if cfg['traje'].get('abertura'):
        soltos.abas(corpo, rig, ctx, cfg['traje']['abertura'])
    soltos.criar(rig)
    return rosto


BEY, ALCA = lancador.BEY, lancador.ALCA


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


# The launcher goes in the left hand and the right one pulls (D-079). The clips are written for the
# other way around and `chave` mirrors them: the body is symmetric.
LANCA, PUXA = 'l', 'r'
ESPELHO = Matrix.Diagonal((-1, 1, 1, 1))


def espelhar(m):
    """The same place on the other side of the body; still a rotation, with the local X turned."""
    return ESPELHO @ m @ ESPELHO


def base_lancador(rig, lado='r'):
    """Launcher frame at rest: a bar across the closed fist, coming out by the index (D-076)."""
    centro, n, polegar, _ = palma(rig, lado)
    y, z = -polegar, -n
    return Matrix.Translation(centro + n * 0.022) @ Matrix((y.cross(z), y, z)).transposed().to_4x4()


ESTOJO = {'osso': f'upperarm_{LANCA}', 't': 0.52, 'graus': 42, 'escala': 0.72}  # on the launcher arm: the other hand takes the bey
_estojo = {}


def estojo(rig, co, por, simbolo, manga, aparece=True):
    """Small pouch strapped to the arm where the bey travels (D-066). The lid has its own bone."""
    if -0.85 < manga < 0:  # on the sleeve, clear of its hem
        ESTOJO['t'] = 0.33
    b = rig.data.bones[ESTOJO['osso']]
    achou = co.no_osso(ESTOJO['osso'], ESTOJO['t'], ESTOJO['graus'])
    centro = b.head_local + (b.tail_local - b.head_local) * ESTOJO['t']
    y = (b.head_local - b.tail_local).normalized()
    z = achou[0] - centro
    z = (z - y * z.dot(y)).normalized()
    m = Matrix((y.cross(z), y, z)).transposed().to_4x4()
    m.translation = achou[0] - z * 0.003
    _estojo['m'] = m
    _estojo['clipe'] = espelhar(m)  # where the clips, written for the right arm, see it
    if not aparece:  # the bones stay for the clips; the drawing has no pouch
        return
    osso, tampa = {ESTOJO['osso']: 1.0}, {'estojo_tampa': 1.0}
    caixa = lancador._caixa
    itens = [
        ('estojo_caixa', 'estojo', caixa((0.034, 0.036, 0.0135), (0, 0, 0.0135), 0, 0.008), osso),
        ('estojo_vivo', 'faixa', caixa((0.0362, 0.0382, 0.0018), (0, 0, 0.022), 0, 0.0015), osso),
        ('estojo_aba', 'estojo', caixa((0.0352, 0.037, 0.003), (0, 0, 0.0285), 0, 0.0028), tampa),
        ('estojo_fecho', 'faixa', caixa((0.008, 0.012, 0.0022), (0, -0.028, 0.0315), 0, 0.0015), tampa),
        ('estojo_botao', 'painel', esfera(1.0, Vector((0, -0.032, 0.0335)), (0.0035, 0.0035, 0.002), seg=8, aneis=5), tampa),
    ]
    for i, (pontos, _, mat) in enumerate(emblema(simbolo)):
        for j, (a, b_) in enumerate(zip(pontos, pontos[1:])):
            a, b_ = (Vector((x * 0.03, 0.008 + z_ * 0.03, 0.0318)) for x, z_ in (a, b_))
            traco = caixa(((b_ - a).length / 2 + 0.0008, 0.0014, 0.001), (0, 0, 0), 0, 0)
            itens.append((f'estojo_traco{i}{j}', mat, mecanica.mover(traco, (a + b_) / 2, math.degrees(math.atan2((b_ - a).y, (b_ - a).x))), tampa))
    for nome, mat, bm, ossos in itens:
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        por(nome, bm, mat, ossos)
    for i, (dt, larg, mat) in enumerate(((0, 0.026, 'estojo'), (0.066, 0.003, 'faixa'), (-0.066, 0.003, 'faixa'))):
        co.traco(f'estojo_cinta{i}', [co.no_osso(ESTOJO['osso'], ESTOJO['t'] + dt, g, 0.07) for g in range(0, 361, 15)], larg, mat, False)


def ossos_da_bey(rig, base):
    m = _estojo['m']
    selecionar(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = rig.data.edit_bones
    for nome, pai, de, ate in (('bey', f'hand_{LANCA}', base @ BEY, base @ (BEY + Vector((0, 0, 0.05)))),
                               ('cordao', f'hand_{LANCA}', base @ ALCA, base @ (ALCA + Vector((0, 0, 0.03)))),
                               ('estojo_tampa', ESTOJO['osso'], m @ Vector((0, 0.037, 0.027)), m @ Vector((0, 0.007, 0.027)))):
        b = eb.new(nome)
        b.head, b.tail = de, ate
        b.parent = eb[pai]
    bpy.ops.object.mode_set(mode='OBJECT')


def bey_na_palma(rig, base, lado=PUXA):
    """Rest space transform that takes the docked bey to the palm of the pulling hand, top side up."""
    centro, n, _, _ = palma(rig, lado)
    giro = (base.to_3x3() @ Vector((0, 0, 1))).rotation_difference(n).to_matrix().to_4x4()
    return Matrix.Translation(centro + n * 0.03) @ giro @ Matrix.Translation(-(base @ BEY))


def bey_no_estojo(base):
    """Same, to the pouch: top side in, the way the palm that takes it needs, and a little
    smaller, so the pouch stays small."""
    m = _estojo['m']
    giro = (base.to_3x3() @ Vector((0, 0, 1))).rotation_difference(-(m.to_3x3() @ Vector((0, 0, 1)))).to_matrix().to_4x4()
    return Matrix.Translation(m @ Vector((0, 0, 0.0135))) @ giro @ Matrix.Scale(ESTOJO['escala'], 4) @ Matrix.Translation(-(base @ BEY))


def guardar_bey(rig, quadros, na_palma):
    """Keys the bey bone, one (frame, where) at a time: 'estojo', ('mao', size), 'lancador' or a
    matrix in the space of the armature."""
    # Bones without keys keep the pose of the previous clip: back to rest before measuring.
    for osso in rig.pose.bones:
        osso.matrix_basis = Matrix()
    base = base_lancador(rig, LANCA)
    pb = rig.pose.bones['bey']
    pb.rotation_mode = 'QUATERNION'
    leva = lambda nome: rig.pose.bones[nome].matrix @ rig.pose.bones[nome].bone.matrix_local.inverted()
    antes = None
    for q, onde in quadros:
        bpy.context.scene.frame_set(q)
        if onde == 'estojo':
            alvo = leva(ESTOJO['osso']) @ bey_no_estojo(base)
        elif onde == 'lancador':
            alvo = leva(f'hand_{LANCA}')
        elif isinstance(onde, tuple):
            eixo = base @ BEY
            alvo = leva(f'hand_{PUXA}') @ na_palma @ Matrix.Translation(eixo) @ Matrix.Scale(onde[1], 4) @ Matrix.Translation(-eixo)
        else:
            alvo = onde(leva(f'hand_{LANCA}')) if callable(onde) else onde
        rest = pb.bone.matrix_local
        loc, rot, tam = ((leva(f'hand_{LANCA}') @ rest).inverted() @ alvo @ rest).decompose()
        if antes and antes.dot(rot) < 0:
            rot.negate()
        antes = rot
        pb.location, pb.rotation_quaternion, pb.scale = loc, rot, tam
        for canal in ('location', 'rotation_quaternion', 'scale'):
            pb.keyframe_insert(canal, frame=q)


def tampa(rig, quadros):
    """Opens the lid of the pouch: (frame, degrees)."""
    eixo = tuple(_estojo['m'].to_3x3() @ Vector((1, 0, 0)))
    for q, graus in quadros:
        chave(rig, q, {'estojo_tampa': [(eixo, graus)]}, False)


def puxar_cordao(rig, quadros):
    """Moves the ripcord: (frame, move, turn) of the loop, in the rest space of the hand of the clips."""
    pb = rig.pose.bones['cordao']
    pb.rotation_mode = 'QUATERNION'
    rest, antes = pb.bone.matrix_local.to_quaternion(), None
    for q, v, giro in quadros:
        pb.location = rest.inverted() @ Vector((-v.x, v.y, v.z))
        g = rest.inverted() @ Quaternion((giro.w, giro.x, -giro.y, -giro.z)) @ rest
        if antes and antes.dot(g) < 0:
            g.negate()
        antes = pb.rotation_quaternion = g
        pb.keyframe_insert('location', frame=q)
        pb.keyframe_insert('rotation_quaternion', frame=q)


def braco_solto(rig, lado, balanco=0.0, cotovelo=18.0):
    """Arm hanging at rest (D-075): the elbow points back and out, so the forearm comes forward and
    in, the hand ends beside the hip and the palm faces the thigh. `balanco` swings the whole arm
    (degrees, forward), `cotovelo` bends the elbow."""
    o = rig.data.bones
    x = 1 if lado == 'l' else -1
    a, b, m = (o[f'{n}_{lado}'].head_local for n in ('upperarm', 'lowerarm', 'hand'))
    abre, dentro = math.radians(19), math.radians(16)  # elbow away from the ribs; forearm turned in
    frente = Quaternion((1, 0, 0), math.radians(-balanco))
    cima = frente @ Vector((x * math.sin(abre), 0.1, -math.cos(abre))).normalized()
    # The elbow is a hinge: it bends forward and a little toward the middle of the body.
    reto = frente @ Vector((x * math.sin(math.radians(3)), 0, -1)).normalized()
    adiante = frente @ Vector((-x * math.sin(dentro), -math.cos(dentro), 0))
    c = math.radians(cotovelo)
    baixo = (reto * math.cos(c) + adiante * math.sin(c)).normalized()
    cotovelo_ = a + cima * (b - a).length
    punho = cotovelo_ + baixo * (m - b).length
    giro = giro_da_mao(rig, lado, baixo + Vector((0, -0.08, -0.12)), Vector((-x, 0.25, 0)))
    return braco(rig, lado, punho, giro, polo=cotovelo_ - a)


def abaixar_bracos(rig, balanco=0.0, l=18.0, r=34.0):
    """Both arms at rest; the right one bends a little more, with the weight of the launcher."""
    return juntar(braco_solto(rig, 'l', balanco, l), braco_solto(rig, 'r', -balanco, r))


def espelhar_pose(poses):
    troca = lambda n: n[:-1] + {'l': 'r', 'r': 'l'}[n[-1]] if n.endswith(('_l', '_r')) else n
    return {troca(nome): [Vector((-v.x, v.y, v.z)) for v in lista] if nome == 'lugar' else [((e[0], -e[1], -e[2]), graus) for e, graus in lista]
            for nome, lista in poses.items()}


def chave(rig, quadro, poses, espelha=True):
    if espelha:
        poses = espelhar_pose(poses)
    for nome, rotacoes in poses.items():
        if nome == 'lugar':  # where the pelvis goes, in meters
            pb = rig.pose.bones['pelvis']
            pb.location = pb.bone.matrix_local.to_3x3().inverted() @ sum(rotacoes, Vector())
            pb.keyframe_insert('location', frame=quadro)
            continue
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


# Joints of a closed fist, in degrees: knuckle, middle and tip of each finger.
PUNHO = {'index': (70, 88, 32), 'middle': (75, 88, 34), 'ring': (77, 86, 32), 'pinky': (76, 80, 26)}
SOLTA = {'index': -0.35, 'middle': -0.08, 'ring': 0.16, 'pinky': 0.34}
FECHADO = 78  # value of `fechar_maos` for the whole fist
_polegar = {}


def cadeia(rig, ossos, pose):
    """Forward kinematics of a finger in the rest space of the hand: [(head, tail, rotation)]."""
    o, g, pos, saida = rig.data.bones, Quaternion(), None, []
    for i, nome in enumerate(ossos):
        b = o[nome]
        pos = b.head_local.copy() if pos is None else pos + g @ (b.head_local - o[ossos[i - 1]].head_local)
        q = Quaternion()
        for eixo, graus in pose.get(nome, []):
            q = Quaternion(Vector(eixo), math.radians(graus)) @ q
        g = g @ q
        saida.append((pos.copy(), pos + g @ (b.tail_local - b.head_local), g.copy()))
    return saida


def dedos_da_mao(rig, lado, k):
    """The four fingers at `k` of the fist (0 open, 1 closed), brought together as they close."""
    o = rig.data.bones
    n = palma(rig, lado)[1]
    meio = o[f'middle_01_{lado}']
    dedo = (meio.tail_local - meio.head_local).normalized()
    pose = {}
    for nome, juntas in PUNHO.items():
        b = o[f'{nome}_01_{lado}']
        d = b.tail_local - b.head_local
        d = (d - n * d.dot(n)).normalized()
        alvo = (dedo - n * dedo.dot(n)).normalized()
        proprio = d.cross(n).normalized()
        junta = math.degrees(math.atan2(n.dot(d.cross(alvo)), d.dot(alvo)))
        for j, graus in enumerate(juntas):
            # Each finger bends in its own plane; the knuckle also swings it next to the others.
            solto = 1 + SOLTA[nome] * 4 * k * (1 - k)  # at rest each finger curls a little more than the one before
            pose[f'{nome}_0{j + 1}_{lado}'] = [(tuple(proprio), graus * k * solto)] + ([(tuple(n), junta * 0.9 * k)] if j == 0 else [])
    return pose


def polegar_no_punho(rig, lado):
    """Rotations of the thumb that lay it over the closed index and middle fingers."""
    if lado in _polegar:
        return _polegar[lado]
    n = palma(rig, lado)[1]
    fechada = dedos_da_mao(rig, lado, 1)
    falange = lambda f: cadeia(rig, [f'{f}_0{k}_{lado}' for k in (1, 2, 3)], fechada)[1]
    a, b = falange('index'), falange('middle')
    alvo = (a[0] + a[1]).lerp(b[0] + b[1], 0.45) / 2 + n * 0.017
    ossos = [f'thumb_0{k}_{lado}' for k in (1, 2, 3)]
    giros = [Quaternion() for _ in ossos]
    limite = [math.radians(g) for g in (62, 48, 60)]
    pose = lambda: {o_: [(tuple(q.axis), math.degrees(q.angle))] for o_, q in zip(ossos, giros)}
    for _ in range(80):
        for j in (2, 1, 0):
            elos = cadeia(rig, ossos, pose())
            pai = elos[j - 1][2] if j else Quaternion()
            dq = Quaternion().slerp((elos[2][1] - elos[j][0]).rotation_difference(alvo - elos[j][0]), 0.35)
            q = pai.inverted() @ dq @ pai @ giros[j]
            if q.w < 0:
                q.negate()
            if q.angle > limite[j]:
                q = Quaternion(q.axis, limite[j])
            giros[j] = q
    print(f'POLEGAR {lado}: {(cadeia(rig, ossos, pose())[2][1] - alvo).length * 1000:.0f} mm do alvo')
    _polegar[lado] = pose()
    return _polegar[lado]


CABO = (0.0137, 0.0114, 0.005)  # half width, half height and corner of the grip of the launcher
DOBRAS = (88, 105, 70)  # most each joint of a finger bends
_grossura, _pegada = {}, {}


def medir_dedos(corpo, rig):
    """How thick each phalanx is, from its bone to the skin."""
    nomes, longe = {g.index: g.name for g in corpo.vertex_groups}, {}
    for v in corpo.data.vertices:
        nome = nomes[max(v.groups, key=lambda g: g.weight).group] if v.groups else ''
        if nome.startswith(DEDOS) and nome.endswith('_r'):
            b = rig.data.bones[nome]
            d = (b.tail_local - b.head_local).normalized()
            r = v.co - b.head_local
            if 0.2 < r.dot(d) / b.length < 0.8:
                longe.setdefault(nome, []).append((r - d * r.dot(d)).length)
    for nome, lista in longe.items():
        _grossura[nome] = sum(lista) / len(lista)
    print('DEDOS', {n: round(g * 1000, 1) for n, g in _grossura.items()})


def pegada(rig, lado='r'):
    """Fingers around the grip of the launcher: each joint bends until its phalanx touches the grip, so they
    lie on it (D-082). A plain fist closed through it. The thumb comes from the other side."""
    if _pegada:
        return _pegada
    volta = base_lancador(rig, lado).inverted()
    hx, hz, c = CABO

    def fora(p):
        """Distance from a point to the surface of the grip; negative inside."""
        p = volta @ p
        qx, qz = abs(p.x) - hx + c, abs(p.z) - hz + c
        return math.hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - c

    def folga(ossos, pose, j):
        """Space between the skin of phalanx `j` and the grip."""
        a, b, _ = cadeia(rig, ossos, pose)[j]
        return min(fora(a.lerp(b, x / 6)) for x in range(1, 7)) - _grossura.get(ossos[j], 0.007)
    pose = {}
    for dedo in PUNHO:
        ossos = [f'{dedo}_0{k}_{lado}' for k in (1, 2, 3)]
        punho = dedos_da_mao(rig, lado, 1)
        dobra = lambda graus: {n: [(punho[n][0][0], float(g)), *punho[n][1:]] for n, g in zip(ossos, graus)}

        def ate_tocar(graus, j):
            for g in range(DOBRAS[j] + 1):
                if g > 8 and folga(ossos, dobra([*graus, g, 0, 0][:3]), j) < 0:
                    return g - 1
            return DOBRAS[j]
        # The knuckle gives way until the tip bends about two thirds of the middle joint, as tendons make it.
        melhor = None
        for g1 in range(ate_tocar([], 0), 4, -3):
            g2 = ate_tocar([g1], 1)
            g3 = ate_tocar([g1, g2], 2)
            nota = abs(g3 - 0.65 * g2) + 0.3 * max(0, folga(ossos, dobra([g1, g2, g3]), 1) * 1000)
            if melhor is None or nota < melhor[0]:
                melhor = (nota, [g1, g2, g3])
        atual = dobra(melhor[1])
        print(f'PEGADA {dedo}', [round(atual[n][0][1]) for n in ossos], [round(folga(ossos, atual, j) * 1000, 1) for j in range(3)])
        pose.update(atual)
    # Thumb: under the grip, toward the middle finger, without crossing it.
    ossos = [f'thumb_0{k}_{lado}' for k in (1, 2, 3)]
    base = base_lancador(rig, lado)
    meio = volta @ ((rig.data.bones[f'index_01_{lado}'].head_local + rig.data.bones[f'middle_01_{lado}'].head_local) / 2)
    alvo = base @ Vector((0.0, meio.y, -(hz + _grossura.get(ossos[2], 0.007))))
    if (alvo - rig.data.bones[f'hand_{lado}'].head_local).dot(palma(rig, lado)[1]) < 0:
        alvo = base @ Vector((0.0, meio.y, hz + _grossura.get(ossos[2], 0.007)))
    limite = [math.radians(g) for g in (62, 50, 65)]
    giros = [Vector() for _ in ossos]
    monta = lambda gs: {n: [(tuple(g.normalized()) if g.length > 1e-6 else (1, 0, 0), math.degrees(g.length))] for n, g in zip(ossos, gs)}

    def custo(gs):
        m = monta(gs)
        ponta = cadeia(rig, ossos, m)[2][1]
        entra = sum(min(0.0, folga(ossos, m, j)) ** 2 for j in range(3))
        return (ponta - alvo).length_squared + 12 * entra + 2e-6 * sum(g.length_squared for g in gs)
    melhor, passo = custo(giros), 0.4
    while passo > 0.01:
        mudou = False
        for j in range(3):
            for k in range(3):
                for sinal in (-1, 1):
                    novo = [g.copy() for g in giros]
                    novo[j][k] += sinal * passo
                    if novo[j].length <= limite[j] and (valor := custo(novo)) < melhor - 1e-12:
                        giros, melhor, mudou = novo, valor, True
        if not mudou:
            passo /= 2
    pose.update(monta(giros))
    print(f'PEGADA polegar a {(cadeia(rig, ossos, pose)[2][1] - alvo).length * 1000:.0f} mm do alvo', [round(folga(ossos, pose, j) * 1000, 1) for j in range(3)])
    _pegada.update(pose)
    return _pegada


def fechar_maos(rig, graus):
    """Closes the hands: {'l': 0 open to FECHADO, a whole fist with the thumb over the fingers}."""
    pose = {}
    for lado, g in graus.items():
        if lado == 'r' and g == FECHADO:  # in the clips this hand holds the launcher
            pose.update(pegada(rig))
            continue
        k = g / FECHADO
        pose.update(dedos_da_mao(rig, lado, k))
        for osso, giros in polegar_no_punho(rig, lado).items():
            pose[osso] = [(eixo, a * k) for eixo, a in giros]
    return pose


def gancho(rig, lado):
    """Where the pull ring sits in the closed fist: around the index, next to the knuckle."""
    a, b, _ = cadeia(rig, [f'index_0{k}_{lado}' for k in (1, 2, 3)], dedos_da_mao(rig, lado, 1))[0]
    return a.lerp(b, 0.62)


def giro_da_mao(rig, lado, dedos, normal):
    """Rotation of a hand from rest: fingers toward `dedos`, palm facing `normal`."""
    _, n, _, d = palma(rig, lado)
    q = d.rotation_difference(dedos.normalized())
    eixo = dedos.normalized()
    plano = lambda v: (v - eixo * v.dot(eixo)).normalized()
    a, b = plano(q @ n), plano(normal)
    ang = math.atan2(eixo.dot(a.cross(b)), a.dot(b))
    return Quaternion(eixo, ang) @ q


def dobradica(a, b, c, a1, b1, c1, normal):
    """Turns of the two bones of a limb whose middle joint is a hinge (elbow, knee): from rest (a, b, c)
    to (a1, b1, c1). Both bones share the axis of the hinge, so the joint only bends: aiming each bone on
    its own bent the knee sideways and even forward (docs/personagens-3d/ANATOMIA.md)."""
    def quadro(d, n):
        d = d.normalized()
        n = (n - d * n.dot(d)).normalized()
        return Matrix((d, n, d.cross(n))).transposed()
    eixo = (b - a).cross(c - b)
    vira = lambda d0, d1: (quadro(d1, normal) @ quadro(d0, eixo).transposed()).to_quaternion()
    return vira(b - a, b1 - a1), vira(c - b, c1 - b1)


PRONA, FLEXAO_PUNHO = 75, 55  # degrees the forearm turns and the wrist bends without strain (docs/personagens-3d/ANATOMIA.md)


def torcao(q, eixo):
    """Splits a turn in the twist around `eixo` (radians) and what is left, done after it."""
    p = Vector((q.x, q.y, q.z)).dot(eixo)
    ang = 2 * math.atan2(p, q.w)
    ang = (ang + math.pi) % (2 * math.pi) - math.pi
    return ang, q @ Quaternion(eixo, -ang)


def misturar_braco(rig, lado, a, b, k):
    """Blend of two poses of an arm. The elbow goes in its own two movements, bend and twist: blended
    as a free turn, it bent 35 degrees to the side on the way."""
    o = rig.data.bones
    s, e, m = (o[f'{n}_{lado}'].head_local for n in ('upperarm', 'lowerarm', 'hand'))
    antebraco, eixo = (m - e).normalized(), (e - s).cross(m - e).normalized()

    def juntas(pose):
        gira, resto = torcao(giro_da_lista(pose[f'lowerarm_{lado}']), antebraco)
        return gira, torcao(resto, eixo)[0]
    (g0, d0), (g1, d1) = juntas(a), juntas(b)
    q = Quaternion(eixo, d0 + (d1 - d0) * k) @ Quaternion(antebraco, g0 + (g1 - g0) * k)
    eixo_, ang = q.to_axis_angle()
    return {**misturar(a, b, k), f'lowerarm_{lado}': [(tuple(eixo_), math.degrees(ang))]}


def braco(rig, lado, punho, giro, alto=0.0, polo=None):
    """Two-bone IK solved once: rotations (in chave's rest axes) that take the wrist to `punho`
    with the hand turned by `giro`, elbow out and down, or level with the hand (`alto` = 1). When the
    palm asks for more than the forearm and the wrist can turn, the elbow swings, as in a real arm."""
    o = rig.data.bones
    a, b, m = (o[f'{n}_{lado}'].head_local for n in ('upperarm', 'lowerarm', 'hand'))
    l1, l2 = (b - a).length, (m - b).length
    ida = punho - a
    if ida.length > (l1 + l2) * 0.995:
        print(f'ALTURA fora do alcance: mao {lado}, faltam {ida.length - (l1 + l2) * 0.995:.3f} m')
    dist = min(ida.length, (l1 + l2) * 0.995)
    ida.normalize()
    x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    polo = polo or Vector((1 if lado == 'l' else -1, 0.2, -0.75 + 0.7 * alto))
    polo = (polo - ida * polo.dot(ida)).normalized()

    def resolver(desvio):
        polo_ = Quaternion(ida, math.radians(desvio)) @ polo
        cotovelo = a + ida * x + polo_ * math.sqrt(max(0.0, l1 * l1 - x * x))
        q1, q2 = dobradica(a, b, m, a, cotovelo, a + ida * dist, polo_.cross(ida))
        # The forearm turns the palm (radius over ulna), not the wrist: it takes most of the twist.
        torce, dobra = torcao(q2.inverted() @ giro, (m - b).normalized())
        passa = lambda v, limite: max(0.0, abs(v) - limite) / 30
        custo = (desvio / 90) ** 2 + passa(math.degrees(torce), PRONA) ** 2 + passa(math.degrees(dobra.angle if dobra.w > 0 else (-dobra).angle), FLEXAO_PUNHO) ** 2
        return custo, q1, q2 @ Quaternion((m - b).normalized(), torce * 0.7)
    grade = range(-75, 76, 5)
    custos = [resolver(d)[0] for d in grade]
    i = min(range(1, len(custos) - 1), key=lambda i: custos[i])
    e, c, d = custos[i - 1:i + 2]
    _, q1, q2 = resolver(grade[i] + 5 * max(-0.5, min(0.5, 0.5 * (e - d) / max(1e-9, e - 2 * c + d))))  # between the steps, or the elbow would tick
    pose = {}
    for osso, q in (('upperarm', q1), ('lowerarm', q1.inverted() @ q2), ('hand', q2.inverted() @ giro)):
        eixo, ang = q.to_axis_angle()
        pose[f'{osso}_{lado}'] = [(tuple(eixo), math.degrees(ang))]
    return pose


def giro_da_lista(rotacoes):
    q = Quaternion()
    for eixo, graus in rotacoes:
        q = Quaternion(Vector(eixo), math.radians(graus)) @ q
    return q


def pes_no_chao(rig, pernas, sobe=0.0, ponta=0.0, vira=None):
    """Feet flat on the floor under where the angles in `pernas` would leave them. Set by the angles
    alone, the front foot of the launch stance floated 6 cm."""
    pes = {}
    for l in 'lr':
        perna = cadeia(rig, [f'{n}_{l}' for n in ('thigh', 'calf', 'foot')], pernas)
        a = perna[2][0]
        pes[l] = (perna, Vector((a.x, a.y, rig.data.bones[f'foot_{l}'].head_local.z + sobe)), Quaternion((0, 0, 1), math.radians((vira or {}).get(l, 0))) @ Quaternion((1, 0, 0), math.radians(ponta)))
    return pes


DORSO = 20  # degrees the ankle bends toward the shin before the heel has to leave the floor


def pernas_plantadas(rig, bacia, pes):
    """Legs that keep the feet where `pes` says while the pelvis moves by `bacia`: for each side, the
    place of the ankle and the turn of the foot. The knee is a hinge and points where the toes point.
    When the shin leans more than the ankle allows, the heel comes up and the foot stays on its ball."""
    pose = {}
    o, inversa = rig.data.bones, bacia.inverted()
    for lado, (_, onde, g_pe, *extra) in pes.items():
        extra = extra[0] if extra else {}  # `joelho`: (where the knee goes, how much), `dedos`: bend of the toes
        h, k, a, bola = (o[f'{n}_{lado}'].head_local for n in ('thigh', 'calf', 'foot', 'ball'))
        l1, l2 = (k - h).length, (a - k).length

        def resolver(ergue):
            pe = g_pe @ Quaternion((1, 0, 0), math.radians(ergue))
            alvo = inversa @ (onde + g_pe @ (bola - a) - pe @ (bola - a))
            ida = alvo - h
            falta = ida.length - (l1 + l2) * 0.998
            dist = min(ida.length, (l1 + l2) * 0.998)
            ida.normalize()
            x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
            polo = inversa.to_3x3() @ (g_pe @ Vector((0, -1, 0)))
            polo = (polo - ida * polo.dot(ida)).normalized()
            if extra.get('joelho'):
                para, k_ = extra['joelho']
                para = inversa @ para - h
                polo = polo.lerp((para - ida * para.dot(ida)).normalized(), k_).normalized()
            joelho = h + ida * x + polo * math.sqrt(max(0.0, l1 * l1 - x * x))
            coxa, canela = dobradica(h, k, a, h, joelho, h + ida * dist, polo.cross(ida))
            pe = canela.inverted() @ inversa.to_quaternion() @ pe
            # Up on the ball, the foot rolls toward the shin instead of twisting the ankle.
            lado_, _r = torcao(pe, Vector((0, 1, 0)))
            rola = max(-1.0, min(1.0, ergue / 15)) * math.copysign(min(max(0.0, abs(lado_) - math.radians(18)), math.radians(14)), lado_)
            pe = pe @ Quaternion((0, 1, 0), -rola)
            eixo, ang = (pe if pe.w > 0 else -pe).to_axis_angle()
            return falta, -eixo.x * math.degrees(ang), coxa, coxa.inverted() @ canela, pe
        ergue = 0.0
        dorso_ = 26 if extra else DORSO
        if resolver(0)[1] > dorso_ or resolver(0)[0] > 0:
            de, ate = 0.0, 62.0
            for _ in range(12):
                ergue = (de + ate) / 2
                falta, dorso, *_r = resolver(ergue)
                de, ate = (ergue, ate) if dorso > dorso_ or falta > 0 else (de, ergue)
        falta, _, *giros = resolver(ergue)
        if falta > 0.002:
            print(f'ALTURA fora do alcance: pe {lado}, faltam {falta:.3f} m')
        for osso, q in zip(('thigh', 'calf', 'foot'), giros):
            eixo, ang = q.to_axis_angle()
            pose[f'{osso}_{lado}'] = [(tuple(eixo), math.degrees(ang))]
        pose[f'ball_{lado}'] = [((1, 0, 0), -min(68, extra.get('dedos', 0) + ergue))]
    return pose


PISO = -0.022  # height of the floor in the rest pose: the bottom of the soles
JOELHO = 0.038  # from the middle of the knee to the floor when it kneels


def medir_joelho(corpo, rig):
    """How far the cloth of the knee stands in front of its joint: with one measure for everybody, wide trousers
    went up to 5 cm into the floor in the launch pose."""
    global JOELHO
    j = rig.data.bones['calf_l'].head_local
    perna = {corpo.vertex_groups[n].index for n in ('calf_l', 'thigh_l') if n in corpo.vertex_groups}
    frente = [j.y - v.co.y for v in corpo.data.vertices
              if -0.07 < v.co.z - j.z < 0.03 and sum(g.weight for g in v.groups if g.group in perna) > 0.5]
    if frente:
        JOELHO = max(0.038, max(frente) - 0.008)  # the cloth gives a little under the weight
    print(f'JOELHO {JOELHO * 1000:.0f} mm')


def afundo(rig):
    """The stance of the launch (D-082), one knee on the floor. Front leg: foot flat, shin straight up,
    knee at 90 degrees and the thigh level to the hip. Back leg: thigh down and a little back, knee on the floor,
    shin along the floor behind, and the foot up on its bent toes with the sole facing back.
    Returns (feet, pelvis): `feet(x)` for pernas_plantadas from standing (0) to kneeling (1), and
    `pelvis(place, turn, k)` that keeps the hip over the knee that is on the floor."""
    o = rig.data.bones
    q_ = {n: {l: o[f'{n}_{l}'].head_local.copy() for l in 'lr'} for n in ('thigh', 'calf', 'foot', 'ball')}
    l1, l2 = (q_['calf']['l'] - q_['thigh']['l']).length, (q_['foot']['l'] - q_['calf']['l']).length
    suave = lambda x: x * x * (3 - 2 * x)
    parte = lambda x, a, b: suave(max(0.0, min(1.0, (x - a) / (b - a))))
    h = q_['thigh']['l']
    joelho = Vector((h.x * 1.12, h.y + 0.1, PISO + JOELHO))
    alto = joelho.z + math.sqrt(l1 * l1 - (joelho.x - h.x) ** 2 - (joelho.y - h.y) ** 2)  # height of the hips
    # Back foot: the ball on the floor, the heel up over it.
    PE, DEDOS = 74, 62
    giro = Quaternion((1, 0, 0), math.radians(PE))
    sobe = giro @ (q_['foot']['l'] - q_['ball']['l'])
    bola_z = q_['ball']['l'].z + 0.012
    dz = bola_z + sobe.z - joelho.z
    tras = Vector((joelho.x + 0.01, joelho.y + math.sqrt(l2 * l2 - dz * dz - 0.0001), bola_z + sobe.z))
    # Front foot: under a knee that is as far ahead as the thigh is long.
    hr = q_['thigh']['r']
    x_, z_ = hr.x * 1.25, q_['foot']['r'].z + l2 - alto
    frente = Vector((x_, hr.y - math.sqrt(l1 * l1 - z_ * z_ - (x_ - hr.x) ** 2), q_['foot']['r'].z))
    print(f'AFUNDO quadril desce {h.z - alto:.3f}, coxa da frente {math.degrees(math.asin(z_ / l1)):.0f} graus, pe da frente {frente.y:.2f}, de tras {tras.y:.2f}')

    def pes(x):
        a, b = parte(x, 0.0, 0.55), parte(x, 0.3, 1.0)
        arco = lambda k, alto_: Vector((0, 0, alto_ * math.sin(math.pi * k)))
        return {'r': (None, q_['foot']['r'].lerp(frente, a) + arco(a, 0.05), Quaternion((0, 0, 1), math.radians(-5 * a)), {'dedos': 0}),
                'l': (None, q_['foot']['l'].lerp(tras, b) + arco(b, 0.03), Quaternion().slerp(giro, b), {'dedos': DEDOS * b, 'joelho': (joelho, b)})}

    def bacia(lugar, vira, k=1.0):
        """Height of the pelvis for the back thigh to pivot on its knee."""
        c_ = o['pelvis'].head_local
        quadril = lugar + c_ + vira @ (h - c_)
        livre = l1 * l1 - (quadril.x - joelho.x) ** 2 - (quadril.y - joelho.y) ** 2
        return lugar + Vector((0, 0, (joelho.z + math.sqrt(livre) - quadril.z) * k))
    return pes, bacia, h.z - alto


def juntar(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    return out


PREPARO = {'braco': 10, 'alcanca': 16, 'pega': 20, 'tira': 25, 'contorna': 30, 'chega': 36, 'encaixa': 42, 'trava': 47, 'desce': 51, 'alca': 60, 'fecha': 64, 'fim': 69}
PUXADA = {'recua': 6, 'solta': 11, 'larga': 11, 'tras': 15, 'chao': 21, 'segura': 34, 'fim': 58}
RETO = 0.993  # of the length of the arm: straight, a hair short of locking the elbow
ALCANCE_PILOTO = 0.407  # shoulder to wrist of the character the clips were tuned on, in meters
INCLINA = 18  # degrees of the tilted launcher, chosen by the user (15 to 20); more, and the tips of the bey would hit the bowl
GIRO = 50  # degrees per frame of the spinning bey


def lancamento(rig, nova):
    """`preparo`: the launcher arm stretches and stays still; the left hand opens the pouch on that
    arm, takes the bey, docks it from below, twists it to lock and takes the pull loop. `pronto`
    holds the pose for the count. `lancar` pulls the cord and the bey drops spinning.
    `assistindo` watches it spin."""
    o = rig.data.bones
    base = base_lancador(rig)
    na_palma = bey_na_palma(rig, base, 'l')
    base_real = base_lancador(rig, LANCA)
    palma_real = bey_na_palma(rig, base_real)
    t_ = PREPARO
    # Right arm: bent while the bey is docked, close to the body, then stretched for the launch (D-082). Palm down; the launcher lies level across the chest.
    ombro = o['upperarm_r'].head_local
    alcance = (o['lowerarm_r'].head_local - ombro).length + (o['hand_r'].head_local - o['lowerarm_r'].head_local).length
    estica = lambda k: ombro + Vector((0.1 + 0.02 * k, -1, -0.02)).normalized() * alcance * (0.8 + (RETO - 0.8) * k)
    punho_r = estica(0)
    giro_r = giro_da_mao(rig, 'r', Vector((0, -1, 0)), Vector((0, 0, -1)))
    no_mundo = lambda p: punho_r + giro_r @ (base @ p - o['hand_r'].head_local)
    direita = braco(rig, 'r', punho_r, giro_r)
    # Left hand: palm up carrying the bey, then palm down on the loop.
    m_l, cima = o['hand_l'].head_local, Vector((0, 0, 1))
    leva = lambda graus: giro_da_mao(rig, 'l', Vector((-math.sin(math.radians(graus)), -math.cos(math.radians(graus)), 0)), cima)
    bey_l = na_palma @ (base @ BEY)
    sob = lambda g, dz: no_mundo(BEY) + Vector((0, 0, dz)) - leva(g) @ (bey_l - m_l)
    puxa = giro_da_mao(rig, 'l', Vector((-0.4, -0.92, 0)), Vector((-0.1, 0.2, -1)))
    na_alca = lambda folga, giro=puxa: no_mundo(ALCA) + Vector((folga, folga * 0.4, 0)) - giro @ (gancho(rig, 'l') - m_l)
    suave = lambda x: x * x * (3 - 2 * x)
    # Pouch, carried by the stretched arm: the palm comes down on it.
    eixo_, graus_ = direita['upperarm_r'][0]
    q_braco = Quaternion(Vector(eixo_), math.radians(graus_))
    fora = q_braco @ (_estojo['clipe'].to_3x3() @ Vector((0, 0, 1)))
    dentro = ombro + q_braco @ (_estojo['clipe'] @ Vector((0, 0, 0.0135)) - ombro)
    dedos_e = Vector((-1, -0.25, 0))
    sobre = giro_da_mao(rig, 'l', dedos_e - fora * dedos_e.dot(fora), -fora)
    no_estojo = lambda alto: dentro + fora * alto - sobre @ (bey_l - m_l)
    ombro_l = o['upperarm_l'].head_local

    def esquerda(q):
        """(wrist, hand rotation, finger curl) of the left hand at a frame."""
        chaves = (
            (t_['alcanca'], no_estojo(0.05), sobre, 4), (t_['pega'], no_estojo(0), sobre, 34), (t_['tira'], no_estojo(0.1), sobre, 36),
            (t_['contorna'], ombro_l + Vector((0.1, -0.19, -0.07)), sobre.slerp(leva(8), 0.6), 30),
            (t_['chega'], sob(8, -0.085), leva(8), 34), (t_['encaixa'], sob(8, 0), leva(8), 34),
            (t_['trava'], sob(22, 0), leva(22), 30), (t_['desce'], sob(16, -0.06), leva(16), 8),
            (t_['alca'], na_alca(0.012), puxa, 14), (t_['fecha'], na_alca(0), puxa, FECHADO), (t_['fim'], na_alca(0), puxa, FECHADO),
        )
        for (q0, p0, g0, d0), (q1, p1, g1, d1) in zip(chaves, chaves[1:]):
            if q <= q1:
                k = suave(max(0.0, (q - q0) / (q1 - q0)))
                return p0.lerp(p1, k), g0.slerp(g1, k), d0 + (d1 - d0) * k
        return chaves[-1][1:]

    pes_do_afundo, bacia, BAIXA = afundo(rig)

    def pernas(k):
        k = max(0.0, min(1.0, k))
        lugar = Vector((0, 0, -BAIXA * k))
        return {'lugar': [lugar], **pernas_plantadas(rig, Matrix.Translation(lugar), pes_do_afundo(k))}

    def corpo(k, f=0.0, cab=0.0):
        """Launch stance, from standing (0) to set (1): front leg bent, back leg firm."""
        return {
            **pernas(k),
            'spine_01': [((1, 0, 0), 9 * k)], 'spine_02': [((1, 0, 0), 6 * k + f)],
            'head': [((1, 0, 0), -15 * k + cab)],
        }

    nova('preparo')
    solto = juntar(abaixar_bracos(rig), fechar_maos(rig, {'l': 26, 'r': FECHADO}))
    chave(rig, 0, juntar(solto, corpo(0.0)))
    # Anticipation: a small dip and the arm goes back before it shoots forward.
    chave(rig, 5, juntar(braco_solto(rig, 'l', 0, 32), braco_solto(rig, 'r', -16, 48), fechar_maos(rig, {'l': 26, 'r': FECHADO}), corpo(0.12, 4)))
    dedos = lambda e: fechar_maos(rig, {'l': e, 'r': FECHADO})
    chave(rig, t_['braco'] - 1, juntar(direita, corpo(1.1)))  # past the pose, then it settles
    chave(rig, t_['braco'] + 3, juntar(direita, corpo(1.0)))
    for q in range(1, t_['braco'] + 3):  # the front foot steps ahead, the other goes back and the knee comes down
        chave(rig, q, pernas(suave(min(1.0, max(0.0, (q - 1) / t_['braco'])))))
    for q in range(t_['alcanca'], t_['fim'] + 1):
        p, g, d = esquerda(q)
        punho = estica(suave(max(0.0, min(1.0, (q - t_['trava']) / 12))))
        p = p + punho - punho_r  # the other hand goes along with the launcher
        toque = 1.2 * max(0.0, 1 - abs(q - t_['encaixa']) / 3)  # the body gives a little at the click
        olha = 6 * suave(max(0.0, 1 - abs(q - 32) / 18))  # eyes on the pouch and the bey, then ahead
        chave(rig, q, juntar(braco(rig, 'r', punho, giro_r), braco(rig, 'l', p, g), dedos(d), corpo(1.0, -toque, olha)))
    tampa(rig, [(0, 0), (t_['alcanca'] - 4, 0), (t_['alcanca'] + 2, 115), (t_['tira'] + 3, 115), (t_['contorna'] + 5, 0)])
    cresce = lambda q: ESTOJO['escala'] + (1 - ESTOJO['escala']) * suave(max(0.0, min(1.0, (q - t_['pega']) / 7)))
    guardar_bey(rig, [(q, 'estojo') for q in range(0, t_['pega'])] + [(q, ('mao', cresce(q))) for q in range(t_['pega'], t_['encaixa'] + 1)]
                + [(q, 'lancador') for q in (t_['encaixa'] + 1, t_['fim'])], palma_real)

    # The two launch angles (D-080): `pronto`/`lancar` with the launcher level and the `_inclinado` pair
    # with its nose down. Both end in the same `assistindo`.
    for sufixo, incl in (('', 0.0), ('_inclinado', 1.0)):
        puxada(rig, nova, sufixo, incl, {
            'corpo': corpo, 'pes': pes_do_afundo, 'bacia': bacia, 'baixa': BAIXA, 'suave': suave, 'base': base, 'base_real': base_real,
            'palma_real': palma_real, 'ombro': ombro, 'ombro_l': ombro_l, 'alcance': alcance, 'punho_r': estica(1), 'giro_r': giro_r, 'puxa': puxa, 'dedos': dedos,
        })


def puxada(rig, nova, sufixo, incl, c):
    """`pronto` holds the pose for the count. `lancar` is the basic launch of Burst's first season (D-080):
    he coils, hips, spine and shoulder open one after the other, the launcher goes straight ahead and the
    other arm straight back with the ripcord in the fist. The pose is held; then the back foot steps in and
    the fists come up to watch (`assistindo`)."""
    o = rig.data.bones
    corpo, suave, base, base_real, ombro, ombro_l, alcance = (c[n] for n in ('corpo', 'suave', 'base', 'base_real', 'ombro', 'ombro_l', 'alcance'))
    m_l, m_r = o['hand_l'].head_local, o['hand_r'].head_local
    # Only the launcher tilts, nose down, to the slope of the bowl; the body is the same (D-080).
    tomba = Quaternion((1, 0, 0), math.radians(INCLINA * incl))
    punho_r, giro_r, puxa = c['punho_r'], tomba @ c['giro_r'], tomba @ c['puxa']
    anel_ = punho_r + giro_r @ (base @ ALCA - m_r)
    fim = juntar(braco(rig, 'r', punho_r, giro_r), braco(rig, 'l', anel_ - puxa @ (gancho(rig, 'l') - m_l), puxa), c['dedos'](FECHADO))
    firme = corpo(1.0)

    nova('pronto' + sufixo)
    for q in range(0, 61, 10):
        f = math.sin(q / 60 * 2 * math.pi)
        chave(rig, q, juntar(fim, corpo(1.0, f, -f * 0.6)))
    guardar_bey(rig, [(0, 'lancador'), (60, 'lancador')], c['palma_real'])

    u_ = PUXADA
    c_, s_, l_, t2, seg, fim_q = (u_[n] for n in ('recua', 'solta', 'larga', 'tras', 'segura', 'fim'))
    tab = lambda q, *pontos: curva(list(pontos), q)
    passo = lambda q, a, b: suave(max(0.0, min(1.0, (q - a) / (b - a))))

    def quadro(lugar, pose, ossos):
        """Where the parent of a limb went: matrix from rest to pose."""
        m = Matrix.Translation(lugar)
        for nome in ossos:
            h = Matrix.Translation(o[nome].head_local)
            m = m @ h @ giro_da_lista(pose.get(nome, [])).to_matrix().to_4x4() @ h.inverted()
        return m

    TORAX = ('pelvis', 'spine_01', 'spine_02', 'spine_03')
    mao = lambda l: (*TORAX, f'upperarm_{l}', f'lowerarm_{l}', f'hand_{l}')
    pes = c['pes'](1.0)
    # Watching: the front foot stays where it was and the back one steps in, hip wide.
    frente = pes['r'][1]
    porte = c['alcance'] / ALCANCE_PILOTO  # places of the hands scale with the arm
    perto = Vector((frente.x + 0.37, frente.y + 0.2, frente.z))
    centro = Vector(((frente.x + perto.x) / 2, (frente.y + perto.y) / 2 - o['foot_l'].head_local.y, -0.055))

    def pes_em(q):
        x = passo(q, seg + 3, seg + 15)
        _, onde, giro, extra = pes['l']
        lugar = onde.lerp(perto, x) + Vector((0, 0, 0.07 * math.sin(math.pi * x)))
        return {'r': pes['r'], 'l': (None, lugar, giro.slerp(Quaternion((0, 0, 1), math.radians(14)), x), {'dedos': extra['dedos'] * (1 - x) ** 2, 'joelho': (extra['joelho'][0], 1 - x)})}

    def vigia(q):
        """Pose of who watches the battle, as in the show: fists closed at the chest, leaning over the
        bowl and pumping with the hits. (pelvis place, torso, arms)."""
        f, bomba = math.sin(q / 72 * 2 * math.pi), max(0.0, math.sin(q / 36 * 2 * math.pi)) ** 2
        tarde = max(0.0, math.sin((q - 3) / 36 * 2 * math.pi)) ** 2
        lugar = centro + Vector((0.008 * f, 0, -0.014 * bomba))
        dorso = {
            'pelvis': [((0, 0, 1), 6)], 'spine_01': [((1, 0, 0), 9)], 'spine_02': [((1, 0, 0), 8 + 2.5 * bomba), ((0, 0, 1), 5)],
            'spine_03': [((1, 0, 0), 4), ((0, 0, 1), 3)], 'neck_01': [((0, 0, 1), -5)],
            'head': [((1, 0, 0), -9 + 2 * tarde), ((0, 0, 1), -6 + 7 * f)],  # the eyes follow the bey
        }
        bracos = juntar(
            braco(rig, 'r', ombro + Vector((-0.035, -0.235, -0.165 - 0.014 * tarde)) * porte, giro_da_mao(rig, 'r', Vector((0.2, -1, 0.25)), Vector((1, 0.1, 0.1)))),
            braco(rig, 'l', ombro_l + Vector((0.0, -0.26, -0.075 + 0.05 * tarde)) * porte, giro_da_mao(rig, 'l', Vector((-0.3, -0.5, 0.85)), Vector((-0.75, 0.6, 0.1)))),
            fechar_maos(rig, {'l': FECHADO, 'r': FECHADO}))
        return lugar, dorso, bracos

    def tronco(q):
        """Pelvis (place, turn) and spine at a frame: each part starts a little after the one below."""
        abre = lambda atraso: tab(q, (0, 0.0), (c_, -0.3), (c_ + 2 + atraso, 0.15), (t2 - 2 + atraso, 1.05), (t2 + 4 + atraso, 1.0), (seg, 0.97), (fim_q + 1, 0.97))
        desce = tab(q, (0, 0.0), (c_, 0.35), (t2 - 1, 1.08), (t2 + 5, 1.0), (fim_q, 1.0))
        lean = tab(q, (0, 0.0), (c_, 7.0), (t2 - 2, 23.0), (t2 + 4, 20.0), (fim_q, 16.0))
        olho = 5 * passo(q, s_, s_ + 12)
        giro = (18 * abre(-1), 9 * abre(0), 11 * abre(1), 12 * abre(2))
        return Vector((0.0, -0.05, 0)) * desce + Vector((0, 0, -c['baixa'])), juntar({
            'pelvis': [((0, 0, 1), giro[0])], 'spine_01': [((1, 0, 0), 9 + lean * 0.4), ((0, 0, 1), giro[1])],
            'spine_02': [((1, 0, 0), 6 + lean * 0.35), ((0, 0, 1), giro[2])], 'spine_03': [((1, 0, 0), lean * 0.25), ((0, 0, 1), giro[3])],
            # The eyes stay on the bowl while the shoulders turn.
            'neck_01': [((0, 0, 1), -sum(giro) * 0.4), ((1, 0, 0), -lean * 0.3)], 'head': [((0, 0, 1), -sum(giro) * 0.5), ((1, 0, 0), -15 - lean * 0.35 + olho)],
        })

    parado = quadro(Vector(), firme, TORAX).to_3x3()
    # Wrist seen from its own shoulder, in the axes of the world: (frame, vector, easing from the last one).
    acelera, freia = (lambda x: x ** 1.7), (lambda x: 1 - (1 - x) ** 2)
    r0 = parado @ (punho_r - ombro)
    r_frente = Vector((0.1, -0.96, -0.24)).normalized() * alcance * RETO
    vias_r = ((0, r0, suave), (c_, r0 + Vector((0.01, 0, 0.015)), suave), (l_, r_frente, acelera), (l_ + 3, r_frente, suave), (seg, r_frente, suave))
    l_lado = Vector((0.88, -0.46, 0.02)).normalized() * alcance * 0.97
    l_tras = Vector((0.62, 0.74, 0.2)).normalized() * alcance * RETO
    l_passa = Vector((0.5, 0.82, 0.27)).normalized() * alcance * RETO

    def caminho(vias, q):
        """Along an arc around the shoulder, so the hand never crosses the body."""
        for (q0, a, _), (q1, b, ritmo) in zip(vias, vias[1:]):
            if q <= q1:
                x = ritmo(max(0.0, (q - q0) / (q1 - q0)))
                d = Quaternion().slerp(a.rotation_difference(b), x) @ a.normalized()
                return d * (a.length + (b.length - a.length) * x)
        return vias[-1][1]
    giro_seg_l = giro_da_mao(rig, 'l', l_tras, Vector((0.2, 0.3, -0.9)))
    base_r, mundo_b = parado.to_quaternion() @ giro_r, tomba @ giro_da_mao(rig, 'r', Vector((0.12, -0.97, -0.15)), Vector((0, -0.15, -1)))
    regua, coil, preso, solto_em = [], {}, None, None
    barra, ponta = base.to_3x3() @ Vector((0, -1, 0)), base @ Vector((0, lancador.PONTA, ALCA.z))

    def pendurada(anel, giro, k):
        """Ripcord with its loop at `anel`: held by the turn of the hand (0) or hanging from the loop (1)."""
        cai = (giro @ (-barra)).rotation_difference(Vector((-0.12, -0.1, -1))) @ giro
        return Matrix.Translation(anel) @ giro.slerp(cai, k).to_matrix().to_4x4() @ Matrix.Translation(-(base @ ALCA))

    nova('lancar' + sufixo)
    for q in range(0, fim_q + 1):
        lugar, dorso = tronco(q)
        lugar = c['bacia'](lugar, giro_da_lista(dorso['pelvis']))
        v_lugar, v_dorso, v_bracos = vigia(q - fim_q)
        k = passo(q, seg, fim_q - 4)
        if k:
            lugar, dorso = lugar.lerp(v_lugar, k), misturar(dorso, v_dorso, k)
        torax = quadro(lugar, dorso, TORAX)
        volta = torax.to_quaternion().inverted()
        abaixa = passo(q, c_, l_)
        p_r, g_r = ombro + volta @ caminho(vias_r, q), volta @ base_r.slerp(mundo_b, abaixa)
        # Pulling hand: on the loop until it pulls, then around the shoulder.
        g_alca = g_r @ giro_r.inverted() @ puxa
        if q <= c_:
            g_l, p_l = g_alca, p_r + g_r @ (base @ ALCA - m_r) - g_alca @ (gancho(rig, 'l') - m_l)
            coil['v'] = torax.to_3x3() @ (p_l - ombro_l)
        else:
            vias_l = ((c_, coil['v'], suave), (l_, l_lado, acelera), (t2, l_passa, freia), (t2 + 5, l_tras, suave), (seg, l_tras, suave))
            p_l = ombro_l + volta @ caminho(vias_l, q)
            g_l = g_alca.slerp(volta @ giro_da_mao(rig, 'l', caminho(vias_l, q), Vector((0.1, 0.1, -1))), max(0.0, min(1.0, (q - c_) / 3)))
            if q > l_:
                g_l = g_l.slerp(volta @ giro_seg_l, passo(q, l_, l_ + 5))
        bracos = juntar(braco(rig, 'r', p_r, g_r, 0.0), braco(rig, 'l', p_l, g_l, min(1.0, max(0.0, (q - c_) / 3))), fechar_maos(rig, {'l': FECHADO, 'r': FECHADO}))
        if q > seg:  # the launcher arm comes back first, the other one after it
            kr, kl = passo(q, seg, fim_q - 6), passo(q, seg + 4, fim_q)
            volta_r, volta_l = misturar_braco(rig, 'r', bracos, v_bracos, kr), misturar_braco(rig, 'l', bracos, v_bracos, kl)
            bracos = {n: (volta_l if n.endswith('_l') else volta_r)[n] for n in bracos}
        pose = juntar(dorso, bracos, pernas_plantadas(rig, quadro(lugar, dorso, ('pelvis',)), pes_em(q)))
        chave(rig, q, {**pose, 'lugar': [lugar]})
        # Ripcord: stiff. It slides out along the line from the launcher to the fist, leaves it whole
        # and stays in the hand.
        mr, ml = quadro(lugar, pose, mao('r')), quadro(lugar, pose, mao('l'))
        if q <= c_:
            preso = ml.inverted() @ mr
            regua.append((q, Matrix()))
            continue
        na_mao = ml @ preso
        anel, bico = na_mao @ (base @ ALCA), mr @ ponta
        linha = (mr.to_3x3() @ barra).rotation_difference(anel - bico) @ mr.to_quaternion()
        if solto_em is None and (anel - bico).length > lancador.REGUA:
            solto_em = q
            print(f'RIPCORD solto no quadro {q}')
        giro = linha if solto_em is None else linha.slerp(na_mao.to_quaternion(), passo(q, solto_em - 1, solto_em + 4))
        regua.append((q, mr.inverted() @ pendurada(anel, giro, passo(q, seg + 2, fim_q - 2))))
    puxar_cordao(rig, [(q, m @ (base @ ALCA) - base @ ALCA, m.to_quaternion()) for q, m in regua])
    # The bey leaves the launcher, falls ahead and keeps spinning on the ground. Launched level it lands flat and
    # circles outside; tilted, it lands on the slope and goes straight to its place (docs/jogo/LAUNCH.md).
    de_pe = (base_real.to_3x3() @ Vector((0, 0, 1))).rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4()
    chao = Vector((-0.04, -1.02, 0.022))

    def gira(p, q, tomba_=0.0):
        inclina = Matrix.Rotation(math.radians(tomba_), 4, 'X')
        return Matrix.Translation(p) @ inclina @ Matrix.Rotation(math.radians(GIRO * q), 4, 'Z') @ de_pe @ Matrix.Translation(-(base_real @ BEY))

    def queda(q):
        def onde(mao_):
            sai = mao_ @ (base_real @ BEY)
            x = min(1.0, (q - s_) / (u_['chao'] - s_))
            quica = 0.05 * max(0.0, math.sin(math.pi * (q - u_['chao']) / 6)) if u_['chao'] < q < u_['chao'] + 6 else 0.0
            p = _saida.setdefault('p', sai.copy())
            resta = 1 - passo(q, u_['chao'], fim_q)
            v = 4 * math.pi * (1 - resta)
            roda = Vector((math.sin(v), 1 - math.cos(v), 0)) * 0.12 * (1 - incl) * resta
            return gira(Vector((p.x + (chao.x - p.x) * x, p.y + (chao.y - p.y) * x, p.z + (chao.z - p.z) * x * (0.4 + 0.6 * x) + quica)) + roda, q, INCLINA * incl * (1 - 0.65 * x) * resta)
        return onde
    _saida = {}
    guardar_bey(rig, [(q, 'lancador') for q in range(0, s_)] + [(q, queda(q)) for q in range(s_, fim_q + 1)], c['palma_real'])
    if sufixo:
        return

    nova('assistindo')
    regua = []
    for q in range(0, 73, 3):
        lugar, dorso, bracos = vigia(q)
        pose = juntar(dorso, bracos, pernas_plantadas(rig, quadro(lugar, dorso, ('pelvis',)), pes_em(fim_q)))
        chave(rig, q, {**pose, 'lugar': [lugar]})
        na_mao = quadro(lugar, pose, mao('l')) @ preso
        regua.append((q, quadro(lugar, pose, mao('r')).inverted() @ pendurada(na_mao @ (base @ ALCA), na_mao.to_quaternion(), 1)))
    puxar_cordao(rig, [(q, m @ (base @ ALCA) - base @ ALCA, m.to_quaternion()) for q, m in regua])
    guardar_bey(rig, [(q, gira(chao, fim_q + q)) for q in range(0, 73)], c['palma_real'])


def misturar(a, b, k):
    """Pose between two, bone by bone, along the shortest arc."""
    def giro(lista):
        q = Quaternion()
        for eixo, graus in lista:
            q = Quaternion(Vector(eixo), math.radians(graus)) @ q
        return q
    pose = {}
    for osso in {*a, *b}:
        q = giro(a.get(osso, [])).slerp(giro(b.get(osso, [])), k) if 0 <= k <= 1 else None
        if q is None:  # past the pose, or before it: goes on along the same arc
            de, ate = giro(a.get(osso, [])), giro(b.get(osso, []))
            if de.dot(ate) < 0:
                ate.negate()
            eixo, ang = (ate @ de.inverted()).to_axis_angle()
            q = Quaternion(eixo, ang * k) @ de
        eixo, ang = q.to_axis_angle()
        pose[osso] = [(tuple(eixo), math.degrees(ang))]
    return pose


PULO = 20  # frames of one hop


def comemoracao(rig, nova, base):
    """comemorando: crouch, jump and raise both arms open in a V, elbows out and hands far from the
    head: the launcher up like a trophy, the other hand open. festejando (loop): low, light hops with
    the raised hands pumping, each hand at its own time."""
    o = rig.data.bones
    perna = sum((o[n].tail_local - o[n].head_local).length for n in ('thigh_l', 'calf_l'))
    ombro = {l: o[f'upperarm_{l}'].head_local for l in 'lr'}
    giro_r = giro_da_mao(rig, 'r', Vector((-0.15, -0.75, 0.65)), Vector((1, -0.1, 0)))
    giro_l = giro_da_mao(rig, 'l', Vector((0.35, -0.12, 1)), Vector((-0.1, -1, 0)))
    ciclo = lambda q: 2 * math.pi * (q / PULO - 0.05)
    agacha = lambda q: max(0.0, math.cos(ciclo(q)))  # on the ground, knees bent
    voo = lambda q: max(0.0, -math.cos(ciclo(q)) - 0.25) / 0.75  # in the air

    def erguidos(q):
        """Arms up; the hands go down as he lands and up again as he jumps, a little late."""
        cai_r, cai_l = agacha(q - 2), agacha(q - 4)
        dir_ = braco(rig, 'r', ombro['r'] + Vector((-0.265 - 0.03 * cai_r, -0.07, 0.3 - 0.115 * cai_r)), giro_r, 1)
        esq = braco(rig, 'l', ombro['l'] + Vector((0.305 + 0.03 * cai_l, -0.08, 0.29 - 0.07 * cai_l)), giro_l, 0.6)
        mao = fechar_maos(rig, {'l': 6, 'r': FECHADO})
        return juntar(dir_, esq, mao, {'clavicle_l': [((0, 1, 0), -7)], 'clavicle_r': [((0, 1, 0), 7)]})

    def corpo(q, forca=1.0):
        a, ar, lado = 17 * agacha(q) * forca, voo(q) * forca, math.sin(math.pi * q / PULO)
        desce = perna * (1 - math.cos(math.radians(a)))
        lugar = Vector((0, 0, 0.075 * ar - desce - 0.004))
        dobra = {'thigh_l': [((1, 0, 0), -a), ((0, 1, 0), -3)], 'thigh_r': [((1, 0, 0), -a), ((0, 1, 0), 3)], 'calf_l': [((1, 0, 0), 2 * a)], 'calf_r': [((1, 0, 0), 2 * a)]}
        # In the air the knees give a little and the toes point down.
        pes = pes_no_chao(rig, dobra, 0.085 * ar, 17 * ar)
        # The hip drops to one side and the chest answers to the other: level, he looked like a post.
        quadril, torce = 11 * forca, 9 * forca
        c_ = o['pelvis'].head_local
        bacia = Matrix.Translation(lugar + c_) @ Quaternion((0, 1, 0), math.radians(quadril)).to_matrix().to_4x4() @ Matrix.Translation(-c_)
        return {
            'lugar': [lugar], 'pelvis': [((0, 1, 0), quadril)], **pernas_plantadas(rig, bacia, pes),
            'spine_01': [((1, 0, 0), 5 * agacha(q) * forca), ((0, 1, 0), 2 * lado - 0.6 * quadril)],
            'spine_02': [((1, 0, 0), -5 * forca), ((0, 1, 0), -0.7 * quadril), ((0, 0, 1), torce)],
            'spine_03': [((0, 1, 0), -2.5 * lado - 0.3 * quadril), ((0, 0, 1), torce * 0.8)],
            'head': [((1, 0, 0), -6 * forca + 5 * agacha(q - 2)), ((0, 0, 1), 3 * lado)],
        }

    soltos = base
    nova('comemorando')
    # Crouch with the arms back (anticipation), up with the jump, past the pose, settle.
    sobe = [(0, 0), (6, -0.14), (9, -0.16), (15, 0.75), (18, 1.05), (22, 1.0), (28, 1.0)]
    fim = 28
    for q in range(0, fim + 1):
        fase = 1.0 + (q - 9) / (fim - 9) * (PULO - 1.0) if q > 9 else 1.0  # meets the loop at the start of a hop
        forca = min(1.0, q / 8) ** 2 * (3 - 2 * min(1.0, q / 8))
        chave(rig, q, juntar(corpo(fase, forca), misturar(soltos, erguidos(fase), curva(sobe, q))))
    nova('festejando')
    for q in range(0, 2 * PULO + 1):
        chave(rig, q, juntar(corpo(q), erguidos(q)))


def animar(rig):
    maos = fechar_maos(rig, {'l': 28, 'r': FECHADO})
    base = juntar(abaixar_bracos(rig), maos)
    rig.animation_data_create()
    acoes = []

    def nova(nome):
        acao = bpy.data.actions.new(nome)
        acao.use_fake_user = True
        rig.animation_data.action = acao
        acoes.append(acao)
        # A bone without a key keeps the pose of the last clip.
        for pb in rig.pose.bones:
            pb.rotation_mode = 'QUATERNION'
            pb.location, pb.rotation_quaternion = (0, 0, 0), (1, 0, 0, 0)
        rig.pose.bones['pelvis'].keyframe_insert('location', frame=0)
        return acao

    # Animation rules in docs/personagens-3d/ANIMACAO.md: parts arrive late, held poses stay alive, no twins.
    onda = lambda q, ciclo, atraso=0: math.sin((q - atraso) / ciclo * 2 * math.pi)
    # parado: 2 s, breathing with the weight on one leg; head and forearms follow the torso.
    # Weight on one leg: the hip drops 5 degrees to the other side and the shoulders answer (contrapposto, D-101).
    c_ = rig.data.bones['pelvis'].head_local
    bacia_lugar = Vector((-0.012, 0, -0.012))
    pernas_paradas = pernas_plantadas(rig, Matrix.Translation(bacia_lugar + c_) @ Quaternion((0, 1, 0), math.radians(5)).to_matrix().to_4x4() @ Matrix.Translation(-c_),
                                      pes_no_chao(rig, {'thigh_l': [((0, 1, 0), -3)], 'thigh_r': [((1, 0, 0), -5), ((0, 1, 0), 2)], 'calf_r': [((1, 0, 0), 8)]}))
    nova('parado')
    for q in range(0, 61, 5):
        f, cab, ant = onda(q, 60), onda(q, 60, 5), onda(q, 60, 8)
        chave(rig, q, juntar(abaixar_bracos(rig, 0, 18 + 1.5 * ant, 34 + 1.5 * ant), maos, {
            'lugar': [bacia_lugar], 'pelvis': [((0, 1, 0), 5)], **pernas_paradas,
            # The spine gives the whole tilt back: leaning, the chest carried one hand away from the hip (D-075).
            'spine_01': [((0, 1, 0), -2.2)],
            'spine_02': [((1, 0, 0), -2 * f), ((0, 1, 0), -2.2)],
            'spine_03': [((0, 1, 0), -1.1)],
            'head': [((1, 0, 0), 1.5 * cab), ((0, 0, 1), 3 + 2 * cab)],
        }))
    if RASCUNHO:
        bpy.context.scene.render.fps = FPS
        return acoes
    # andando: one cycle (two steps) in 1 s; in the game the phase follows the distance walked.
    nova('andando')
    for q in range(0, 31, 3):
        fase = q / 30 * 2 * math.pi
        s, ant, cab = math.sin(fase), onda(q, 30, 3), onda(q, 30, 2)
        chave(rig, q, juntar(abaixar_bracos(rig, -22 * s, 30 - 10 * ant, 34 + 10 * ant), maos, {
            'thigh_l': [((1, 0, 0), -28 * s)], 'thigh_r': [((1, 0, 0), 28 * s)],
            'calf_l': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2)))],
            'calf_r': [((1, 0, 0), 35 * max(0, math.sin(fase + 1.2 + math.pi)))],
            'spine_01': [((0, 0, 1), 4 * s)], 'spine_03': [((0, 0, 1), -5 * s)],
            'head': [((0, 0, 1), 2 * cab)],
        }))
    comemoracao(rig, nova, base)
    lancamento(rig, nova)
    poses_.mostrar(rig, nova, base, sys.modules[__name__])
    poses_.derrota(rig, nova, base, sys.modules[__name__])
    # Outside the launch sequence the bey rides in the pouch.
    na_palma = bey_na_palma(rig, base_lancador(rig, LANCA))
    for acao in acoes:
        if acao.name in ('mostrar', 'mostrando'):
            rig.animation_data.action = acao
            guardar_bey(rig, [(q, ('mao', 1.0)) for q in range(0, int(acao.frame_range[1]) + 1)], na_palma)
        if acao.name in ('parado', 'andando', 'comemorando', 'festejando', 'derrota', 'derrotado'):
            rig.animation_data.action = acao
            guardar_bey(rig, [(q, 'estojo') for q in range(0, int(acao.frame_range[1]) + 1, 2)], na_palma)
    pano.balancar(rig, acoes, {'parado', 'andando', 'pronto', 'pronto_inclinado', 'assistindo', 'festejando', 'mostrando', 'derrotado'})
    bpy.context.scene.render.fps = FPS
    rig.animation_data.action = acoes[0]
    return acoes


def preview(rig, png):
    sc = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.color_type = 'TEXTURE'
    sc.display.shading.light = 'STUDIO'
    sc.render.resolution_x = 720
    sc.render.resolution_y = 1080
    quadros = []
    for nome, acao, quadro, graus, escala, alto in (
        ('frente', 'parado', 0, 0, 1.8, 0.86), ('lado', 'parado', 0, -90, 1.8, 0.86), ('costas', 'parado', 0, 180, 1.8, 0.86), ('tres', 'parado', 0, 40, 1.8, 0.86),
        ('rosto', 'parado', 0, 0, 0.5, 1.45), ('rostolado', 'parado', 0, -90, 0.5, 1.45), ('rostotres', 'parado', 0, -40, 0.5, 1.45),
        *((f'r{q:02d}', 'preparo', q, 40, 1.3, 1.1) for q in (5, 16, 20, 25, 30, 36, 42, 60, 69)),
        *((f's{q:02d}', 'lancar', q, 40, 1.9, 0.86) for q in (4, 8, 10, 14, 19, 24, 32, 48)),
        *((f'm{i}', acao, q, g, 0.34, osso) for i, (acao, q, g, osso) in enumerate((
            ('parado', 0, 40, 'hand_l'), ('pronto', 0, 0, 'cordao'), ('pronto', 0, 60, 'cordao'), ('pronto', 0, -70, 'cordao'),
            ('lancar', 10, 0, 'hand_r'), ('lancar', 10, -60, 'hand_r'), ('preparo', 25, 0, 'hand_r'), ('preparo', 38, -20, 'hand_r')))),
        ('pronto', 'pronto', 0, 40, 1.8, 0.86), ('prontolado', 'pronto', 0, -90, 1.8, 0.86),
    ):
        rig.animation_data.action = bpy.data.actions[acao]
        sc.frame_set(quadro)
        a = math.radians(graus)
        cam.data.ortho_scale = escala
        if isinstance(alto, str):  # close-up: follows a bone, from a little above
            alvo = rig.matrix_world @ rig.pose.bones[alto].tail
            cam.location = alvo + Vector((4 * math.sin(a), -4 * math.cos(a), 1.6))
            cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
        else:
            cam.location = (4 * math.sin(a), -4 * math.cos(a), alto)
            cam.rotation_euler = (math.pi / 2, 0, a)
        sc.render.filepath = png.replace('.png', f'-{nome}.png')
        bpy.ops.render.render(write_still=True)
        quadros.append(sc.render.filepath)
    bpy.data.objects.remove(cam)
    return quadros


def main():
    args = argumentos()
    with open(args['config'], encoding='utf-8') as f:
        cfg = json.load(f)[args['slug']]
    global RASCUNHO
    RASCUNHO = args['etapa'] if args.get('etapa') in ('rascunho', 'rosto') else None
    so_corpo = args.get('etapa') in ('corpo', 'rascunho', 'rosto')  # body stage (D-115): no clothes, only shorts
    if so_corpo:
        cfg = corpo_nu_.ficha(cfg)
    with open(os.path.join(AQUI, 'proporcoes.json'), encoding='utf-8') as f:
        prop = json.load(f)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    corpo, rig = criar_corpo(cfg['corpo'])
    olhos = limpar_corpo(corpo)
    olhos = estilizar(corpo, rig, cfg, olhos)
    alongar_mindinho(corpo, rig)
    medir_dedos(corpo, rig)
    cores = {**mecanica.CORES, **cfg['cores']}
    for nova, igual in (('camiseta', 'painel'), ('luva', 'faixa'), ('manga', 'jaqueta'), ('palpebra', 'pele'), ('azul', 'faixa')):
        cores.setdefault(nova, cores[igual])
    escurecer = lambda h, k, fundo=(0, 0, 0): '#' + ''.join(f'{round(int(h[i:i + 2], 16) * k + f * (1 - k)):02x}' for i, f in zip((1, 3, 5), fundo))
    cores.setdefault('olho_branco', '#fdfdff')
    cores.setdefault('iris_escura', escurecer(cores['olho'], 0.5, (12, 14, 30)))
    # One step away from the shaved hair: with the very same color the optimizer joined the two, and the whole scalp lost its light.
    cores.setdefault('sobrancelha', cores['raspado'][:-2] + f"{int(cores['raspado'][-2:], 16) ^ 1:02x}")
    cores.setdefault('traco_pele', escurecer(cores['pele_sombra'], 0.55, (40, 12, 10)))
    cores.setdefault('dentes', '#fbf7f0')
    cores.setdefault('lingua', '#c65a55')
    if cfg['traje'].get('calcado') == 'bota':  # the shaft of the boot, not a ribbed sock
        detalhe.TECIDO['legging'] = detalhe.TECIDO['bota']
    detalhe.DESGASTE = cfg['roupa'].get('desgaste', 1.0)  # stains of wear on the cloth: the anime paints it flat
    if detalhe.DESGASTE < 1:
        detalhe.TECIDO['raspado'] = ('raspado', 0.85 * detalhe.DESGASTE, 1.6)
    mats = {nome: material(nome, (hexa, cores['cabelo_luz'])) for nome, hexa in cores.items() if nome != 'cabelo_luz'}
    vestir(corpo, rig, {**cfg, 'so_corpo': so_corpo}, {k: mats[k] for k in ('pele', 'jaqueta', 'painel', 'faixa', 'calca', 'legging', 'tenis', 'sola', 'contorno', 'camiseta', 'luva', 'manga', 'azul')})
    rosto = acessorios(corpo, rig, {**cfg, 'so_corpo': so_corpo}, mats, prop)
    if RASCUNHO != 'rosto':  # to measure a face neither the shade nor the pose matters
        detalhe.pintar_vertices(corpo, rosto, ctx={**contexto_roupa(rig, cfg), 'so_corpo': so_corpo})
    corpo.name = args['slug']
    if cfg.get('rosto', {}).get('repouso'):
        rig['repouso'] = cfg['rosto']['repouso']  # the face at rest (src/content/expressoes.js)
    rig.name = f"{args['slug']}-rig"
    if RASCUNHO != 'rosto':
        medir_joelho(corpo, rig)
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
        export_animations=RASCUNHO != 'rosto',
        export_animation_mode='ACTIONS',
        export_vertex_color='ACTIVE',
        export_skins=True,
        export_morph=False,
        export_yup=True,
        export_extras=True,  # what each loose bone is (soltos.py)
    )
    print(f"EXPORTADO {args['saida']}")


main()
