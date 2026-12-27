"""Kit of the 3D scenarios (D-129): painted textures, simple solids and the walk check.
Blender axes: x to the right, y away from the battle camera, z up, in meters."""
import math
import bmesh
import bpy
import numpy as np
import base
from mathutils import Matrix, Vector, noise


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def linear(c):
    c = np.asarray(c, float)
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def suave(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- textures (sRGB, row 0 at the bottom) ----------
def ruido(n, p=1.7, seed=0, m=None):
    """Noise that repeats without a seam, from 0 to 1. Larger p: larger stains."""
    m = m or n
    g = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(n)[:, None] * n, np.fft.rfftfreq(m)[None] * m
    f = np.hypot(fx, fy)
    f[0, 0] = 1
    e = (g.normal(size=f.shape) + 1j * g.normal(size=f.shape)) / f ** p
    e[0, 0] = 0
    r = np.fft.irfft2(e, s=(n, m))
    lo, hi = np.percentile(r, [1, 99])
    return np.clip((r - lo) / (hi - lo), 0, 1)


def paleta(x, cores, dureza=.5):
    """Noise to colours with brush-like steps, as in a painted background."""
    k = x * (len(cores) - 1)
    i = np.clip(k.astype(int), 0, len(cores) - 2)
    t = suave(k - i, dureza / 2, 1 - dureza / 2)[..., None]
    c = np.array([rgb(h) for h in cores])
    return c[i] * (1 - t) + c[i + 1] * t


def pintado(*cores, n=512, p=1.7, seed=0, dureza=.7, calma=.5):
    """`calma`: how much the stains fade into the mean colour. Walls are calm, rock and sand less."""
    img = paleta(ruido(n, p, seed), cores, dureza)
    return img * (1 - calma) + img.mean((0, 1)) * calma


def juntas(img, nx, ny, cor='#5a5f66', larg=.012, forca=.7, parafusos=False):
    n, m = img.shape[:2]
    y, x = np.mgrid[0:n, 0:m] / np.array([n, m])[:, None, None]
    fx, fy = (x * nx) % 1, (y * ny) % 1
    d = np.minimum(np.minimum(fx, 1 - fx) / nx, np.minimum(fy, 1 - fy) / ny)
    a = (1 - suave(d, larg * .3, larg))[..., None] * forca
    if parafusos:
        for px in (.12, .88):
            for py in (.14, .86):
                a = np.maximum(a, (1 - suave(np.hypot((fx - px) / nx, (fy - py) / ny), .004, .009))[..., None] * .6)
    return img * (1 - a) + rgb(cor) * a


def tabuas(*cores, k=6, seed=0, n=512, fresta='#3a2a1c'):
    v = ruido(n, 1.5, seed)
    veio = np.repeat(ruido(n, 1.2, seed + 1)[:, :8].mean(1)[:, None], n, 1)
    g = np.random.default_rng(seed)
    tom = np.repeat(g.uniform(-.25, .25, k), math.ceil(n / k))[:n][:, None]
    img = paleta(np.clip(.35 * v + .5 * veio + tom + .1, 0, 1), cores, .3)
    y = (np.arange(n) / n * k % 1)[:, None]
    a = (1 - suave(np.minimum(y, 1 - y), .01, .045))[..., None] * .8
    return img * (1 - a) + rgb(fresta) * a


def ondulado(claro, escuro, k=16, seed=0, n=512, gasto=.25):
    y = np.arange(n)[:, None] / n
    s = np.clip(.5 + .5 * np.sin(y * k * math.tau) + (ruido(n, 1.4, seed) - .5) * gasto * 2, 0, 1)
    return paleta(s, [escuro, claro], .2)


def celulas(n=512, k=40, seed=0):
    """Distances to the nearest two points and the nearest one, repeating: stones and cracked ice."""
    g = np.random.default_rng(seed)
    y, x = np.mgrid[0:n, 0:n] / n
    d1, d2, dono = np.full((n, n), 9.), np.full((n, n), 9.), np.zeros((n, n), int)
    for i, (px, py) in enumerate(g.random((k, 2))):
        dx, dy = np.abs(x - px), np.abs(y - py)
        d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy))
        perto = d < d1
        d2 = np.where(perto, d1, np.minimum(d2, d))
        dono[perto] = i
        d1 = np.minimum(d1, d)
    return d1, d2, dono


def pedras(cores, junta, k=40, seed=0, larg=.012, n=512):
    d1, d2, dono = celulas(n, k, seed)
    tom = np.random.default_rng(seed).random(k)[dono]
    img = paleta(np.clip(.6 * tom + .4 * ruido(n, 1.3, seed + 1), 0, 1), cores, .4)
    a = (1 - suave(d2 - d1 + (ruido(n, 1.2, seed + 2) - .5) * larg, larg * .2, larg))[..., None]
    return img * (1 - a) + rgb(junta) * a


def janelas(parede, vidro, luz, nx=6, ny=8, seed=0, acesas=.1, n=512):
    y, x = np.mgrid[0:n, 0:n] / n
    fx, fy = (x * nx) % 1, (y * ny) % 1
    dentro = (fx > .2) & (fx < .8) & (fy > .25) & (fy < .8)
    on = np.random.default_rng(seed).random((ny, nx))[(y * ny).astype(int), (x * nx).astype(int)] < acesas
    img = np.ones((n, n, 1)) * rgb(parede) * (.9 + .2 * ruido(n, 1.5, seed))[..., None]
    return np.where(dentro[..., None], np.where(on[..., None], rgb(luz), rgb(vidro) * (.85 + .3 * fy[..., None])), img)


def elipse(img, cx, cy, rx, ry, cor):
    n, m = img.shape[:2]
    y0, y1, x0, x1 = max(0, int(cy - ry - 2)), min(n, int(cy + ry + 3)), max(0, int(cx - rx - 2)), min(m, int(cx + rx + 3))
    if y0 >= y1 or x0 >= x1:
        return
    y, x = np.mgrid[y0:y1, x0:x1]
    a = np.clip((1 - np.hypot((x - cx) / rx, (y - cy) / ry)) * min(rx, ry) + .5, 0, 1)[..., None]
    r = img[y0:y1, x0:x1]
    r[..., :3] = r[..., :3] * (1 - a) + rgb(cor) * a
    r[..., 3:] = np.maximum(r[..., 3:], a)


def plateia(camisas, seed=0, gente=16, n=160, m=1536):
    """A row of the crowd with a transparent background; it repeats sideways."""
    g = np.random.default_rng(seed)
    img = np.zeros((n, m, 4))
    passo = m / gente
    img[..., :3] = rgb(camisas[0])
    for i in range(gente):
        x, dy = (i + .5) * passo + g.uniform(-6, 6), g.uniform(-8, 8)
        pele = g.choice(['#f0c39c', '#d99f74', '#b97b52', '#f6d3b0'])
        cab = g.choice(['#2a2030', '#5a3820', '#8a5a2c', '#c9a050', '#3a3f55', '#7a2f25'])
        cam = g.choice(camisas)
        elipse(img, x, 20 + dy, 38, 62, cam)
        if g.random() < .3:
            for s in (-1, 1):
                elipse(img, x + s * 34, 96 + dy, 9, 34, pele)
        elipse(img, x, 104 + dy, 25, 29, cab)
        elipse(img, x, 97 + dy, 20, 24, pele)
        elipse(img, x, 119 + dy, 22, 13, cab)
        for s in (-1, 1):
            elipse(img, x + s * 7, 98 + dy, 2.6, 4, '#2a2030')
    return img


def alambrado(cor, n=256, k=8):
    y, x = np.mgrid[0:n, 0:n] / n * k
    d = np.minimum(np.abs((x + y) % 1 - .5), np.abs((x - y) % 1 - .5))
    img = np.ones((n, n, 4))
    img[..., :3] = rgb(cor)
    img[..., 3] = 1 - suave(d, .05, .1)
    return img


def letreiro(fundo, tinta, seed=0, n=128, m=256):
    """Invented strokes in the rhythm of a shop sign: it does not say anything."""
    g = np.random.default_rng(seed)
    img = np.ones((n, m, 3)) * rgb(fundo)
    img[:8] = img[-8:] = img[:, :8] = img[:, -8:] = rgb(tinta)
    for c in range(3):
        x = 24 + c * 74
        for _ in range(4):
            y = int(g.integers(24, 96))
            img[y:y + 7, x + int(g.integers(0, 12)):x + int(g.integers(44, 60))] = rgb(tinta)
        for _ in range(2):
            z = x + int(g.integers(6, 50))
            img[int(g.integers(18, 40)):int(g.integers(80, 108)), z:z + 7] = rgb(tinta)
    return img


def ceu(cima, meio, baixo, nuvem=None, sombra=None, cobre=.55, silhuetas=(), predios=None, seed=0, n=1024, m=2048):
    """Sky of the dome: colours from the top to the horizon, clouds in perspective and far layers (colour, height in degrees, roughness)."""
    el = np.linspace(-8, 90, n)[:, None]
    az = np.arange(m)[None] / m * math.tau
    t = suave(el, 0, 26)[..., None]
    img = rgb(baixo) * (1 - t) + rgb(meio) * t
    t = suave(el, 18, 75)[..., None]
    img = np.broadcast_to(img * (1 - t) + rgb(cima) * t, (n, m, 3)).copy()
    if nuvem:
        z = np.sin(np.radians(np.maximum(el, 0))) + .16
        N, k = ruido(1024, 1.75, seed), 150
        ix, iy = np.cos(az) / z * k, np.sin(az) / z * k
        def amostra(dz):
            return N[(iy * (1 - dz)).astype(int) % 1024, (ix * (1 - dz)).astype(int) % 1024]
        c = amostra(0)
        a = suave(c, cobre, cobre + .1) * suave(el, 1, 6)
        s = suave(amostra(.05), cobre + .02, cobre + .25)
        cor = rgb(nuvem) * (1 - .8 * s[..., None]) + rgb(sombra) * .8 * s[..., None]
        img = img * (1 - a[..., None]) + cor * a[..., None]
    for i, (cor, alto, rug) in enumerate(silhuetas):
        h = ruido(8, rug, seed + 5 + i, m)[0]
        h = alto * (.08 + .92 * (h - h.min()) / (np.ptp(h) + 1e-9))
        a = 1 - suave(el - h, -.12, .12)
        img = img * (1 - a[..., None]) + rgb(cor) * (.92 + .16 * suave(el, 0, alto))[..., None] * a[..., None]
    if predios:
        g = np.random.default_rng(seed + 9)
        cores, alto = predios
        x = 0
        while x < m:
            w = int(g.integers(14, 46))
            h = alto * g.uniform(.3, 1)
            y0, y1 = int((8 - 2) / 98 * n), int((8 + h) / 98 * n)
            img[y0:y1, x:x + w] = rgb(g.choice(cores))
            img[y0 + 2:y1 - 2:4, x + 2:x + w - 2:4] *= .74
            x += w + int(g.integers(0, 14))
    return img


# ---------- scene ----------
# Room for the larger stadium (D-252): the places were drawn around one 35% larger than the app, and everything moves away from it.
# What crosses the middle gets longer; the rest keeps its size.
ABRE, MIOLO = .85 * 1.01 * (base.ESCALA - 1.35) + .06, 1.3


def longe(v):
    return v + ABRE * max(-1, min(1, v / MIOLO))


class Cena:
    def __init__(self, slug):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.slug, self.bm, self.mats, self.escala = slug, {}, {}, {}
        self.raiz = bpy.data.objects.new(slug, None)
        bpy.context.collection.objects.link(self.raiz)
        self.caminhos = {}
        self.solto = False  # True: the points are already in their place
        self.prato = None  # height of the stadium while its own parts are made: they grow with it (D-185)

    def mat(self, nome, cor='#ffffff', img=None, metros=1, rug=.9, metal=0, alfa=1, brilho=0, dupla=True):
        """`metros`: size of one repeat of the image. `brilho` lights by itself. The names ceu*, tela* and recorte* tell the render what to do."""
        m = bpy.data.materials.new(nome)
        m.use_nodes = True
        m.use_backface_culling = not dupla
        nt = m.node_tree
        p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        base = [*linear(rgb(cor)), 1]
        p.inputs['Base Color'].default_value = base
        p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = rug, metal
        p.inputs['Alpha'].default_value = alfa
        if brilho:
            p.inputs['Emission Color'].default_value, p.inputs['Emission Strength'].default_value = base, brilho
        if img is not None:
            n, w = img.shape[:2]
            i = bpy.data.images.new(nome, w, n, alpha=img.shape[2] == 4)
            q = np.ones((n, w, 4), np.float32)
            q[..., :img.shape[2]] = np.clip(img, 0, 1)
            i.pixels.foreach_set(q.ravel())
            i.file_format = 'PNG'
            i.pack()
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = i
            nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
            if img.shape[2] == 4:
                nt.links.new(t.outputs['Alpha'], p.inputs['Alpha'])
        self.mats[nome], self.escala[nome] = m, metros
        return nome

    def malha(self, mat):
        if mat not in self.bm:
            bm = self.bm[mat] = bmesh.new()
            bm.loops.layers.uv.new('UVMap')
            bm.faces.layers.int.new('feito')
        assert mat in self.mats, mat
        return self.bm[mat]

    def faces(self, mat, pontos, faces, uvs=None):
        bm = self.malha(mat)
        if self.prato is not None:
            e, z0 = base.ESCALA, self.prato
            pontos = [(x * e, y * e, z0 + (z - z0) * e) for x, y, z in pontos]
        elif not self.solto:
            pontos = [(longe(x), longe(y), z) for x, y, z in pontos]
        v = [bm.verts.new(p) for p in pontos]
        uv, feito = bm.loops.layers.uv['UVMap'], bm.faces.layers.int['feito']
        for f in faces:
            q = bm.faces.new([v[i] for i in f])
            if uvs is not None:
                q[feito] = 1
                for l, i in zip(q.loops, f):
                    l[uv].uv = uvs[i]

    def caixa(self, mat, centro, tam, giro=0, tomba=0, chanfro=0):
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1)
        bmesh.ops.scale(t, vec=tam, verts=t.verts)
        if chanfro:
            bmesh.ops.bevel(t, geom=t.edges[:], offset=chanfro, segments=1, affect='EDGES')
        self.juntar(mat, t, Matrix.Translation(centro) @ Matrix.Rotation(math.radians(giro), 4, 'Z') @ Matrix.Rotation(math.radians(tomba), 4, 'X'))

    def juntar(self, mat, t, matriz):
        t.transform(matriz)
        t.verts.index_update()
        self.faces(mat, [v.co[:] for v in t.verts], [[v.index for v in f.verts] for f in t.faces])
        t.free()

    def bloco(self, mat, x0, x1, y0, y1, z0, z1, **k):
        self.caixa(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), **k)

    def cilindro(self, mat, a, b, r, r2=None, n=12, tampas=True):
        a, b = Vector(a), Vector(b)
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=tampas, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
        self.juntar(mat, t, Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4())

    def tubo(self, mat, pontos, r, n=6):
        for a, b in zip(pontos, pontos[1:]):
            self.cilindro(mat, a, b, r, n=n, tampas=False)

    def girado(self, mat, perfil, centro=(0, 0, 0), n=48, a0=0, a1=360, lados=None):
        """Profile (radius, height) around z, from the top middle outwards and down: that is the side the faces look at.
        `lados`: polygon instead of a circle."""
        inteiro, pts, fs, k = a1 - a0 >= 360, [], [], len(perfil)
        passos = n if inteiro else n + 1
        for i in range(passos):
            a = math.radians(a0 + (a1 - a0) * i / n)
            f = 1
            if lados:
                s = math.tau / lados
                f = 1 / math.cos(((a + s / 2) % s) - s / 2)  # a flat side faces each blader
            pts += [(centro[0] + r * f * math.cos(a), centro[1] + r * f * math.sin(a), centro[2] + z) for r, z in perfil]
        for i in range(n):
            j = (i + 1) % passos
            fs += [(i * k + q, i * k + q + 1, j * k + q + 1, j * k + q) for q in range(k - 1)]
        self.faces(mat, pts, fs)

    def chapa(self, mat, cantos, repete=(1, 1), inicio=0):
        """One rectangle with the whole image: corners from the bottom left, counterclockwise."""
        u, v = repete
        self.faces(mat, cantos, [(0, 1, 2, 3)], [(inicio, 0), (inicio + u, 0), (inicio + u, v), (inicio, v)])

    def terreno(self, mat, x0, x1, y0, y1, passo, altura):
        nx, ny = round((x1 - x0) / passo), round((y1 - y0) / passo)
        pts = []
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny
                pts.append((x, y, altura(x, y)))
        w = nx + 1
        self.faces(mat, pts, [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(ny) for i in range(nx)])

    def rocha(self, mat, centro, tam, seed=0, detalhe=3, forca=.35, plana=False):
        t = bmesh.new()
        bmesh.ops.create_icosphere(t, subdivisions=detalhe, radius=1)
        for v in t.verts:
            q = v.co * 1.3 + Vector((seed * 7.3, seed * 3.1, 0))
            v.co *= 1 + forca * (noise.noise(q) + .5 * noise.noise(q * 2.3))
            if plana:
                v.co.z = max(v.co.z, -.25)
        self.juntar(mat, t, Matrix.Translation(centro) @ Matrix.Rotation(seed * 1.7, 4, 'Z') @ Matrix.Diagonal((*tam, 1)))

    def pico(self, mat, centro, r, h, seed=0):
        """Karst tower of the Chinese stadium: steep, folded and a little crooked."""
        n, k, pts, fs = 18, 9, [], []
        for j in range(k + 1):
            t = j / k
            raio = r * (1 - .55 * t ** 1.6) * (1 if j < k else .35)
            for i in range(n):
                a = i / n * math.tau
                q = Vector((math.cos(a) * 1.4 + seed * 5, math.sin(a) * 1.4, t * 1.7))
                f = raio * (1 + .45 * noise.noise(q) + .3 * noise.noise(q * Vector((3, 3, .8)).x))
                pts.append((centro[0] + f * math.cos(a) + .25 * r * math.sin(seed + t * 2), centro[1] + f * math.sin(a), centro[2] + h * t * (1 + .06 * noise.noise(q * 3))))
        for j in range(k):
            for i in range(n):
                fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
        fs.append(tuple(k * n + i for i in range(n)))
        self.faces(mat, pts, fs)

    def pinheiro(self, tronco, folha, centro, h, seed=0, n=9):
        x, y, z = centro
        self.cilindro(tronco, (x, y, z), (x, y, z + h * .3), h * .035, n=6, tampas=False)
        for i in range(4):
            b = z + h * (.14 + .2 * i)
            pts, r = [(x, y, b + h * (.36 - .03 * i))], h * (.27 - .055 * i)
            for j in range(n * 2):
                a = j / (n * 2) * math.tau + seed + i
                f = r * (1 if j % 2 else .7)
                pts.append((x + f * math.cos(a), y + f * math.sin(a), b - (.05 * h if j % 2 else 0)))
            self.faces(folha, pts, [(0, j + 1, (j + 1) % (n * 2) + 1) for j in range(n * 2)])

    def arvore(self, tronco, folha, centro, h, seed=0):
        x, y, z = centro
        self.cilindro(tronco, (x, y, z), (x, y, z + h * .55), h * .05, h * .03, n=8, tampas=False)
        g = np.random.default_rng(seed)
        for i in range(5):
            a = i * 2.4 + seed
            d = h * .17 * (i > 0)
            s = h * g.uniform(.2, .27)
            self.rocha(folha, (x + d * math.cos(a), y + d * math.sin(a), z + h * (.72 + .09 * (i % 3))), (s, s, s * .85), seed + i, 2, .4)

    def moita(self, folha, centro, r, seed=0):
        self.rocha(folha, (centro[0], centro[1], centro[2] + r * .4), (r, r, r * .75), seed, 2, .5)

    def cupula(self, img, raio=60):
        self.mat('ceu', img=img)
        n, k, pts, uv, fs = 64, 14, [], [], []
        for j in range(k + 1):
            el = math.radians(-8 + 98 * j / k)
            for i in range(n + 1):
                a = i / n * math.tau
                pts.append((raio * math.cos(el) * math.cos(a), raio * math.cos(el) * math.sin(a), raio * math.sin(el)))
                uv.append((i / n, j / k))
        for j in range(k):
            for i in range(n):
                p = j * (n + 1) + i
                fs.append((p, p + n + 1, p + n + 2, p + 1))
        self.faces('ceu', pts, fs, uv)

    def arquibancada(self, degrau, gente, r0, fileiras, z0=.9, lados=None, sobe=.42, fundo=.8, vazio=(), n=72, assento=None):
        """Rings of seats with the crowd in cut-out rows. `vazio`: angle ranges left open (portal, screen)."""
        for i in range(fileiras):
            r, z = r0 + i * fundo, z0 + i * sobe
            for j in range(n):
                a0, a1 = 360 * j / n, 360 * (j + 1) / n
                if any(v0 <= (a0 + a1) / 2 <= v1 for v0, v1 in vazio):
                    continue
                self.girado(degrau, [(r, z - (z0 if i == 0 else sobe)), (r, z), (r + fundo, z)], n=1, a0=a0, a1=a1)
                if j % 9 == 0:
                    continue  # aisle
                q = [Vector(((r + fundo * .55) * math.cos(math.radians(a)), (r + fundo * .55) * math.sin(math.radians(a)), z)) for a in (a1, a0)]
                larg = (q[1] - q[0]).length
                self.chapa(gente[(i + j) % len(gente)], [q[0], q[1], q[1] + Vector((0, 0, .95)), q[0] + Vector((0, 0, .95))], (larg / 6.4, 1), (i * .37 + j * .13) % 1)

    def escada(self, mat, x, h, n=3, larg=.9, passo=.3):
        """Steps at both sides of a stage of half width x and height h. Returns the distance of the foot, for the way in."""
        for s in (-1, 1):
            for i in range(n):
                a, b = s * (x + passo * i - .02), s * (x + passo * (i + 1))
                self.bloco(mat, min(a, b), max(a, b), -larg, larg, 0, h * (n - i) / (n + 1))
        return x + passo * (n + .5)

    def estadio(self, mats, z=0, **k):
        """The stadium. What comes after it, until the scoreboard or the bladers, is written in the measures of the app and grows with it."""
        base.montar(self.raiz, mats, z=z, **k)
        self.prato = z

    def placar(self, centro, larg, moldura=None, pes=None, tomba=0):
        """The scoreboard (D-132): its own object, facing the camera, always 2.2 wide to 1 high; the game draws names and points on it.
        `moldura`: material of the frame. `pes`: height of the ground, for the one that stands on legs. `tomba`: leans over, in degrees."""
        self.prato = None
        alt = larg / 2.2
        centro = (longe(centro[0]), longe(centro[1]), centro[2])
        self.solto = True
        if 'tela_placar' not in bpy.data.materials:
            y = np.arange(64)[:, None, None]
            self.mat('tela_placar', img=np.broadcast_to(np.where(y % 8 < 2, .75, 1) * rgb('#161d38'), (64, 128, 3)).copy(), brilho=1)
        m = Matrix.Translation(centro) @ Matrix.Rotation(math.radians(tomba), 4, 'X')
        me = bpy.data.meshes.new('placar')
        me.from_pydata([m @ Vector((x * larg / 2, -.03, z * alt / 2)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new(name='UVMap')
        for l, q in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
            l.uv = q
        me.materials.append(bpy.data.materials['tela_placar'])
        o = bpy.data.objects.new('placar', me)
        o.parent = self.raiz
        bpy.context.collection.objects.link(o)
        if moldura:
            b = larg * .035
            t = bmesh.new()
            bmesh.ops.create_cube(t, size=1)
            bmesh.ops.scale(t, vec=(larg + 2 * b, .08, alt + 2 * b), verts=t.verts)
            self.juntar(moldura, t, m @ Matrix.Translation((0, .02, 0)))
        if pes is not None:
            for s in (-1, 1):
                x, y, z = centro[0] + s * larg * .4, centro[1] + .06, centro[2] - alt / 2
                self.cilindro(moldura, (x, y, pes), (x, y, z + .1), .035, n=8)
                self.bloco(moldura, x - .05, x + .05, y - .35, y + .35, pes, pes + .05)
        self.solto = False

    # ---------- bladers ----------
    def bladers(self, entrada=6, x=1.9, piso=0, pontos=None):
        """Marks of each blader and the way in, from outside to the stadium. `pontos`: [(distance, height)] if the floor is not flat."""
        self.prato = None
        pontos = pontos or [(entrada, piso), (x, piso)]
        for k, lado in ((1, -1), (2, 1)):
            self.caminhos[k] = [Vector((lado * longe(d), 0, z)) for d, z in pontos]
            for i, p in enumerate(self.caminhos[k]):
                nome = f'entrada_{k}' if i == 0 else f'blader_{k}' if i == len(pontos) - 1 else f'caminho_{k}_{i}'
                o = bpy.data.objects.new(nome, None)
                o.location, o.parent = p, self.raiz
                bpy.context.collection.objects.link(o)

    def conferir_caminho(self):
        bpy.context.view_layer.update()
        dg, cena = bpy.context.evaluated_depsgraph_get(), bpy.context.scene
        for k, pts in self.caminhos.items():
            for a, b in zip(pts, pts[1:]):
                for t in np.linspace(.02, .98, 25):
                    p = a.lerp(b, t)
                    ok, onde, norma, *_ = cena.ray_cast(dg, p + Vector((0, 0, .6)), Vector((0, 0, -1)), distance=1.2)
                    if ok and norma.z < .5:
                        raise ValueError(f'{self.slug}: chão virado para baixo no caminho {k} em x={p.x:.2f}, a sombra sai em listras')
                    if not ok or abs(onde.z - p.z) > .13:
                        raise ValueError(f'{self.slug}: sem chão no caminho {k} em x={p.x:.2f} (chão {onde.z if ok else None}, esperado {p.z:.2f})')
                for y in (-.35, 0, .35):
                    for z in (.45, 1, 1.6):
                        d = Vector((0, y, z))
                        ok, onde, _, _, o, _ = cena.ray_cast(dg, a + d, (b - a).normalized(), distance=(b - a).length)
                        if ok:
                            raise ValueError(f'{self.slug}: {o.name} atravessa o caminho {k} em {tuple(round(c, 2) for c in onde)}')

    def fechar(self):
        for nome, bm in self.bm.items():
            uv, feito, s = bm.loops.layers.uv['UVMap'], bm.faces.layers.int['feito'], self.escala[nome]
            bm.normal_update()
            for f in bm.faces:
                f.smooth = True
                if f[feito]:
                    continue
                e = max(range(3), key=lambda i: abs(f.normal[i]))
                i, j = ((1, 2), (0, 2), (0, 1))[e]
                for l in f.loops:
                    l[uv].uv = (l.vert.co[i] / s, l.vert.co[j] / s)
            for a in bm.edges:
                a.smooth = len(a.link_faces) == 2 and a.calc_face_angle(0) < math.radians(38)
            me = bpy.data.meshes.new(nome)
            bm.to_mesh(me)
            me.materials.append(self.mats[nome])
            o = bpy.data.objects.new(f'amb_{nome}', me)
            o.parent = self.raiz
            bpy.context.collection.objects.link(o)
        self.conferir_caminho()
