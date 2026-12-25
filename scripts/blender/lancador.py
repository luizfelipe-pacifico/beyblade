"""Standard launcher, the same for every character; only the colors change (D-061).

Own design: a hexagonal body, an angled grip and a toothed winder pulled by a loop on the left.
Meters, aiming at -Y, with the origin in the palm. Materials: `lancador` (body),
`lancador_detalhe` (trim and loop) and `contorno` (dark parts).

Preview: blender -b --python lancador.py -- out.png "#body" "#trim"
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector


def _prisma(lados, raio, meia_altura, pos, escala=(1, 1), giro=0.0, topo=1.0, chanfro=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=raio, radius2=raio * topo, depth=2 * meia_altura)
    if chanfro:
        bordas = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=bordas, offset=chanfro, segments=1, affect='EDGES')
    m = Matrix.Translation(Vector(pos)) @ Matrix.Diagonal((*escala, 1, 1)) @ Matrix.Rotation(math.radians(giro), 4, 'Z')
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    return bm


def _caixa(meio, pos, rot_x=0.0, chanfro=0.003):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*meio, 1)), verts=bm.verts)
    if chanfro:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=chanfro, segments=1, affect='EDGES')
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)) @ Matrix.Rotation(math.radians(rot_x), 4, 'X'), verts=bm.verts)
    return bm


def _alca(centro, raio, tubo, seg=14, lados=6):
    """Pull loop, lying on the plane of the winder."""
    bm = bmesh.new()
    aneis = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        d = Vector((math.cos(a) * 0.8, math.sin(a) * 1.25, 0))
        aneis.append([bm.verts.new(Vector(centro) + d * (raio + tubo * math.cos(b)) + Vector((0, 0, tubo * math.sin(b))))
                      for b in (2 * math.pi * k / lados for k in range(lados))])
    for i in range(seg):
        a, b = aneis[i], aneis[(i + 1) % seg]
        for k in range(lados):
            bm.faces.new((a[k], b[k], b[(k + 1) % lados], a[(k + 1) % lados]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def pecas():
    """[(name, material, bmesh)] of the whole launcher."""
    y = -0.06  # axis of the bey, in front of the hand
    itens = [
        ('lancador_corpo', 'lancador', _prisma(6, 0.036, 0.013, (0, y, 0.006), (0.86, 1.15), 30, 0.9, 0.003)),
        ('lancador_tampa', 'lancador_detalhe', _prisma(6, 0.022, 0.003, (0, y, 0.021), (0.86, 1.15), 30, 0.8)),
        ('lancador_eixo', 'contorno', _prisma(10, 0.009, 0.002, (0, y, 0.0255))),
        ('lancador_ponte', 'lancador', _caixa((0.013, 0.022, 0.011), (0, -0.014, 0.004))),
        ('lancador_cabo', 'lancador', _caixa((0.012, 0.015, 0.036), (0, 0.004, -0.034), -12)),
        ('lancador_soquete', 'contorno', _prisma(12, 0.017, 0.005, (0, y, -0.012))),
        ('lancador_cordao', 'contorno', _caixa((0.05, 0.0035, 0.0022), (0.03, y + 0.017, 0.006), 0, 0)),
        ('lancador_alca', 'lancador_detalhe', _alca((0.094, y + 0.017, 0.006), 0.014, 0.0038)),
    ]
    for i, dz in enumerate((-0.016, -0.036, -0.056)):  # rubber bands of the grip
        itens.append((f'lancador_faixa{i}', 'lancador_detalhe', _caixa((0.0135, 0.0165, 0.004), (0, 0.004 + (dz + 0.034) * 0.21, dz), -12, 0)))
    for i in range(9):  # teeth of the winder
        itens.append((f'lancador_dente{i}', 'contorno', _caixa((0.0018, 0.002, 0.0022), (0.036 + i * 0.005, y + 0.0125, 0.006), 0, 0)))
    for i in range(3):  # prongs that hold the bey
        a = 2 * math.pi * i / 3 + math.pi / 2
        itens.append((f'lancador_garra{i}', 'lancador_detalhe', _caixa((0.0035, 0.0035, 0.006), (math.cos(a) * 0.012, y + math.sin(a) * 0.012, -0.021), 0, 0.001)))
    return itens


def _preview(png, corpo, detalhe):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cores = {'lancador': corpo, 'lancador_detalhe': detalhe, 'contorno': '#1c1f2a'}
    tris = 0
    for nome, mat, bm in pecas():
        tris += sum(len(f.verts) - 2 for f in bm.faces)
        me = bpy.data.meshes.new(nome)
        bm.to_mesh(me)
        ob = bpy.data.objects.new(nome, me)
        ob.color = (*[(int(cores[mat][i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1)
        bpy.context.collection.objects.link(ob)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    alvo = Vector((0.025, -0.04, -0.015))
    cam.location = alvo + Vector((0.26, -0.3, 0.2))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type, cam.data.ortho_scale, cam.data.clip_start = 'ORTHO', 0.2, 0.001
    cena = bpy.context.scene
    cena.camera = cam
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.color_type = 'OBJECT'
    cena.display.shading.show_object_outline = True
    cena.render.resolution_x = cena.render.resolution_y = 600
    cena.render.filepath = png
    bpy.ops.render.render(write_still=True)
    print(f'LANCADOR {tris} triangulos')


if __name__ == '__main__':
    _preview(*sys.argv[sys.argv.index('--') + 1:])
