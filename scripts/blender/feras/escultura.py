"""Sculpting kit of the bit beasts (D-095). Flesh is a distance field: tubes melted into one skin, then
painted and scaled at high resolution and baked into a light mesh. Horns, claws and hair are swept strands.
Units: meters, Z up, facing -Y."""
import bpy
import numpy as np
import openvdb
from mathutils import Vector
import texturas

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

    def __init__(self, pontos, costas=(0, 1, 0), n=60, k=0.03, pinta=None, escama=0.0, fino=0.004, tipo=None):
        dados = np.array(pontos, float)
        c = np.array(costas, float)
        c = np.tile(c, (len(dados), 1)) if c.ndim == 1 else c
        m = curva(np.hstack([dados, c]), n)
        self.p, self.r = m[:, :3], np.maximum(m[:, 3:5], fino)
        self.t = unir(np.gradient(self.p, axis=0))
        self.n = unir(m[:, 5:] - (m[:, 5:] * self.t).sum(1, keepdims=True) * self.t)
        self.b = np.cross(self.t, self.n)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.p, axis=0), axis=1))])
        self.k, self.pinta, self.escama, self.tipo = k, pinta, escama, tipo or getattr(pinta, 'tipo', None)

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
        self.nome, self.mat, self.v, self.f, self.c, self.uv = nome, mat, [], [], [], []

    def fio(self, pontos, cores, costas=(0, 1, 0), n=14, lados=10, aneis=0.0):
        """pontos: (x, y, z, half width, half height); cores: list of hex from root to tip."""
        t = Tubo(pontos, costas, n, fino=0.0003)
        c = np.array([rgb(x) for x in cores])
        base = len(self.v)
        ang = np.linspace(0, 2 * np.pi, lados, endpoint=False)
        raiz = .55 if self.nome in FUNDAS else .8  # the root sits in the shadow of the row above
        for i in range(n):
            g = 1 + (aneis if i % 2 else 0)
            f = i / (n - 1) * (len(c) - 1)
            j = min(int(f), len(c) - 2) if len(c) > 1 else 0
            cor = c[0] if len(c) == 1 else c[j] + (c[j + 1] - c[j]) * (f - j)
            cor = cor * (raiz + (1 - raiz) * min(1, i / (n - 1) / .35))
            for a in ang:
                self.v.append(t.p[i] + (t.b[i] * np.cos(a) * t.r[i, 0] + t.n[i] * np.sin(a) * t.r[i, 1]) * g)
                self.uv.append((.5 + .5 * np.cos(a), t.s[i] / t.s[-1]))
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

    def pena(self, raiz, d, comp, larg, cores, normal, queda=(0, 0, 0), n=7):
        """One flat feather: narrow at the root, widest past the middle, pointed; `queda` bends the tip."""
        d, q = unir(V(*d)), V(*queda)
        perfil = ((0, .45), (.3, .85), (.62, 1), (.86, .75), (1, .02))
        self.fio([(*(V(*raiz) + d * comp * f + q * f * f), larg * w, .007 * (1 - .8 * f)) for f, w in perfil], cores, normal, n, 6)

    def mecha(self, raiz, d, comp, larg, cores, normal, onda=(0, 0, 0), n=11):
        """Lock of a mane, like a flame: swings to one side of `onda` and back before the point."""
        r, d, o = V(*raiz), unir(V(*d)), V(*onda)
        self.fio([(*(r + d * comp * f + o * w), larg * g, larg * .34 * g + .0004) for f, w, g in ((0, 0, .55), (.28, .55, 1), (.55, .6, .85), (.80, .0, .45), (1, -.75, .01))], cores, normal, n, 6)

    def membrana(self, dedos, cores, recorte=.28, barriga=(0, 0, 0), n=10, m=7):
        """Wing web between finger curves (root to tip): the free edge is cut in arches, `barriga` fills the sail.
        cores: from the finger to the middle of each panel."""
        c = np.array([rgb(x) for x in cores])
        curvas = [curva(d, 40)[:, :3] for d in dedos]
        for a, b in zip(curvas[:-1], curvas[1:]):
            base = len(self.v)
            for i in range(m + 1):
                u = i / m
                meio = 4 * u * (1 - u)
                for j in range(n + 1):
                    v = j / n * (1 - recorte * meio ** .7)
                    k = v * 39
                    q, f = min(int(k), 38), k - min(int(k), 38)
                    pa, pb = a[q] * (1 - f) + a[q + 1] * f, b[q] * (1 - f) + b[q + 1] * f
                    self.v.append(pa * (1 - u) + pb * u + V(*barriga) * meio * v)
                    t = meio * (len(c) - 1)
                    h = min(int(t), len(c) - 2)
                    self.uv.append((u, v))
                    self.c.append((*(c[h] + (c[h + 1] - c[h]) * (t - h)), .3))
            for i in range(m):
                for j in range(n):
                    p = base + i * (n + 1) + j
                    self.f.append((p, p + 1, p + n + 2, p + n + 1))

    def leque(self, linha, dirs, comps, larg, cores, normal, n, queda=(0, 0, 0), frente=0.0, seed=1):
        """A row of feathers rooted along `linha` (points), opening through `dirs`; comps: length along the row."""
        rng = np.random.default_rng(seed)
        r, d, c = curva(linha, n), unir(curva(dirs, n)), curva([[x] for x in comps], n)[:, 0]
        for i in range(n):
            self.pena(r[i] + V(*normal) * (frente + .004 * (i % 2)), d[i], c[i] * rng.uniform(.93, 1.07), larg, cores[i % len(cores)], normal, queda)

    def pluma(self, pontos, larg, cores, olho=None, barbas=26, costas=(0, 1, 0), seed=1):
        """Long tail plume: a ribbon that widens at the end, frayed on both sides, with the eye spot of `olho` colours."""
        rng = np.random.default_rng(seed)
        larguras = np.interp(np.linspace(0, 1, len(pontos)), [0, .55, .82, 1], [.5, .55, 1, .02]) * larg
        t = self.fio([(*p, w, .012 * (1 - i / len(pontos)) + .001) for i, (p, w) in enumerate(zip(pontos, larguras))], cores, costas, 34, 8)
        for i in range(barbas):
            p, n, b, tg, r = t.em(.30 + .66 * i / barbas)
            for g in (-1, 1):
                self.pena(p + b * g * r[0] * .55, tg * 1.1 + b * g * .75, (.05 + r[0] * .9) * rng.uniform(.7, 1.3), .014, [cores[-1]], n, (0, 0, 0), 4)
        if olho:
            for lado in (-1, 1):
                q = [t.em(f) for f in (.76, .81, .86, .91)]
                self.fio([(*(p + n * lado * (r[1] + .003)), w, .006) for (p, n, b, tg, r), w in zip(q, (.002, larg * .36, larg * .30, .002))], olho, q[1][1], 9, 8)
        return t

    def bola(self, c, r, cor, n=16):
        base = len(self.v)
        for i in range(n + 1):
            for a in range(2 * n):
                p, q = np.pi * i / n, np.pi * a / n
                self.v.append(V(*c) + V(np.sin(p) * np.cos(q), np.sin(p) * np.sin(q), np.cos(p)) * r)
                self.uv.append((.5 + .5 * np.sin(p) * np.cos(q), .5 + .5 * np.cos(p)))
                self.c.append((*rgb(cor), 1))
        for i in range(n):
            for a in range(2 * n):
                b = (a + 1) % (2 * n)
                self.f.append((base + i * 2 * n + a, base + (i + 1) * 2 * n + a, base + (i + 1) * 2 * n + b, base + i * 2 * n + b))

    def olho(self, c, r, frente, iris, cima=(0, 0, 1), n=18):
        """Eyeball looking to `frente`; the iris is drawn on the front half (texturas.py), in the colour of the vertex."""
        f, base = unir(V(*frente)), len(self.v)
        lado = unir(np.cross(V(*cima), f))
        ci = np.cross(f, lado)
        for i in range(n + 1):
            for a in range(2 * n):
                p, q = np.pi * i / n, np.pi * a / n
                x, y = np.sin(p) * np.cos(q), np.sin(p) * np.sin(q)
                bojo = 1 + .10 * np.exp(-(p / .45) ** 2)  # cornea
                self.v.append(V(*c) + (lado * x + ci * y + f * np.cos(p)) * r * bojo)
                k = .5 if np.cos(p) > 0 else .5 / max(np.sin(p), .3)
                self.uv.append((.5 + x * k, .5 + y * k))
                self.c.append((*rgb(iris), .3))
        for i in range(n):
            for a in range(2 * n):
                b = (a + 1) % (2 * n)
                self.f.append((base + i * 2 * n + a, base + (i + 1) * 2 * n + a, base + (i + 1) * 2 * n + b, base + i * 2 * n + b))

    def objeto(self):
        ob = malha_de(self.nome, self.v, self.f, np.array(self.c), self.mat)
        m = ob.data
        uv, i = np.array(self.uv, np.float32), np.empty(len(m.loops), np.int32)
        m.loops.foreach_get('vertex_index', i)
        m.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[i].ravel())
        return ob


# Surface of each kind of strand (texturas.py), and the ones that lie in rows over each other.
SUPERFICIE = {'penas': 'pena', 'pelos': 'cabelo', 'juba': 'cabelo', 'crina': 'cabelo', 'garras': 'chifre', 'ossos': 'chifre', 'marfim': 'chifre', 'osso': 'chifre', 'chifres': 'chifre', 'espinhos': 'chifre', 'rubro': 'chifre', 'fogo': 'cabelo',
              'gelo': 'cristal', 'ouro': 'metal', 'prata': 'metal', 'boca': 'carne', 'asas': 'membrana', 'olhos': 'fenda'}
FUNDAS = ('penas', 'pelos', 'juba', 'crina', 'fogo')


def material(nome, rug, cor='#ffffff', metal=0.0, brilho=0.0, vertice=True, superficie=None):
    """`rug` scales the roughness drawn in the surface."""
    m = bpy.data.materials.new(nome)
    if not m.node_tree:
        m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rug, metal
    b.inputs['Base Color'].default_value = (*rgb(cor), 1)
    tipo = SUPERFICIE.get(nome) if superficie is None else superficie
    a = nos.new('ShaderNodeVertexColor')
    a.layer_name = 'Col'
    if not tipo:
        liga(a.outputs['Color'], b.inputs['Base Color'])
        return m
    cor_, relevo, brilho_ = [nos.new('ShaderNodeTexImage') for _ in range(3)]
    cor_.image, relevo.image, brilho_.image = texturas.imagens(tipo)
    cor_.name = 'COR'
    mult = nos.new('ShaderNodeMix')
    mult.data_type, mult.blend_type, mult.name = 'RGBA', 'MULTIPLY', 'MULT'
    mult.inputs[0].default_value = 1
    liga(cor_.outputs['Color'], mult.inputs[6])
    liga(a.outputs['Color'], mult.inputs[7])
    liga(mult.outputs[2], b.inputs['Base Color'])
    nm = nos.new('ShaderNodeNormalMap')
    liga(relevo.outputs['Color'], nm.inputs['Color'])
    liga(nm.outputs['Normal'], b.inputs['Normal'])
    ligar_brilho(m, brilho_, b, metal > 0)
    if tipo in ('pena', 'cabelo'):
        corte = nos.new('ShaderNodeMath')
        corte.operation = 'ROUND'
        liga(cor_.outputs['Alpha'], corte.inputs[0])
        liga(corte.outputs[0], b.inputs['Alpha'])
    return m


def ligar_brilho(m, img, b, metal):
    """Occlusion, roughness and metal in one image, as glTF reads them."""
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    s = nos.new('ShaderNodeSeparateColor')
    liga(img.outputs['Color'], s.inputs[0])
    liga(s.outputs['Green'], b.inputs['Roughness'])
    if metal:
        liga(s.outputs['Blue'], b.inputs['Metallic'])
    g = bpy.data.node_groups.get('glTF Material Output')
    if not g:
        g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    n = nos.new('ShaderNodeGroup')
    n.node_tree = g
    liga(s.outputs['Red'], n.inputs['Occlusion'])


def para_gltf(sim):
    """The exporter multiplies by the vertex colour itself: it needs the image straight on the colour."""
    for m in bpy.data.materials:
        nos = m.node_tree.nodes if m.node_tree else {}
        if 'COR' in nos and 'MULT' in nos:
            b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
            m.node_tree.links.new(nos['COR'].outputs['Color'] if sim else nos['MULT'].outputs[2], b.inputs['Base Color'])


def _escama(u, v, lado):
    """Overlapping scales (staggered rows): height 0..1, tallest at the free edge."""
    linha = np.floor(u / lado)
    x = (v / lado + 0.5 * (linha % 2)) % 1 - 0.5
    y = u / lado - linha
    return np.clip(1 - (np.abs(x) * 2) ** 3, 0, 1) * (0.25 + 0.75 * y) * np.clip((1 - y) * 9, 0, 1)


TIPOS = ('escama', 'couro', 'pluma', 'pelo')


def pele(corpo, triangulos, tex=4096, relevo=0.004, borda=0.008, tipo='couro', grao=1.0, pelo=None):
    """Mesh the field, paint and scale it by the nearest tube, and bake colour and relief into a light mesh.
    tipo: micro surface of the tubes that do not name theirs; grao: its size; pelo(p, n) -> fur length in meters."""
    v, q = corpo.malha()
    print(f'PELE {len(v)} vértices na escultura')
    amostras = np.vstack([t.p for t in corpo.tubos])
    dono = np.concatenate([np.full(len(t.p), i) for i, t in enumerate(corpo.tubos)])
    linha = np.concatenate([np.arange(len(t.p)) for t in corpo.tubos])
    raio = np.concatenate([t.r.mean(1) for t in corpo.tubos])
    cor, alto = np.zeros((len(v), 3)), np.zeros(len(v))
    tipos = np.zeros((len(v), 4))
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
            if (t.tipo or tipo) != 'liso':  # beak, hoof, bone: whatever weight is missing
                tipos[i:i + 8000, TIPOS.index(t.tipo or tipo)] += peso[:, k]
    sombra = 0.8 + 0.2 * np.clip(alto, 0, 1)
    cinza = cor.mean(1, keepdims=True)
    cor = cinza + (cor - cinza) * .90  # living colours, not ink
    alta = malha_de('escultura', v + normais * alto[:, None] * relevo, q, np.clip(cor * sombra[:, None], 0, 1))
    a = alta.data.color_attributes.new('Tipo', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', tipos.astype(np.float32).ravel())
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
    assar(alta, leve, tex, grao)
    if pelo:
        pentear(leve, pelo)
    return leve


PENTE = unir(V(0, .72, -.69))  # fur runs back and down on every beast


def pentear(ob, pelo):
    """Combing direction times length, on each vertex (glTF axes): the viewer grows the fur from it."""
    m = ob.data
    p, n = np.empty(len(m.vertices) * 3), np.empty(len(m.vertices) * 3)
    m.vertices.foreach_get('co', p)
    m.vertex_normals.foreach_get('vector', n)
    p, n = p.reshape(-1, 3), n.reshape(-1, 3)
    d = unir(PENTE - n * (n @ PENTE)[:, None]) * np.maximum(pelo(p, n), 0)[:, None]
    m.attributes.new('_PELO', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.stack([d[:, 0], d[:, 2], -d[:, 1]], 1).astype(np.float32).ravel())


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


def _micro(m, grao):
    """Shader of the sculpture: pores, scales, down and hair finer than its mesh, by the weights in `Tipo`.
    Returns the sockets of the colour factor, the bumped normal and the roughness."""
    nos, liga = m.node_tree.nodes, m.node_tree.links.new

    def no(tipo, entradas=(), **props):
        n = nos.new(tipo)
        for k, x in props.items():
            setattr(n, k, x)
        for i, x in entradas:
            if hasattr(x, 'links'):
                liga(x, n.inputs[i])
            else:
                n.inputs[i].default_value = x
        return n
    conta = lambda op, a, b=0.0, c=0.0: no('ShaderNodeMath', ((0, a), (1, b), (2, c)), operation=op).outputs[0]
    faixa = lambda x, a, b, c=0.0, d=1.0: no('ShaderNodeMapRange', ((0, x), (1, a), (2, b), (3, c), (4, d))).outputs[0]
    onde = no('ShaderNodeTexCoord').outputs['Object']
    ruido = lambda esc, det=4, vet=onde: no('ShaderNodeTexNoise', (('Vector', vet), ('Scale', esc / grao), ('Detail', det))).outputs[0]
    tremor = no('ShaderNodeVectorMath', ((0, onde), (1, no('ShaderNodeVectorMath', ((0, no('ShaderNodeTexNoise', (('Vector', onde), ('Scale', 9))).outputs[1]), (3, .035)), operation='SCALE').outputs[0])), operation='ADD').outputs[0]
    t = no('ShaderNodeVertexColor', layer_name='Tipo')
    sep = no('ShaderNodeSeparateColor', ((0, t.outputs['Color']),))
    escama, couro, pluma, pelo = *sep.outputs[:3], t.outputs['Alpha']

    def voronoi(esc, saida, vet=tremor, **p):
        return no('ShaderNodeTexVoronoi', (('Vector', vet), ('Scale', esc / grao)), **p).outputs[saida]
    # Scales: rounded plates in a deep groove, with fine ones on top and one tone each.
    borda = voronoi(44, 'Distance', feature='DISTANCE_TO_EDGE')
    h_esc = conta('ADD', conta('POWER', faixa(borda, 0, .30), .45), conta('MULTIPLY', ruido(300, 3), .18))
    tom_esc = no('ShaderNodeSeparateColor', ((0, voronoi(44, 'Color')),)).outputs[0]
    # Hide: creases crossing, pores.
    dobra = faixa(voronoi(70, 'Distance', feature='DISTANCE_TO_EDGE'), 0, .12)
    h_cou = conta('ADD', conta('MULTIPLY', dobra, .55), conta('MULTIPLY', ruido(38, 8), .9))
    # Down: small feathers lapped along the combing direction. Hair: noise drawn out along it.
    ang = float(np.arctan2(PENTE[1], -PENTE[2]))
    giro = no('ShaderNodeMapping', (('Vector', tremor), ('Rotation', (ang, 0, 0)), ('Scale', (1, 1, .42))), vector_type='TEXTURE').outputs[0]
    h_plu = conta('SUBTRACT', 1.0, faixa(voronoi(30, 'Distance', giro), 0, .75))
    fino = no('ShaderNodeMapping', (('Vector', tremor), ('Rotation', (ang, 0, 0)), ('Scale', (1, 1, 9))), vector_type='TEXTURE').outputs[0]
    h_pel = conta('ADD', ruido(230, 2, fino), conta('MULTIPLY', ruido(60, 2, fino), .7))
    soma = lambda *p: __import__('functools').reduce(lambda a, b: conta('ADD', a, b), [conta('MULTIPLY', x, w) for x, w in p])
    # Beak and bone: long streaks, faint rings.
    liso = conta('SUBTRACT', 1.0, soma((escama, 1.0), (couro, 1.0), (pluma, 1.0), (pelo, 1.0)))
    h_lis = conta('ADD', conta('MULTIPLY', ruido(26, 5, fino), .5), conta('MULTIPLY', ruido(14, 6), .3))
    alto = soma((h_lis, liso), (h_esc, escama), (h_cou, couro), (h_plu, pluma), (h_pel, pelo))
    bump = no('ShaderNodeBump', (('Strength', 1.0), ('Distance', .0046 * grao), ('Height', alto)))
    mancha = faixa(ruido(5, 6), .30, .70, .80, 1.14)  # uneven growth, never one flat colour
    fator = soma((faixa(h_lis, .25, .55, .74, 1.10), liso), (conta('ADD', faixa(borda, 0, .10, .34, .84), conta('MULTIPLY', tom_esc, .34)), escama), (conta('ADD', faixa(dobra, 0, 1, .60, .82), conta('MULTIPLY', ruido(38, 8), .38)), couro),
                 (faixa(h_plu, 0, 1, .55, 1.12), pluma), (faixa(h_pel, .45, 1.25, .55, 1.22), pelo))
    rug = soma((faixa(h_lis, .25, .55, .46, .26), liso), (faixa(borda, 0, .25, .72, .36), escama), (faixa(ruido(38, 8), .3, .7, .44, .66), couro), (.70, pluma), (.82, pelo))
    return conta('MULTIPLY', fator, mancha), bump.outputs[0], rug


def assar(alta, leve, tex, grao=1.0):
    """Colour, relief, and occlusion + roughness, from the sculpture and its micro surface to the light mesh."""
    c = bpy.context.scene
    c.render.engine = 'CYCLES'
    if not c.world:
        c.world = bpy.data.worlds.new('m')
    c.world.light_settings.distance = .35
    m = bpy.data.materials.new('pele')
    if not m.node_tree:
        m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    leve.data.materials.append(m)
    e = bpy.data.materials.new('escultura')
    if not e.node_tree:
        e.use_nodes = True
    en, el = e.node_tree.nodes, e.node_tree.links.new
    eb, sai = next(n for n in en if n.type == 'BSDF_PRINCIPLED'), next(n for n in en if n.type == 'OUTPUT_MATERIAL')
    fator, normal, rug = _micro(e, grao)
    vc, em, mult = en.new('ShaderNodeVertexColor'), en.new('ShaderNodeEmission'), en.new('ShaderNodeVectorMath')
    vc.layer_name, mult.operation = 'Col', 'SCALE'
    el(vc.outputs['Color'], mult.inputs[0])
    el(fator, mult.inputs['Scale'])
    el(mult.outputs[0], em.inputs['Color'])
    el(normal, eb.inputs['Normal'])
    el(rug, eb.inputs['Roughness'])
    alta.data.materials.append(e)
    bpy.ops.object.select_all(action='DESELECT')
    alta.select_set(True)
    leve.select_set(True)
    bpy.context.view_layer.objects.active = leve
    img = {}
    for nome, tipo, lado, amostras, extra in (('cor', 'EMIT', tex, 2, {}), ('relevo', 'NORMAL', tex, 2, {'normal_space': 'TANGENT'}), ('rug', 'ROUGHNESS', tex // 2, 2, {}), ('ocl', 'AO', tex // 2, 48, {})):
        i = img[nome] = bpy.data.images.new(f'{leve.name}_{nome}', lado, lado)
        if nome != 'cor':
            i.colorspace_settings.name = 'Non-Color'
        t = nos.new('ShaderNodeTexImage')
        t.image, t.name = i, nome
        nos.active = t
        el((em if tipo == 'EMIT' else eb).outputs[0], sai.inputs['Surface'])
        c.cycles.samples = amostras
        bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.026, margin=8, **extra)
        print(f'ASSADO {nome}', flush=True)

    def ler(i):
        x = np.empty(len(i.pixels), np.float32)
        i.pixels.foreach_get(x)
        return x.reshape(i.size[1], i.size[0], 4)
    ocl, r = ler(img['ocl'])[..., 0], ler(img['rug'])[..., 0]
    junto = bpy.data.images.new(f'{leve.name}_brilho', tex // 2, tex // 2)
    junto.colorspace_settings.name = 'Non-Color'
    junto.pixels.foreach_set(np.stack([ocl, r, np.zeros_like(r), np.ones_like(r)], -1).astype(np.float32).ravel())
    # A little of the shade goes into the colour, so folds stay deep under any light.
    cor = ler(img['cor'])
    cor[..., :3] *= (.62 + .38 * np.clip(ocl.repeat(2, 0).repeat(2, 1) * 1.1, 0, 1))[..., None]
    img['cor'].pixels.foreach_set(cor.ravel())
    for i in (img['cor'], img['relevo'], junto):
        i.pack()
    nos['rug'].image = junto
    ligar_brilho(m, nos['rug'], b, False)
    nos.remove(nos['ocl'])
    liga(nos['cor'].outputs['Color'], b.inputs['Base Color'])
    nm = nos.new('ShaderNodeNormalMap')
    liga(nos['relevo'].outputs['Color'], nm.inputs['Color'])
    liga(nm.outputs['Normal'], b.inputs['Normal'])
    bpy.data.objects.remove(alta)
