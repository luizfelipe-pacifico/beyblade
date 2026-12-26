"""Clothes that move with the body (D-080): bones around the hem of the shirt and of each leg of the shorts,
driven by damped springs and baked into the clips, so the game only plays them back.

`preparar` adds the bones and gives them the cloth near the hems; `balancar` runs the springs over every clip.
"""
import math

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

FPS = 30
CAMISA, PERNA = 6, 4  # bones around each hem
ALTURA = {'camisa': 0.17, 'perna': 0.13}  # how far up from the hem the cloth still swings, in meters
RITMO, FREIO = 2 * math.pi * 2.1, 0.26  # spring: swings per second (as an angle) and damping
# Each cloth in its own way: knitted cloth is light, swings slower and longer; twill is heavy, short and quick.
JEITO = {'camisa': {'ritmo': 0.86, 'freio': 0.8, 'inercia': 1.15}, 'perna': {'ritmo': 1.25, 'freio': 1.5, 'inercia': 0.7}}
INERCIA = 0.75  # how much of the push of the body the cloth feels
FORA, DENTRO, LADO = 0.05, 0.0006, 0.03  # how far the hem goes: away from the body, into it and along it
VENTO = {'lancar': (11, 15), 'lancar_inclinado': (11, 15)}  # frames in which the launch blows on the clothes
SOPRO = Vector((0, 26, 9))  # back and up, m/s²
SOBE = 0.08  # most the hem rides up
CANELA = 0.1  # the same for the shin, with long trousers
COXA = 0.105  # reach of the thigh with the shorts on, from its axis

_pontos_fenda = []  # not empty: the coat has a vent at the front
_pontos = {}  # bone → (rest place, outward, {bone: weight})


def _faixa(corpo, materiais, filtro):
    """Faces of a cloth, as (vertices, faces) for a BVH, plus the vertex ids."""
    me = corpo.data
    idx = {me.materials.find(m) for m in materiais}
    faces = [tuple(p.vertices) for p in me.polygons if p.material_index in idx and filtro(p.center)]
    return faces, {v for f in faces for v in f}


def costurado(me):
    """Points of the shirt: its own cloth and the trims that share an edge with it. A strap or a stripe of the same color on
    the legs is not its hem: with them in, the straps of the thigh swung with the shirt and sank in the trousers."""
    nome = [m.name if m else '' for m in me.materials]
    pano, enfeite = ('jaqueta', 'painel', 'camiseta'), ('manga', 'azul', 'faixa')
    calca = {v for p in me.polygons if nome[p.material_index] == 'calca' for v in p.vertices}
    dentro = {v for p in me.polygons if nome[p.material_index] in pano for v in p.vertices}
    resta = [tuple(p.vertices) for p in me.polygons if nome[p.material_index] in enfeite]
    while True:
        fica, novos = [], set()
        for f in resta:
            (novos.update(f) if any(v in dentro and v not in calca for v in f) else fica.append(f))
        if not novos:
            return dentro
        dentro |= novos
        resta = fica


def preparar(corpo, rig):
    _pontos.clear()
    _pontos_fenda[:] = [1] if corpo.get('fenda') else []
    me, o = corpo.data, rig.data.bones
    co = [v.co.copy() for v in me.vertices]
    nomes = {g.index: g.name for g in corpo.vertex_groups}
    pesos = lambda i: {nomes[g.group]: g.weight for g in me.vertices[i].groups if g.weight > 0.001}
    tronco = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r')
    ossos, partes = [], []
    # The hem of a long coat is wide: with 6 bones the cloth cut the corners between them and the legs came through.
    fim = min(co[i].z for i in _faixa(corpo, ('jaqueta',), lambda q: abs(q.x) < 0.2)[1])
    camisa = 12 if fim < o['thigh_l'].head_local.z - 0.2 else CAMISA
    # Long trousers swing from the shin, shorts from the thigh.
    curta = min(co[i].z for i in _faixa(corpo, ('calca',), lambda p: True)[1]) > o['calf_l'].head_local.z
    perna = 'thigh' if curta else 'calf'
    for nome, materiais, conta, pai, filtro in (
        ('camisa', ('jaqueta', 'painel', 'camiseta', 'manga', 'azul', 'faixa'), camisa, 'pelvis', lambda p: True),
        ('perna_l', ('calca',), PERNA, f'{perna}_l', lambda p: p.x > 0.01),
        ('perna_r', ('calca',), PERNA, f'{perna}_r', lambda p: p.x < -0.01),
    ):
        faces, ids = _faixa(corpo, materiais, filtro)
        if nome == 'camisa':  # the sleeves stay with the arms
            ids = {i for i in ids if sum(w for b, w in pesos(i).items() if b in tronco) > 0.8} & costurado(me)
            faces = [f for f in faces if all(v in ids for v in f)]
        barra = min(co[i].z for i in ids)
        alto = ALTURA['camisa' if nome == 'camisa' else 'perna']
        orla = [i for i in ids if co[i].z < barra + 0.03]
        meio = sum((co[i] for i in orla), Vector()) / len(orla)
        if conta > CAMISA:  # middle of the outline, not the mean: the points crowd at one side and pulled it there
            larga = [i for i in ids if co[i].z < barra + 0.12]  # the lowest points alone may all be on one side
            meio = Vector([(min(co[i][k] for i in larga) + max(co[i][k] for i in larga)) / 2 for k in range(3)])
        fatia = 2 * math.pi / conta
        fenda = nome == 'camisa' and bool(corpo.get('fenda'))
        # With a vent there is one bone at each side of it, instead of one in the middle that ties both.
        ang = lambda p, meio=meio, vira=fatia / 2 if fenda else 0.0: (math.atan2(p.x - meio.x, -(p.y - meio.y)) - vira) % (2 * math.pi)
        for k in range(conta):
            perto = [i for i in orla if abs((ang(co[i]) - k * fatia + math.pi) % (2 * math.pi) - math.pi) < fatia / 2]
            if not perto:  # an uneven hem ends higher on this side: its own lowest points
                setor = sorted((i for i in ids if abs((ang(co[i]) - k * fatia + math.pi) % (2 * math.pi) - math.pi) < fatia / 2), key=lambda i: co[i].z)
                perto = [i for i in setor if co[i].z < co[setor[0]].z + 0.03]
            if not perto:  # an open coat has no cloth there at all: the closest edge carries that bone
                perto = sorted(orla, key=lambda i: abs((ang(co[i]) - k * fatia + math.pi) % (2 * math.pi) - math.pi))[:6]
            lugar = sum((co[i] for i in perto), Vector()) / len(perto)
            soma = {}
            for i in perto:
                for b, w in pesos(i).items():
                    soma[b] = soma.get(b, 0) + w
            total = sum(soma.values())
            fora = Vector((lugar.x - meio.x, lugar.y - meio.y, 0)).normalized()
            _pontos[f'pano_{nome}_{k}'] = (lugar, fora, {b: w / total for b, w in soma.items()})
            ossos.append((f'pano_{nome}_{k}', pai, lugar))
        partes.append((nome, BVHTree.FromPolygons(co, faces), barra, alto, ang, fatia, conta))
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for nome, pai, lugar in ossos:
        b = rig.data.edit_bones.new(nome)
        b.head, b.tail = lugar, lugar + Vector((0, 0, 0.03))
        b.parent = rig.data.edit_bones[pai]
    bpy.ops.object.mode_set(mode='OBJECT')
    grupos = {nome: corpo.vertex_groups.new(name=nome) for nome, _, _ in ossos}
    por_nome = {g.name: g for g in corpo.vertex_groups}
    usa = lambda *m: {v for p in me.polygons if me.materials[p.material_index].name in m for v in p.vertices}
    do_corpo = usa('pele', 'legging') - usa('calca', 'jaqueta', 'painel', 'camiseta')  # a shared point goes with the cloth, or it stays behind as a spike
    outro = {'camisa': usa('calca'), 'perna_l': usa('jaqueta', 'painel', 'camiseta'), 'perna_r': usa('jaqueta', 'painel', 'camiseta')}  # a cloth does not pull the other
    mexidos = 0
    for i, p in enumerate(co):
        if i in do_corpo:
            continue
        for nome, arvore, barra, alto, ang, fatia, conta in partes:
            if i in outro[nome] or not barra - 0.01 < p.z < barra + alto:
                continue
            # The cloth itself and what is sewn on it: trims, stitches and stripes lie on its surface.
            if arvore.find_nearest(p, 0.012)[0] is None:
                continue
            x = max(0.0, min(1.0, 1 - (p.z - barra) / alto))
            peso = 0.92 * x * x * (3 - 2 * x)
            if peso < 0.01:
                break
            antigos = sorted(pesos(i).items(), key=lambda t: -t[1])
            fica = sum(w for _, w in antigos[:2]) or 1.0
            for n, (b, w) in enumerate(antigos):  # glTF keeps four bones for each vertex
                if n < 2:
                    por_nome[b].add([i], w / fica * (1 - peso), 'REPLACE')
                else:
                    por_nome[b].remove([i])
            a = ang(p) / fatia
            k, r = int(a) % conta, a - int(a)
            if nome == 'camisa' and corpo.get('fenda') and k == conta - 1:
                r = 1.0 if p.x > 0 else 0.0
            grupos[f'pano_{nome}_{k}'].add([i], peso * (1 - r), 'REPLACE')
            grupos[f'pano_{nome}_{(k + 1) % conta}'].add([i], peso * r, 'REPLACE')
            mexidos += 1
            break
    print(f'PANO {len(ossos)} ossos, {mexidos} vertices')


def _limitar(d, fora):
    """Soft stop: the hem swings free a little and never goes through the body."""
    r = d.dot(fora)
    lado = d - fora * r
    macio = lambda v, m: m * math.tanh(v / m)
    r = macio(r, FORA) if r > 0 else macio(r, DENTRO)
    if lado.length > 1e-6:
        lado = lado * (macio(lado.length, LADO) / lado.length)
    if lado.z < 0:
        lado.z = macio(lado.z, 0.006)
    # Sliding along the body it also opens: the hips are wider right below the hem.
    return fora * (r + 0.4 * lado.length) + lado


def _na_canela(rig, leva, p):
    """Kneeling, the back of a long coat lies on the shin that goes back, instead of being cut by it."""
    soma, cima = Vector(), Vector((0, 0, 1))
    for l in 'lr':
        b = rig.data.bones[f'calf_{l}']
        m = leva[f'calf_{l}']
        a, eixo = m @ b.head_local, (m.to_3x3() @ (b.tail_local - b.head_local)).normalized()
        deitada = max(0.0, 1 - abs(cima.dot(eixo)) * 1.6)
        r = p - a
        t = r.dot(eixo)
        if not deitada or t < -0.05 or t > b.length:
            continue
        r -= eixo * t
        livre = CANELA ** 2 - r.x ** 2 - r.y ** 2 if abs(r.x) < CANELA else 0
        falta = math.sqrt(livre) - r.z if livre > 0 else 0
        if falta > 0:
            soma = max(soma, cima * min(falta, 0.2) * deitada * min(1.0, (t + 0.05) / 0.05), key=lambda v: v.length)
    return soma


def _na_coxa(rig, leva, lugar, fora, p, n):
    """How far the hem of the shirt is carried by a raised thigh: it rides up and lies on it, instead of
    letting the leg come through. Never closer to the axis of the thigh than it is standing."""
    soma = Vector()
    for l in 'lr':
        a, b = rig.data.bones[f'thigh_{l}'].head_local, rig.data.bones[f'calf_{l}'].head_local
        eixo = (b - a).normalized()
        r0 = lugar - a
        raio = min(COXA, (r0 - eixo * r0.dot(eixo)).length)
        m = leva[f'thigh_{l}']
        a, eixo = m @ a, m.to_3x3() @ eixo
        r = p - a
        ao_longo = r.dot(eixo)
        if ao_longo < -0.02:
            continue
        cima = leva['pelvis'].to_3x3() @ Vector((0, 0, 1))
        sobe = cima - eixo * cima.dot(eixo) + n * max(0.0, -cima.dot(eixo)) * 0.5
        sobe = (sobe - eixo * sobe.dot(eixo)).normalized()
        r -= eixo * ao_longo
        c = r.dot(sobe)
        livre = raio * raio - (r.length_squared - c * c)
        if livre > 0 and c < math.sqrt(livre):
            k = min(1.0, (ao_longo + 0.02) / 0.04)
            falta = sobe * (math.sqrt(livre) - c) * k
            if falta.length > soma.length:
                soma = falta
    if soma.length > 1e-6:
        soma *= SOBE * math.tanh(soma.length / SOBE) / soma.length
    return soma


def balancar(rig, acoes, lacos):
    cena, sub = bpy.context.scene, 6
    dt = 1 / FPS / sub
    for acao in acoes:
        rig.animation_data.action = acao
        ultimo = int(acao.frame_range[1])
        quadros = []
        for q in range(ultimo + 1):
            cena.frame_set(q)
            leva = {b.name: b.matrix @ b.bone.matrix_local.inverted() for b in rig.pose.bones if not b.name.startswith('pano_')}
            quadro = {}
            for nome, (lugar, fora, pesos) in _pontos.items():
                p, n = Vector(), Vector()
                for b, w in pesos.items():
                    p += w * (leva[b] @ lugar)
                    n += w * (leva[b].to_3x3() @ fora)
                n = n.normalized()
                if nome.startswith('pano_camisa'):
                    p += _na_coxa(rig, leva, lugar, fora, p, n)
                    if _pontos_fenda:
                        p += _na_canela(rig, leva, p)
                quadro[nome] = (p, n, leva[rig.data.bones[nome].parent.name])
            quadros.append(quadro)
        laco = acao.name in lacos
        maior = 0.0
        for nome in _pontos:
            jeito = JEITO['camisa' if nome.startswith('pano_camisa') else 'perna']
            ritmo, freio, inercia = RITMO * jeito['ritmo'], FREIO * jeito['freio'], INERCIA * jeito['inercia']
            alvo = [q[nome][0] for q in quadros]
            n = len(alvo)
            pega = (lambda i: alvo[i % (n - 1)]) if laco else (lambda i: alvo[max(0, min(n - 1, i))])
            d, v, saida = Vector(), Vector(), {}
            for i in range((3 if laco else 1) * (n - 1) + 1):  # a loop runs until it repeats itself
                q = i % (n - 1) if laco else i
                saida[q] = _limitar(d, quadros[q][nome][1])
                empurra = (pega(i + 1) - 2 * pega(i) + pega(i - 1)) * FPS * FPS
                if empurra.length > 60:
                    empurra *= 60 / empurra.length
                a, b = VENTO.get(acao.name, (1, 0))
                ar = SOPRO if a <= q <= b else Vector()
                for _ in range(sub):
                    v += (ar - empurra * inercia - d * ritmo ** 2 - v * 2 * freio * ritmo) * dt
                    d += v * dt
            if laco:
                saida[n - 1] = saida[0]
            pb = rig.pose.bones[nome]
            pb.rotation_mode = 'QUATERNION'
            rest = pb.bone.matrix_local
            for q in range(n):
                p, _, pai = quadros[q][nome]
                pb.location = ((pai @ rest).inverted() @ Matrix.Translation(p + saida[q])).to_translation()
                pb.keyframe_insert('location', frame=q)
                maior = max(maior, saida[q].length)
        print(f'PANO {acao.name}: ate {maior * 100:.1f} cm')
