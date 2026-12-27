"""Molded-part tools for the real beys (D-088): everything is a cut outline with thickness and a round
edge, or a turned section. Units are millimeters; z grows from the tip to the bit chip."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

CANTO = 38  # degrees: outline points that turn more than this stay as corners


def suave(pontos, passos=4, canto=CANTO):
    """Closed outline through the traced points, curved except at the real corners."""
    n, v = len(pontos), [Vector(p) for p in pontos]
    vira = [(v[i] - v[i - 1]).angle(v[(i + 1) % n] - v[i], 0) > math.radians(canto) for i in range(n)]
    tang = []
    for i in range(n):
        a, b = v[i] - v[i - 1], v[(i + 1) % n] - v[i]
        tang.append(None if vira[i] else (a.normalized() + b.normalized()).normalized())
    saida = []
    for i in range(n):
        p, q = v[i], v[(i + 1) % n]
        d = (q - p).length
        if d < 1e-6:
            continue
        reta = (q - p) / d
        tp, tq = (t if t is not None else reta for t in (tang[i], tang[(i + 1) % n]))
        k = 1 if vira[i] and vira[(i + 1) % n] else passos
        for j in range(k):
            t = j / k
            h = (2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2)
            saida.append(tuple(p * h[0] + tp * d * h[1] + q * h[2] + tq * d * h[3]))
    return saida


def circulo(r, lados=96, centro=(0, 0)):
    return [(centro[0] + math.cos(2 * math.pi * i / lados) * r, centro[1] + math.sin(2 * math.pi * i / lados) * r) for i in range(lados)]


def arco(r, a0, a1, passo=3):
    n = max(2, round(abs(a1 - a0) / passo))
    return [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]


def retangulo(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def girar(pontos, graus):
    c, s = math.cos(math.radians(graus)), math.sin(math.radians(graus))
    return [(x * c - y * s, x * s + y * c) for x, y in pontos]


def eixos(ang, r, z, sobe=0.0):
    """Local plane for plates that do not lie flat: x runs outward (tilted up by `sobe` degrees), y runs
    sideways and z leaves the bey downward. With sobe=90 the outline is x → height."""
    a, s = math.radians(ang), math.radians(sobe)
    rad, lado = Vector((math.cos(a), math.sin(a), 0)), Vector((math.sin(a), -math.cos(a), 0))
    u = rad * math.cos(s) + Vector((0, 0, math.sin(s)))
    m = Matrix((u, lado, u.cross(lado))).transposed().to_4x4()
    return Matrix.Translation(rad * r + Vector((0, 0, z))) @ m


def perfil(ang, lado=0.0):
    """Side section: outline in (radius, height), thickness sideways from the angle `ang`."""
    a = math.radians(ang)
    rad, t = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
    return Matrix.Translation(t * lado) @ Matrix((rad, Vector((0, 0, 1)), -t)).transposed().to_4x4()


# Pieces that move by themselves in the game (D-264), by the name of their object: '<part>_<piece>'.
MOVEIS = {}


class Peca:
    """One toy part: gathers solids and stickers and becomes a single object."""

    def __init__(self, nome):
        self.nome, self.objs, self.soltas = nome, [], {}

    def movel(self, nome, *objs):
        """Takes these solids out of the part: they become an object of their own, which the game moves."""
        self.objs = [o for o in self.objs if o not in objs]
        self.soltas.setdefault(nome, []).extend(objs)

    def _guardar(self, me, mat, uv=None, matriz=None):
        me.materials.clear()
        me.materials.append(mat)
        camada = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
        for f in me.polygons:
            n = [abs(c) for c in f.normal]
            u, v = ((1, 2), (0, 2), (0, 1))[n.index(max(n))]
            for li in f.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                camada.data[li].uv = uv(co) if uv else (co[u] / 14, co[v] / 14)
        if matriz:
            me.transform(matriz)
        ob = bpy.data.objects.new(self.nome, me)
        bpy.context.scene.collection.objects.link(ob)
        self.objs.append(ob)
        return ob

    def placa(self, contorno, z0, z1, mat, furos=(), borda=0.25, passos=2, uv=None, matriz=None):
        """Plate cut in the outline, holes included, with a molded round edge."""
        cu = bpy.data.curves.new(self.nome, 'CURVE')
        cu.dimensions, cu.fill_mode = '2D', 'BOTH'
        for c in (contorno, *furos):
            sp = cu.splines.new('POLY')
            sp.points.add(len(c) - 1)
            for p, (x, y) in zip(sp.points, c):
                p.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
        h = (z1 - z0) / 2
        b = min(borda, h * 0.98)
        cu.extrude, cu.bevel_depth, cu.offset, cu.bevel_resolution = h - b, b, -b, passos
        tmp = bpy.data.objects.new('tmp', cu)
        bpy.context.scene.collection.objects.link(tmp)
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(tmp)
        me.transform(Matrix.Translation((0, 0, (z0 + z1) / 2)))
        return self._guardar(me, mat, uv, matriz)

    def adesivo(self, contorno, z, mat, uv, baixo=False, matriz=None):
        bm = bmesh.new()
        f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in contorno])
        f.normal_update()
        if (f.normal.z < 0) != baixo:
            f.normal_flip()
        bmesh.ops.triangulate(bm, faces=[f])
        me = bpy.data.meshes.new(self.nome)
        bm.to_mesh(me)
        bm.free()
        return self._guardar(me, mat, uv, matriz)

    def torno(self, secao, mat, lados=96, centro=(0, 0)):
        """Closed section [(radius, z)] turned around the axis; a radius of 0 closes on the axis."""
        bm = bmesh.new()
        aneis = []
        for r, z in secao:
            if r < 1e-6:
                aneis.append([bm.verts.new((centro[0], centro[1], z))] * lados)
            else:
                aneis.append([bm.verts.new((x, y, z)) for x, y in circulo(r, lados, centro)])
        fechada = min(r for r, _ in secao) > 1e-6
        pares = list(zip(aneis, aneis[1:])) + ([(aneis[-1], aneis[0])] if fechada else [])
        for a, b in pares:
            for i in range(lados):
                q = []
                for v in (a[i], a[(i + 1) % lados], b[(i + 1) % lados], b[i]):
                    if v not in q:
                        q.append(v)
                if len(q) > 2:
                    bm.faces.new(q)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(self.nome)
        bm.to_mesh(me)
        bm.free()
        return self._guardar(me, mat)

    def mola(self, inicio, fim, raio, voltas, fio, mat):
        """Coil spring between two points."""
        cu = bpy.data.curves.new(self.nome, 'CURVE')
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', fio, 1
        a, b = Vector(inicio), Vector(fim)
        q = (b - a).to_track_quat('Z', 'Y')
        n = voltas * 14
        sp = cu.splines.new('POLY')
        sp.points.add(n)
        for i, p in enumerate(sp.points):
            g = 2 * math.pi * i / 14
            p.co = (*(a + (b - a) * i / n + q @ Vector((math.cos(g) * raio, math.sin(g) * raio, 0))), 1)
        tmp = bpy.data.objects.new('tmp', cu)
        bpy.context.scene.collection.objects.link(tmp)
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(tmp)
        return self._guardar(me, mat)

    def juntar(self, giro=0.0, corte=None):
        """Joins everything, smooth over the round edges and sharp at the real corners."""
        for nome, objs in self.soltas.items():
            solta = Peca(f'{self.nome}_{nome}')
            solta.objs = objs
            MOVEIS[solta.nome] = solta.juntar(giro)
        for ob in self.objs:
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
            bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.001)
            for f in bm.faces:
                f.smooth = True
            for e in bm.edges:
                e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(35)
            bm.to_mesh(ob.data)
            bm.free()
        bpy.ops.object.select_all(action='DESELECT')
        for ob in self.objs:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = self.objs[0]
        bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        ob.name = ob.data.name = self.nome
        # Flat faces keep a flat light: the round edge carries the whole turn, as in molded plastic.
        ob.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = True
        bpy.ops.object.modifier_apply(modifier='n')
        ob.data.transform(Matrix.Rotation(math.radians(giro), 4, 'Z'))
        return ob
