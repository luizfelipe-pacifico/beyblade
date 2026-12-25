"""Standard launcher, the same for every character; only the colors change (D-061).

Own design (D-076): one straight bar. The fist closes over the back end, palm down; the bey hangs
under the other end, and the toothed ripcord comes out of that tip, pulled by a loop.
Meters, bar along Y with the tip at -Y, back of the hand at +Z and the origin in the fist. Materials: `lancador` (body),
`lancador_detalhe` (trim and loop) and `contorno` (dark parts).

Preview: blender -b --python lancador.py -- out.png "#body" "#trim"
"""
import math
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector


BEY = Vector((0, -0.118, -0.034))  # docked bey
PONTA = -0.158  # tip of the bar, where the ripcord comes out
ALCA = Vector((0, -0.206, 0.005))  # pull loop
REGUA = 0.25  # ripcord (D-080): from the loop to its free end, which docked lies hidden inside the bar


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
        d = Vector((math.cos(a) * 1.25, math.sin(a) * 0.8, 0))
        aneis.append([bm.verts.new(Vector(centro) + d * (raio + tubo * math.cos(b)) + Vector((0, 0, tubo * math.sin(b))))
                      for b in (2 * math.pi * k / lados for k in range(lados))])
    for i in range(seg):
        a, b = aneis[i], aneis[(i + 1) % seg]
        for k in range(lados):
            bm.faces.new((a[k], b[k], b[(k + 1) % lados], a[(k + 1) % lados]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def _regua(dentes=16):
    """Ripcord: one stiff flat strip with teeth along one edge."""
    ini, fim = ALCA.y + 0.014, ALCA.y + REGUA
    passo = (fim - ini) / dentes
    borda = [(-0.0032, fim), (-0.0032, ini)]
    for i in range(dentes):
        borda += [(0.0052, ini + passo * i), (0.0026, ini + passo * (i + 0.8))]
    bm = bmesh.new()
    a, b = ([bm.verts.new((x, y, ALCA.z + z)) for x, y in borda] for z in (-0.0017, 0.0017))
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(borda)):
        j = (i + 1) % len(borda)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return bm


def pecas():
    """[(name, material, bmesh)] of the whole launcher."""
    y = BEY.y
    itens = [
        # Trim chassis underneath, from the back end to the tip, with the bulge that holds the bey.
        ('lancador_cabo', 'lancador_detalhe', _caixa((0.0135, 0.058, 0.0112), (0, 0.002, 0), 0, 0.005)),
        ('lancador_fundo', 'contorno', _caixa((0.0148, 0.005, 0.0128), (0, 0.06, 0), 0, 0.004)),
        ('lancador_chassi', 'lancador_detalhe', _caixa((0.0195, 0.057, 0.0062), (0, -0.101, -0.003), 0, 0.004)),
        ('lancador_bojo', 'lancador_detalhe', _prisma(12, 0.0235, 0.0065, (0, y, -0.0045), (1, 1), 15, 0.9, 0.002)),
        # Dark casing around the light cover on top, wider in the middle and cut at the corners.
        ('lancador_moldura', 'contorno', _prisma(8, 0.0235, 0.0052, (0, -0.092, 0.0072), (1, 2.7), 22.5, 0.95, 0.0015)),
        ('lancador_corpo', 'lancador', _prisma(8, 0.0212, 0.0036, (0, -0.092, 0.0152), (1, 2.62), 22.5, 0.86, 0.0015)),
        ('lancador_gargalo', 'contorno', _caixa((0.0152, 0.008, 0.0128), (0, -0.044, 0.001), 0, 0.003)),
        # Dark hexagon with a raised one inside, and the light switch behind it.
        ('lancador_placa', 'contorno', _prisma(6, 0.0145, 0.0014, (0, y + 0.004, 0.0195), (0.95, 1.25), 0, 0.92)),
        ('lancador_eixo', 'lancador_detalhe', _prisma(6, 0.0075, 0.0012, (0, y + 0.004, 0.0215), (0.95, 1.25), 0, 0.85)),
        ('lancador_faixa_capa', 'lancador_detalhe', _caixa((0.0105, 0.0022, 0.0008), (0, -0.081, 0.0192), 0, 0)),
        ('lancador_faixa_capa2', 'lancador_detalhe', _caixa((0.0075, 0.0014, 0.0008), (0, -0.074, 0.0192), 0, 0)),
        ('lancador_trava', 'lancador', _caixa((0.0032, 0.0085, 0.0052), (0.0225, -0.104, -0.001), 0, 0.0014)),
        ('lancador_trava_base', 'contorno', _caixa((0.0026, 0.0115, 0.0036), (0.0205, -0.104, -0.001), 0, 0.001)),
        ('lancador_bico', 'lancador_detalhe', _caixa((0.0125, 0.007, 0.0078), (0, PONTA + 0.004, 0.003), 0, 0.003)),
        ('lancador_soquete', 'contorno', _prisma(12, 0.017, 0.005, (0, y, -0.012))),
        ('lancador_regua', 'lancador', _regua()),
        ('lancador_alca', 'lancador_detalhe', _alca(ALCA, 0.017, 0.0046)),
    ]
    for i, dy in enumerate((-0.036, -0.012, 0.012, 0.036)):  # dark rubber bands of the grip
        itens.append((f'lancador_faixa{i}', 'contorno', _caixa((0.0137, 0.0045, 0.0114), (0, 0.002 + dy, 0), 0, 0)))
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
    alvo = Vector((0, -0.075, 0))
    cam.location = alvo + Vector((0.4, -0.16, 0.24))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type, cam.data.ortho_scale, cam.data.clip_start = 'ORTHO', 0.29, 0.001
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
