"""Real bey, part by part, from the sheet traced over photos of the toy (D-088).

blender -b --python scripts/blender/beys/gerar.py -- <slug> <pasta de saída> [--render <pasta>]
"""
import json
import math
import os
import sys

import bpy
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from pecas import Peca, arco, circulo, girar, retangulo, suave  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
slug, saida = args[0], args[1]
F = json.load(open(os.path.join(AQUI, f'{slug}.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nome, cor, rug, metal=0.0, imagem=None, verniz=0.0, normal=None):
    m = bpy.data.materials.new(nome)
    if not m.node_tree:
        m.use_nodes = True
    nos, liga = m.node_tree.nodes, m.node_tree.links.new
    b = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*[(int(cor[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1)
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rug, metal
    if verniz:
        b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = verniz, 0.12
    if imagem:
        t = nos.new('ShaderNodeTexImage')
        t.image = imagem
        liga(t.outputs['Color'], b.inputs['Base Color'])
    if normal:
        t, nm = nos.new('ShaderNodeTexImage'), nos.new('ShaderNodeNormalMap')
        t.image = normal
        nm.inputs['Strength'].default_value = 0.3
        liga(t.outputs['Color'], nm.inputs['Color'])
        liga(nm.outputs['Normal'], b.inputs['Normal'])
    return m


def fundicao(n=512):
    """Cast zinc: fine grain, soft lumps and a few scratches, seamless (built in the frequency domain)."""
    rng = np.random.default_rng(7)
    fx, fy = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)
    f = np.hypot(fx, fy)
    ruido = lambda lo, hi: (lambda z: z / z.std())(np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * np.exp(-((np.log(np.maximum(f, 1)) - math.log((lo * hi) ** 0.5)) / math.log(hi / lo)) ** 2)).real)
    alto = ruido(40, 110) * 0.6 + ruido(4, 14) * 1.6
    gx, gy = np.roll(alto, -1, 1) - np.roll(alto, 1, 1), np.roll(alto, -1, 0) - np.roll(alto, 1, 0)
    v = np.dstack([-gx * 0.09, -gy * 0.09, np.ones_like(gx)])
    v /= np.linalg.norm(v, axis=2, keepdims=True)
    tom = np.clip(0.72 + ruido(3, 10) * 0.016 + ruido(50, 120) * 0.006, 0, 1)
    saidas = []
    for nome, rgb, dado in (('fundicao_normal', v * 0.5 + 0.5, True), ('fundicao_cor', np.dstack([tom * 0.985, tom, tom * 0.99]), False)):
        im = bpy.data.images.new(nome, n, n, is_data=dado)
        im.pixels.foreach_set(np.dstack([rgb, np.ones((n, n))]).astype(np.float32).ravel())
        im.filepath_raw, im.file_format = os.path.join(saida, f'{nome}.png'), 'PNG'
        im.save()
        saidas.append(im)
    return saidas


adesivo = {n: bpy.data.images.load(os.path.join(saida, f'adesivo-{n}.png')) for n in ('anel', 'chip', 'base', 'motor')}
grao, cor_zamac = fundicao()
BRANCO = material('plastico_branco', '#efece2', 0.3)
VERMELHO = material('plastico_vermelho', '#d8161a', 0.28)
ZAMAC = material('zamac', '#a3a7a6', 0.42, 1.0, cor_zamac, normal=grao)
ACO = material('ponta_metal', '#8f9594', 0.33, 1.0, normal=grao)
COLA = {n: material(f'adesivo_{n}', '#ffffff', 0.22, imagem=im) for n, im in adesivo.items()}


def plano(p, c, k):
    """Photo pixels → millimeters around the axis."""
    return [((x - c[0]) * k, (c[1] - y) * k) for x, y in p]


def uv_de(meio, k, sinal=1):
    return lambda co: ((co[0] / k / meio + 1) / 2, (co[1] * sinal / k / meio + 1) / 2)


dobro = lambda meio: meio + girar(meio, 180)


def fazer_anel():
    a = F['anel']
    c, k, (z0, z1) = a['centro'], a['mm_px'], a['z']
    px = lambda p: plano(p, c, k)
    p = Peca('anel')
    j0, j1 = a['janela']
    rj, ra, eixo = a['raio_janela'] * k, a['raio_assento'] * k, F['chip']['eixo']
    vao = dobro(arco(rj, j0, j1) + arco(ra, j1 + 1.5, 180 + j0 - 1.5))
    # The upper tier opens a channel for the arms of the bit chip.
    w, rf = (F['chip']['meia_largura'] + 5) * k, 238 * k
    g = lambda r: math.degrees(math.asin(w / r))
    canal = dobro(arco(rj, j0, j1) + arco(ra + 0.2, j1 + 2, 180 + eixo - g(ra)) + arco(rf, 180 + eixo - g(rf), 180 + eixo + g(rf)) + arco(ra + 0.2, 180 + eixo + g(ra), 180 + j0 - 2))
    todos = [suave(px(s), 2) for l in a['adesivos'].values() for s in l]
    todos += [girar(s, 180) for s in todos]
    rebaixo = 0.3
    p.placa(suave(dobro(px(a['meio_contorno'])), 2), z0, z1 - 1.0, BRANCO, [vao], 0.35)
    alto = suave(dobro(px(a['meio_alto'])), 2)
    p.placa(alto, z1 - 1.6, z1 - rebaixo, BRANCO, [canal], 0.04, 1)
    p.placa(alto, z1 - rebaixo - 0.2, z1, BRANCO, [canal, *todos], 0.06, 1)
    for s in todos:
        p.adesivo(s, z1 - rebaixo + 0.03, COLA['anel'], uv_de(370, k))
    # Machined details beside each yellow eye.
    for lado in (0, 180):
        for d in ([[745, 197], [760, 187], [772, 197], [795, 189], [801, 196], [776, 208], [761, 199], [749, 207]], [[790, 172], [800, 172], [806, 181], [797, 184]],
                  [[466, 345], [478, 342], [486, 352], [478, 362], [466, 358]], [[470, 316], [480, 322], [490, 338], [482, 340], [468, 326]]):
            p.placa(girar(px(d), lado), z1 - 0.2, z1 + 0.14, BRANCO, (), 0.1, 1)
    return p.juntar(-eixo)


def fazer_chip():
    c = F['chip']
    k, (z0, z1), zg = c['mm_px'], c['z'], c['z_gancho']
    p, r, rs = Peca('chip'), c['raio'] * k, c['raio_adesivo'] * k
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], BRANCO, 128)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, COLA['chip'], uv_de(128, k))
    w, (r0, r1, abre) = c['meia_largura'] * k, c['gancho']
    for lado in (0, 180):
        p.placa(girar(retangulo(4, r0 * k + 0.6, -w, w), lado), z0, z1 - 0.75, BRANCO, (), 0.2)
        p.placa(girar(retangulo(r * 0.9, r + 1.1, -w * 0.96, w * 0.96), lado), z0, z1 - 0.45, BRANCO, (), 0.2)
        aba = arco(r1 * k, -abre, abre, 2) + arco((r0 + 2) * k, abre * 1.02, -abre * 1.02, 2)
        p.placa(girar(aba, lado), z1 - 1.3, zg, BRANCO, (), 0.4, 3)
        p.placa(girar(retangulo(r0 * k - 0.4, r0 * k + 0.9, -w * 0.6, w * 0.6), lado), z0 - 1.2, z1 - 1, BRANCO, (), 0.2)
        for s in (-1, 1):  # catches that hold the chip to the ring
            p.placa(girar(circulo(0.75, 24, (157 * k, s * (w + 0.62))), lado), z0, z1 - 0.55, BRANCO, (), 0.3)
    return p.juntar(0)


def fazer_disco():
    d = F['disco']
    c, k, (z0, z1) = d['centro'], d['mm_px'], d['z']
    p, px = Peca('disco'), lambda q: plano(q, c, k)
    pinos = [(x, y, r * k, rf * k) for (r, rf), (x, y) in ((t[2:], px([t[:2]])[0]) for t in d['meio_pinos'])]
    pinos += [(-x, -y, r, rf) for x, y, r, rf in pinos]
    ocos = [circulo(rf, 32, (x, y)) for x, y, _, rf in pinos]
    furos = [suave(px(f), 3, 55) for f in d['meio_furos']]
    furos += [girar(f, 180) for f in furos]
    vao = dobro(px(d['meio_vao']))
    p.placa(suave(dobro(px(d['meio_contorno'])), 4, 14), z0, z1, ZAMAC, [circulo(272 * k, 128)], 0.4)
    p.placa(circulo(286 * k, 96), z0 + 0.5, z1 - 0.5, ZAMAC, [suave(vao, 3, 30), *furos, *ocos], 0.2)
    for (x, y, r, _), oco in zip(pinos, ocos):
        p.placa(circulo(r, 40, (x, y)), z0 + 0.4, z1 - 0.35, ZAMAC, [oco], 0.15)
    return p.juntar(-math.degrees(math.atan2(pinos[0][1], pinos[0][0])))


def fazer_motor():
    m = F['motor']
    p = Peca('motor')
    (_, zp), (c0, c1), (t0, t1), (s0, s1) = m['z_ponta'], m['z_colar'], m['z_tambor'], m['z_tampa']
    rp, rc, rt, rs, rg = (m[f'raio_{n}'] for n in ('ponta', 'colar', 'tambor', 'tampa', 'garra'))
    p.torno([(0, 0), (1.0, 0), (1.12, 0.1), (1.15, 0.6), (rp - 0.35, 0.75), (rp, 1.2), (rp, zp), (rp + 0.35, zp + 0.3), (0, zp + 0.3)], ACO, 64)
    p.torno([(0, c0), (3.3, c0), (3.6, c0 + 0.25), (3.6, c0 + 0.9), (0, c0 + 0.9)], ACO, 64)
    # The collar turns with the spring: two notches where the clutch bites.
    dente = lambda r, r2: dobro(arco(r, 12, 160) + arco(r2, 164, 188))
    p.placa(dente(rc, rc - 1.3), c0 + 0.5, c1, ACO, [], 0.35)
    p.placa(dente(rc - 0.5, rc - 1.5), c0 + 0.15, c0 + 1.2, ACO, [circulo(3.9, 48)], 0.15)
    p.torno([(0, t0), (rt - 0.8, t0), (rt - 0.3, t0 + 0.35), (rt - 0.3, t0 + 3), (rt, t0 + 3.1), (rt, t0 + 4.4), (rt - 0.25, t0 + 4.5), (rt - 0.25, t1), (rt - 0.7, t1 + 0.35), (0, t1 + 0.35)], VERMELHO, 96)
    garra = lambda r, r2, meia, em: [q for g in em for q in arco(r2, g - 360 / len(em) + meia + 4, g - meia - 4) + arco(r, g - meia, g + meia)]
    p.placa(garra(rg, rt - 0.1, 13, (45, 135, 225, 315)), t1 + 0.7, t1 + 1.55, VERMELHO, (), 0.25)
    p.placa(garra(rs + 0.15, rs - 0.75, 32, (0, 120, 240)), t1, s1 - 0.12, VERMELHO, (), 0.2)
    p.torno([(0, s1 - 0.3), (rs - 0.9, s1 - 0.3), (rs - 0.9, s1 - 0.12), (rs - 1.0, s1), (0, s1)], VERMELHO, 96)
    p.adesivo(circulo(rs - 1.05, 72), s1 + 0.02, COLA['motor'], uv_de(128, (rs - 1.05) / 124))
    p.torno([(0, s1), (0.75, s1), (0.7, s1 + 0.12), (0.4, s1 + 0.25), (0, s1 + 0.28)], BRANCO, 32)
    for lado in (0, 180):  # wings that lock in the channel of the base
        p.placa(girar(retangulo(rt - 1.2, m['asa'], -2.6, 2.6), lado), t0 + 1.0, t0 + 2.3, VERMELHO, (), 0.25)
        p.placa(girar(retangulo(rt - 1.2, m['asa'] - 0.3, -0.65, 0.65), lado), t0 + 2, t0 + 5.4, VERMELHO, (), 0.2)
        p.placa(girar(retangulo(m['asa'] - 1.1, m['asa'] + 0.05, -2.65, 2.65), lado), t0 + 0.95, t0 + 3.4, VERMELHO, (), 0.25)
        for s in (-1, 1):
            p.torno([(0, t0 + 0.75), (0.5, t0 + 0.75), (0.75, t0 + 0.95), (0.75, t0 + 1.2), (0, t0 + 1.2)], ACO, 24, girar([(m['asa'] - 1.5, s * 1.6)], lado)[0])
    return p.juntar(F['base']['giro'])


def fazer_base():
    b = F['base']
    k, (z0, z1) = b['mm_px'], b['z']
    # Traced from below: the photo's y already points the right way when seen from above.
    mm = lambda q: [(x * k, y * k) for x, y in q]
    p = Peca('base')
    f, rb = b['furo'] * k, b['corpo'] * k
    dentro = rb - 2.3
    p.torno([(f, z0 + 4.8), (f, z0 + 0.5), (f + 0.25, z0 + 0.25), (f + 1.05, z0 + 0.25), (f + 1.2, z0 + 0.05), (f + 1.5, z0), (12.25, z0), (12.8, z0 + 0.2), (13.2, z0 + 0.7), (13.35, z0 + 1.4), (13.4, z0 + 2.7), (13.4, z0 + 4.8)], BRANCO, 128)
    fenda = [q for g in range(0, 360, 90) for q in arco(14.7, g - 33.5, g + 33.5) + arco(14.0, g + 34.2, g + 35.4) + arco(14.7, g + 36.1, g + 53.9) + arco(14.0, g + 54.6, g + 55.8)]
    p.placa(fenda, z0 + 2.4, z0 + 4.6, BRANCO, [circulo(12.6, 96)], 0.25)
    p.placa(circulo(rb, 128), z0 + 4.4, z1 - 0.1, BRANCO, [circulo(dentro, 96)], 0.4)
    p.placa(circulo(rb - 0.1, 128), z0 + 4.3, z0 + 5.2, BRANCO, [circulo(12.6, 96)], 0.3)
    uv = uv_de(350, k, -1)
    for g in range(0, 360, 90):
        cola = girar(suave(mm(b['adesivo_lamina']), 3), g)
        lam = girar(suave(mm(b['lamina_grande']), 3), g)
        p.placa(lam, z1 - 2.5, z1, BRANCO, (), 0.4)
        p.placa(lam, z1 - 2.8, z1 - 2.3, BRANCO, [cola], 0.08, 1)
        p.adesivo(cola, z1 - 2.53, COLA['base'], uv, True)
        p.placa(girar(suave(mm(b['lamina_pequena']), 3), g), z1 - 2.75, z1, BRANCO, (), 0.5, 3)
        r0, r1, r2 = (r * k for r in b['adesivo_anel'])
        q = arco(r1, 192, 257) + [(-26 * k, -r2), (-24 * k, -r0)] + arco(r0, 260, 186) + [(-r2, -10 * k)]
        p.adesivo(girar(q, g), z0 - 0.02, COLA['base'], uv, True)
    caixa = lambda q, e=0: retangulo(*(v * k for v in q))
    for lado in (0, 180):
        x0, x1, y0, y1 = b['caixa_grande']
        p.placa(girar(caixa((228, x1, y0, y1)), lado), z0 + 4.4, z1 - 0.5, BRANCO, (), 0.35)
        p.placa(girar(caixa(b['tampa_grande']), lado), z0 + 2.3, z0 + 4.7, BRANCO, (), 0.35)
        p.placa(girar(caixa(b['caixa_pequena']), lado), z0 + 2.3, z0 + 4.3, BRANCO, (), 0.35)
        x0, x1, y0, y1 = b['caixa_pequena']
        for e in range(3):  # ribs under the small cover
            t = x0 + 8 + e * (x1 - x0 - 16) / 3
            p.placa(girar(caixa((t + 2, t + (x1 - x0 - 16) / 3 - 2, y0 + 3, y1)), lado), z0 + 4.0, z0 + 6.0, BRANCO, (), 0.3)
        for x, y in b['rebites'] + b['rebites_pequenos']:
            p.torno([(0, z0 + 1.9), (0.35, z0 + 1.92), (0.65, z0 + 2.1), (0.75, z0 + 2.45), (0, z0 + 2.45)], BRANCO, 24, girar([(x * k, y * k)], lado)[0])
        for s in (-1, 1):  # rails for the wings of the engine gear
            p.placa(girar(retangulo(8.2, rb - 1.5, s * 3.6 - 0.45, s * 3.6 + 0.45), lado), z0 + 4, z1 - 2.6, BRANCO, (), 0.2)
            p.placa(girar(retangulo(-0.45, 0.45, 10.5, dentro + 0.4), s * 38 + lado), z0 + 4, z1 - 3.2, BRANCO, (), 0.2)
    return p.juntar(b['giro'])


def assar(obs, lado=1024):
    """Contact shadow of each part alone, in one shared atlas: it holds assembled and exploded."""
    im = bpy.data.images.new('oclusao', lado, lado, is_data=True)
    grupo = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    grupo.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    bpy.ops.object.select_all(action='DESELECT')
    for ob in obs.values():
        ob.data.uv_layers.new(name='AO').active = True
        ob.select_set(True)
    bpy.context.view_layer.objects.active = next(iter(obs.values()))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    for m in bpy.data.materials:
        nos, liga = m.node_tree.nodes, m.node_tree.links.new
        t, uv, g = nos.new('ShaderNodeTexImage'), nos.new('ShaderNodeUVMap'), nos.new('ShaderNodeGroup')
        t.image, uv.uv_map, g.node_tree = im, 'AO', grupo
        liga(uv.outputs[0], t.inputs[0])
        liga(t.outputs['Color'], g.inputs['Occlusion'])
        nos.active = t
    cena = bpy.context.scene
    cena.render.engine, cena.cycles.samples = 'CYCLES', 64
    cena.world = cena.world or bpy.data.worlds.new('ao')
    cena.world.light_settings.distance = 4.0
    for n, ob in obs.items():
        for q in obs.values():
            q.hide_render = q is not ob
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type='AO', margin=4, use_clear=False)
    for ob in obs.values():
        ob.hide_render = False
        ob.data.uv_layers.active = ob.data.uv_layers['UVMap']
    im.filepath_raw, im.file_format = os.path.join(saida, 'oclusao.png'), 'PNG'
    im.save()


obs = {n: f() for n, f in (('chip', fazer_chip), ('anel', fazer_anel), ('disco', fazer_disco), ('motor', fazer_motor), ('base', fazer_base))}
for n, ob in obs.items():
    ob.data.calc_loop_triangles()
    v = np.array([q.co for q in ob.data.vertices])
    print(f'PECA {n}: diâmetro {2 * np.hypot(v[:, 0], v[:, 1]).max():.1f} mm, altura {np.ptp(v[:, 2]):.1f} mm, {len(ob.data.loop_triangles)} triângulos')
assar(obs)
if '--render' in args:
    from conferir import conferir
    conferir(obs, args[args.index('--render') + 1])
for ob in obs.values():  # millimeters → meters
    ob.data.transform(__import__('mathutils').Matrix.Scale(0.001, 4))
bpy.ops.object.select_all(action='DESELECT')
for ob in obs.values():
    ob.select_set(True)
alvo = os.path.join(saida, f'{slug}.glb')
bpy.ops.export_scene.gltf(filepath=alvo, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False)
print(f'EXPORTADO {alvo}')
