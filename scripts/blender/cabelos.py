"""Hairstyles (D-084). Each style returns the locks of a head: (name, x of the root, angle of the root,
tip, width, looseness). Root: side offset and degrees over the head (0 front, 90 top, 180 back). Tip in
head half widths from the ear at eye height: x = left, y = back, z = up. `cabelo` in personagens-3d.json
picks the style and may replace any of its tables, or add single locks in `mechas`."""
import math

from mathutils import Vector

# Combed over to the left, from a parting on the right: only the top stands, and the back leans to the
# right. Offsets measured on the approved turnaround of the pilot.
VARRIDO = {
    'leque': ((38, 1.95, -0.05), (43, 2.4, 0.25), (50, 2.7, 1.05), (58, 2.35, 1.75), (67, 2.0, 2.3), (76, 1.3, 2.85), (86, 0.65, 2.75),
              (96, 0.0, 2.5), (106, -0.6, 2.75), (116, -1.25, 2.6), (127, -1.45, 2.05), (138, -2.05, 1.3), (148, -2.1, 0.15), (157, -1.55, -1.0)),
    'varre': (1.25, 1.35, 1.3, 1.0, 0.75, 0.2, -0.35, 0.35, -0.75, -1.05, -1.3, -1.5, -1.45, -1.2),
    # Locks that fall over the ear, the front one longer.
    'quedas': ((28, 1.35, -1.25), (45, 0.95, -0.6), (62, 0.7, -0.95), (84, 0.1, -0.45), (106, -0.35, -0.85), (128, -0.95, -0.55), (146, -1.35, -1.0)),
    # Rows of shingles that follow the skull in to the nape; hanging straight, they hid its curve.
    'nuca': ((128, 0.55, 1.95), (146, -0.02, 1.76), (162, -0.55, 1.42), (176, -0.98, 1.06)),
    # Fringe swept off the forehead: root x and angle, then tip x, forward, up.
    'franja': ((-0.4, 36, 0.35, 2.15, 0.62), (-0.1, 34, 0.75, 2.05, 0.22), (0.25, 34, 1.05, 1.9, -0.1), (0.6, 33, 1.3, 1.6, -0.5)),
}


def _nuca(filas, larg=0.72):
    for fila, (g, up, sai) in enumerate(filas):
        for j in range(6):
            x = -0.66 + 0.32 * j + 0.16 * (fila % 2)
            yield f'nuca{fila}{j}', max(-0.7, min(1.0, x)), g, Vector((x * 1.22, sai - 0.35 * x * x * 0.6, up + 0.12 * (-1) ** j)), larg, 0.36


def varrido(p):
    t = {**VARRIDO, **p}
    junta = p.get('agrupa', 0.0)  # tips lean to the one of their pair: fewer and bigger points in the outline
    if junta:
        par = lambda v, i: v[i] + (v[i - i % 2] - v[i]) * junta if i % 2 else v[i]
        t['leque'] = [(g, par([l[1] for l in t['leque']], i), par([l[2] for l in t['leque']], i)) for i, (g, _, _) in enumerate(t['leque'])]
        t['varre'] = [par(t['varre'], i) for i in range(len(t['varre']))]
    for i, ((g, fr, up), vx) in enumerate(zip(t['leque'], t['varre'])):
        arco = max(0.0, vx) * 0.12
        yield f'crista{i}', (-0.45, -0.22, -0.34)[i % 3], g, Vector((vx, -fr, up)), 0.62, 0.5 + arco
        meio = g + 5
        abre = 0.42 if vx > 0 else 0.75
        yield f'meio{i}', (0.3, 0.0, 0.16)[i % 3], meio, Vector((vx + abre, -fr * 0.93, up * 0.9 - 0.06)), 0.7, 0.5 + arco
        yield f'lado{i}', (0.52, 0.8, 0.66)[i % 3], meio, Vector((max(1.3, vx + 2 * abre * 0.75) + (0, 0.25, 0.12)[i % 3], -fr * 0.82, up * (0.72, 0.5, 0.62)[i % 3] - 0.1)), 0.68, 0.5
    for i, (g, fr, up) in enumerate(t['quedas']):
        yield f'queda{i}', 0.98, g, Vector((1.32 + 0.14 * (i % 2), -fr, up)), 0.62, 0.42
    yield from _nuca(t['nuca'])
    for i, (x, g, tx, fr, up) in enumerate(t['franja']):
        yield f'franja{i}', x, g, Vector((tx, -fr, up)), 0.54, 0.45


def espetado(p):
    """Spikes that leave the head all around, longer at the top. `comprimento` 1 = half a head."""
    k, sobe = p.get('comprimento', 1.0), p.get('sobe', 0.45)
    for i, g in enumerate(range(34, 166, 12)):
        for j in range(6):
            x = -0.9 + 0.36 * j + (0.18 if i % 2 else 0.0) - 0.09
            a = math.radians(g)
            alto = math.sqrt(max(0.05, 1 - (x / 1.06) ** 2))
            fora = Vector((x * 1.05, -math.cos(a) * alto * 1.25, math.sin(a) * alto * 1.35))
            longo = (0.62 + 0.4 * math.sin(a) * alto) * k * (1 + 0.16 * (-1) ** (i + j))
            yield f'espeto{i}{j}', max(-0.98, min(0.98, x)), g, fora + (fora.normalized() + Vector((0, 0, sobe))) * longo, 0.6, 0.35
    for s in (-1, 1):
        for i, (g, fr, up) in enumerate(((34, 1.25, -0.75), (58, 0.75, -0.35), (86, 0.0, -0.3), (114, -0.65, -0.4), (140, -1.2, -0.6))):
            yield f'costeleta{s}{i}', s * 0.98, g, Vector((s * (1.28 + 0.1 * (i % 2)), -fr, up)), 0.56, 0.4
    yield from _nuca(p.get('nuca', VARRIDO['nuca'][1:]))
    for i, x in enumerate((-0.62, -0.32, 0.0, 0.32, 0.62)):
        yield f'franja{i}', x, 35, Vector((x * 1.5 + 0.12, -1.95 + 0.5 * abs(x), 0.55 - 0.35 * abs(x) + 0.12 * (-1) ** i)), 0.5, 0.45


def caido(p):
    """Straight hair that falls around the head. `comprimento` 1 ends at the jaw; `franja` false opens the forehead."""
    k = p.get('comprimento', 1.0)
    for i, g in enumerate((48, 62, 76, 90, 104, 118, 132, 146)):
        for s in (-1, 1):
            for j, x in enumerate((0.18, 0.55, 0.9)):
                a = math.radians(g)
                yield f'mecha{i}{s}{j}', s * x, g, Vector((s * (1.22 + 0.1 * j - 0.05 * (i % 2)), -math.cos(a) * 1.5, (0.55, 0.0, -0.75 * k)[j] - 0.12 * (i % 2) - (0.25 * k if g > 110 else 0))), 0.66, 0.42
    yield from _nuca([(g, up * (k if up < 0 else 1), sai) for g, up, sai in VARRIDO['nuca']])
    if p.get('franja', True):
        for i, x in enumerate((-0.75, -0.45, -0.15, 0.15, 0.45, 0.75)):
            yield f'franja{i}', x * 0.8, 38, Vector((x * 1.35 + 0.08, -1.75 + 0.45 * abs(x), 0.32 - 0.3 * abs(x) + 0.08 * (-1) ** i)), 0.5, 0.4


def livre(p):
    """Only the locks written in `mechas`; `nuca` true adds the shingles of the nape."""
    if p.get('nuca'):
        yield from _nuca(p['nuca'] if isinstance(p['nuca'], list) else VARRIDO['nuca'])


ESTILOS = {'livre': livre, 'varrido': varrido, 'espetado': espetado, 'caido': caido}


def mechas(cfg):
    """All the locks of a character. `lado` -1 mirrors the style to the other side."""
    if cfg['estilo'] not in ESTILOS:
        raise SystemExit(f"cabelo.estilo desconhecido: {cfg['estilo']} (use {', '.join(ESTILOS)})")
    s = cfg.get('lado', 1)
    for nome, x, g, ponta, larg, solta in ESTILOS[cfg['estilo']](cfg):
        yield nome, x * s, g, Vector((ponta.x * s, ponta.y, ponta.z)), larg, solta
    if cfg.get('lado_raspado') and cfg.get('transicao'):
        # Short locks lying along the edge of the shaved side: long hair over bare scalp ended in a hard step.
        for i in range(9):
            g = 48 + 12 * i
            a = math.radians(g)
            yield f'curta{i}', -0.46 * s, g, Vector(((-0.86 - 0.05 * (i % 2)) * s, -math.cos(a) * 1.22 + 0.16, math.sin(a) * 1.08 + 0.02)), 0.3, 0.16
    for i, (x, g, px, fr, up, larg, *solta) in enumerate(cfg.get('mechas', ())):  # 7th: how far it swells before it bends, or the point [x, front, up] that pulls the arch
        yield f'extra{i}', x, g, Vector((px, -fr, up)), larg, (Vector((solta[0][0], -solta[0][1], solta[0][2])) if isinstance(solta[0], list) else solta[0]) if solta else 0.45
