"""Standard launcher, the same for every character; only the colors change (D-061).

Own design (D-076): one straight bar. The fist closes over the back end, palm down; the bey hangs
under the other end, and the toothed ripcord comes out of that tip, pulled by a loop. Built of cut plates
with sharp edges (`mecanica.py`, D-083).
Meters, bar along Y with the tip at -Y, back of the hand at +Z and the origin in the fist. Materials: `lancador` (body),
`lancador_detalhe` (trim and loop), `grafite` (dark parts) and `metal`.

Preview, with the bey: blender -b --python lancador.py -- out.png "#body" "#trim" "#bey" "#bey_trim" [from below: 1]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from mecanica import CORES, engrenagem, espelhado, mover, parafuso, placa, poligono, quinas, recuar, vazada, virar  # noqa: E402


BEY = Vector((0, -0.118, -0.034))  # docked bey
PONTA = -0.158  # tip of the bar, where the ripcord comes out
ALCA = Vector((0, -0.206, 0.005))  # pull loop
REGUA = 0.25  # ripcord (D-080): from the loop to its free end, which docked lies hidden inside the bar


def _caixa(meio, pos, rot_x=0.0, chanfro=0.003):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*meio, 1)), verts=bm.verts)
    if chanfro:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=chanfro, segments=1, affect='EDGES')
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)) @ Matrix.Rotation(math.radians(rot_x), 4, 'X'), verts=bm.verts)
    return bm


def _regua(dentes=16):
    """Ripcord: one stiff flat strip with teeth along one edge."""
    ini, fim = ALCA.y + 0.014, ALCA.y + REGUA
    passo = (fim - ini) / dentes
    borda = [(-0.0032, fim), (-0.0032, ini)]
    for i in range(dentes):
        borda += [(0.0052, ini + passo * i), (0.0026, ini + passo * (i + 0.8))]
    bm = bmesh.new()
    a, b = ([bm.verts.new((x, y, ALCA.z + z)) for x, y in borda] for z in (-0.0017, 0.0017))
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(borda)):
        j = (i + 1) % len(borda)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return bm


def _alca_reta(centro, raio, tubo):
    """Pull loop: a frame with cut corners and a square section, on the plane of the winder."""
    x, y = 1.25 * raio, 0.8 * raio
    k = 0.42
    fora = [(x, -y * k), (x, y * k), (x * (1 - k * 0.6), y), (-x * (1 - k * 0.6), y), (-x, y * k), (-x, -y * k), (-x * (1 - k * 0.6), -y), (x * (1 - k * 0.6), -y)]
    bm, n = bmesh.new(), len(fora)
    # Section with chamfers, wider than tall: (outward, up) in shares of the tube.
    secao = ((1, -0.45), (1, 0.45), (0.55, 0.9), (-0.55, 0.9), (-1, 0.45), (-1, -0.45), (-0.55, -0.9), (0.55, -0.9))
    aneis = [[bm.verts.new(Vector(centro) + Vector((p[0], p[1], b * tubo))) for p in recuar(fora, -a * tubo)] for a, b in secao]
    for a, b in zip(aneis, aneis[1:] + aneis[:1]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


# Outlines seen from above, right half, from the back to the tip.
CHASSI = [(0.0140, -0.040), (0.0165, -0.046), (0.0165, -0.056), (0.0222, -0.066), (0.0222, -0.082), (0.0198, -0.086), (0.0198, -0.094),
          (0.0240, -0.101), (0.0240, -0.130), (0.0190, -0.139), (0.0190, -0.146), (0.0125, -0.156)]
MOLDURA = [(0.0125, -0.036), (0.0185, -0.047), (0.0185, -0.060), (0.0245, -0.071), (0.0245, -0.086), (0.0212, -0.091), (0.0212, -0.099),
           (0.0245, -0.104), (0.0245, -0.122), (0.0160, -0.141), (0.0085, -0.146)]
CAPA = [(0.0070, -0.041), (0.0145, -0.050), (0.0145, -0.062), (0.0205, -0.073), (0.0205, -0.084), (0.0172, -0.089), (0.0172, -0.101),
        (0.0205, -0.107), (0.0205, -0.119), (0.0125, -0.136), (0.0045, -0.139)]


def _capa(y):
    """Light cover with real cuts: the well of the winder, two windows on the gears, the rack and the screws."""
    cy = y + 0.002
    janela = lambda s: [(x * s, b) for x, b in ((0.0082, -0.0700), (0.0128, -0.0700), (0.0172, -0.0765), (0.0172, -0.0830), (0.0140, -0.0858), (0.0082, -0.0858))][::s]
    calha = espelhado([(0.0026, -0.0485), (0.0054, -0.0520), (0.0054, -0.0905), (0.0026, -0.0940)])
    furos_parafuso = [(s * x, b) for x, b in ((0.0102, -0.0572), (0.0122, -0.0938)) for s in (1, -1)]
    furos = [([(px, py + cy) for px, py in poligono(16, 0.0152)], 0.0062), (janela(1), 0.0060), (janela(-1), 0.0060), (calha, 0.0044)]
    furos += [([(px + a, py + b) for px, py in poligono(8, 0.0029, 22.5)], 0.0020) for a, b in furos_parafuso]
    capa, fundos = vazada(espelhado(CAPA), furos, 0.0110, 0.0182, 0.0020)
    z = 0.0182
    itens = [('lancador_corpo', 'lancador', capa)] + [(f'lancador_capa_fundo{i}', 'grafite', f) for i, f in enumerate(fundos)]
    # In the well: spoked wheel, hexagon with its own recess and the axle.
    raios_ = [([(math.cos(a) * r, math.sin(a) * r) for a, r in ((g - 0.36, 0.0076), (g + 0.36, 0.0076), (g + 0.28, 0.0112), (g - 0.28, 0.0112))], 0.0026) for g in (2 * math.pi * i / 6 for i in range(6))]
    roda, fr = vazada(engrenagem(18, 0.0146, 0.0129, 0.5), raios_, z - 0.0060, z - 0.0012, 0.0005)
    hexa, fh = vazada(poligono(6, 0.0074), [(poligono(6, 0.0050), 0.0018)], z - 0.0030, z + 0.0018, 0.0009)
    itens += [('lancador_roda', 'metal', mover(roda, (0, cy, 0)))] + [(f'lancador_roda_fundo{i}', 'grafite', mover(f, (0, cy, 0))) for i, f in enumerate(fr)]
    itens += [('lancador_placa', 'lancador_detalhe', mover(hexa, (0, cy, 0))), ('lancador_placa_fundo', 'grafite', mover(fh[0], (0, cy, 0))),
              ('lancador_eixo', 'metal', mover(placa(poligono(6, 0.0032, 30), z - 0.0004, z + 0.0026, 0.0007, 0), (0, cy, 0)))]
    for s in (1, -1):  # gears behind the windows
        itens.append((f'lancador_engrenagem{s}', 'metal', mover(placa(engrenagem(11, 0.0052, 0.0040, 0.5), z - 0.0058, z - 0.0026, 0.0005, 0), (s * 0.0122, -0.0785, 0))))
        itens.append((f'lancador_engrenagem_eixo{s}', 'lancador_detalhe', mover(placa(poligono(6, 0.0020), z - 0.0030, z - 0.0014, 0.0004, 0), (s * 0.0122, -0.0785, 0))))
    for i in range(9):  # rack that the ripcord drives, at the bottom of the channel
        itens.append((f'lancador_cremalheira{i}', 'metal' if i % 2 else 'lancador_detalhe', _caixa((0.0040, 0.0013, 0.0011), (0, -0.0546 - 0.0042 * i, z - 0.0032), 0, 0.0004)))
    for k, (a, b) in enumerate(furos_parafuso):
        itens += [(f'lancador_parafuso{k}_{m}', m, bm) for m, bm in parafuso((a, b, z - 0.0019), 0.0022)]
    # Raised frames around the windows and dashes of the scale.
    for s in (1, -1):
        for i in range(4):
            itens.append((f'lancador_escala{s}{i}', 'lancador_detalhe', _caixa((0.0010, 0.0004, 0.0004), (s * 0.0072, -0.0610 - 0.0021 * i, z + 0.0001), 0, 0)))
    return itens


def _barriga(y):
    """Underside: chassis with pockets crossed by ribs, and the bulge that holds the bey."""
    bolso = lambda s: [(x * s, b) for x, b in ((0.0030, -0.0600), (0.0128, -0.0600), (0.0180, -0.0685), (0.0180, -0.0800), (0.0030, -0.0800))][::s]
    chassi, fundos = vazada([(-a, b) for a, b in espelhado(CHASSI)], [(bolso(1), 0.0070), (bolso(-1), 0.0070)], -0.0036, 0.0098, 0.0022)
    itens = [('lancador_chassi', 'lancador_detalhe', virar(chassi))] + [(f'lancador_bolso{i}', 'grafite', virar(f)) for i, f in enumerate(fundos)]
    for s in (1, -1):
        for i in range(3):
            itens.append((f'lancador_viga{s}{i}', 'lancador_detalhe', mover(_caixa((0.0088, 0.0008, 0.0026), (0, 0, 0), 0, 0.0003), (s * 0.0102, -0.0645 - 0.0058 * i, -0.0062), s * (24 if i % 2 else -24))))
        itens += [(f'lancador_parafuso_baixo{s}_{m}', m, virar(bm)) for m, bm in parafuso((-s * 0.0100, -0.0530, 0.0097), 0.0024)]
    furos = [([(math.cos(a + d) * r, math.sin(a + d) * r) for d, r in ((-0.22, 0.0200), (0.22, 0.0200), (0.18, 0.0228), (-0.18, 0.0228))], 0.0022) for a in (math.radians(45 * i + 22.5) for i in range(8))]
    bojo, fundos = vazada(poligono(8, 0.0262, 0), furos, 0.0070, 0.0128, 0.0016)
    itens += [('lancador_bojo', 'lancador_detalhe', mover(virar(bojo), (0, y, 0)))] + [(f'lancador_bojo_fundo{i}', 'grafite', mover(virar(f), (0, y, 0))) for i, f in enumerate(fundos)]
    return itens


def _pontas():
    """Mouth with the slot the ripcord comes out of, and the cap of the grip with its bolt in a well."""
    de_frente = lambda bm, y: mover(mover(bm, graus=90, eixo='X'), (0, y, 0))  # local Z looks out of the tip
    corte = lambda x, z: [(x, -z * 0.5), (x, z * 0.5), (x * 0.72, z), (-x * 0.72, z), (-x, z * 0.5), (-x, -z * 0.5), (-x * 0.72, -z), (x * 0.72, -z)]
    boca, fb = vazada(corte(0.0138, 0.0092), [([(0.0068, 0.0022), (0.0068, 0.0078), (-0.0068, 0.0078), (-0.0068, 0.0022)], 0.0080)], 0, 0.0150, 0.0022)
    itens = [('lancador_boca', 'grafite', de_frente(boca, PONTA + 0.0118)), ('lancador_boca_fundo', 'grafite', de_frente(fb[0], PONTA + 0.0118)),
             ('lancador_bico', 'lancador_detalhe', placa(espelhado([(0.0112, -0.1440), (0.0128, -0.1490), (0.0096, PONTA - 0.0025)]), 0.0086, 0.0116, 0.0011, 0)),
             ('lancador_bico_risco', 'metal', placa(espelhado([(0.0052, -0.1475), (0.0040, -0.1555)]), 0.0112, 0.0122, 0.0003, 0))]
    tampa, ft = vazada(corte(0.0152, 0.0130), [(poligono(6, 0.0076, 30), 0.0040)], 0, 0.0100, 0.0026)
    atras = lambda bm: mover(mover(bm, graus=-90, eixo='X'), (0, 0.0555, 0))
    itens += [('lancador_fundo', 'grafite', atras(tampa)), ('lancador_fundo_poco', 'metal', atras(ft[0])),
              ('lancador_fundo_parafuso', 'lancador', atras(placa(poligono(6, 0.0046), 0.0060, 0.0090, 0.0009, 0)))]
    return itens


def pecas():
    """[(name, material, bmesh)] of the whole launcher."""
    y = BEY.y
    par = lambda nome, mat, faz: [(f'{nome}{i}', mat, faz(s)) for i, s in enumerate((1, -1))]
    lado = lambda pts, s: [(x * s, y_) for x, y_ in pts][::s]
    itens = [
        # Grip: straight block, cut corners; ribs, a side rail and a cap with a screw and an eyelet.
        ('lancador_cabo', 'lancador_detalhe', _caixa((0.0128, 0.058, 0.0106), (0, 0.002, 0), 0, 0.0032)),
        ('lancador_fundo_aro', 'lancador', _caixa((0.0146, 0.0014, 0.0124), (0, 0.0535, 0), 0, 0.0012)),
        ('lancador_gargalo', 'grafite', _caixa((0.0160, 0.0055, 0.0135), (0, -0.0425, 0.0005), 0, 0.0026)),
        ('lancador_gargalo_aro', 'lancador', _caixa((0.0166, 0.0013, 0.0140), (0, -0.0425, 0.0005), 0, 0.0010)),
        # Body: colored chassis, dark frame and light cover, each one cut in steps.
        ('lancador_moldura', 'grafite', placa(espelhado(MOLDURA), 0.0030, 0.0118, 0.0016)),
        # Under it: bulge and socket with the prongs that hold the bey.
        ('lancador_soquete', 'grafite', mover(placa(engrenagem(9, 0.0186, 0.0164, 0.6), -0.0178, -0.0110, 0.0009), (0, y, 0))),
        ('lancador_regua', 'lancador', _regua()),
        ('lancador_alca', 'lancador_detalhe', _alca_reta(ALCA, 0.017, 0.0046)),
        ('lancador_alca_no', 'grafite', _caixa((0.0068, 0.0052, 0.0046), ALCA + Vector((0, 0.0165, 0)), 0, 0.0014)),
    ]
    for i in range(6):  # ribs of the grip
        itens.append((f'lancador_nervura{i}', 'grafite', _caixa((0.0137, 0.0027, 0.0114), (0, -0.030 + 0.0135 * i, 0), 0, 0.0011)))
    itens += par('lancador_trilho', 'lancador', lambda s: _caixa((0.0009, 0.044, 0.0022), (s * 0.0133, 0.004, 0), 0, 0.0004))
    # Side fins, air intakes, panel cuts and the lever, on the same side as the thumb.
    itens += par('lancador_aleta', 'lancador', lambda s: placa(lado([(0.0225, -0.069), (0.0290, -0.079), (0.0290, -0.084), (0.0225, -0.088)], s), 0.0004, 0.0066, 0.0011))
    itens += par('lancador_aleta_b', 'lancador', lambda s: placa(lado([(0.0232, -0.108), (0.0282, -0.114), (0.0268, -0.126), (0.0220, -0.131)], s), 0.0004, 0.0066, 0.0011))
    for k in range(4):
        itens += par(f'lancador_entrada{k}_', 'grafite', lambda s, k=k: _caixa((0.0006, 0.0012, 0.0032), (s * 0.0223, -0.0685 - 0.0036 * k, -0.0035), 24, 0))
    itens.append(('lancador_trava', 'lancador', _caixa((0.0030, 0.0070, 0.0040), (0.0262, -0.0975, -0.0035), 0, 0.0014)))
    itens.append(('lancador_trava_base', 'grafite', _caixa((0.0030, 0.0095, 0.0028), (0.0222, -0.0975, -0.0035), 0, 0.0008)))
    itens += _capa(y) + _barriga(y) + _pontas()
    for i in range(3):  # prongs that hold the bey, with a hook at the end
        a = 120 * i + 90
        itens.append((f'lancador_garra{i}', 'metal', mover(_caixa((0.0022, 0.0034, 0.0052), (0.0125, 0, -0.0205), 0, 0.0008), (0, y, 0), a)))
        itens.append((f'lancador_gancho{i}', 'metal', mover(_caixa((0.0022, 0.0060, 0.0011), (0.0125, 0.0026, -0.0250), 0, 0.0004), (0, y, 0), a)))
    return itens


def _preview(png, corpo, detalhe, bey_='#ef7d2b', bey_detalhe='#1b7073', baixo=''):
    import bey
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cores = {'lancador': corpo, 'lancador_detalhe': detalhe, 'bey': bey_, 'bey_detalhe': bey_detalhe, **CORES}
    for i, (nome, mat, bm) in enumerate([*pecas(), *((n, m, mover(b, (0, BEY.y, 0))) for n, m, b in bey.pecas()), *((n, m, mover(b, (0.10, -0.03, 0.03))) for n, m, b in bey.pecas())]):
        for f in bm.faces:
            f.smooth = True
        quinas(bm)
        me = bpy.data.meshes.new(nome)
        bm.to_mesh(me)
        ob = bpy.data.objects.new(nome, me)
        ob.color = (*[(int(cores[mat][i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], 1)
        bpy.context.collection.objects.link(ob)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    alvo = Vector((0.03, -0.075, 0))
    cam.location = alvo + Vector((0.2, -0.2, -0.3 if baixo else 0.36))
    cam.rotation_euler = (alvo - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type, cam.data.ortho_scale, cam.data.clip_start = 'ORTHO', 0.27, 0.001
    cena = bpy.context.scene
    cena.camera = cam
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.color_type = 'OBJECT'
    cena.display.shading.show_cavity = True
    cena.display.shading.show_backface_culling = True  # as the game: a face turned inside out shows as a hole
    cena.display.shading.background_type, cena.display.shading.background_color = 'VIEWPORT', (0.5, 0.52, 0.56)
    cena.render.film_transparent = True
    cena.render.resolution_x = cena.render.resolution_y = 1400
    cena.render.filepath = png
    bpy.ops.render.render(write_still=True)
    soma = lambda itens: sum(len(f.verts) - 2 for _, _, bm in itens for f in bm.faces)
    print(f'LANCADOR {soma(pecas())} triangulos, BEY {soma(bey.pecas())}')


if __name__ == '__main__':
    _preview(*sys.argv[sys.argv.index('--') + 1:])
