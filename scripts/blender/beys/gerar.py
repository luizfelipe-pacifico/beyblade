"""Real bey, part by part, from the sheet traced over photos of the toy (D-088).

blender -b --python scripts/blender/beys/gerar.py -- <slug> <pasta de saída> [--render <pasta>]
The attack ring and the base live in <slug>.py; the rest is shared (comum.py).
"""
import glob
import importlib
import json
import os
import sys

import bpy
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from comum import assar, fazer_chip, fazer_disco, fazer_motor, fundicao, material  # noqa: E402
from pecas import MOVEIS  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
slug, saida = args[0], args[1]
F = json.load(open(os.path.join(AQUI, f'{slug}.json')))
bey = importlib.import_module(slug.replace('-', '_'))
bpy.ops.wm.read_factory_settings(use_empty=True)

grao, cor_zamac = fundicao(saida)
# [material, colour] or, for chromed plastic, [material, colour, roughness, metalness].
M = {parte: material(nome, cor, *(brilho or [0.3])) for parte, (nome, cor, *brilho) in F['cores'].items()}
M['zamac'] = material('zamac', '#a3a7a6', 0.42, 1.0, cor_zamac, normal=grao)
M['aco'] = material('ponta_metal', '#8f9594', 0.33, 1.0, normal=grao)
for f in sorted(glob.glob(os.path.join(saida, 'adesivo-*.png'))):
    n = os.path.basename(f)[8:-4]
    M[f'adesivo_{n}'] = material(f'adesivo_{n}', '#ffffff', 0.22, imagem=bpy.data.images.load(f))

# A bey with other parts declares them: PECAS = {'chip': fazer_chip, 'anel': ..., 'nucleo': ...}.
PADRAO = {'chip': fazer_chip, 'anel': getattr(bey, 'fazer_anel', None), 'disco': fazer_disco, 'motor': fazer_motor, 'base': getattr(bey, 'fazer_base', None)}
obs = {n: f(F, M) for n, f in getattr(bey, 'PECAS', PADRAO).items()}
obs.update(MOVEIS)
for n, ob in obs.items():
    ob.data.calc_loop_triangles()
    v = np.array([q.co for q in ob.data.vertices])
    print(f'PECA {n}: diâmetro {2 * np.hypot(v[:, 0], v[:, 1]).max():.1f} mm, altura {np.ptp(v[:, 2]):.1f} mm, {len(ob.data.loop_triangles)} triângulos')
assar(obs, saida)
if '--render' in args:
    from conferir import conferir
    conferir(obs, args[args.index('--render') + 1], F.get('vistas', {}))
for ob in obs.values():  # millimeters → meters
    ob.data.transform(__import__('mathutils').Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for ob in obs.values():
    ob.select_set(True)
alvo = os.path.join(saida, f'{slug}.glb')
bpy.ops.export_scene.gltf(filepath=alvo, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False)
print(f'EXPORTADO {alvo}')
