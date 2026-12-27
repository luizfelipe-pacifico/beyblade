"""Renders each part from the same side as the reference photo, to compare side by side."""
import math
import os

import bpy
from mathutils import Matrix, Vector

# part(s), camera elevation and azimuth, roll of the picture, width in mm, height of the target.
VISTAS = {
    'anel-topo': (('anel', 'chip'), 89.9, -90, -21.6, 66.6, 25),
    'disco-topo': (('disco',), 89.9, -90, 95.6, 70.3, 20),
    'base-fundo': (('base',), -89.9, -90, 7, 71.8, 10),
    'base-3q': (('base',), -38, 85, 180, 66, 13),
    'motor-3q': (('motor',), 25, -60, 0, 52, 13),
    'montada-topo': (('anel', 'chip', 'disco', 'motor', 'base'), 89.9, -90, -44, 70, 25),
    'montada-lado': (('anel', 'chip', 'disco', 'motor', 'base'), 3, -100, 0, 69, 15.5),
    'montada-fundo-3q': (('anel', 'chip', 'disco', 'motor', 'base'), -46, 63, 180, 70, 13),
}


def luz(nome, pos, forca, lado):
    l = bpy.data.lights.new(nome, 'AREA')
    l.energy, l.size = forca, lado
    ob = bpy.data.objects.new(nome, l)
    ob.matrix_world = Matrix.Translation(pos) @ (-Vector(pos)).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    bpy.context.scene.collection.objects.link(ob)
    return ob


def conferir(obs, pasta, troca):
    os.makedirs(pasta, exist_ok=True)
    cena = bpy.context.scene
    cena.render.engine = 'CYCLES'
    cena.cycles.samples, cena.cycles.use_denoising = 40, True
    cena.render.resolution_x, cena.render.resolution_y = 1116, 840
    cena.view_settings.view_transform = 'Standard'
    cena.world = bpy.data.worlds.new('w')
    cena.world.color = (0.55, 0.56, 0.58)
    if cena.world.node_tree:
        next(n for n in cena.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (0.5, 0.51, 0.52, 1)
    cam = bpy.data.cameras.new('c')
    cam.type, cam.clip_end = 'ORTHO', 2000
    olho = bpy.data.objects.new('c', cam)
    cena.collection.objects.link(olho)
    cena.camera = olho
    luzes = []
    for nome, (quem, el, az, rolo, largura, alvo) in {**VISTAS, **troca}.items():
        if not set(quem) & set(obs):
            continue
        for n, ob in obs.items():
            ob.hide_render = n.split('_')[0] not in quem  # the pieces that move go with their part
        e, a = math.radians(el), math.radians(az)
        d = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
        rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(math.radians(rolo), 4, 'Z')
        cam.ortho_scale = largura
        olho.matrix_world = Matrix.Translation(Vector((0, 0, alvo)) + d * 300) @ rot
        for l in luzes:
            bpy.data.objects.remove(l)
        cima, lado = rot @ Vector((0, 1, 0)), rot @ Vector((1, 0, 0))
        luzes = [luz('k', (d * 90 + cima * 90 - lado * 70), 95000, 60), luz('f', (d * 120 + lado * 90), 30000, 90)]
        cena.render.filepath = os.path.join(pasta, f'{nome}.png')
        bpy.ops.render.render(write_still=True)
        print(f'RENDER {nome}')
    for ob in obs.values():
        ob.hide_render = False
