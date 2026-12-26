# Surface detail of the 3D characters (D-067), shared by all of them: fabric relief painted as
# tileable height maps (color + normal), folds sculpted in the clothes, and occlusion and tint
# painted per vertex. Runs inside Blender, imported by personagem.py.
import functools
import math
import random

import bmesh
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

import caimento
import mecanica

N = 1024


def _suave(n, celulas, semente, cy=None):
    """Smooth tileable noise, 0 to 1."""
    rng = np.random.default_rng(semente)
    cy = cy or celulas
    g = rng.random((cy, celulas))

    def eixo(c):
        x = np.arange(n) * c / n
        i = x.astype(int)
        f = x - i
        return i % c, (i + 1) % c, f * f * (3 - 2 * f)
    x0, x1, fx = eixo(celulas)
    y0, y1, fy = eixo(cy)
    a = g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx
    b = g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx
    return a * (1 - fy[:, None]) + b * fy[:, None]


def _riscos(n, quantos, semente):
    """Thin scratches in random directions, 0 to 1."""
    rng, img = np.random.default_rng(semente), np.zeros((n, n))
    for _ in range(quantos):
        x, y, a, l = rng.random() * n, rng.random() * n, rng.random() * math.pi, int(n * (0.04 + 0.16 * rng.random()))
        q = np.arange(l)
        img[(y + q * math.sin(a)).astype(int) % n, (x + q * math.cos(a)).astype(int) % n] = np.sin(math.pi * q / l) * rng.uniform(0.4, 1)
    return np.maximum(img, 0.5 * np.roll(img, 1, 0))


@functools.lru_cache(maxsize=None)  # the color and the relief of every cloth ask for the same few patterns
def altura(tipo, n=N):
    """Height of the fabric, 0 to 1. The patterns are 5 to 12 mm wide (a tile is 24 cm): any finer
    and they vanish at the size the character has on screen."""
    y, x = np.mgrid[0:n, 0:n] / n
    onda = lambda v, k: 0.5 + 0.5 * np.cos(2 * math.pi * v * k)
    if tipo == 'ripstop':  # windbreaker: fine weave and a grid of thicker threads
        fio = np.maximum(onda(x, 24) ** 14, onda(y, 24) ** 14)
        return 0.15 + 0.34 * onda(x + y, 72) * onda(x - y, 72) + 0.13 * fio + 0.34 * _suave(n, 110, 1, 40)
    if tipo == 'sarja':  # shorts: diagonal twill
        return 0.2 + 0.5 * onda(x + y, 40) + 0.16 * onda(x - y, 80) + 0.2 * _suave(n, 60, 2)
    if tipo == 'canelado':  # leggings and wristband: ribs
        return 0.15 + 0.65 * onda(x, 36) ** 0.7 + 0.14 * onda(y, 72)
    if tipo == 'tela':  # sneakers: mesh with holes
        linha = np.floor(y * 40)
        d = np.hypot(((x * 40 + 0.5 * (linha % 2)) % 1) - 0.5, ((y * 40) % 1) - 0.5)
        return np.clip((d - 0.16) / 0.16, 0, 1) * 0.75 + 0.2 * _suave(n, 30, 3)
    if tipo in ('plastico', 'fosco'):  # molded plastic: fine grain, flow marks and scratches from use
        h = 0.42 * _suave(n, 256, 13) + 0.22 * _suave(n, 120, 14) + 0.12 * _suave(n, 9, 15)
        if tipo == 'fosco':  # non-slip: rows of small pyramids
            h = 0.4 * h + 0.6 * np.maximum(0, onda(x + y, 48) * onda(x - y, 48))
        return h - _riscos(n, 46, 16) * 0.3
    if tipo == 'escovado':  # machined metal: long strokes one way
        return 0.55 * _suave(n, 5, 17, 340) + 0.25 * _suave(n, 12, 18, 160) + 0.2 * _suave(n, 40, 19) - _riscos(n, 34, 22) * 0.35
    if tipo == 'borracha':
        return 0.4 + 0.35 * (onda(y, 60) > 0.5) + 0.2 * _suave(n, 120, 4)
    if tipo == 'raspado':  # stubble: short strokes
        return 0.55 * _suave(n, 200, 5, 60) + 0.45 * _suave(n, 90, 6, 30)
    if tipo == 'cabelo':  # strands along v
        fios = 0.36 * _suave(n, 14, 7, 1) + 0.32 * _suave(n, 64, 8, 2) + 0.32 * _suave(n, 190, 9, 3)  # tufts, then strands about 1 mm wide
        return (fios - fios.min()) / np.ptp(fios)
    if tipo == 'pele':
        return 0.5 * _suave(n, 14, 10) + 0.3 * _suave(n, 60, 11) + 0.2 * _suave(n, 180, 12)
    raise ValueError(tipo)


# Fabric of each material: pattern, how much the grooves darken the color, relief of the normals.
TECIDO = {
    'jaqueta': ('ripstop', 0.16, 1.6), 'painel': ('ripstop', 0.1, 1.2), 'calca': ('sarja', 0.4, 2.0),
    'legging': ('canelado', 0.7, 2.6), 'bota': ('borracha', 0.14, 0.8), 'faixa': ('canelado', 0.34, 2.2), 'tenis': ('tela', 0.3, 2.2),
    'sola': ('borracha', 0.24, 1.4), 'raspado': ('raspado', 0.85, 1.6), 'cabelo': ('cabelo', 0.62, 1.5),
    'pele': ('pele', 0.14, 0.4),
    # Wardrobe of the sheets (figurino.py)
    'camiseta': ('sarja', 0.16, 0.9), 'manga': ('ripstop', 0.24, 2.0), 'luva': ('sarja', 0.4, 1.8), 'bico': ('borracha', 0.14, 0.8),
    'bone': ('sarja', 0.2, 0.9), 'bone_tras': ('sarja', 0.2, 0.9), 'cabelo_tras': ('cabelo', 0.62, 1.5), 'pelo': ('raspado', 0.5, 1.2), 'cachecol': ('canelado', 0.3, 2.0), 'testeira': ('sarja', 0.3, 1.6), 'cinto': ('fosco', 0.3, 0.8),
    'lancador': ('plastico', 0.14, 0.28), 'lancador_detalhe': ('plastico', 0.18, 0.28), 'bey': ('plastico', 0.16, 0.24),
    'bey_detalhe': ('plastico', 0.18, 0.24), 'grafite': ('fosco', 0.4, 0.7), 'metal': ('escovado', 0.42, 0.5),
}


DESGASTE = 1.0  # how much of the stains of wear is painted


def cor_do_tecido(tipo, forca, base, luz=None, n=N):
    """sRGB image: the base color, darker in the grooves, with slow stains of wear."""
    h = altura(tipo, n)
    f = 1 + (h - h.mean()) * forca + (0.04 if tipo == 'pele' else 0.16 * DESGASTE) * (_suave(n, 5, 20) - 0.5)
    img = np.tile(np.array(base), (n, n, 1)) * f[..., None]
    if tipo == 'cabelo':
        # Lighter strands and a broken band of shine across the lock.
        v = np.mgrid[0:n, 0:n][0] / n
        brilho = np.clip((h - 0.52) / 0.3, 0, 1) * np.exp(-((v - 0.42 - 0.12 * (_suave(n, 9, 21, 1) - 0.5)) / 0.17) ** 2)
        mistura = np.clip(0.85 * brilho + 0.25 * np.clip((h - 0.7) / 0.3, 0, 1), 0, 1)[..., None]
        img = img * (1 - mistura) + np.array(luz) * mistura
    return np.clip(img, 0, 1)


def normal_do_tecido(tipo, relevo, n=N):
    """Tangent space normal map (OpenGL, as glTF wants) of the height."""
    h = altura(tipo, n) * relevo
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2.2
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2.2
    v = np.dstack((-dx, -dy, np.ones_like(h)))
    return v / np.linalg.norm(v, axis=2, keepdims=True) * 0.5 + 0.5


ESCULPE = 0.45  # what the hand adds to the folds of the simulation


def quadro_do_membro(ctx, nome):
    """Head, axis, length, front and outer directions of a limb."""
    a, b = ctx['osso'](nome)
    d = b - a
    eixo = d.normalized()
    fr = (Vector((0, -1, 0)) - eixo * -eixo.y).normalized()
    la = eixo.cross(fr)
    if la.x * (1 if nome.endswith('_l') else -1) < 0:
        la.negate()
    return a, eixo, d.length, fr, la


def esculpir_corpo(bm, osso, ctx):
    """An athlete under the clothes, sculpted before anything is dressed. The top of the chest is
    almost as far forward as its lower edge (the MPFB boy leans back 33 mm up to the collarbone, and
    the chest looked like it ended at the armpits), the deltoid rounds the shoulder off outside the
    chest, and the wrist is a flat bone about as wide as the heel of the hand, not a stick."""
    g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
    entre = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (v - a) / (b - a))))
    p = ctx['porte']
    ombro = ctx['osso']('upperarm_l')[0]
    k = ombro.z / 1.215  # the pilot was measured at this height
    quadros = {f'{n}_{l}': quadro_do_membro(ctx, f'{n}_{l}') for n in ('upperarm', 'lowerarm') for l in 'lr'}
    bm.normal_update()
    mover = {}
    for v in bm.verts:
        b = osso(v)
        if b is None:
            continue
        m = Vector()
        if b.startswith(('spine_', 'clavicle_', 'upperarm_', 'neck_01')):
            h, x = (v.co.z - ombro.z) / k, abs(v.co.x) / ombro.x
            frente = entre(-v.normal.y, 0.1, 0.6)
            # The waist of a boy is a little narrower than his chest, not an hourglass (seen without clothes, D-115).
            m.x += v.co.x * (0.12 + ctx['porte']['cintura'] - 1) * g(h, -0.235, 0.075) * (b.startswith('spine_'))
            # A back opens from the waist up to the armpits (latissimus), and the trapezius goes down from the neck to
            # the shoulder in a slope: straight as a tube, the trunk read as a box from behind (D-119).
            m.x += v.co.x * (0.17 if ctx.get('so_corpo') else 0.11) * p['costas'] * g(h, -0.095, 0.08) * (1 - entre(x, 0.95, 1.2))
            if ctx.get('so_corpo'):  # under a collar nobody sees it, and it tore the edge of the open jacket
                m.z += 0.034 * k * p['costas'] * g(x, 0.36, 0.26) * g(h, 0.04, 0.055) * entre(v.normal.z + 0.4 * v.normal.y, 0.1, 0.7)
                m.y += 0.008 * k * p['costas'] * g(x, 0.24, 0.24) * g(h, 0.015, 0.055) * entre(v.normal.y, 0.0, 0.6)
            alto = entre(h, -0.095, -0.012) * (1 - entre(h, 0.03, 0.075))
            m.y -= 0.0165 * k * p['peito'] * alto * (1 - entre(x, 0.62, 1.02)) * (0.72 + 0.28 * entre(x, 0.05, 0.3)) * frente
            # The pectoral is a fan: born on the collarbone and along the sternum, it narrows toward the arm and goes
            # under the deltoid. One even plate that thins out at the shoulder, not a ball on each side.
            borda = base_do_peito(abs(v.co.x) / k) + 0.005
            placa = entre(h, borda - 0.008, borda + 0.022) * (1 - entre(h, -0.03, 0.02))
            m.y -= 0.0055 * k * p['peito'] * placa * entre(x, 0.02, 0.14) * (1 - 0.6 * entre(x, 0.7, 1.05)) * frente
            # Shoulder with a top: the deltoid starts level on the end of the collarbone (acromion).
            m.z += 0.012 * k * p['braco'] * g(x, 1.08, 0.24) * g(h, 0.03, 0.055) * entre(v.normal.z, 0.05, 0.6)
            # Back of the deltoid, on the side of the trunk: it wraps the joint from behind (D-119).
            # Under cloth half of it is enough: more pulled the edge of an open jacket.
            m.y += (0.013 if ctx.get('so_corpo') else 0.006) * k * p['braco'] * g(x, 0.94 if ctx.get('so_corpo') else 0.98, 0.17) * g(h, -0.02, 0.041) * entre(v.normal.y, 0.1, 0.7)
        if b.startswith('upperarm_'):
            a, eixo, comp, fr, la = quadros[b]
            r = v.co - a
            t = r.dot(eixo) / comp
            d = (r - eixo * r.dot(eixo))
            if d.length > 1e-5:
                d.normalize()
                # The upper arm is the thickest part of the arm: a round deltoid that ends in a point halfway down,
                # the biceps in front, fullest just past the middle, and the triceps behind, longer and higher.
                f_, l_ = d.dot(fr), d.dot(la)
                m += d * 0.005 * k * p['braco'] * g(t, 0.2, 0.2) * max(0.0, l_ + 0.4 * abs(f_))
                m += d * 0.0095 * k * p['braco'] * g(t, 0.17, 0.14) * max(0.0, -f_ - 0.5 * max(0.0, l_)) ** 0.8 * (1 - entre(t, 0.2, 0.36))  # back of the deltoid, never its side
                # Each one fades out before the side of the arm: starting there at once, they left a crease like a vein (D-119).
                m += d * 0.0118 * k * p['braco'] * g(t, 0.55, 0.19) * entre(f_, -0.15, 0.85)
                m += d * 0.0104 * k * p['braco'] * g(t, 0.5, 0.21) * entre(-f_ + 0.25 * l_, -0.15, 0.85)
                m -= d * 0.003 * k * p['braco'] * g(t, 0.43, 0.09) * max(0.0, l_ + 0.3 * f_)  # where the deltoid ends, over the biceps
        elif b.startswith(('lowerarm_', 'hand_')):
            a, eixo, comp, fr, la = quadros['lowerarm_' + b[-1]]
            r = v.co - a
            t = r.dot(eixo) / comp
            r -= eixo * r.dot(eixo)
            if 0.5 < t < 1.3 and r.length > 1e-5:
                # Radius and ulna: wider from side to side (along the palm) than thick.
                palma = ctx['palma'](b[-1])
                lado = abs(r.normalized().dot(palma))
                m += r * p['pulso'] * (g(t, 0.98, 0.24) if t < 0.98 else g(t, 0.98, 0.13)) * (0.16 + 0.05 * lado)
        if m.length > 1e-6:
            mover[v] = m
    for v, m in mover.items():
        v.co += m
    bm.normal_update()


def base_do_peito(x):
    """Lower edge of the pectoral, in meters from the shoulder joint: almost level, it only turns up at the very
    side of the trunk, on the way to the armpit. Rising early, it drew two balls in the middle of the chest."""
    return -0.094 + 0.042 * min(1.3, x / 0.135) ** 4


def sombra_do_pano(ctx):
    """How the body shapes the shade of a shirt (0 to 1): wide and soft, never a line. Under the chest from the
    middle to the side of the trunk, down the middle, and on the sides of the waist, where the cloth turns away."""
    g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
    entre = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (v - a) / (b - a))))
    ombro, cy = ctx['osso']('upperarm_l')[0], ctx['osso']('spine_03')[0].y
    k = ombro.z / 1.215

    def sombra(p):
        x, h = abs(p.x) / k, (p.z - ombro.z) / k
        if x > 0.17 or not -0.36 < h < 0.05:
            return 0.0
        lado = 0.5 * entre(x, 0.085, 0.15) * g(h, -0.22, 0.085)
        if p.y > cy + 0.02:  # back: the hollow of the spine
            return min(1.0, lado + 0.4 * g(x, 0, 0.03) * g(h, -0.17, 0.1))
        d = h - base_do_peito(x)
        peito = 0.4 * g(d, -0.012, 0.06 if d < -0.012 else 0.03) * (1 - 0.35 * g(x, 0, 0.02)) * (1 - entre(x, 0.14, 0.17))
        meio = 0.12 * g(x, 0, 0.022) * g(h, -0.2, 0.06)  # no line between the pectorals: under a shirt it read as a cleavage
        return min(1.0, peito + meio + lado)
    return sombra


def sombra_dos_musculos(ctx):
    """How dark a point of the torso or the arms is (0 to 1) because of the muscles: the light of the
    game is soft, and shape alone did not read. Lines where one muscle meets another, soft at the edges."""
    g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
    entre = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (v - a) / (b - a))))
    ombro = ctx['osso']('upperarm_l')[0]
    coluna = [ctx['osso'](n)[0] for n in ('spine_01', 'spine_02', 'spine_03', 'neck_01')]
    k = ombro.z / 1.215

    def tras(p):
        """Behind the spine at that height: against one bone only, the lines of the belly came out on the lower back."""
        for a, b in zip(coluna, coluna[1:]):
            if p.z < b.z or b is coluna[-1]:
                return p.y > a.y + (b.y - a.y) * max(0.0, min(1.0, (p.z - a.z) / (b.z - a.z)))
    quadros = [quadro_do_membro(ctx, f'{n}_{l}') for n in ('upperarm', 'lowerarm') for l in 'lr']

    def tronco(p):
        x, h = abs(p.x) / k, (p.z - ombro.z) / k
        if tras(p):
            # The furrow of the spine, wider and deeper down to the waist, between the two columns of muscle.
            s = (0.26 + 0.36 * entre(-h, 0.05, 0.2)) * g(x, 0, 0.009 + 0.008 * entre(-h, 0.08, 0.22)) * (1 - entre(h, -0.04, 0.02))
            s += 0.2 * g(x, 0.046, 0.013) * g(h, -0.235, 0.045)
            # Shoulder blade: its inner edge and, stronger, its lower corner, rising toward the armpit.
            s += 0.3 * g(x, 0.05 - 0.14 * (h + 0.1), 0.011) * g(h, -0.055, 0.035)
            s += 0.46 * g(h, -0.104 + (0.55 * (x - 0.066) if x > 0.066 else 0.9 * (0.066 - x)), 0.013) * g(x, 0.082, 0.034)
            s += 0.2 * g(x, 0.06 * (h + 0.2) / 0.1, 0.012) * entre(h, -0.19, -0.16) * (1 - entre(h, -0.115, -0.095))  # trapezius, in a V
            return 1.3 * s + 0.34 * entre(x, 0.085, 0.13) * g(h, -0.17, 0.05)  # the latissimus turning to the side
        peito = base_do_peito(x)
        s = 0.95 * g(h, peito - 0.006, 0.011 if h < peito else 0.007) * entre(x, 0.006, 0.03) * (1 - entre(x, 0.125, 0.15))
        s += 0.3 * g(h, peito + 0.012, 0.02) * g(x, 0.055, 0.045)
        s += 0.75 * g(x, 0, 0.0075) * entre(h, -0.125, -0.09) * (1 - entre(h, -0.02, 0.015))  # between the two halves
        s += 0.6 * g(h, 0.0 + 0.14 * x, 0.0085) * entre(x, 0.015, 0.035) * (1 - entre(x, 0.1, 0.13))  # under the collarbone
        s += 0.55 * g(x, 0.105 + 0.25 * (h + 0.03), 0.011) * g(h, -0.035, 0.045)  # chest and shoulder
        abd = 1 - entre(h, -0.135, -0.12)
        s += abd * (0.5 * g(x, 0, 0.007) + 0.45 * g(x, 0.052, 0.012) + 0.4 * (g(h, -0.172, 0.007) + g(h, -0.215, 0.007)) * (1 - entre(x, 0.04, 0.055)))
        return s

    def braco(p):
        for i, (a, eixo, comp, fr, la) in enumerate(quadros):
            r = p - a
            t = r.dot(eixo) / comp
            r -= eixo * r.dot(eixo)
            if not -0.05 < t < 1.02 or not 1e-5 < r.length < 0.075:
                continue
            f, o = r.normalized().dot(fr), r.normalized().dot(la)
            if i < 2:  # deltoid ending in a V, biceps and triceps on the two sides of the arm
                v = 0.7 * g(t, 0.5 - 0.22 * abs(f), 0.05) * entre(o, 0.0, 0.5)
                v += 0.32 * g(t, 0.39 - 0.1 * max(0.0, o), 0.062) * entre(-f, 0.15, 0.7)  # its back edge, over the triceps
                return v + 0.55 * g(f, 0.05, 0.2) * g(t, 0.66, 0.17) + 0.4 * g(t, 0.94, 0.06) * entre(f, 0.2, 0.8)
            return (0.5 * g(f, 0.45, 0.17) * entre(o, 0.0, 0.5) * g(t, 0.32, 0.2) + 0.4 * g(f, 0.1, 0.18) * entre(-o, 0.0, 0.5) * g(t, 0.35, 0.22)
                    + 0.3 * g(o, 0.0, 0.16) * entre(f, 0.2, 0.7) * g(t, 0.84, 0.13))  # tendons of the wrist
        return None

    def sombra(p):
        b = braco(p)
        if b is not None and abs(p.x) > ombro.x * 0.98:
            return min(1.0, b)
        return min(1.0, tronco(p)) if ombro.z - 0.3 * k < p.z < ombro.z + 0.06 * k and abs(p.x) < ombro.x * 1.1 else 0.0
    return sombra


# The elbow is bone and tendon, almost as wide as the forearm: narrow, the arm read as two balloons tied together.
COTOVELO = 0.22  # approved by the user on Tyson (D-119)


def musculos(bm, osso, regiao, ctx):
    """The body is not a set of tubes: every limb swells where the muscle is and narrows at the
    joint and the tendon. The forearm is widest just below the elbow, thicker than the elbow and the
    wrist; the calf bulges behind and high; the knee has a cap. Amounts are shares of the radius,
    by position along the bone and side of the limb. Loose clothes show about half of it."""
    g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
    lado = lambda v: max(0.0, v) ** 1.5
    quadros = {f'{n}_{l}': quadro_do_membro(ctx, f'{n}_{l}') for n in ('upperarm', 'lowerarm', 'thigh', 'calf') for l in 'lr'}
    mover = {}
    for v in bm.verts:
        b = osso(v)
        if b not in quadros or not v.link_faces:
            continue
        reg = regiao(v.link_faces[0])
        if reg in ('tenis', 'sola'):
            continue
        # The hem of a long coat hangs around both legs: pushed out from each thigh, its halves crossed in the middle and
        # the coat showed a slit at the back and a torn vent at the front (D-131).
        if ctx['queda'] > 0.12 and b.startswith(('thigh_', 'calf_')) and (reg in ('jaqueta', 'painel', 'manga') or (reg == 'contorno' and v.co.z > ctx['barra_jaqueta'] - ctx['queda'] - 0.02)):
            continue
        a, eixo, comp, fr, la = quadros[b]
        r = v.co - a
        t = r.dot(eixo) / comp
        r -= eixo * r.dot(eixo)
        if r.length < 1e-5:
            continue
        d = r.normalized()
        f, o = d.dot(fr), d.dot(la)  # front and outer
        if b.startswith('lowerarm_'):
            nasce = max(0.0, min(1.0, t / 0.16))  # both sides of the elbow start from the same swell
            k = (nasce * nasce * (3 - 2 * nasce) * (0.12 + (0.25 * g(t, 0.3, 0.24) + 0.32 * g(t, 0.58, 0.22)) * (0.8 + 0.2 * abs(f))  # flexors and extensors
                 + 0.16 * g(t, 0.2, 0.16) * lado(0.7 * f + 0.7 * o))  # brachioradialis, on the thumb side
                 + COTOVELO * g(t, 0.0, 0.17)
                 - 0.12 * g(t, 1.0, 0.16))  # tendons; the bone of the wrist is in esculpir_corpo
        elif b.startswith('upperarm_'):
            k = 0.17 * g(t, 0.26, 0.17) * lado(o) + 0.07 * g(t, 0.62, 0.17) * lado(f) + 0.06 * g(t, 0.5, 0.2) * lado(-f) - 0.04 * g(t, 0.43, 0.1) * lado(o) + COTOVELO * g(t, 1.0, 0.17)
        else:
            s = t * comp if b.startswith('calf_') else (t - 1) * comp  # meters below the knee
            k = (0.16 * g(s, 0.112, 0.09) * lado(-f) + 0.145 * g(s, 0.115, 0.07) * lado(-o) + 0.12 * g(s, 0.09, 0.062) * lado(o)  # calf: lower inside
                 - 0.1 * g(s, 0.27, 0.07) * (0.4 + 0.6 * lado(-f))  # down to the tendon
                 + 0.15 * g(s, -0.005, 0.026) * lado(f) - 0.09 * g(s, 0.0, 0.03) * abs(o) - 0.1 * g(s, 0.005, 0.03) * lado(-f)  # knee cap, its sides and the hollow behind
                 + 0.07 * g(s, 0.05, 0.016) * lado(f)  # where the tendon of the knee cap ends
                 + 0.16 * g(s, -0.07, 0.035) * lado(0.8 * f - 0.6 * o) + 0.1 * g(s, -0.1, 0.05) * lado(0.6 * f + 0.8 * o)  # lower thigh
                 + 0.12 * g(s, -0.24, 0.1) * lado(f) + 0.1 * g(s, -0.2, 0.1) * lado(-f))
            # Quadriceps: the whole front of the thigh, fullest above the middle; the sheet says how strong the legs are.
            perna = ctx['porte']['coxa' if b.startswith('thigh_') else 'panturrilha'] - (0.86 if b.startswith('thigh_') else 0.95)
            k += perna * ((g(t, 0.42, 0.3) * (0.7 + 0.5 * lado(f) + 0.25 * lado(o))) if b.startswith('thigh_') else g(s, 0.11, 0.09) * (0.5 + 0.6 * lado(-f)))
            if reg == 'calca':
                k *= 0.6 if ctx['barra_bermuda'] > ctx['joelho'] else 0.12  # long trousers hang straight over the calf
        if b.startswith('lowerarm_') and reg == 'jaqueta':
            k *= 0.35  # inside the cuff
        if b.startswith(('upperarm_', 'lowerarm_')):
            k *= ctx['porte']['definicao']
        mover[v] = d * (r.length * k)
    for v, m in mover.items():
        v.co += m
    # The fold of the elbow: each half was pushed out along its own bone, and a ledge showed where they met.
    for l in 'lr':
        meio = ctx['osso'](f'lowerarm_{l}')[0]
        raio = 0.07 * ctx['osso']('upperarm_l')[0].z / 1.215  # the same reach below, or a short body gets a ledge on the arm
        perto = [v for v in mover if (v.co - meio).length < raio and v.link_faces and all(regiao(f) == 'pele' for f in v.link_faces)]
        if perto:
            antes = sum(((v.co - meio).length for v in perto)) / len(perto)
            for _ in range(5):
                bmesh.ops.smooth_vert(bm, verts=perto, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            depois = sum(((v.co - meio).length for v in perto)) / len(perto)
            for v in perto:  # smoothing shrinks it: the volume comes back, fading out at the edge
                d = v.co - meio
                v.co = meio + d * (1 + (antes / depois * (1 + 0.12 * min(1.0, ctx['porte']['definicao'])) - 1) * max(0.0, 1 - (d.length / raio) ** 4))
            # The muscles above and the elbow leave small ledges, and each one drew a line of light on the bare arm.
            # Shrink and swell by turns: the ledges go and the thickness stays (D-119).
            liso = [v for v in mover if (osso(v) or '') in (f'upperarm_{l}', f'lowerarm_{l}') and v.link_faces and all(regiao(f) == 'pele' for f in v.link_faces)]
            for _ in range(20):
                for passo in (0.5, -0.52):
                    novos = {v: v.co + (sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) - v.co) * passo for v in liso}
                    for v, co in novos.items():
                        v.co = co
            print(f'COTOVELO {l}: {len(perto)} pontos, {antes * 1000:.1f} para {sum(((v.co - meio).length for v in perto)) / len(perto) * 1000:.1f} mm')
    # Torso, under a loose shirt: broad chest without a groove, collarbones, and a back in a V.
    alto, baixo_ = ctx['osso']('neck_01')[0].z, ctx['barra_jaqueta']
    cy = ctx['osso']('spine_02')[0].y
    tronco = ('spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'pelvis')
    mover = {}
    for v in bm.verts:
        if osso(v) not in tronco or not v.link_faces or regiao(v.link_faces[0]) not in ('jaqueta', 'painel', 'contorno'):
            continue
        z, x = (v.co.z - baixo_) / (alto - baixo_), abs(v.co.x)
        frente, tras = max(0.0, -v.normal.y), max(0.0, v.normal.y)
        y = -(0.011 * g(z, 0.7, 0.13) * g(x, 0.055, 0.05) + 0.005 * g(z, 0.93, 0.035) * g(x, 0.06, 0.05) - 0.006 * g(z, 0.45, 0.12)) * frente
        # Back: round at the top, a little in at the lower back; the furrow of the spine is a hint,
        # because the cloth goes from one shoulder blade to the other.
        y += (0.007 * g(z, 0.74, 0.14) * g(x, 0.065, 0.05) - 0.006 * g(z, 0.36, 0.13) * g(x, 0, 0.1) - 0.0015 * g(z, 0.45, 0.2) * g(x, 0, 0.018)) * tras
        mover[v] = Vector((v.co.x * 0.03 * g(z, 0.8, 0.1) * min(1.0, abs(v.normal.x) + 0.5 * tras), y, 0))  # the lats, under the arm: a V
    for v, m in mover.items():
        v.co += m
    bm.normal_update()


def dobras(bm, osso, regiao, ctx, ao_longo, corpo_nu):
    """Folds sculpted in the clothes, where the cloth is squeezed: elbow, waist, crotch, knee and
    ankle. The cloth is subdivided first: the body mesh is too coarse for a 3 cm fold."""
    for tecido in ({'calca'}, {'jaqueta', 'painel'}):  # a hem that did not close opened in a slit
        bmesh.ops.remove_doubles(bm, verts=[v for v in dict.fromkeys(v for f in caimento.pecas(bm, regiao, tecido) for v in f.verts) if v.is_boundary], dist=0.003)
        peca = caimento.pecas(bm, regiao, tecido)
        bmesh.ops.dissolve_degenerate(bm, edges=list(dict.fromkeys(e for f in peca for e in f.edges)), dist=1e-4)
        caimento.para_fora(bm, list(caimento.pecas(bm, regiao, tecido)))
    pano = [f for f in bm.faces if regiao(f) in ('jaqueta', 'painel', 'contorno', 'calca', 'legging', 'faixa') or (regiao(f) == 'pele' and all((osso(v) or '').startswith(('lowerarm_', 'upperarm_')) for v in f.verts))]
    bmesh.ops.subdivide_edges(bm, edges=list(dict.fromkeys(e for f in pano for e in f.edges if e.calc_length() > 0.009)), cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    # The outer clothes once more: folds and seams need points every 6 mm.
    fino = [f for f in bm.faces if regiao(f) in ('jaqueta', 'painel', 'contorno', 'calca')]
    bmesh.ops.subdivide_edges(bm, edges=list(dict.fromkeys(e for f in fino for e in f.edges if e.calc_length() > 0.011)), cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    macios = [v for v in bm.verts if v.link_faces and all(regiao(f) in ('jaqueta', 'calca', 'legging') for f in v.link_faces) and not v.is_boundary]
    bmesh.ops.smooth_vert(bm, verts=macios, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    musculos(bm, osso, regiao, ctx)
    # The skirt of a long coat folded over itself in the simulation and showed as torn cloth: it keeps its bell.
    saia = {v: v.co.copy() for f in bm.faces if regiao(f) in ('jaqueta', 'painel', 'contorno') for v in f.verts if v.co.z < ctx['barra_jaqueta'] and abs(v.co.x) < 0.27} if 'saia_recua' in ctx['traje'] else {}
    caimento.vestir_com_fisica(bm, corpo_nu, regiao, ctx, osso)
    for v, co in saia.items():
        if v.is_valid:
            k = max(0.0, min(1.0, (ctx['barra_jaqueta'] - co.z) / 0.05))
            v.co = v.co.lerp(co, k * k * (3 - 2 * k))
    crista = lambda x: (1 - abs(math.sin(x))) ** 1.6  # sharp crest, wide valley: how cloth folds
    entre = lambda v, a, b: max(0.0, min(1.0, (v - a) / (b - a)))
    barra, quadril = ctx['barra_jaqueta'], ctx['quadril']
    mover = {}
    for v in bm.verts:
        if not v.link_faces or v.is_boundary:
            continue
        reg, b, co = regiao(v.link_faces[0]), osso(v), v.co
        if reg not in ('jaqueta', 'painel', 'contorno', 'calca', 'legging') or b is None:
            continue
        r = noise.noise(co * 9)
        falha = entre(noise.noise(co * 6 + Vector((7, 3, 1))), -0.5, 0.15)  # folds start and end
        g = math.atan2(co.y, co.x)
        h = 0.0
        if reg == 'legging':
            t = ao_longo(ctx, 'calf_' + ('l' if co.x > 0 else 'r'), co)
            aperto = math.exp(-((t - 0.02) / 0.09) ** 2) + 0.9 * math.exp(-((t - 0.95) / 0.1) ** 2)
            h = 0.006 * aperto * crista(t * 42 + 2 * math.sin(g * 2) + r * 3)
        elif reg == 'calca':
            bermuda = ctx['barra_da_perna'](co.x)
            lado = math.copysign(1.0, co.x)
            dx, dz = abs(co.x) - 0.005, co.z - (quadril - 0.06)
            raio = math.hypot(dx, dz)
            leque = math.exp(-((raio - 0.07) / 0.07) ** 2) * crista(math.atan2(dz, dx + 0.02) * 5.5 + r * 2)
            queda = entre(quadril - co.z, 0.03, quadril - bermuda) * crista(math.atan2(co.y, co.x - lado * 0.1) * 3 + r * 2.5)
            h = 0.009 * leque * falha + 0.007 * queda * entre(co.z, bermuda + 0.004, bermuda + 0.03)
            if bermuda < ctx['joelho']:  # long trousers crease behind the knee and pile up over the shoe
                t = ao_longo(ctx, 'calf_' + ('l' if co.x > 0 else 'r'), co)
                h *= 0.8
                h += (0.018 * math.exp(-((t - 0.02) / 0.11) ** 2) + 0.024 * math.exp(-((t - 0.78) / 0.16) ** 2)) * crista(t * 26 + 2 * math.sin(g * 2) + r * 3) * falha * entre(co.z, bermuda, bermuda + 0.02)
            h *= entre(barra - 0.034 - co.z, 0.0, 0.025)  # under the hem of the shirt it stays flat, or it pokes through
        elif b.startswith(('upperarm_', 'lowerarm_')):
            t = ao_longo(ctx, 'upperarm_' + b[-1], co)
            h = 0.008 * entre(t, 0.45, 0.95) * falha * crista(t * 17 + 1.6 * math.sin(g * 2 + 1) + r * 2.4)
            h += 0.003 * math.exp(-((t - 0.24) / 0.12) ** 2) * crista(math.atan2(co.y, co.z - ctx['gola']) * 9 + r * 2)  # hangs from the shoulder
        else:
            cintura = math.exp(-((co.z - barra - 0.07) / 0.06) ** 2) * entre(co.z, barra + 0.004, barra + 0.03)
            puxa = math.exp(-((co.z - barra - 0.25) / 0.08) ** 2) * entre(abs(co.x), 0.02, 0.09)
            # The cloth is pulled from the armpit across the chest and the back, and hangs in waves at the hem.
            dx, dz = 0.125 - abs(co.x), co.z - barra - 0.3
            axila = math.exp(-((math.hypot(dx, dz) - 0.055) / 0.045) ** 2) * crista(math.atan2(dz, dx) * 4.5 + r * 2)
            onda = entre(barra + 0.15 - co.z, 0.0, 0.1) * crista(g * 5 + r * 3)
            # Main lines of tension (D-101): from each armpit across to the opposite side of the waist, and one from the
            # shoulder. They only go in, so that the outline of the trunk stays straight.
            linha = lambda x0, z0, x1, z1, larg: (lambda t, d: math.exp(-(d / larg) ** 2) * math.sin(math.pi * t) if 0 < t < 1 else 0.0)(
                *((lambda ux, uz, c2: (((co.x - x0) * ux + (co.z - z0) * uz) / c2, ((co.x - x0) * uz - (co.z - z0) * ux) / math.sqrt(c2)))(x1 - x0, z1 - z0, (x1 - x0) ** 2 + (z1 - z0) ** 2)))
            tensao = linha(0.125, barra + 0.27, -0.03, barra + 0.09, 0.009) + linha(-0.125, barra + 0.29, 0.0, barra + 0.15, 0.008) + linha(-0.13, barra + 0.17, 0.02, barra + 0.05, 0.01) + 0.8 * linha(0.12, barra + 0.14, 0.04, barra + 0.035, 0.009)
            # Knitted cloth hangs clean (D-094): soft folds from the armpit and one or two at the waist, no more.
            h = 0.005 * axila * falha + 0.004 * onda + (0.005 * cintura * crista(co.z * 52 + 1.8 * math.sin(g * 3) + r * 3) * falha
                 + 0.003 * puxa * crista((co.z + 0.9 * abs(co.x)) * 44 + r * 2) * falha) - 0.008 * tensao
        if reg in ('painel', 'contorno') or any(regiao(f) == 'contorno' for f in v.link_faces):
            h *= 0.55  # the printed band keeps a clean edge
        mover[v] = h * (1.25 if reg == 'legging' else ESCULPE * ctx['dobras'].get('calca' if reg == 'calca' else 'jaqueta', 1.0))
    # Sleeve and torso fold by different rules: averaged, the folds cross the seam instead of tearing it.
    for _ in range(2):
        mover = {v: h * 0.5 + 0.5 * sum(mover.get(e.other_vert(v), 0.0) for e in v.link_edges) / len(v.link_edges) for v, h in mover.items()}
    for v, h in mover.items():
        v.co += v.normal * h
    # The seam between sleeve and torso stays soft: cloth there never ends in a dent.
    axila = Vector((0.122, ctx['osso']('spine_03')[0].y - 0.075, barra + 0.27))
    perto = [v for v in bm.verts if v.link_faces and not v.is_boundary and all(regiao(f) in ('jaqueta', 'painel', 'contorno') for f in v.link_faces)
             and (Vector((abs(v.co.x), v.co.y, v.co.z)) - axila).length < 0.095]
    antes = [v.co.copy() for v in perto]
    for k in range(24):
        raio = 0.095 * (1 - k / 48)  # smoother in the middle than at the edge
        bmesh.ops.smooth_vert(bm, verts=[v for v in perto if (Vector((abs(v.co.x), v.co.y, v.co.z)) - axila).length < raio], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # Moved together with the points around, so the drawn lines of the band stay straight.
    arvore = KDTree(len(perto))
    for i, co in enumerate(antes):
        arvore.insert(co, i)
    arvore.balance()
    delta = [v.co - co for v, co in zip(perto, antes)]
    for v, co in zip(perto, antes):
        viz = [(delta[i], math.exp(-((d / 0.009) ** 2))) for _, i, d in arvore.find_range(co, 0.024)]
        v.co = co + sum((d * w for d, w in viz), Vector()) / sum(w for _, w in viz)
    bm.normal_update()


def pintar_vertices(corpo, rosto, raio=0.11, raios=40, ctx=None):
    """Vertex colors, multiplied by the texture: ambient occlusion in the creases and under the
    parts, blush on the skin and hair that is darker at the root."""
    me = corpo.data
    vs = [v.co.copy() for v in me.vertices]
    bvh = BVHTree.FromPolygons(vs, [p.vertices[:] for p in me.polygons])
    nomes = [m.name.split('.')[0] for m in me.materials]
    mat = [None] * len(vs)
    for p in me.polygons:
        for i in p.vertices:
            mat[i] = nomes[p.material_index]
    rng = random.Random(7)
    esfera = []
    while len(esfera) < raios:
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
        if 0.05 < d.length <= 1:
            esfera.append(d.normalized())
    uv = me.uv_layers['UVMap'].data
    fio = {}
    for l in me.loops:
        if mat[l.vertex_index] in ('cabelo', 'cabelo_tras'):
            fio[l.vertex_index] = min(fio.get(l.vertex_index, 9), uv[l.index].uv.y)
    c, W = rosto.c, rosto.W
    g = lambda a, b, s: math.exp(-((a - b) / s) ** 2)
    sem = ('gola', 'olho', 'iris_luz', 'contorno', 'olho_sombra')
    fecho = []
    for i, co in enumerate(vs):
        if mat[i] in sem:
            fecho.append(1.0)
            continue
        n = me.vertices[i].normal
        perto = 0.0
        alcance = 0.03 if mat[i] in mecanica.DUROS else raio  # small parts: the crevice, not the hand far away
        for d in esfera:
            d = d if d.dot(n) > 0 else -d
            hit = bvh.ray_cast(co + n * (0.0008 if alcance < raio else 0.004), d, alcance)
            if hit[0] is not None:
                perto += (1 - hit[3] / alcance) ** 0.7
        fecho.append(1 - min(1.0, perto / raios * 1.25))
    # One pass over the edges, so single rays do not leave specks.
    soma, conta = list(fecho), [1] * len(vs)
    for e in me.edges:
        a, b = e.vertices
        soma[a] += fecho[b]
        soma[b] += fecho[a]
        conta[a] += 1
        conta[b] += 1
    # Cavity: the valley of a fold is darker than its crest.
    vale = [0.0] * len(vs)
    for e in me.edges:
        a, b = e.vertices
        d = vs[b] - vs[a]
        if d.length > 1e-6:
            vale[a] += d.dot(me.vertices[a].normal) / d.length
            vale[b] -= d.dot(me.vertices[b].normal) / d.length
    vale = [v / max(1, conta[i] - 1) for i, v in enumerate(vale)]
    for _ in range(2):  # the fold as a whole, not each point of a fine mesh: those came out as stains
        soma_v = list(vale)
        for e in me.edges:
            a, b = e.vertices
            soma_v[a] += vale[b]
            soma_v[b] += vale[a]
        vale = [v / conta[i] for i, v in enumerate(soma_v)]
    pano = ('jaqueta', 'painel', 'calca', 'legging', 'tenis', 'camiseta', 'manga')
    musculo, no_pano = sombra_dos_musculos(ctx), sombra_do_pano(ctx)
    if ctx.get('so_corpo'):
        import corpo as corpo_
        pernas, tronco_ = corpo_.sombra_das_pernas(ctx), musculo
        musculo = lambda p: pernas(p) if p.z < ctx['quadril'] and abs(p.x) < 0.2 else tronco_(p)
    forca = ctx['porte']['definicao']
    camada = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
    for i, co in enumerate(vs):
        k = soma[i] / conta[i] if mat[i] not in sem else 1.0
        if mat[i] in pano:
            k = max(0.0, min(1.0, k * 0.96 - (1.4 if mat[i] == 'painel' else 2.6) * vale[i]))
            # Measured with the arms down, the armpit is black; with the arms up it was a stain on the shirt.
            om = ctx['osso']('upperarm_l')[0]
            axila = math.exp(-(((abs(co.x) - om.x) / 0.05) ** 2 + ((co.z - om.z + 0.075) / 0.07) ** 2))
            k = max(k, 0.82 * axila)
        if mat[i] in ('pele', 'pele_sombra'):
            escuro = Vector((0.52, 0.25, 0.2))
        elif mat[i] == 'painel':
            escuro = Vector((0.4, 0.36, 0.4))
        else:
            escuro = Vector((0.24, 0.22, 0.32))
        cor = escuro.lerp(Vector((1, 1, 1)), k)
        if mat[i] == 'pele':
            p = (co - c) / W
            rubor = 0.0
            if p.length < 3:
                x = abs(p.x)
                rubor = (0.75 * g(x, 0.62, 0.26) * g(p.z, -0.52, 0.2) + 0.7 * g(x, 0, 0.17) * g(p.z, -0.55, 0.13)) * (p.y < 0)
                rubor += 0.6 * (x > 1.0) * g(p.z, -0.2, 0.5) + 0.35 * g(x, 0, 0.3) * g(p.z, -1.02, 0.08) * (p.y < 0)
            elif co.z < c.z - 4 * W:
                rubor = 0.3 + 0.3 * noise.noise(co * 60)  # hands: warmer than the arms
            cor = Vector((cor.x, cor.y * (1 - 0.24 * rubor), cor.z * (1 - 0.3 * rubor)))
            if p.length < 3 and p.y < 0:  # the light of the game flattens the face from the front
                f = rosto.afundado(p.x, p.z)
                cor = Vector((cor.x * (1 - 0.2 * f), cor.y * (1 - 0.3 * f), cor.z * (1 - 0.32 * f)))
            if co.z < c.z - 1.5 * W:
                f = min(1.0, forca * musculo(co))
                cor = Vector((cor.x * (1 - 0.34 * f), cor.y * (1 - 0.46 * f), cor.z * (1 - 0.5 * f)))
        elif mat[i] in ('jaqueta', 'painel', 'camiseta', 'manga'):  # the chest shows through the shirt, softly
            cor *= 1 - 0.3 * ctx['porte']['justa'] * min(1.0, forca * no_pano(co))
        elif mat[i] in ('cabelo', 'cabelo_tras'):
            cor *= 0.62 + 0.38 * min(1.0, fio.get(i, 1) / 0.45)
        camada.data[i].color = (*[max(0.0, min(1.0, x)) for x in cor], 1.0)
    me.color_attributes.active_color = camada
    me.color_attributes.render_color_index = list(me.color_attributes).index(camada)
