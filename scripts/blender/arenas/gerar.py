"""blender -b --python gerar.py -- <ficha.json> <pasta de saída>: a 3D arena, part by part (D-127).
Every part is its own object and material, so a scenario copies the sheet and only changes the look."""
import json
import math
import os
import sys
import bmesh
import bpy

ficha, saida = sys.argv[sys.argv.index('--') + 1:][:2]
slug = os.path.splitext(os.path.basename(ficha))[0]
F = json.load(open(ficha, encoding='utf8'))
M = {k: [x / 1000 for x in v] if isinstance(v, list) else v / 1000 for k, v in F['medidas_mm'].items()}
R, FUNDO = M['raio'], M['profundidade']
MEIA = F['saidas']['meia_abertura_rad']
# The angles are those of the simulation (y towards the player), which is -y in Blender.
SAIDAS = sorted((-math.radians(a)) % math.tau for a in F['saidas']['angulos'])
VOLTA = 240  # segments of the whole circle
bpy.ops.wm.read_factory_settings(use_empty=True)
raiz = bpy.data.objects.new(slug, None)
bpy.context.collection.objects.link(raiz)


def altura(r):
    return FUNDO * (r / R) ** 2


def linear(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def material(nome):
    m = bpy.data.materials.get(nome)
    if not m:
        m = bpy.data.materials.new(nome)
        m.use_nodes = True
        p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = linear(F['cores'][nome])
        p.inputs['Roughness'].default_value = .62
    return m


def girar(bm, perfil, a0=0, a1=math.tau, tampas=False):
    """Turns a profile of (radius, height) around the axis, counterclockwise from above; the first point is the inner one."""
    inteiro = a1 - a0 > math.tau - 1e-6
    n = max(2, round(VOLTA * (a1 - a0) / math.tau))
    faixas = []
    for i in range(n if inteiro else n + 1):
        a = a0 + (a1 - a0) * i / n
        faixas.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in perfil])
    for i in range(n):
        p, q = faixas[i], faixas[(i + 1) % len(faixas)]
        for j in range(len(perfil) - 1):
            bm.faces.new((p[j], p[j + 1], q[j + 1], q[j]))
    if tampas:
        bm.faces.new(faixas[0])
        bm.faces.new(faixas[-1][::-1])


def peca(nome, mat, fazer, vira=False):
    bm = bmesh.new()
    fazer(bm)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    if vira:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # closed solids only
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(28)
    uv = bm.loops.layers.uv.new('planta')  # seen from above: a scenario paints the whole floor in one image
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            l[uv].uv = (.5 + l.vert.co.x / (2 * R), .5 + l.vert.co.y / (2 * R))
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material(mat))
    o = bpy.data.objects.new(nome, me)
    o.parent = raiz
    bpy.context.collection.objects.link(o)
    me.calc_loop_triangles()
    print(f'PARTE {nome}: {len(me.loop_triangles)} triângulos')


# Bowl: one parabola from the bottom to the foot of the wall.
def piso(bm):
    aneis, meio = 40, bm.verts.new((0, 0, 0))
    girar(bm, [(R * i / aneis, altura(R * i / aneis)) for i in range(1, aneis + 1)])
    bm.verts.ensure_lookup_table()
    por = aneis
    for i in range(VOLTA):
        bm.faces.new((meio, bm.verts[1 + i * por], bm.verts[1 + (i + 1) % VOLTA * por]))


ALTO = .0015  # the marks sit just over the floor


def circulo(r):
    d = M['linha'] / 2
    return lambda bm: girar(bm, [(x, altura(x) + ALTO) for x in (r - d, r, r + d)])


def reta(angulo):
    def fazer(bm):
        n, d, ant = 80, M['linha'] / 2, None
        c, s = math.cos(angulo), math.sin(angulo)
        for i in range(n + 1):
            t = -R + 2 * R * i / n
            par = [bm.verts.new((t * c - k * s, t * s + k * c, altura(abs(t)) + ALTO)) for k in (-d, d)]
            if ant:
                bm.faces.new((ant[0], par[0], par[1], ant[1]))
            ant = par
    return fazer


CH = .006
aba = FUNDO + .02  # height of the deck around the wall
fora_parede, fora_saida, fora = R + M['espessura'], R + M['saida'], R + M['aba']
trechos = [(SAIDAS[i] + MEIA, (SAIDAS[(i + 1) % len(SAIDAS)] - MEIA - SAIDAS[i] - MEIA) % math.tau) for i in range(len(SAIDAS))]
trechos = [(a, a + d) for a, d in trechos]
vaos = [(a - MEIA, a + MEIA) for a in SAIDAS]


def parede(bm):
    topo = FUNDO + M['parede']
    p = [(R, FUNDO - .004), (R + .004, topo - CH), (R + .004 + CH, topo), (fora_parede - CH, topo), (fora_parede, topo - CH), (fora_parede, FUNDO - .004)]
    for a0, a1 in trechos:
        girar(bm, p + p[:1], a0, a1)
        # the end faces of each stretch
        for a in (a0, a1):
            bm.faces.new([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in p])


# Where the bey falls when it leaves: a lip, a slope and a tray under the level of the floor.
baixo = FUNDO - M['fundo_saida']
calha = [(R, FUNDO), (R + .01, FUNDO - .003), (R + .028, baixo + .012), (R + .042, baixo), (fora_saida - .016, baixo), (fora_saida - .004, baixo + .01), (fora_saida, aba)]


def saidas(bm):
    for a0, a1 in vaos:
        girar(bm, calha, a0, a1)
        for a, lado in ((a0, 1), (a1, -1)):
            pontos = calha + [(fora_parede, aba), (fora_parede, FUNDO)]
            pontos = pontos if lado > 0 else pontos[::-1]
            bm.faces.new([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in pontos])


def borda(bm):
    fim = [(fora - .012, aba), (fora - .003, aba - .004), (fora, aba - .013), (fora, aba - .045)]
    for a0, a1 in trechos:
        girar(bm, [(fora_parede - .002, aba)] + fim, a0, a1)
    for a0, a1 in vaos:
        girar(bm, [(fora_saida, aba)] + fim, a0, a1)


def base(bm):
    girar(bm, [(fora, aba - .045), (fora - .02, aba - .05), (fora - .06, -.022), (fora - .068, -.03), (.001, -.03)])


peca('piso', 'piso', piso)
for i, r in enumerate(M['circulos']):
    peca(f'circulo_{i + 1}', 'linhas', circulo(r))
peca('linha_1', 'linhas', reta(0))
peca('linha_2', 'linhas', reta(math.pi / 2))
peca('parede', 'parede', parede, True)
peca('saidas', 'saidas', saidas)
peca('borda', 'borda', borda)
peca('base', 'base', base)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(saida, f'{slug}.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(saida, f'{slug}.glb'), use_selection=True, export_yup=True)
print('EXPORTADO', slug)
