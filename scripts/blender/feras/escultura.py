"""Sculpting kit of the bit beasts (D-095). Flesh is a distance field: tubes melted into one skin, then
painted and scaled at high resolution and baked into a light mesh. Horns, claws and hair are swept strands.
Units: meters, Z up, facing -Y."""
import bpy
import numpy as np
import openvdb
from mathutils import Vector

V = lambda *a: np.array(a, float)
unir = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
rgb = lambda h: np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)])
espelho = lambda pontos: [(-p[0], *p[1:]) for p in pontos]


def curva(pontos, n):
    """Catmull-Rom through the control points; any number of columns (position, radius, direction)."""
    p = np.array(pontos, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, len(p) - 3 - 1e-6, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


class Tubo:
    """Control points: (x, y, z, half width, half height). `costas`: the dorsal direction, one or one per point."""

    def __init__(self, pontos, costas=(0, 1, 0), n=60, k=0.03, pinta=None, escama=0.0, fino=0.004):
        dados = np.array(pontos, float)
        c = np.array(costas, float)
        c = np.tile(c, (len(dados), 1)) if c.ndim == 1 else c
        m = curva(np.hstack([dados, c]), n)
        self.p, self.r = m[:, :3], np.maximum(m[:, 3:5], fino)
        self.t = unir(np.gradient(self.p, axis=0))
        self.n = unir(m[:, 5:] - (m[:, 5:] * self.t).sum(1, keepdims=True) * self.t)
        self.b = np.cross(self.t, self.n)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.p, axis=0), axis=1))])
        self.k, self.pinta, self.escama = k, pinta, escama

    def em(self, f):
        """Position, dorsal, side and tangent at a fraction of the length."""
        i = int(np.clip(np.searchsorted(self.s, f * self.s[-1]), 0, len(self.p) - 1))
        return self.p[i], self.n[i], self.b[i], self.t[i], self.r[i]


class Corpo:
    def __init__(self, voxel=0.008):
        self.h, self.tubos, self.cortes = voxel, [], []

    def tubo(self, *a, **k):
        self.tubos.append(Tubo(*a, **k))
        return self.tubos[-1]

    def bola(self, c, r, costas=(0, 0, 1), eixo=(0, 1, 0), corte=False, **k):
        """Ellipsoid: r = (half width, half height, half length along `eixo`)."""
        t = unir(V(*eixo))
        q = [(*(V(*c) + t * x * r[2]), r[0] * np.sqrt(max(0, 1 - x * x)), r[1] * np.sqrt(max(0, 1 - x * x))) for x in np.linspace(-0.93, 0.93, 9)]
        b = Tubo(q, costas, 24, **k)
        (self.cortes if corte else self.tubos).append(b)
        return b

    def _campo(self, tubo, margem):
        campo = np.full(self.forma, margem, np.float32)
        for i in range(len(tubo.p) - 1):
            a, b = tubo.p[i], tubo.p[i + 1]
            alcance = max(tubo.r[i].max(), tubo.r[i + 1].max()) + margem
            lo = np.maximum(((np.minimum(a, b) - alcance - self.origem) / self.h).astype(int), 0)
            hi = np.minimum(((np.maximum(a, b) + alcance - self.origem) / self.h).astype(int) + 2, self.forma)
            if (hi <= lo).any():
                continue
            g = np.stack(np.meshgrid(*[np.arange(l, m) * self.h + o for l, m, o in zip(lo, hi, self.origem)], indexing='ij'), -1).astype(np.float32)
            ab = b - a
            f = np.clip(((g - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
            d = g - a - f[..., None] * ab
            ra, rb = [tubo.r[i, j] + (tubo.r[i + 1, j] - tubo.r[i, j]) * f for j in (0, 1)]
            u, v, w = d @ tubo.b[i], d @ tubo.n[i], d @ tubo.t[i]
            rm = np.minimum(ra, rb)
            k0 = np.sqrt((u / ra) ** 2 + (v / rb) ** 2 + (w / rm) ** 2)
            k1 = np.sqrt((u / ra ** 2) ** 2 + (v / rb ** 2) ** 2 + (w / rm ** 2) ** 2)
            dist = np.where(k0 < 1e-4, -rm, k0 * (k0 - 1) / np.maximum(k1, 1e-6))
            corte = tuple(slice(l, m) for l, m in zip(lo, hi))
            campo[corte] = np.minimum(campo[corte], dist)
        return campo

    def malha(self):
        """High resolution skin: vertices, quads, normals."""
        todos = np.vstack([np.hstack([t.p - t.r.max(1, keepdims=True), t.p + t.r.max(1, keepdims=True)]) for t in self.tubos])
        self.origem = todos[:, :3].min(0) - 0.05
        self.forma = np.ceil((todos[:, 3:].max(0) + 0.05 - self.origem) / self.h).astype(int)
        total = np.full(self.forma, 0.12, np.float32)
        for t in self.tubos:
            c = self._campo(t, 0.12)
            f = np.maximum(t.k - np.abs(total - c), 0) / t.k
            total = np.minimum(total, c) - f * f * t.k / 4
        for t in self.cortes:
            c = -self._campo(t, 0.12)
            f = np.maximum(t.k - np.abs(total - c), 0) / t.k
            total = np.maximum(total, c) + f * f * t.k / 4
        g = openvdb.FloatGrid(0.12)
        g.copyFromArray(total)
        v, q = g.convertToQuads(0.0)
        return v * self.h + self.origem, q


def malha_de(nome, v, faces, cores=None, mat=None, liso=True):
    m = bpy.data.meshes.new(nome)
    m.from_pydata(np.asarray(v).tolist(), [], np.asarray(faces).tolist() if isinstance(faces, np.ndarray) else faces)
    if cores is not None:
        a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        cores = np.asarray(cores)
        a.data.foreach_set('color', (cores if cores.shape[1] == 4 else np.hstack([cores, np.ones((len(cores), 1))])).astype(np.float32).ravel())
        m.color_attributes.active_color = a
    if mat:
        m.materials.append(mat)
    m.update()
    if liso:
        m.shade_smooth()
    ob = bpy.data.objects.new(nome, m)
    bpy.context.collection.objects.link(ob)
    return ob


class Fios:
    """Horns, claws, teeth, spines and hair: strands with vertex colours, one object per material."""

    def __init__(self, nome, mat):
        self.nome, self.mat, self.v, self.f, self.c = nome, mat, [], [], []

    def fio(self, pontos, cores, costas=(0, 1, 0), n=14, lados=10, aneis=0.0):
        """pontos: (x, y, z, half width, half height); cores: list of hex from root to tip."""
        t = Tubo(pontos, costas, n, fino=0.0003)
        c = np.array([rgb(x) for x in cores])
        base = len(self.v)
        ang = np.linspace(0, 2 * np.pi, lados, endpoint=False)
        for i in range(n):
            g = 1 + (aneis if i % 2 else 0)
            f = i / (n - 1) * (len(c) - 1)
            j = min(int(f), len(c) - 2) if len(c) > 1 else 0
            cor = c[0] if len(c) == 1 else c[j] + (c[j + 1] - c[j]) * (f - j)
            for a in ang:
                self.v.append(t.p[i] + (t.b[i] * np.cos(a) * t.r[i, 0] + t.n[i] * np.sin(a) * t.r[i, 1]) * g)
                self.c.append((*cor, min(1, t.r[i].max() / .012)))  # alpha: the ink line thins out with the strand
        for i in range(n - 1):
            for a in range(lados):
                b = (a + 1) % lados
                self.f.append((base + i * lados + a, base + i * lados + b, base + (i + 1) * lados + b, base + (i + 1) * lados + a))
        self.f += [tuple(base + a for a in reversed(range(lados))), tuple(base + (n - 1) * lados + a for a in range(lados))]
        return t

    def laminas(self, tubo, de, ate, passo, angulos, comp, larg, cores, levanta=0.3, seed=1):
        """Shaggy hide: rows of flat pointed blades lying along a tube, tips toward its start.
        comp(f), larg(f): length and width at the fraction f; angulos: positions around the back (0 = spine)."""
        rng = np.random.default_rng(seed)
        f, linha = de, 0
        while f < ate:
            p, n, b, t, r = tubo.em(f)
            for j, a in enumerate(angulos):
                a = a + (angulos[1] - angulos[0]) * .5 * (linha % 2) + rng.normal(0, .05)
                fora = unir(b * np.sin(a) * r[1] + n * np.cos(a) * r[0])
                raiz = p + b * np.sin(a) * r[0] + n * np.cos(a) * r[1]
                c, w = comp(f) * rng.uniform(.75, 1.25), larg(f)
                q = [(raiz - fora * .010 + t * c * .15, w * .6, .006), (raiz + fora * c * levanta * .45 - t * c * .3, w, .008),
                     (raiz + fora * c * levanta - t * c * .7, w * .6, .005), (raiz + fora * c * levanta * 1.5 - t * c * 1.1, .0006, .0006)]
                self.fio([(*x, y, z) for x, y, z in q], cores[(linha + j) % len(cores)], fora, n=5, lados=4)
            f, linha = f + passo, linha + 1

    def bola(self, c, r, cor, n=16):
        base = len(self.v)
        for i in range(n + 1):
            for a in range(2 * n):
                p, q = np.pi * i / n, np.pi * a / n
                self.v.append(V(*c) + V(np.sin(p) * np.cos(q), np.sin(p) * np.sin(q), np.cos(p)) * r)
                self.c.append((*rgb(cor), 1))
        for i in range(n):
            for a in range(2 * n):
                b = (a + 1) % (2 * n)
                self.f.append((base + i * 2 * n + a, base + (i + 1) * 2 * n + a, base + (i + 1) * 2 * n + b, base + i * 2 * n + b))

    def objeto(self):
        return malha_de(self.nome, self.v, self.f, np.array(self.c), self.mat)


def material(nome, rug, cor='#ffffff', metal=0.0, brilho=0.0, vertice=True):
    m = bpy.data.materials.new(nome)
    if not m.node_tree:
        m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rug, metal
    b.inputs['Base Color'].default_value = (*rgb(cor), 1)
    if vertice:
        a = nos.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        liga(a.outputs['Color'], b.inputs['Base Color'])
    if brilho:
        b.inputs['Emission Color'].default_value = (*rgb(cor), 1)
        b.inputs['Emission Strength'].default_value = brilho
    return m


def _escama(u, v, lado):
    """Overlapping scales (staggered rows): height 0..1, tallest at the free edge."""
    linha = np.floor(u / lado)
    x = (v / lado + 0.5 * (linha % 2)) % 1 - 0.5
    y = u / lado - linha
    return np.clip(1 - (np.abs(x) * 2) ** 3, 0, 1) * (0.25 + 0.75 * y) * np.clip((1 - y) * 9, 0, 1)


def pele(corpo, triangulos, tex=2048, relevo=0.004, borda=0.008):
    """Mesh the field, paint and scale it by the nearest tube, and bake colour and relief into a light mesh."""
    v, q = corpo.malha()
    print(f'PELE {len(v)} vértices na escultura')
    amostras = np.vstack([t.p for t in corpo.tubos])
    dono = np.concatenate([np.full(len(t.p), i) for i, t in enumerate(corpo.tubos)])
    linha = np.concatenate([np.arange(len(t.p)) for t in corpo.tubos])
    raio = np.concatenate([t.r.mean(1) for t in corpo.tubos])
    cor, alto = np.zeros((len(v), 3)), np.zeros(len(v))
    normais = np.zeros((len(v), 3))
    nq = np.cross(v[q[:, 2]] - v[q[:, 0]], v[q[:, 3]] - v[q[:, 1]])
    for j in range(4):
        np.add.at(normais, q[:, j], nq)
    normais = unir(normais)
    for i in range(0, len(v), 8000):
        p = v[i:i + 8000]
        # Weights by the distance to the surface of each tube: colours melt over `borda` meters where the parts melt.
        d = np.linalg.norm(p[:, None] - amostras[None], axis=2) - raio
        m = np.stack([np.where(dono == k, d, 9).min(1) for k in range(len(corpo.tubos))], 1)
        peso = np.exp(-(m - m.min(1, keepdims=True)) / borda)
        peso /= peso.sum(1, keepdims=True)
        for k, t in enumerate(corpo.tubos):
            usa = peso[:, k] > 0.01
            if not usa.any():
                continue
            o = linha[np.where(dono == k, d[usa], 9).argmin(1)]
            off = p[usa] - t.p[o]
            s = t.s[o] + (off * t.t[o]).sum(1)
            ang = np.arctan2((off * t.b[o]).sum(1) / t.r[o, 0], (off * t.n[o]).sum(1) / t.r[o, 1])  # 0 on the back, ±pi on the belly
            c, h = t.pinta(s / t.s[-1], ang, p[usa], normais[i:i + 8000][usa]) if t.pinta else (np.ones((usa.sum(), 3)) * 0.5, None)
            if h is None:
                h = _escama(s, ang * t.r[o].mean(1), t.escama) * min(1, t.escama / 0.03) if t.escama else 0
            cor[i:i + 8000][usa] += c * peso[usa, k:k + 1]
            alto[i:i + 8000][usa] += h * peso[usa, k]
    sombra = 0.8 + 0.2 * np.clip(alto, 0, 1)
    alta = malha_de('escultura', v + normais * alto[:, None] * relevo, q, np.clip(cor * sombra[:, None], 0, 1))
    leve = malha_de('pele', v, q)
    bpy.context.view_layer.objects.active = leve
    bpy.ops.object.select_all(action='DESELECT')
    leve.select_set(True)
    d = leve.modifiers.new('d', 'DECIMATE')
    d.ratio = triangulos / (2 * len(q))
    bpy.ops.object.modifier_apply(modifier='d')
    leve.data.shade_smooth()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=0.9, island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    repetido = sobreposto(leve)
    if repetido > 0.002:  # wider angles fold long parts over themselves
        raise ValueError(f'textura sobreposta em {repetido:.2%}: diminua o angle_limit')
    return assar(alta, leve, tex)


def sobreposto(ob, lado=1024):
    """Share of the painted texels claimed by two faces: there one part of the beast would be painted with the colour of another."""
    m = ob.data
    uv = np.empty(len(m.loops) * 2)
    m.uv_layers.active.data.foreach_get('uv', uv)
    conta = np.zeros((lado + 1, lado + 1), np.uint8)
    m.calc_loop_triangles()
    for t in m.loop_triangles:
        p = uv.reshape(-1, 2)[list(t.loops)] * lado
        lo, hi = np.floor(p.min(0)).astype(int).clip(0), np.ceil(p.max(0)).astype(int).clip(0, lado)
        x, y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5)
        e = [(p[(i + 1) % 3, 0] - p[i, 0]) * (y - p[i, 1]) - (p[(i + 1) % 3, 1] - p[i, 1]) * (x - p[i, 0]) for i in range(3)]
        conta[lo[1]:hi[1], lo[0]:hi[0]] += (np.all([k > 1e-6 for k in e], 0) | np.all([k < -1e-6 for k in e], 0)).astype(np.uint8)
    return (conta > 1).sum() / max(1, (conta > 0).sum())


def assar(alta, leve, tex):
    c = bpy.context.scene
    c.render.engine = 'CYCLES'
    c.cycles.samples = 4
    m = bpy.data.materials.new('pele')
    if not m.node_tree:
        m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    leve.data.materials.append(m)
    e = bpy.data.materials.new('emite')
    if not e.node_tree:
        e.use_nodes = True
    en, el = e.node_tree.nodes, e.node_tree.links.new
    vc, em = en.new('ShaderNodeVertexColor'), en.new('ShaderNodeEmission')
    vc.layer_name = 'Col'
    el(vc.outputs['Color'], em.inputs['Color'])
    el(em.outputs[0], next(n for n in en if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    alta.data.materials.append(e)
    bpy.ops.object.select_all(action='DESELECT')
    alta.select_set(True)
    leve.select_set(True)
    bpy.context.view_layer.objects.active = leve
    for nome, tipo, extra in (('cor', 'EMIT', {}), ('relevo', 'NORMAL', {'normal_space': 'TANGENT'})):
        img = bpy.data.images.new(f'{leve.name}_{nome}', tex, tex)
        if nome == 'relevo':
            img.colorspace_settings.name = 'Non-Color'
        t = nos.new('ShaderNodeTexImage')
        t.image = img
        nos.active = t
        bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.026, margin=8, **extra)
        img.pack()
        if nome == 'cor':
            liga(t.outputs['Color'], b.inputs['Base Color'])
        else:
            nm = nos.new('ShaderNodeNormalMap')
            liga(t.outputs['Color'], nm.inputs['Color'])
            liga(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.42
    bpy.data.objects.remove(alta)
    return leve
