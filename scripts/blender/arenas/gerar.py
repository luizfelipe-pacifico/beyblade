"""blender -b --python gerar.py -- <arena> <pasta de saída>: the grey base (D-127) or a scenario around it (D-129)."""
import os
import sys
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import base
import cenarios
from kit import Cena

slug, saida = sys.argv[sys.argv.index('--') + 1:][:2]
c = Cena(slug)
if slug == 'prototipo':
    mats = {k: bpy.data.materials[c.mat(k, cor, rug=.62)] for k, cor in base.F['cores'].items()}
    base.montar(c.raiz, mats).location.z = 0
else:
    getattr(cenarios, slug.replace('-', '_'))(c)
    c.fechar()
total = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles()
        total += len(o.data.loop_triangles)
        print(f'PARTE {o.name}: {len(o.data.loop_triangles)} triângulos')
print(f'EXPORTADO {slug}: {total} triângulos')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(saida, f'{slug}.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(saida, f'{slug}.glb'), use_selection=True, export_yup=True, export_extras=True)
