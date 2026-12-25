"""Parts that swing on their own: locks of hair, ponytail, braid, scarf and the two sides of an open jacket.

Here they only get bones and weights. The movement is not baked: the game runs the springs
(src/render/balanco.js), so the same model answers to any clip and to the wind of the scene. Each bone
carries what the game needs as custom properties: `solto` (what kind of thing it is, a row of BALANCO in
src/content/personagens-3d.js) and `ponta` (from its head to its tip, in the axes of glTF).
"""
import math

import bpy
from mathutils import Vector

PRE = 'solto_'
_ossos = []  # (name, parent, head, tail, kind)
_mechas = []  # (object, root, tip)

suave = lambda x: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, x)))


def limpar():
    _ossos.clear()
    _mechas.clear()


def pesar(obj, novos):
    """Gives each vertex `novos(co)` = {bone: weight}; what it had before keeps the rest. glTF keeps four."""
    nomes = {g.index: g.name for g in obj.vertex_groups}
    grupo = lambda n: obj.vertex_groups.get(n) or obj.vertex_groups.new(name=n)
    for v in obj.data.vertices:
        w = {b: k for b, k in (novos(v.co) or {}).items() if k > 0.004}
        if not w:
            continue
        resto = max(0.0, 1 - sum(w.values()))
        antigos = sorted(((g.weight, nomes.get(g.group)) for g in v.groups if g.group in nomes), reverse=True)
        fica = antigos[:max(1, 4 - len(w))]
        total = sum(k for k, _ in fica) or 1.0
        for k, b in antigos:
            if (k, b) in fica and resto > 0:
                grupo(b).add([v.index], k / total * resto, 'REPLACE')
            else:
                grupo(b).remove([v.index])
        for b, k in w.items():
            grupo(b).add([v.index], k, 'REPLACE')


def mecha(obj, raiz, ponta):
    _mechas.append((obj, raiz.copy(), ponta.copy()))


def juntar_mechas(centro, W):
    """Neighbouring locks share a bone: the hair moves in tufts, each at its own time."""
    grupos = {}
    for obj, a, b in _mechas:
        d = b - centro
        setor = round(math.atan2(d.x, -d.y) / (2 * math.pi) * 8) % 8
        nivel = 'alto' if d.z > 0.75 * W else 'baixo'
        grupos.setdefault(f'{PRE}cabelo_{nivel}{setor}', []).append((obj, a, b))
    for nome, itens in grupos.items():
        n = len(itens)
        a, b = (sum((i[k] for i in itens), Vector()) / n for k in (1, 2))
        _ossos.append((nome, 'head', a, b, 'cabelo'))
        for obj, r, p in itens:
            d = p - r
            pesar(obj, lambda co, r=r, d=d, nome=nome: {nome: 0.95 * suave((co - r).dot(d) / d.length_squared) ** 0.8})


def cadeia(nome, objs, pontos, pai, tipo, prende=0.0):
    """A chain of bones along `pontos` for something long. `prende`: share of the first bone that stays with `pai`."""
    n = len(pontos) - 1
    for i in range(n):
        _ossos.append((f'{PRE}{nome}_{i}', pai if i == 0 else f'{PRE}{nome}_{i - 1}', pontos[i], pontos[i + 1], tipo))

    def onde(co):
        """Place along the chain, in bones."""
        melhor = (9e9, 0.0)
        for i in range(n):
            d = pontos[i + 1] - pontos[i]
            t = max(0.0, min(1.0, (co - pontos[i]).dot(d) / d.length_squared))
            melhor = min(melhor, ((co - pontos[i] - d * t).length, i + t))
        return melhor[1]

    def pesos(co):
        s = onde(co)
        i = min(n - 1, int(s))
        x = suave((s - i - 0.5) * 1.0 + 0.0) if i < n - 1 else 0.0  # the second half of a bone leans to the next one
        w = {f'{PRE}{nome}_{i}': 1 - x}
        if x:
            w[f'{PRE}{nome}_{i + 1}'] = x
        entra = suave(s / max(1e-6, prende)) if prende else 1.0
        return {b: k * entra for b, k in w.items()}
    for obj in objs:
        pesar(obj, pesos)


def abas(corpo, rig, ctx, ab):
    """An open jacket has two loose fronts: each one hangs from the chest and swings alone, away from the
    shirt, instead of moving with it like the tube of a closed shirt."""
    me = corpo.data
    nomes = [m.name.split('.')[0] for m in me.materials]
    parado = {'camiseta', 'pele', 'pele_sombra', 'calca', 'legging', 'cinto', 'metal', 'cachecol', 'cabelo', 'cabelo_tras', 'tenis', 'sola', 'luva', 'grafite', 'estojo'}
    de_quem = {}
    for p in me.polygons:
        for i in p.vertices:
            de_quem.setdefault(i, set()).add(nomes[p.material_index])
    fim = ctx['barra_jaqueta'] - ctx['queda']
    topo = min(ctx['barra_jaqueta'] + 0.24, ctx['osso']('upperarm_l')[0].z - 0.07)
    cy = ctx['osso']('spine_03')[0].y
    meia = lambda z: ab['barra'] + (ab['topo'] - ab['barra']) * (z - fim) / (ctx['gola'] - fim)
    grupos = {g.index: g.name for g in corpo.vertex_groups}
    preso = lambda v: sum(g.weight for g in v.groups if grupos[g.group].startswith(('upperarm', 'lowerarm', 'hand', 'solto', 'bey', 'cordao')))
    sao = [v for v in me.vertices if v.co.y < cy - 0.01 and fim - 0.02 < v.co.z < topo and abs(v.co.x) < 0.19
           and not de_quem.get(v.index, set()) & parado and preso(v) < 0.3]
    for s, l in ((1, 'l'), (-1, 'r')):
        meus = [v for v in sao if v.co.x * s > 0]
        borda = [v.co for v in meus if abs(v.co.x) - meia(v.co.z) < 0.03]
        alto_, baixo = ([c for c in borda if (c.z > topo - 0.04 if k else c.z < fim + 0.04)] for k in (1, 0))
        if not alto_ or not baixo:
            continue
        a, b = (sum(c, Vector()) / len(c) for c in (alto_, baixo))
        nome = f'{PRE}aba_{l}'
        _ossos.append((nome, 'spine_02', a, b, 'aba'))
        escolhidos = {v.index for v in meus}
        g = corpo.vertex_groups
        for i in escolhidos:
            v = me.vertices[i]
            t = suave((topo - v.co.z) / (topo - fim))
            lado = 1 - suave((abs(v.co.x) - meia(v.co.z)) / 0.095)
            w = 0.9 * t * lado
            if w < 0.01:
                continue
            antigos = sorted(((x.weight, grupos[x.group]) for x in v.groups), reverse=True)
            total = sum(k for k, _ in antigos[:3]) or 1.0
            for n, (k, b_) in enumerate(antigos):
                if n < 3:
                    g[b_].add([i], k / total * (1 - w), 'REPLACE')
                else:
                    g[b_].remove([i])
            (g.get(nome) or g.new(name=nome)).add([i], w, 'REPLACE')


def osso(nome, pai, de, ate, tipo=None):
    _ossos.append((nome, pai, de, ate, tipo))


def criar(rig):
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = rig.data.edit_bones
    for nome, pai, a, b, _ in _ossos:
        o = eb.new(nome)
        o.head, o.tail = a, b
        o.parent = eb[pai]
    bpy.ops.object.mode_set(mode='OBJECT')
    for nome, _, a, b, tipo in _ossos:
        d = b - a
        pb = rig.pose.bones[nome]  # the glTF exporter reads the custom properties of the pose bone
        pb['ponta'] = [d.x, d.z, -d.y]
        if tipo:
            pb['solto'] = tipo
    print(f'SOLTOS {len(_ossos)} ossos')
