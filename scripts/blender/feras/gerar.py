"""blender -b --python gerar.py -- <fera> <pasta de saída> [--render <pasta>] [--rapido]: one bit beast (D-095)."""
import importlib
import os
import sys
import bpy
import numpy as np
from mathutils import Vector

aqui = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, aqui)
if '--local' in sys.argv:
    sys.path.insert(0, os.path.join(aqui, 'local'))
a = sys.argv[sys.argv.index('--') + 1:]
slug, saida = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rapido = '--rapido' in a
from escultura import para_gltf
modulo = importlib.import_module(slug.replace('-', '_'))
obs = modulo.fazer(2048 if rapido else 4096)
raiz = bpy.data.objects.new(slug, None)
bpy.context.collection.objects.link(raiz)
for o in obs:
    o.parent = raiz
    o.data.calc_loop_triangles()
    print(f'PARTE {o.name}: {len(o.data.loop_triangles)} triângulos')
v = np.vstack([np.array([q.co for q in o.data.vertices]) for o in obs])
lo, hi = v.min(0), v.max(0)
raiz.location = (-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])
rosto = np.array(getattr(modulo, 'ROSTO', (0, 0, lo[2] + (hi[2] - lo[2]) * .84))) + np.array(raiz.location)
raiz['rosto'] = [float(rosto[0]), float(rosto[2]), float(-rosto[1])]  # glTF axes, for the camera of the preview
print(f'MEDIDA {np.round(hi - lo, 2).tolist()} m')
bpy.context.view_layer.update()
bpy.ops.object.select_all(action='SELECT')
para_gltf(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(saida, f'{slug}.glb'), use_selection=True, export_yup=True, export_extras=True, export_attributes=True, export_vertex_color='ACTIVE', export_image_format='AUTO')
para_gltf(False)
print('EXPORTADO', slug)

if '--render' in a:
    pasta = a[a.index('--render') + 1]
    os.makedirs(pasta, exist_ok=True)
    c = bpy.context.scene
    c.render.engine, c.cycles.samples, c.cycles.use_denoising = 'CYCLES', 24, True
    c.render.resolution_x, c.render.resolution_y = 760, 860
    c.view_settings.view_transform = 'Standard'
    c.world = bpy.data.worlds.new('m')
    c.world.use_nodes = True
    f = next(n for n in c.world.node_tree.nodes if n.type == 'BACKGROUND')
    f.inputs[0].default_value, f.inputs[1].default_value = (.42, .47, .56, 1), .8
    for pos, forca, tam in (((-3, -4, 5), 260, 2.5), ((4, -1, 2), 60, 3), ((2, 4, 4), 200, 2)):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size = forca, tam
        o = bpy.data.objects.new('l', l)
        o.location = pos
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        c.collection.objects.link(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 70
    c.collection.objects.link(cam)
    c.camera = cam
    h = hi[2] - lo[2]
    vistas = {'desenho': (-52, 8, 1), 'frente': (0, 5, 1), 'lado': (-90, 5, 1), 'costas': (150, 15, 1), 'rosto': (-38, 6, .38)}
    for nome, (az, el, z) in vistas.items():
        r, e = np.radians(az), np.radians(el)
        alvo = Vector((0, 0, h * .5)) if z == 1 else Vector(rosto)
        d = max(h, hi[0] - lo[0]) * 2.45 * z
        cam.location = alvo + Vector((np.sin(r) * np.cos(e), -np.cos(r) * np.cos(e), np.sin(e))) * d
        cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
        c.render.filepath = os.path.join(pasta, f'{nome}.png')
        bpy.ops.render.render(write_still=True)
