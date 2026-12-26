"""What every real bey shares (D-088): materials, bit chip, weight disk, engine gear and baked occlusion.
M = materials: corpo, motor, zamac, aco, adesivo_<name>."""
import math
import os

import bpy
import numpy as np

from pecas import Peca, arco, circulo, girar, retangulo, suave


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


def fundicao(saida, n=512):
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


def plano(p, c, k):
    """Photo pixels → millimeters around the axis."""
    return [((x - c[0]) * k, (c[1] - y) * k) for x, y in p]


def uv_de(meio, k, sinal=1):
    return lambda co: ((co[0] / k / meio + 1) / 2, (co[1] * sinal / k / meio + 1) / 2)


dobro = lambda meio: meio + girar(meio, 180)


def fazer_chip(F, M):
    c = F['chip']
    k, (z0, z1), zg = c['mm_px'], c['z'], c['z_gancho']
    p, r, rs = Peca('chip'), c['raio'] * k, c['raio_adesivo'] * k
    p.torno([(0, z0), (r - 0.3, z0), (r, z0 + 0.3), (r, z1 - 0.35), (r - 0.1, z1 - 0.1), (r - 0.35, z1), (rs + 0.25, z1), (rs + 0.05, z1 - 0.08), (rs, z1 - 0.3), (0, z1 - 0.3)], M['corpo'], 128)
    giro = math.radians(c.get('giro_arte', 0))  # the art may be turned in relation to the arms
    uv = lambda q: uv_de(128, k)((q[0] * math.cos(giro) + q[1] * math.sin(giro), q[1] * math.cos(giro) - q[0] * math.sin(giro)))
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.26, M['adesivo_chip'], uv)
    w, (r0, r1, abre) = c['meia_largura'] * k, c['gancho']
    for lado in (0, 180):
        p.placa(girar(retangulo(4, r0 * k + 0.6, -w, w), lado), z0, z1 - 0.75, M['corpo'], (), 0.2)
        p.placa(girar(retangulo(r * 0.9, r + 1.1, -w * 0.96, w * 0.96), lado), z0, z1 - 0.45, M['corpo'], (), 0.2)
        aba = arco(r1 * k, -abre, abre, 2) + arco((r0 + 2) * k, abre * 1.02, -abre * 1.02, 2)
        p.placa(girar(aba, lado), z1 - 1.3, zg, M['corpo'], (), 0.4, 3)
        p.placa(girar(retangulo(r0 * k - 0.4, r0 * k + 0.9, -w * 0.6, w * 0.6), lado), z0 - 1.2, z1 - 1, M['corpo'], (), 0.2)
        for s in (-1, 1):  # catches that hold the chip to the ring
            p.placa(girar(circulo(0.75, 24, (157 * k, s * (w + 0.62))), lado), z0, z1 - 0.55, M['corpo'], (), 0.3)
    return p.juntar(0)


def fazer_disco(F, M):
    d = F['disco']
    c, k, (z0, z1) = d['centro'], d['mm_px'], d['z']
    e = d.get('recuo', 0.5)  # how much thinner the inner flange is, on each side
    p, px = Peca('disco'), lambda q: plano(q, c, k)
    pinos = [(x, y, r * k, rf * k) for (r, rf), (x, y) in ((t[2:], px([t[:2]])[0]) for t in d['meio_pinos'])]
    pinos += [(-x, -y, r, rf) for x, y, r, rf in pinos]
    ocos = [circulo(rf, 32, (x, y)) for x, y, _, rf in pinos]
    furos = [suave(px(f), 3, 55) for f in d.get('meio_furos', [])]
    furos += [girar(f, 180) for f in furos]
    vao = dobro(px(d['meio_vao']))
    p.placa(suave(dobro(px(d['meio_contorno'])), 4, 14), z0, z1, M['zamac'], [circulo(d['raio_rebaixo'] * k, 128)], 0.4)
    p.placa(circulo((d['raio_rebaixo'] + 14) * k, 96), z0 + e, z1 - e, M['zamac'], [suave(vao, 3, 30), *furos, *ocos], 0.2)
    for (x, y, r, _), oco in zip(pinos, ocos):
        p.placa(circulo(r, 40, (x, y)), z0 + e - 0.1, z1 - e + 0.15, M['zamac'], [oco], 0.15)
    return p.juntar(d['giro'] if 'giro' in d else -math.degrees(math.atan2(pinos[0][1], pinos[0][0])))


def fazer_motor(F, M):
    m = F['motor']
    p = Peca('motor')
    (zi, zp), (c0, c1), (t0, t1), (s0, s1) = m['z_ponta'], m['z_colar'], m['z_tambor'], m['z_tampa']
    rp, rc, rt, rs, rg = (m[f'raio_{n}'] for n in ('ponta', 'colar', 'tambor', 'tampa', 'garra'))
    p.torno([(0, zi), (1.0, zi), (1.12, zi + 0.1), (1.15, zi + 0.6), (rp - 0.35, zi + 0.75), (rp, zi + 1.2), (rp, zp), (rp + 0.35, zp + 0.3), (0, zp + 0.3)], M['aco'], 64)
    p.torno([(0, c0), (3.3, c0), (3.6, c0 + 0.25), (3.6, c0 + 0.9), (0, c0 + 0.9)], M['aco'], 64)
    # The collar turns with the spring: two notches where the clutch bites.
    dente = lambda r, r2: dobro(arco(r, 12, 160) + arco(r2, 164, 188))
    p.placa(dente(rc, rc - 1.3), c0 + 0.5, c1, M['aco'], [], 0.35)
    p.placa(dente(rc - 0.5, rc - 1.5), c0 + 0.15, c0 + 1.2, M['aco'], [circulo(3.9, 48)], 0.15)
    if 'z_pescoco' in m:
        (n0, n1), rn = m['z_pescoco'], m['raio_pescoco']
        p.torno([(0, n0), (rn - 0.2, n0), (rn, n0 + 0.2), (rn, n1), (0, n1)], M['motor'], 72)
    p.torno([(0, t0), (rt - 0.8, t0), (rt - 0.3, t0 + 0.35), (rt - 0.3, t0 + 3), (rt, t0 + 3.1), (rt, t0 + 4.4), (rt - 0.25, t0 + 4.5), (rt - 0.25, t1), (rt - 0.7, t1 + 0.35), (0, t1 + 0.35)], M['motor'], 96)
    garra = lambda r, r2, meia, em: [q for g in em for q in arco(r2, g - 360 / len(em) + meia + 4, g - meia - 4) + arco(r, g - meia, g + meia)]
    p.placa(garra(rg, rt - 0.1, 13, (45, 135, 225, 315)), t1 + 0.7, t1 + 1.55, M['motor'], (), 0.25)
    p.placa(garra(rs + 0.15, rs - 0.75, 32, (0, 120, 240)), t1, s1 - 0.12, M['motor'], (), 0.2)
    p.torno([(0, s1 - 0.3), (rs - 0.9, s1 - 0.3), (rs - 0.9, s1 - 0.12), (rs - 1.0, s1), (0, s1)], M['motor'], 96)
    if 'adesivo_motor' in M:
        p.adesivo(circulo(rs - 1.05, 72), s1 + 0.02, M['adesivo_motor'], uv_de(128, (rs - 1.05) / 124))
    p.torno([(0, s1), (0.75, s1), (0.7, s1 + 0.12), (0.4, s1 + 0.25), (0, s1 + 0.28)], M['corpo'], 32)
    for lado in (0, 180):  # wings that lock in the channel of the base
        p.placa(girar(retangulo(rt - 1.2, m['asa'], -2.6, 2.6), lado), t0 + 1.0, t0 + 2.3, M['motor'], (), 0.25)
        p.placa(girar(retangulo(rt - 1.2, m['asa'] - 0.3, -0.65, 0.65), lado), t0 + 2, t0 + 5.4, M['motor'], (), 0.2)
        p.placa(girar(retangulo(m['asa'] - 1.1, m['asa'] + 0.05, -2.65, 2.65), lado), t0 + 0.95, t0 + 3.4, M['motor'], (), 0.25)
        for s in (-1, 1):
            p.torno([(0, t0 + 0.75), (0.5, t0 + 0.75), (0.75, t0 + 0.95), (0.75, t0 + 1.2), (0, t0 + 1.2)], M['aco'], 24, girar([(m['asa'] - 1.5, s * 1.6)], lado)[0])
    return p.juntar(m.get('giro', F['base']['giro']))


def assar(obs, saida, lado=1024):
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
