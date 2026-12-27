"""The base arena (D-127), part by part. A scenario keeps the shape of the bowl and changes materials, wall, deck and body."""
import json
import math
import os
import bmesh
import bpy

F = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prototipo.json'), encoding='utf8'))
M = {k: [x / 1000 for x in v] if isinstance(v, list) else v / 1000 for k, v in F['medidas_mm'].items()}
R, FUNDO = M['raio'], M['profundidade']
ESCALA = F['escala']  # the whole stadium grows together (D-185); the measures of the file are those of the app
MEIA = F['saidas']['meia_abertura_rad']
# The angles are those of the simulation (y towards the player), which is -y in Blender.
SAIDAS = sorted((-math.radians(a)) % math.tau for a in F['saidas']['angulos'])
VOLTA = 240  # segments of the whole circle


def altura(r):
    return FUNDO * (r / R) ** 2


def girar(bm, perfil, a0=0, a1=math.tau, raio=None):
    """Turns a profile of (radius, height) around the axis, counterclockwise from above; the first point is the inner one."""
    inteiro = a1 - a0 > math.tau - 1e-6
    n = max(2, round(VOLTA * (a1 - a0) / math.tau))
    faixas = []
    for i in range(n if inteiro else n + 1):
        a = a0 + (a1 - a0) * i / n
        faixas.append([bm.verts.new((q * math.cos(a), q * math.sin(a), z)) for q, z in ((raio(r, a) if raio else r, z) for r, z in perfil)])
    for i in range(n):
        p, q = faixas[i], faixas[(i + 1) % len(faixas)]
        for j in range(len(perfil) - 1):
            bm.faces.new((p[j], p[j + 1], q[j + 1], q[j]))


def montar(pai, mats, medidas=None, aberta=True, marcas=True, lados=None, casco='conico', z=0):
    """`mats`: part -> material. `aberta=False`: closed wall, for the arenas without ring out. `lados`: deck and body as a polygon.
    `casco`: 'conico', 'reto', 'panela' (wok) or None (the scenario makes the body). `z`: height of the bottom of the body."""
    m = {**M, **(medidas or {})}
    raiz = bpy.data.objects.new('arena', None)
    raiz.parent, raiz.location.z = pai, z + .03 * ESCALA
    raiz.scale = (ESCALA,) * 3
    bpy.context.collection.objects.link(raiz)
    CH, ALTO = .006, .0015  # chamfer; the marks sit just over the floor
    aba = FUNDO + .02
    fora_parede, fora_saida, fora = R + m['espessura'], R + m['saida'], R + m['aba']

    def raio(r, a):
        if not lados or r <= fora_saida:
            return r
        s = math.tau / lados
        k = 1 / math.cos(((a + s / 2) % s) - s / 2)
        return max(r, fora_saida + (r * k - fora_saida)) if r >= fora - .1 else r

    def peca(nome, mat, fazer, vira=False):
        bm = bmesh.new()
        fazer(bm)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        if vira:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # closed solids only
        for e in bm.edges:
            e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(28)
        uv = bm.loops.layers.uv.new('UVMap')  # seen from above: a scenario paints the whole arena in one image
        for f in bm.faces:
            f.smooth = True
            for l in f.loops:
                l[uv].uv = (.5 + l.vert.co.x / (2 * R), .5 + l.vert.co.y / (2 * R))
        me = bpy.data.meshes.new(nome)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mats[mat] if not isinstance(mats[mat], str) else bpy.data.materials[mats[mat]])
        o = bpy.data.objects.new(nome, me)
        o.parent = raiz
        bpy.context.collection.objects.link(o)

    # Bowl: one parabola from the bottom to the foot of the wall.
    def piso(bm):
        aneis, meio = 40, bm.verts.new((0, 0, 0))
        girar(bm, [(R * i / aneis, altura(R * i / aneis)) for i in range(1, aneis + 1)])
        bm.verts.ensure_lookup_table()
        for i in range(VOLTA):
            bm.faces.new((meio, bm.verts[1 + i * aneis], bm.verts[1 + (i + 1) % VOLTA * aneis]))

    def circulo(r):
        d = m['linha'] / 2
        return lambda bm: girar(bm, [(x, altura(x) + ALTO) for x in (r - d, r, r + d)])

    def reta(angulo):
        def fazer(bm):
            n, d, ant = 80, m['linha'] / 2, None
            c, s = math.cos(angulo), math.sin(angulo)
            for i in range(n + 1):
                t = -R + 2 * R * i / n
                par = [bm.verts.new((t * c - k * s, t * s + k * c, altura(abs(t)) + ALTO)) for k in (-d, d)]
                if ant:
                    bm.faces.new((ant[0], par[0], par[1], ant[1]))
                ant = par
        return fazer

    trechos = [(SAIDAS[i] + MEIA, (SAIDAS[(i + 1) % len(SAIDAS)] - MEIA - SAIDAS[i] - MEIA) % math.tau) for i in range(len(SAIDAS))]
    trechos = [(a, a + d) for a, d in trechos]
    vaos = [(a - MEIA, a + MEIA) for a in SAIDAS]
    if not aberta:
        trechos, vaos = [(0, math.tau)], []

    def parede(bm):
        topo = FUNDO + m['parede']
        p = [(R, FUNDO - .004), (R + .004, topo - CH), (R + .004 + CH, topo), (fora_parede - CH, topo), (fora_parede, topo - CH), (fora_parede, FUNDO - .004)]
        for a0, a1 in trechos:
            girar(bm, p + p[:1], a0, a1)
            for a in (a0, a1) if aberta else ():  # the end faces of each stretch
                bm.faces.new([bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for r, h in p])

    # Where the bey falls when it leaves: a lip, a slope and a tray under the level of the floor.
    baixo = FUNDO - m['fundo_saida']
    calha = [(R, FUNDO), (R + .01, FUNDO - .003), (R + .028, baixo + .012), (R + .042, baixo), (fora_saida - .016, baixo), (fora_saida - .004, baixo + .01), (fora_saida, aba)]

    def saidas(bm):
        for a0, a1 in vaos:
            girar(bm, calha, a0, a1)
            for a, lado in ((a0, 1), (a1, -1)):
                pontos = calha + [(fora_parede, aba), (fora_parede, FUNDO)]
                pontos = pontos if lado > 0 else pontos[::-1]
                bm.faces.new([bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for r, h in pontos])

    def borda(bm):
        fim = [(fora - .012, aba), (fora - .003, aba - .004), (fora, aba - .013), (fora, aba - .045)]
        for a0, a1 in trechos:
            girar(bm, [(fora_parede - .002, aba)] + fim, a0, a1, raio)
        for a0, a1 in vaos:
            girar(bm, [(fora_saida, aba)] + fim, a0, a1, raio)

    def base(bm):
        if casco == 'panela':
            p = [(fora, aba - .045)] + [(.3 + (fora - .3) * math.cos(t * math.pi / 2), -.03 + (aba - .015) * (1 - math.sin(t * math.pi / 2)) ** 1.5) for t in (x / 14 for x in range(1, 15))] + [(.001, -.03)]
        elif casco == 'reto':
            p = [(fora, aba - .045), (fora - .004, aba - .05), (fora - .004, -.022), (fora - .012, -.03), (.001, -.03)]
        else:
            p = [(fora, aba - .045), (fora - .02, aba - .05), (fora - .06, -.022), (fora - .068, -.03), (.001, -.03)]
        girar(bm, p, raio=raio)

    peca('piso', 'piso', piso)
    if marcas:
        for i, r in enumerate(m['circulos']):
            peca(f'circulo_{i + 1}', 'linhas', circulo(r))
        peca('linha_1', 'linhas', reta(0))
        peca('linha_2', 'linhas', reta(math.pi / 2))
    peca('parede', 'parede', parede, True)
    if aberta:
        peca('saidas', 'saidas', saidas)
    peca('borda', 'borda', borda)
    if casco:
        peca('base', 'base', base)
    return raiz


BEIRA = FUNDO + .05  # from the bottom of the body to the top of the deck
