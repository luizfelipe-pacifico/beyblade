# Body stage (D-115): the character without clothes, in plain white sports shorts, to judge proportions, muscles, face and hair before
# any cloth is made. The shorts are a separate layer over the whole skin, which is how the clothes are going to be.
import math

import bmesh

import detalhe

SHORT = '#f4f4f2'
ATE = 0.3  # how much of the thigh stays bare, from the knee up


def ficha(cfg):
    """The same sheet without a single piece of clothing."""
    cfg = {**cfg, 'cores': {**cfg['cores'], 'calca': SHORT}}
    cfg['traje'] = {'manga': -0.95, 'bermuda': ATE, 'gola': {'ribana': True, 'altura': 0}, 'punho': False, 'estojo': False, 'canela_nua': True}
    return cfg


def vestir_short(bm, osso, ordem, ctx):
    """Muscles on the bare skin, then the shorts: a copy of the skin of the hips, eased off the body and smoothed."""
    pele, calca = (ordem.index(n) for n in ('pele', 'calca'))
    ossos_ = ('pelvis', 'spine_01', 'thigh_l', 'thigh_r')
    cintura = ctx['barra_jaqueta'] + 0.012
    barras = {x: ctx['barra_da_perna'](x) for x in (-1, 1)}
    na_coxa = lambda v: (osso(v) or '').startswith(('thigh_', 'calf_'))
    cortes = [((0, 0, cintura), lambda v: osso(v) in ossos_ + ('spine_02',))]
    cortes += [((0, 0, barras[x]), lambda v, x=x: v.co.x * x > 0 and na_coxa(v)) for x in (-1, 1)]
    for f in bm.faces:
        f.material_index, f.smooth = pele, True
    da_mao = {}  # asked millions of times: the bone of a point does not change while it is cut

    def maos(f):
        for v in f.verts:
            if v not in da_mao:
                da_mao[v] = (osso(v) or '').startswith(('hand_', 'thumb', 'index', 'middle', 'ring', 'pinky'))
            if da_mao[v]:
                return True
        return False
    for limite in (0.014, 0.011):
        finas = [e for e in bm.edges if e.calc_length() > limite and not any(maos(f) for f in e.link_faces)]
        bmesh.ops.subdivide_edges(bm, edges=finas, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        soltos = [v for v in bm.verts if not v.is_boundary and not any(maos(f) for f in v.link_faces)]
        bmesh.ops.smooth_vert(bm, verts=soltos, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    detalhe.musculos(bm, osso, lambda f: ordem[f.material_index], ctx)
    bm.normal_update()
    # The lines between the muscles are also hollows, a couple of millimeters deep: the color alone did not read.
    tronco, pernas = detalhe.sombra_dos_musculos(ctx), sombra_das_pernas(ctx)
    fundo = {v: (pernas if na_coxa(v) else tronco)(v.co) for v in bm.verts if not any(maos(f) for f in v.link_faces)}
    for v, f in fundo.items():
        raso = 0.2 if (osso(v) or '').startswith(('upperarm_', 'lowerarm_')) else 0.4  # carved deeper, a thin arm showed veins and the chest broke into patches of light
        v.co -= v.normal * 0.0035 * raso * ctx['porte']['definicao'] * f
    for ponto, filtro in cortes:
        faces = [f for f in bm.faces if all(filtro(v) for v in f.verts)]
        geom = list(dict.fromkeys([e for f in faces for e in f.edges])) + list(dict.fromkeys([v for f in faces for v in f.verts])) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=ponto, plane_no=(0, 0, 1))
    bm.normal_update()

    def coberta(f):
        m = f.calc_center_median()
        return all((osso(v) or '').startswith(('pelvis', 'spine_0', 'thigh_', 'calf_')) for v in f.verts) and barras[1 if m.x > 0 else -1] < m.z < cintura
    pano = [f for f in bm.faces if coberta(f)]
    novas = [g for g in bmesh.ops.duplicate(bm, geom=pano)['geom'] if isinstance(g, bmesh.types.BMFace)]
    vs = list(dict.fromkeys(v for f in novas for v in f.verts))
    for f in novas:
        f.material_index = calca
    for v in vs:
        abre = max(0.0, min(1.0, (ctx['quadril'] - v.co.z) / (ctx['quadril'] - barras[1])))
        v.co += v.normal * (0.017 + 0.016 * abre)
    # Plain loose cloth: it bridges what is under it and never draws the body (D-115), also over a thick thigh.
    dentro = [v for v in vs if not v.is_boundary]
    for _ in range(140):
        bmesh.ops.smooth_vert(bm, verts=dentro, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    # The skin well inside the shorts is never seen: it goes, so it cannot come through.
    escondida = [f for f in pano if f.is_valid and all(barras[1 if v.co.x > 0 else -1] + 0.03 < v.co.z < cintura - 0.018 for v in f.verts)]
    bmesh.ops.delete(bm, geom=escondida, context='FACES')


def sombra_das_pernas(ctx):
    """How dark a point of the legs is (0 to 1): the parts of the quadriceps, the knee cap and the calf, always soft."""
    g = lambda v, meio, s: math.exp(-((v - meio) / s) ** 2)
    entre = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, (v - a) / (b - a))))
    quadros = [(n, detalhe.quadro_do_membro(ctx, f'{n}_{l}')) for n in ('thigh', 'calf') for l in 'lr']

    def sombra(p):
        for n, (a, eixo, comp, fr, la) in quadros:
            r = p - a
            t = r.dot(eixo) / comp
            r = r - eixo * r.dot(eixo)
            if not 0 <= t < 1 or not 1e-5 < r.length < 0.12 or r.dot(la) < -0.09:
                continue
            f, o = r.normalized().dot(fr), r.normalized().dot(la)
            if n == 'thigh':
                return min(1.0, entre(f, 0.1, 0.5) * (0.32 * g(o, 0.42, 0.13) * g(t, 0.62, 0.22) + 0.36 * g(o, -0.45 + 0.5 * (t - 0.7), 0.13) * g(t, 0.72, 0.18))
                           + 0.5 * g(t, 0.93, 0.03) * entre(f, 0.35, 0.8) + 0.25 * g(f, 0.0, 0.16) * entre(o, 0.2, 0.7) * g(t, 0.6, 0.25))
            return min(1.0, 0.45 * g(t, 0.075, 0.025) * entre(f, 0.35, 0.8) + 0.3 * g(f, 0.3, 0.15) * entre(-o, 0.0, 0.5) * g(t, 0.3, 0.17)
                       + entre(-f, 0.1, 0.5) * (0.35 * g(o, 0.0, 0.1) * g(t, 0.26, 0.14) + 0.35 * g(t, 0.5 + 0.12 * o, 0.05)))
        return 0.0
    return sombra
