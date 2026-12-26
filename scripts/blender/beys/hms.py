"""What the six Heavy Metal System beys share: bit protector, the three Circle disks and the Running Core that
goes through them. The ring of each one lives in its own file. x = arms of the chip."""
import math

from comum import uv_de
from draciel_f import horario
from pecas import Peca, arco, circulo, girar, retangulo

QUARTOS = (0, 90, 180, 270)
VOLTA = (0, 180)


def setor(r0, r1, a0, a1, passo=2):
    return horario(arco(r1, a0, a1, passo) + arco(r0, a1, a0, passo))


def paralelo(r0, r1, w):
    """Arc of ring with straight parallel sides, w to each side of the x axis."""
    s = lambda r: math.degrees(math.asin(w / r))
    return horario(arco(r1, -s(r1), s(r1), 2) + arco(r0, s(r0), -s(r0), 2))


def fazer_chip(F, M):
    c, mat = F['chip'], M.get('chip', M['corpo'])
    (z0, z1), r, rs, rc, w, za = c['z'], c['raio'], c['raio_adesivo'], c['raio_centro'], c['meia_largura'], c['z_aro']
    p = Peca('chip')
    # Middle disk with the sticker, low outer rim and four slots between them.
    p.torno([(0, z0), (rc - 0.2, z0), (rc, z0 + 0.2), (rc, z1 - 0.3), (rc - 0.3, z1), (rs + 0.2, z1), (rs, z1 - 0.12), (rs, z1 - 0.25), (0, z1 - 0.25)], mat, 112)
    p.adesivo(circulo(rs - 0.03, 96), z1 - 0.21, M['adesivo_chip'], lambda co: uv_de(128, rs / 128)(girar([co[:2]], -c['giro_arte'])[0]))
    ri = rc + (r - rc) * 0.36
    fendas = [horario(girar(setor(rc - 0.1, ri, 24, 156, 3), g)) for g in VOLTA]
    p.placa(circulo(r, 128), za - 1.6, za, mat, fendas, 0.3, 3)
    for g in VOLTA:
        rot = lambda q: horario(girar(q, g))
        p.placa(rot(retangulo(rc - 1.0, r + 0.12, -w, w)), z0 + 0.3, z1 + c['sobe'], mat, (), 0.35, 3)
        p.placa(rot(retangulo(rc - 0.4, r - 0.9, -w * 0.7, w * 0.7)), z0 - 1.2, z0 + 1, mat, (), 0.2)
        p.placa(horario(girar(retangulo(rc - 0.4, ri + 0.15, -w * 0.9, w * 0.9), g + 90)), z0 + 0.3, za + 0.35, mat, (), 0.2)
    return p.juntar()


def fazer_disco(F, M):
    """Circle Wide, Balance or Heavy: thick rim, hub with four teeth and three slanted spokes."""
    d, mat = F['disco'], M['disco']
    (z0, z1), r, ra = d['z'], d['raio'], d['raio_aro']
    rh, rv, rd = d['cubo']
    h0, h1 = d['z_cubo']
    p = Peca('disco')
    p.torno([(ra + 0.5, z0), (r - 0.7, z0), (r - 0.15, z0 + 0.25), (r, z0 + 0.8), (r, z1 - 0.8), (r - 0.15, z1 - 0.25), (r - 0.7, z1), (ra + 0.5, z1), (ra + 0.1, z1 - 0.2), (ra, z1 - 0.6), (ra, z0 + 0.6), (ra + 0.1, z0 + 0.2)], mat, 160)
    meia = d['dente']
    vao = horario([q for g in QUARTOS for q in arco(rv, g - 45 + meia, g + 45 - meia, 3) + arco(rd, g + 45 - meia + 2, g + 45 + meia - 2, 3)])
    p.placa(circulo(rh, 112), h0, h1, mat, [vao], 0.3, 3)
    w, inclina, giro = d['raio_barra']
    for g in (0, 120, 240):
        # The spoke leaves the hub and reaches the rim turned `inclina` degrees from the radius.
        m = (rh + ra) / 2
        barra = [(m + x, y) for x, y in girar(retangulo(-(ra - rh) / 2 - 1.3, (ra - rh) / 2 + 1.1, -w, w), inclina)]
        p.placa(horario(girar(barra, g + giro)), h0 + 0.5, h1 - 0.3, mat, (), 0.3, 2)
    return p.juntar(d.get('giro', 0))


def fazer_nucleo(F, M):
    n, mat = F['nucleo'], M.get('nucleo', M['corpo'])
    (z0, z1), r, ra = n['z_tambor'], n['raio_tambor'], n['raio_asa']
    p = Peca('nucleo')
    if 'ponta' in n:
        p.torno([tuple(q) for q in n['ponta']], M['ponta'], 72)
    p.torno([tuple(q) for q in n['corpo']] + [(r - 0.35, z0), (r, z0 + 0.35), (r, z1 - 0.3), (r - 0.3, z1), (0, z1)], mat, 96)
    for g in QUARTOS:
        rot = lambda q: horario(girar(q, g))
        w, z = n['meia_asa'], z0 + n.get('sobe_asa', 0)
        # Tall rib and, under it, the wide lug that locks below the teeth of the disk.
        p.placa(rot(paralelo(r - 0.8, ra - 0.25, w * 0.62)), z + 0.9, z1 - n['desce_asa'], mat, (), 0.25, 2)
        p.placa(rot(paralelo(r - 0.8, ra, w)), z + 0.35, z + 1.9, mat, (), 0.3, 3)
        if g % 180 == 0:
            p.placa(rot(paralelo(r - 0.8, r + 0.75, w * 0.6)), z1 - 1.7, z1 - 0.15, mat, (), 0.25, 2)
    if 'adesivo_nucleo' in M:
        p.adesivo(circulo(r - 0.6, 72), z1 + 0.02, M['adesivo_nucleo'], uv_de(128, (r - 0.6) / 128))
    return p.juntar(n.get('giro', 0))


def parafuso(p, M, x, y, z, r=1.25):
    """Screw head seen from below, in its sunk collar."""
    p.torno([(r, z + 0.4), (r, z), (r + 0.15, z - 0.15), (r + 0.5, z - 0.15), (r + 0.65, z), (r + 0.65, z + 0.4)], M['disco'], 32, (x, y))
    p.torno([(0, z + 0.05), (r * 0.5, z + 0.07), (r - 0.05, z + 0.25), (r, z + 0.5), (0, z + 0.5)], M['aco'], 28, (x, y))
    for g in (0, 90):
        p.placa([(x + a, y + b) for a, b in girar(retangulo(-r * 0.55, r * 0.55, -0.13, 0.13), g)], z + 0.01, z + 0.12, M['sombra'], (), 0.02, 1)
