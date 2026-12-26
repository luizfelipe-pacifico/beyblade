"""Wardrobe (D-087): pieces that a character sheet turns on by data. What is part of the body mesh (open
jacket, wide trousers, colored sleeves, skirt of a coat) is cut on the finished clothes; what is worn over it
(cap, collar, scarf, headband, belts, pockets) is built here and skinned by the caller."""
import math

import bmesh
from mathutils import Matrix, Vector

LADO = {'l': 1, 'r': -1}
LINHA_ = 0.005  # drawn line under a hem
suave = lambda v: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, v)))


def curva(tabela, t):
    if t <= tabela[0][0]:
        return tabela[0][1]
    for (a, x), (b, y) in zip(tabela, tabela[1:]):
        if t <= b:
            return x + (y - x) * suave((t - a) / (b - a))
    return tabela[-1][1]


def cortar(bm, filtro, ponto, normal):
    faces = [f for f in bm.faces if filtro(f)]
    geom = list(dict.fromkeys(e for f in faces for e in f.edges)) + list(dict.fromkeys(v for f in faces for v in f.verts)) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=ponto, plane_no=normal)


# --- Cut on the body mesh ---------------------------------------------------------------------------

def largar_calca(bm, osso, reg_vert, ctx, tabela):
    """Width of the trousers down the leg: [[share from hip to hem, times wider]]. Jeans, baggy, gathered."""
    quadril = ctx['quadril'] - 0.05
    eixo = {}
    for l in 'lr':
        a, b, c = ctx['osso'](f'thigh_{l}')[0], ctx['osso'](f'calf_{l}')[0], ctx['osso'](f'calf_{l}')[1]
        eixo[l] = lambda z, a=a, b=b, c=c: a.lerp(b, (a.z - z) / (a.z - b.z)) if z > b.z else b.lerp(c, min(1.2, (b.z - z) / (b.z - c.z)))
    for v in bm.verts:
        if reg_vert.get(v) != 'calca' or v.co.z > quadril:
            continue
        m = eixo['l' if v.co.x > 0 else 'r'](v.co.z)
        t = (quadril - v.co.z) / (quadril - ctx['barra_da_perna'](v.co.x))
        k = 1 + (max(1.0, curva(tabela, t)) - 1) * suave(t / 0.12)  # never under 1: tight trousers follow the leg, they do not thin it
        x = m.x + (v.co.x - m.x) * k
        v.co.x = math.copysign(max(0.004, x * math.copysign(1, v.co.x)), v.co.x)  # never over the other leg
        v.co.y = m.y + (v.co.y - m.y) * k


def abrir(bm, ordem, ctx, ab):
    """Jacket open at the front over a T-shirt: the strip in the middle becomes the shirt and sinks, and the two
    edges of the jacket get a thickness. `barra` and `topo`: half width of the opening at the hem and the neck."""
    ix = ordem.index
    cy = ctx['osso']('spine_03')[0].y
    z0, z1 = ctx['barra_jaqueta'] - ctx['queda'], ctx['gola']
    fundo = ab.get('fundo', 0.013)
    meia = lambda z: ab['barra'] + (ab['topo'] - ab['barra']) * (z - z0) / (z1 - z0)
    frente = lambda f: f.material_index in (ix('jaqueta'), ix('contorno'), ix('painel')) and (lambda m: m.y < cy - 0.02 and abs(m.x) < 0.13 and m.z > z0 - 0.012)(f.calc_center_median())
    for s in (1, -1):
        cortar(bm, frente, (s * ab['barra'], 0, z0), Vector((z1 - z0, 0, -s * (ab['topo'] - ab['barra']))).normalized())
    tira = [f for f in bm.faces if frente(f) and abs((m := f.calc_center_median()).x) < meia(m.z)]
    for f in tira:
        f.material_index = ix('camiseta')
    dentro = lambda f: f.material_index == ix('camiseta')
    borda = [e for e in bm.edges if len(e.link_faces) == 2 and dentro(e.link_faces[0]) != dentro(e.link_faces[1])
             and abs(abs(sum(v.co.x for v in e.verts) / 2) - meia(sum(v.co.z for v in e.verts) / 2)) < 0.004]
    bmesh.ops.split_edges(bm, edges=borda)
    topo = lambda z: suave((z1 + 0.01 - z) / 0.05)
    ponto, normal = plano_decote(ctx, ab)
    for v in dict.fromkeys(v for f in bm.faces if dentro(f) for v in f.verts):
        # Folds of the shirt: it hangs from the neck and piles up a little over the belt.
        h = suave((v.co.z - z0 - 0.01) / 0.05)
        if (v.co - ponto).dot(normal) < 0:  # skin: no folds
            h = 0.0
        v.co.y += 0.0015 * h * math.sin(v.co.z * 55 + 60 * abs(v.co.x + 0.012) + 9 * v.co.x) * suave((z1 - 0.05 - v.co.z) / 0.06)
        v.co.y += (0.004 + (fundo - 0.004) * suave((v.co.z - z0) / 0.07)) * topo(v.co.z)  # at the hem it lies on the trousers
    # The jacket stands off the shirt next to the opening, and its edge is a folded hem.
    frente_ = lambda v: v.link_faces and not any(dentro(f) for f in v.link_faces) and all(frente(f) for f in v.link_faces)
    for v in bm.verts:
        if frente_(v):
            v.co.y -= ab.get('solta', 0.006) * math.exp(-((abs(v.co.x) - meia(v.co.z)) / 0.03) ** 2) * topo(v.co.z)
    solta = [e for e in bm.edges if len(e.link_faces) == 1 and not dentro(e.link_faces[0]) and all(abs(abs(v.co.x) - meia(v.co.z)) < 0.004 and frente_(v) for v in e.verts)]
    for dx, dy in ((0.0015, -0.0028), (0.0035, 0.0015), (0.0005, fundo + 0.007)):
        novo = bmesh.ops.extrude_edge_only(bm, edges=solta)['geom']
        for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
            v.co += Vector((-math.copysign(dx, v.co.x), dy, 0))
        for f in (g for g in novo if isinstance(g, bmesh.types.BMFace)):
            f.material_index, f.smooth = ix('jaqueta'), True
            f.normal_update()
            if f.normal.dot(Vector((-math.copysign(1, f.calc_center_median().x), -1, 0))) < 0:
                f.normal_flip()
        vs = {g for g in novo if isinstance(g, bmesh.types.BMVert)}
        solta = [e for e in bm.edges if len(e.link_faces) == 1 and e.verts[0] in vs and e.verts[1] in vs]
    # The muscles under the shirt came out as stains in the flat shading: it is one even plane.
    miolo = [v for v in bm.verts if v.link_faces and all(dentro(f) for f in v.link_faces) and not v.is_boundary]
    for _ in range(30):
        bmesh.ops.smooth_vert(bm, verts=miolo, factor=0.5, use_axis_y=True)
    # Neckline of the shirt: above this slanted plane it is skin.
    cortar(bm, dentro, ponto, normal)
    for f in bm.faces:
        if dentro(f) and (f.calc_center_median() - ponto).dot(normal) < 0:
            f.material_index = ix('pele')
    bm.normal_update()


def plano_decote(ctx, ab):
    n = Vector((0, -0.72, -0.69)).normalized()
    return ctx['osso']('neck_01')[0] + n * ab.get('decote', 0.062), n


def corte_da_manga(ctx, lado, manga):
    """Plane where a sleeve above the elbow ends (point, normal out of the cloth) and whether it is an armhole.
    Measured along the upper arm: the forearm is bent, and its plane crossed the shoulder at an angle."""
    a, b = ctx['osso'](f'upperarm_{lado}')
    c, d = ctx['osso'](f'lowerarm_{lado}')
    if manga > -0.85:
        return b + (b - a) * manga * (d - c).length / (b - a).length, (b - a).normalized(), False
    return cava(ctx, lado, 0.012 + 0.05 * (1 + manga)), Vector((LADO[lado], 0, 0.12)).normalized(), True


def cava(ctx, lado, sai):
    a, _ = ctx['osso'](f'upperarm_{lado}')
    return a + Vector((LADO[lado] * sai, 0, 0))


AXILA = -0.075  # height of the armpit from the joint of the shoulder


def plano_da_cava(ctx, lado):
    """Where the sleeve is sewn to the trunk (point, normal to the sleeve): the change of color and the drawn seam are
    the same line, over the joint of the shoulder. The user marked it on the shirt of Max (D-107)."""
    raglan = ctx['traje'].get('raglan')
    if raglan:  # the sleeve goes up to the collar: from the armpit to the side of the neck
        a, s = ctx['osso'](f'upperarm_{lado}')[0], LADO[lado]
        baixo, alto = Vector((a.x - s * 0.004, a.y, a.z + AXILA)), Vector((s * raglan, a.y, ctx['gola']))
        d = alto - baixo
        return baixo + d * 0.45, Vector((s * d.z, 0, -s * d.x)).normalized()
    return cava(ctx, lado, 0.004), Vector((LADO[lado], 0, 0.12)).normalized()


def no_ombro(ctx, lado, co):
    """Where an armhole may cut: the arm and the corner of the shoulder, not the side of the chest."""
    a, _ = ctx['osso'](f'upperarm_{lado}')
    return co.x * LADO[lado] > a.x * LADO[lado] - 0.05 and co.z > a.z - 0.075


def vivo_da_cava(bm, ordem, ctx, manga):
    """Trim around an armhole, in the color `manga`."""
    ix = ordem.index
    for l in 'lr':
        ponto, normal, _ = corte_da_manga(ctx, l, manga)
        ponto = ponto - normal * (ctx['traje']['vivo_cava'] if isinstance(ctx['traje'].get('vivo_cava'), float) else 0.009)
        perto = lambda f, l=l: f.material_index in (ix('jaqueta'), ix('painel')) and no_ombro(ctx, l, f.calc_center_median())
        cortar(bm, perto, ponto, normal)
        for f in bm.faces:
            if perto(f) and (f.calc_center_median() - ponto).dot(normal) > 0:
                f.material_index = ix('manga')


def vivo_da_barra(bm, ordem, ctx, cor, alto, sob=0):
    """Trim along the hem of a coat: part of the cloth, so it bends with it when the legs open."""
    ix = ordem.index
    fim = ctx['barra_jaqueta'] - ctx['queda']
    perto = lambda f: f.material_index in (ix('jaqueta'), ix('painel')) and (lambda m: abs(m.x) < 0.24 and m.z < fim + alto + 0.05)(f.calc_center_median())
    cortar(bm, perto, (0, 0, fim + alto), Vector((0, 0, 1)))
    for f in bm.faces:
        if perto(f) and f.calc_center_median().z < fim + alto:
            f.material_index = ix(cor)
    if not sob:
        return
    # `sob`: it is not a trim but the shirt showing under a shorter jacket, whose hem stands off it.
    da_barra = lambda f: f.material_index == ix(cor)
    corte = [e for e in bm.edges if len(e.link_faces) == 2 and da_barra(e.link_faces[0]) != da_barra(e.link_faces[1]) and all(abs(v.co.z - fim - alto) < 0.002 for v in e.verts)]
    bmesh.ops.split_edges(bm, edges=corte)
    aba = {v for f in bm.faces if perto(f) and f.material_index == ix('jaqueta') for v in f.verts if not any(da_barra(g) for g in v.link_faces)}
    cy = ctx['osso']('spine_02')[0].y
    fora = lambda v: Vector((v.co.x, (v.co.y - cy) * 1.3, 0)).normalized()
    for v in aba:
        v.co += fora(v) * sob * (1 - suave((v.co.z - fim - alto) / 0.075))
    solta = [e for e in bm.edges if len(e.link_faces) == 1 and e.verts[0] in aba and e.verts[1] in aba and all(abs(v.co.z - fim - alto) < 0.002 for v in e.verts)]
    novo = bmesh.ops.extrude_edge_only(bm, edges=solta)['geom']  # turned in, so no edge of paper shows
    for v in (g for g in novo if isinstance(g, bmesh.types.BMVert)):
        v.co += Vector((0, 0, 0.004)) - fora(v) * (sob + 0.004)
    for f in (g for g in novo if isinstance(g, bmesh.types.BMFace)):
        f.material_index = ix('jaqueta')
        f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()


def recolorir_mangas(bm, ordem, osso, ctx):
    """Raglan or two-color jacket: the sleeves take the color `manga`."""
    ix = ordem.index
    for l in 'lr':
        a, b = ctx['osso'](f'upperarm_{l}')
        braco = (f'upperarm_{l}', f'lowerarm_{l}')
        ombro, eixo = plano_da_cava(ctx, l)
        do_braco = lambda f: any((osso(v) or '') in braco for v in f.verts) and f.calc_center_median().x * LADO[l] > abs(a.x) + 0.004
        if ctx['traje'].get('raglan'):  # below the armpit only the arm itself: a wide trunk took the color down its side
            onde = lambda f: (lambda m: m.x * LADO[l] > 0 and m.z > a.z + AXILA)(f.calc_center_median()) or do_braco(f)
        else:
            onde = lambda f: no_ombro(ctx, l, f.calc_center_median()) or all((osso(v) or '') in braco for v in f.verts)
        perto = lambda f: f.material_index in (ix('jaqueta'), ix('painel')) and onde(f)
        cortar(bm, perto, ombro, eixo)
        for f in bm.faces:
            if perto(f) and (f.calc_center_median() - ombro).dot(eixo) > 0 or ctx['traje'].get('raglan') and perto(f) and f.calc_center_median().z < a.z + AXILA:
                f.material_index = ix('manga')


def riscar(bm, vale, campo):
    """Cuts the faces in `vale` along the line where `campo` is zero."""
    novos = []
    for e in list({e for f in bm.faces if vale(f) for e in f.edges}):
        a, b = e.verts
        ca, cb = campo(a.co), campo(b.co)
        if (ca < 0) == (cb < 0) or min(abs(ca), abs(cb)) < 1e-5:
            continue
        x0, x1, p, q = 0.0, 1.0, a.co.copy(), b.co.copy()
        for _ in range(14):
            m = (x0 + x1) / 2
            x0, x1 = (m, x1) if (campo(p.lerp(q, m)) < 0) == (ca < 0) else (x0, m)
        novos.append(bmesh.utils.edge_split(e, a, (x0 + x1) / 2)[1])
    if novos:
        bmesh.ops.connect_verts(bm, verts=novos)


def _ribana(ctx):
    """Knitted collar cut on the shirt (`gola.ribana`: inner and outer radius in meters): both edges are where a ball
    around the base of the neck meets the cloth."""
    return ctx['osso']('neck_01')[0] + Vector((0, 0.012, 0.03)), ctx['traje']['gola']['ribana']


def campo_da_ribana(ctx, co, raio):
    """Negative inside the edge of that radius. With `gola.v` (how deep the point goes, in meters) the front is a V, as
    in the pattern of a shirt: two straight lines from the sides of the neck to a mitered point; the back stays round."""
    c, raios = _ribana(ctx)
    d, v = co - c, ctx['traje']['gola'].get('v')
    bola = d.length - raio
    if not v:
        return bola
    bico = abs(d.x) + max(0.0, -d.z) * raios[0] / v - raio
    return bola + (bico - bola) * suave(-d.y / 0.03)


def na_ribana(ctx, p):
    if not ctx['traje']['gola'].get('ribana'):
        return False
    return campo_da_ribana(ctx, p, _ribana(ctx)[1][1]) < 0


def gola_de_ribana(bm, ordem, ctx):
    ix = ordem.index
    c, (dentro, fora) = _ribana(ctx)
    pano = lambda f: f.material_index in (ix('jaqueta'), ix('painel'), ix('manga'), ix('contorno')) and (f.calc_center_median() - c).length < fora + 0.08
    if ctx['traje']['gola'].get('v'):  # a line down the middle, so that the point of the V is a real corner
        riscar(bm, lambda f: pano(f) and f.calc_center_median().y < c.y, lambda co: co.x)
    for raio in (fora, dentro):
        riscar(bm, pano, lambda co: campo_da_ribana(ctx, co, raio))
    for f in bm.faces:
        if pano(f):
            m = f.calc_center_median()
            if campo_da_ribana(ctx, m, fora) < 0:
                f.material_index = ix(ctx['traje'].get('gola_cor', 'manga')) if campo_da_ribana(ctx, m, dentro) > 0 else ix('pele')


def costura_da_ribana(co, ctx, por, tubo):
    """The rolled inner edge of the collar and the seam that joins it to the shirt."""
    c, raios = _ribana(ctx)
    mats = co.corpo.data.materials
    pano = {mats.find(n) for n in ('jaqueta', 'painel', 'manga', ctx['traje'].get('gola_cor', 'manga'))}
    n, aneis = 60, []
    for raio in raios:
        anel = []
        for i in range(n):
            g, melhor = 2 * math.pi * i / n, None
            for j in range(120):  # from straight down, deep in the trunk, to up beside the neck
                k = 0.15 + 2.0 * j / 119
                h = co.de_dentro(c, Vector((math.sin(g) * math.sin(k), -math.cos(g) * math.sin(k), -math.cos(k))), 0.4)
                if h[0] is not None and co.corpo.data.polygons[h[2]].material_index in pano and (melhor is None or abs(campo_da_ribana(ctx, h[0], raio)) < abs(campo_da_ribana(ctx, melhor[0], raio))):
                    melhor = h
            if melhor:
                anel.append(melhor)
        m = len(anel)
        for _ in range(4):
            anel = [h if i == 0 and ctx['traje']['gola'].get('v') else ((anel[i - 1][0] + 2 * h[0] + anel[(i + 1) % m][0]) / 4, *h[1:]) for i, h in enumerate(anel)]
        aneis.append(anel + anel[:1])
    co.traco('ribana_costura', aneis[1], 0.0026, 'jaqueta_linha', False)
    por('ribana_borda', tubo([h[0] + h[1] * 0.0015 for h in aneis[0]], 0.0055, 8, 0.8), ctx['traje'].get('gola_cor', 'manga'), {'spine_03': 0.85, 'neck_01': 0.15})


def faixa_na_manga(bm, ordem, osso, ctx, faixa):
    """Band of another color around the upper arm, `de` to `ate` along it: part of the cloth of the sleeve. A strap
    laid over the shoulder opened like a fan, because the rays there meet the chest."""
    ix = ordem.index
    pano = (ix('jaqueta'), ix('painel'), ix('manga'))
    for l in 'lr':
        a, b = ctx['osso'](f'upperarm_{l}')
        eixo = (b - a).normalized()
        perto = lambda f, a=a: f.material_index in pano and f.calc_center_median().x * LADO[l] > a.x * LADO[l] - 0.035 and f.calc_center_median().z > a.z - 0.16 and any((osso(v) or '').startswith(('upperarm_', 'clavicle_')) for v in f.verts)
        planos = [a + (b - a) * faixa[k] for k in ('de', 'ate')]
        for p in planos:
            cortar(bm, perto, p, eixo)
        for f in bm.faces:
            m = f.calc_center_median()
            if perto(f) and (m - planos[0]).dot(eixo) > 0 > (m - planos[1]).dot(eixo):
                f.material_index = ix(faixa['cor'])


def nivelar_barra(bm, ordem, ctx):
    """The hem of a long coat is level all around: at the back it was pulled up between the legs."""
    ix = ordem.index
    fim, S = ctx['barra_jaqueta'] - ctx['queda'], 40
    cy = ctx['osso']('spine_02')[0].y
    setor = lambda co: math.atan2(co.x, -(co.y - cy)) / (2 * math.pi) % 1.0 * S
    pano = [v for v in dict.fromkeys(v for f in bm.faces if f.material_index in (ix('jaqueta'), ix('painel'), ix('contorno')) for v in f.verts) if abs(v.co.x) < 0.24 and v.co.z < ctx['barra_jaqueta'] - 0.02]
    baixo = [None] * S
    for v in pano:
        i = int(setor(v.co)) % S
        baixo[i] = v.co.z if baixo[i] is None else min(baixo[i], v.co.z)
    falta = [0.0 if b is None else max(0.0, b - fim) for b in baixo]
    for _ in range(2):
        falta = [max(falta[i], (falta[i - 1] + falta[(i + 1) % S]) / 2) for i in range(S)]
    alto = 0.6 * ctx['queda']
    for v in pano:
        a = setor(v.co)
        i, x = int(a) % S, a - int(a)
        d = falta[i] * (1 - x) + falta[(i + 1) % S] * x
        v.co.z -= d * suave(1 - (v.co.z - fim - d) / alto)


def armar_saia(bm, ordem, ctx):
    """A long coat falls from the hips like a bell: seen from above it is one round, never sunk between the
    legs, and always outside of the trousers."""
    ix = ordem.index
    topo, fim = ctx['barra_jaqueta'] + 0.01, ctx['barra_jaqueta'] - ctx['queda'] - LINHA_
    perto = lambda v: abs(v.co.x) < (0.27 if 'saia_recua' in ctx['traje'] else 0.21) and fim - 0.012 < v.co.z < topo
    saia = [v for v in bm.verts if perto(v) and v.link_faces and any(f.material_index == ix('jaqueta') for f in v.link_faces)]
    linha = [v for v in bm.verts if v not in set(saia) and perto(v) and v.link_faces and all(f.material_index == ix('contorno') for f in v.link_faces) and v.co.z < fim + 0.02]
    longa = 'saia_recua' in ctx['traje']
    if longa:  # the colored hem and the line under it are the same cloth: left out, the bell ended in a step
        pano = [ix(m) for m in ('jaqueta', 'painel', 'manga', 'contorno') if m in ordem]
        saia, linha = [v for v in bm.verts if perto(v) and v.link_faces and all(f.material_index in pano for f in v.link_faces)], []
    if not saia:
        return
    cy = (min(v.co.y for v in saia) + max(v.co.y for v in saia)) / 2
    S, passo = 32, 0.015
    onde = lambda co: (math.atan2(co.y - cy, co.x) / (2 * math.pi) % 1.0 * S, (topo - co.z) / passo)
    n = int((topo - fim) / passo) + 2
    raio = [[0.0] * S for _ in range(n)]
    calca = [v for f in bm.faces if f.material_index == ix('calca') for v in f.verts if perto(v)]
    for vs, sobra in ((saia, 0.0), (calca, 0.012)):
        for v in vs:
            a, h = onde(v.co)
            for i in (int(a) % S, (int(a) + 1) % S):
                j = max(0, min(n - 1, int(h)))
                raio[j][i] = max(raio[j][i], math.hypot(v.co.x, v.co.y - cy) + sobra)
    for j in range(n):
        if j:
            raio[j] = [max(r, a) for r, a in zip(raio[j], raio[j - 1])]
        # Convex round: a point never lies behind the line between its neighbours.
        for _ in range(12):
            raio[j] = [max(raio[j][i], (raio[j][i - 1] + raio[j][(i + 1) % S]) / 2 * 1.0) for i in range(S)]
    if longa:  # opens in one straight line, from the hips to `saia_sino` wider at the hem
        raio = [[r + ctx['traje'].get('saia_sino', 0.045) * j / (n - 1) for r in raio[1]] for j in range(n)]
    for v in saia + linha:
        a, h = onde(v.co)
        i, j, x = int(a) % S, max(0, min(n - 1, int(h))), a - int(a)
        y = max(0.0, min(1.0, h - j))
        r_ = lambda j: raio[j][i] * (1 - x) + raio[j][(i + 1) % S] * x
        alvo = r_(j) * (1 - y) + r_(min(n - 1, j + 1)) * y
        d = Vector((v.co.x, v.co.y - cy, 0))
        k = suave((topo - v.co.z) / 0.04)
        folga = 0.004 * math.sin(a / S * 2 * math.pi * 9) * suave((topo - v.co.z) / 0.15)  # soft vertical folds
        d *= 1 + ((alvo + folga) / max(d.length, 1e-4) - 1) * k
        v.co.x, v.co.y = d.x, cy + d.y
    # What the coat covers goes in a little: when the legs open, the trousers do not come through it.
    for v in dict.fromkeys(calca):
        l = 'l' if v.co.x > 0 else 'r'
        a, b = ctx['osso'](f'thigh_{l}')
        m = a.lerp(b, max(0.0, min(1.0, (a.z - v.co.z) / (a.z - b.z))))
        d = Vector((v.co.x - m.x, v.co.y - m.y, 0))
        v.co -= d.normalized() * min(ctx['traje'].get('saia_recua', 0.012), d.length * (0.3 if 'saia_recua' not in ctx['traje'] else 0.45)) * suave((v.co.z - fim - 0.015) / 0.03)
    if 'saia_recua' in ctx['traje']:  # narrow a little past the hem too, so the hem never touches the legs
        for v in {v for f in bm.faces if f.material_index == ix('calca') for v in f.verts if abs(v.co.x) < 0.3 and fim - 0.1 < v.co.z < fim + 0.045}:
            l = 'l' if v.co.x > 0 else 'r'
            nome = f'thigh_{l}' if v.co.z > ctx['joelho'] else f'calf_{l}'
            a, b = ctx['osso'](nome)
            m = a.lerp(b, max(0.0, min(1.0, (a.z - v.co.z) / (a.z - b.z))))
            d = Vector((v.co.x - m.x, v.co.y - m.y, 0))
            falta = 1 - suave((v.co.z - fim - 0.015) / 0.03)
            v.co -= d.normalized() * min(ctx['traje']['saia_recua'], d.length * 0.45) * falta * suave((v.co.z - fim + 0.1) / 0.1)
    bm.normal_update()


def pesos_da_saia(bm, ordem, deform, grupos, ctx):
    """A long hem (coat, tunic) follows the legs instead of being cut by them."""
    alto = ctx['quadril'] - 0.01
    da_saia = {ordem.index(m) for m in ('jaqueta', 'camiseta', 'painel')}
    calca = ordem.index('calca')
    longa = 'saia_recua' in ctx['traje']
    for v in bm.verts:
        mats = {f.material_index for f in v.link_faces}
        if v.co.z > alto or abs(v.co.x) > (0.27 if longa else 0.21) or calca in mats or not (mats & da_saia or (mats and v.co.z > ctx['barra_jaqueta'] - ctx['queda'] - 0.012)):
            continue
        d = v[deform]
        # A long coat goes with the thighs alone: 5% left on the hips tied with the other thigh, pano.py keeps only
        # two bones, and neighbours that dropped different ones came apart when the legs opened.
        k = (1.0 if longa else 0.95) * suave((alto - v.co.z) / 0.13)
        esq = suave((v.co.x + 0.05) / 0.1)
        for g in list(d.keys()):
            d[g] *= 1 - k
        for l, w in (('l', esq), ('r', 1 - esq)):
            d[grupos[f'thigh_{l}']] = d.get(grupos[f'thigh_{l}'], 0) + k * w


def recortes(bm, ordem, ctx, lista, grupos=None):
    """Pieces of another color cut on the finished clothes: convex polygons [x, height over the hip hem], seen from
    the front (`lado` 'frente', 'atras' or 'todos'), mirrored by `espelho`. `fundo` sinks the piece, as an opening."""
    ix = ordem.index
    hem, cy = ctx['barra_jaqueta'], ctx['osso']('spine_03')[0].y
    pano = {ix(m) for m in ('jaqueta', 'painel', 'manga', 'contorno', 'calca') if m in ordem} | {ix(r['cor']) for r in lista}
    for r in lista:
        for s in ((1, -1) if r.get('espelho') else (1,)):
            pts = [Vector((s * x, 0, hem + z)) for x, z in r['pontos']]
            meio = sum(pts, Vector()) / len(pts)
            planos = []
            for p, q in zip(pts, pts[1:] + pts[:1]):
                n = Vector((q.z - p.z, 0, p.x - q.x)).normalized()
                planos.append((p, n if (p - meio).dot(n) > 0 else -n))
            lado = {'frente': lambda y: y < cy, 'atras': lambda y: y > cy, 'todos': lambda y: True}[r.get('lado', 'frente')]
            de = [ix(m) for m in r['sobre']] if r.get('sobre') else pano
            perto = lambda f: f.material_index in de and lado((m := f.calc_center_median()).y) and all((m - p).dot(n) < 0.03 for p, n in planos)
            for p, n in planos:
                cortar(bm, perto, p, n)
            dentro = {f for f in bm.faces if perto(f) and all((f.calc_center_median() - p).dot(n) < 0 for p, n in planos)}
            for f in dentro:
                f.material_index = ix(r['cor'])
            if r.get('abre'):  # a real opening: what is under the coat shows, as in a vent
                bmesh.ops.delete(bm, geom=list(dentro), context='FACES')
                # Each half follows its own leg: sharing both, the one of the raised knee turned the other inside out.
                deform, topo = bm.verts.layers.deform.active, hem + max(z for _, z in r['pontos'])
                for v in bm.verts:
                    if v.link_faces and v.co.z < topo + 0.04 and v.co.y < cy and abs(v.co.x) < 0.08 and all(f.material_index in pano and f.material_index != ix('calca') for f in v.link_faces):
                        d, k = v[deform], suave((topo + 0.04 - v.co.z) / 0.05)
                        de, para = (grupos['thigh_r'], grupos['thigh_l']) if v.co.x > 0 else (grupos['thigh_l'], grupos['thigh_r'])
                        w = d.get(de, 0) * k
                        if w:
                            d[de] -= w
                            d[para] = d.get(para, 0) + w
                continue
            if not r.get('fundo'):
                continue
            borda = [e for e in bm.edges if len(e.link_faces) == 2 and (e.link_faces[0] in dentro) != (e.link_faces[1] in dentro)]
            bmesh.ops.split_edges(bm, edges=borda)
            for v in {v for f in dentro for v in f.verts}:
                v.co.y += r['fundo']
    bm.normal_update()


def apertar_cintura(bm, ordem, osso, ctx, c):
    """Belted coat: the trunk closes to `aperta` (share of the width) at `z` over the hip hem, over `alto` meters."""
    ix = ordem.index
    cy = ctx['osso']('spine_02')[0].y
    for v in bm.verts:
        if v.link_faces and any(f.material_index in (ix('jaqueta'), ix('painel')) for f in v.link_faces) and not (osso(v) or '').startswith(('upperarm_', 'lowerarm_', 'hand_', 'clavicle_')):
            k = 1 - c['aperta'] * math.exp(-((v.co.z - ctx['barra_jaqueta'] - c['z']) / c['alto']) ** 2)
            v.co.x *= k
    # The skirt starts at the hip in a ledge: under a belt the cloth goes from one to the other in one curve.
    tronco = lambda v: v.link_faces and all(f.material_index in (ix('jaqueta'), ix('painel')) for f in v.link_faces) and not (osso(v) or '').startswith(('upperarm_', 'lowerarm_', 'hand_'))
    perto = [v for v in bm.verts if abs(v.co.z - ctx['barra_jaqueta']) < 0.085 and abs(v.co.x) < 0.24 and tronco(v)]
    for _ in range(40):
        bmesh.ops.smooth_vert(bm, verts=perto, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=False)
    bm.normal_update()


def barra_em_bico(bm, ordem, ctx, b):
    """`traje.bico`: the front of a long coat goes down to a point at each side of the vent (`desce`, meters) and the
    hem rises to the sides (`sobe`). Applied last, so the trims cut on the cloth go along."""
    pano = {ordem.index(m) for m in ('jaqueta', 'painel', 'manga', 'contorno') if m in ordem}
    hem, cy = ctx['barra_jaqueta'], ctx['osso']('spine_02')[0].y
    for v in bm.verts:
        if hem - ctx['queda'] - 0.03 < v.co.z < hem and abs(v.co.x) < 0.3 and v.link_faces and all(f.material_index in pano for f in v.link_faces):
            frente = 1 - suave(abs(math.atan2(v.co.x, cy - v.co.y)) / math.radians(80))
            k = (hem - v.co.z) / ctx['queda']
            v.co.z -= (b['desce'] * frente - b['sobe'] * (1 - frente)) * k * k
    bm.normal_update()


# --- Worn over it -----------------------------------------------------------------------------------

def grade(linhas, fechado=False, virar_para=None):
    """Quads over rows of points."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in l] for l in linhas]
    for a, b in zip(vs, vs[1:]):
        for i in range(len(a) if fechado else len(a) - 1):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if virar_para is not None and sum((f.calc_center_median() - virar_para).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm


def borda_do_bone(cfg):
    """Height of the edge of the cap by angle from the front, in shares of the vault."""
    abre = math.radians(cfg.get('abre', 34))

    def borda(phi):
        a = abs(((phi + math.pi) % (2 * math.pi)) - math.pi)
        w = curva(((0, 0.5), (0.8, 0.42), (1.6, 0.2), (2.4, 0.02), (math.pi, -0.06)), a)
        return w + (cfg.get('arco', 0.3) * math.sqrt(max(0.0, 1 - (a / abre) ** 2)) if a < abre else 0)
    return borda


def sob_o_bone(rosto, cfg, bm):
    """Hair pressed by the cap: above its edge nothing stands farther from the skull than the cloth."""
    borda, c, W = borda_do_bone(cfg), rosto.c, rosto.W
    for v in bm.verts:
        d = v.co - c
        phi, w = math.atan2(d.x, -d.y), d.z / (rosto.alto * W)
        if w < borda(phi) - 0.14 or w > 1.6:
            continue
        s = rosto.ponto(-min(0.99, w), phi)
        limite = Vector((s.x - c.x, s.y - c.y)).length + (cfg.get('folga', 0.2) - 0.11) * W
        r = Vector((d.x, d.y)).length
        if r > limite:
            v.co.x, v.co.y = c.x + d.x * limite / r, c.y + d.y * limite / r


def bone(rosto, cfg, por, tubo, esfera):
    """Baseball cap worn backwards: the crown follows the skull, the adjusting gap opens on the forehead and lets
    the fringe out, and the peak hangs over the nape. Colors: `bone` ahead, `bone_tras` behind."""
    c, W = rosto.c, rosto.W
    seg, folga = 72, cfg.get('folga', 0.2)
    eixo = c + Vector((0, 0, 0.15 * W))
    abre = math.radians(cfg.get('abre', 34))
    alto = lambda phi: abs(((phi + math.pi) % (2 * math.pi)) - math.pi)  # angle from the front

    borda = borda_do_bone(cfg)

    def ponto(w, phi, f):
        p = rosto.ponto(-w, phi)
        p = p + (p - eixo).normalized() * f * W
        return p + Vector((0, 0, 0.1 * W * suave(w)))
    linhas = []
    for k in range(17):
        x = k / 16
        linhas.append([ponto(0.992 + (borda(2 * math.pi * i / seg) - 0.992) * x, 2 * math.pi * i / seg,
                             folga + (0.012 if i % 12 == 6 else 0) - 0.02 * suave((x - 0.9) / 0.1)) for i in range(seg)])
    linhas.append([ponto(borda(2 * math.pi * i / seg) + 0.01, 2 * math.pi * i / seg, folga - 0.12) for i in range(seg)])  # turned in
    ate = math.radians(cfg.get('frente', 100))
    for nome, mat, fica in (('bone_frente', 'bone', lambda a: a < ate), ('bone_tras', 'bone_tras', lambda a: a >= ate)):
        bm = grade(linhas, True, c)
        for f in [f for f in bm.faces if not fica(alto(math.atan2((m := f.calc_center_median() - c).x, -m.y)))]:
            bm.faces.remove(f)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        por(nome, bm, mat)
    por('bone_topo', grade([[eixo + Vector((0, 0, 0)) + (linhas[0][i] - eixo) * k + Vector((0, 0, 0.0)) for i in range(seg)] for k in (1.0, 1.004)], True, c), 'bone')
    alto_topo = sum((p for p in linhas[0]), Vector()) / seg
    por('bone_botao', esfera(1.0, alto_topo + Vector((0, 0, 0.004)), (0.16 * W, 0.16 * W, 0.07 * W), seg=14, aneis=8), 'bone_tras')
    # Adjusting strap across the gap.
    if not cfg.get('tira', True):
        return aba_do_bone(cfg, c, W, borda, ponto, folga, por, tubo)
    fita = [[ponto(0.5 + dz, abre * 1.12 * (i / 12 * 2 - 1), folga + s) for i in range(13)] for dz, s in ((-0.065, 0.0), (-0.055, 0.025), (0.055, 0.025), (0.065, 0.0))]
    por('bone_tira', grade(fita, False, c), 'bone')
    aba_do_bone(cfg, c, W, borda, ponto, folga, por, tubo)


def aba_do_bone(cfg, c, W, borda, ponto, folga, por, tubo):
    """Peak: comes out of the back edge, dips at the sides, with a pale rim."""
    n, meio = 20, math.radians(cfg.get('aba', 62))
    comp, desce = cfg.get('comprimento', 0.95) * W, math.radians(cfg.get('desce', 38))

    def aba(u, k, grosso):
        phi = math.pi + meio * u
        p = ponto(borda(phi) + 0.05, phi, folga - 0.03)
        longo = comp * max(0.0, 1 - abs(u) ** 2.6) ** 0.55 * k
        fora = Vector((math.sin(phi) * 0.45, 1.0, 0)).normalized()
        cai = math.sin(desce) * (0.75 + 0.5 * k)
        return p + fora * longo * math.cos(desce) + Vector((0, 0, -longo * cai - 0.16 * W * u * u * k + grosso * W))
    us, ks = [i / n * 2 - 1 for i in range(n + 1)], [j / 6 for j in range(7)]
    cima = grade([[aba(u, k, 0.03) for u in us] for k in ks], False, c + Vector((0, 0, -2 * W)))
    por('bone_aba', cima, 'bone_tras')
    por('bone_aba_baixo', grade([[aba(u, k, -0.03) for u in us] for k in ks], False, c + Vector((0, 0, 4 * W))), 'bone_tras')
    por('bone_vivo', tubo([aba(u, 1.0, 0.0) for u in us], 0.036 * W, 6), 'painel')


def gola_aberta(pescoco, W, inclina, g, por):
    """Collar of an open jacket: stands around the neck, leans out and ends in two points. Lined."""
    abre, vira, altura = math.radians(g.get('abre', 38)), g.get('vira', 0.4), g['altura']
    n = 30
    ossos = {'spine_03': 0.8, 'neck_01': 0.2}

    def ponto(k, i, folga):
        a = abre + (2 * math.pi - 2 * abre) * i / n
        ponta = math.exp(-((min(i, n - i)) / 3.2) ** 2)  # the front corners
        x = max(0.0, k)
        # Behind, the foot of the collar goes under the jacket: straight down it hung over the back as a loose flap.
        r = W * (1.14 + (0.1 + 0.8 * max(0.0, -math.cos(a))) * min(0.0, k) + vira * x ** 1.4 * (1 + 0.55 * ponta)) - folga
        z = W * (k * altura * (1 - 0.18 * math.cos(a) + 0.12 * ponta)) - 0.12 * W * max(0.0, math.cos(a))
        return pescoco + Vector((math.sin(a) * r, inclina * z / W - math.cos(a) * r * 0.88, z))
    ks = (-0.5, -0.2, 0.05, 0.3, 0.6, 0.85, 1.0)
    fora = [[ponto(k, i, 0) for i in range(n + 1)] for k in ks] + [[ponto(1.015, i, 0.0035) for i in range(n + 1)]]
    dentro = [[ponto(1.015, i, 0.0035) for i in range(n + 1)]] + [[ponto(k, i, 0.007) for i in range(n + 1)] for k in reversed(ks[1:])]
    meio = pescoco + Vector((0, 0, 0.2 * W))
    if g.get('borda'):  # the top of the collar in another color, on both faces
        q = next(i for i, k in enumerate(ks) if k >= g.get('borda_de', 0.6))
        por('gola_borda', grade(fora[q:], False, meio), g['borda'], ossos)
        fora = fora[:q + 1]
    por('gola_fora', grade(fora, False, meio), g.get('cor', 'jaqueta'), ossos)
    if g.get('faixa'):  # placket that goes up the closed front
        for nome, i in (('gola_faixa_e', 0), ('gola_faixa_d', n - 1)):
            por(nome, grade([[ponto(k, j, -0.0015) for j in (i, i + 1)] for k in ks], False, meio), g['faixa'], ossos)
    bm = grade(dentro, False, meio)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    por('gola_dentro', bm, g.get('dentro', 'painel'), ossos)
    for i in (0, n):  # the thickness at both ends
        por(f'gola_ponta{i}', grade([[ponto(k, i, 0) for k in ks], [ponto(k, i, 0.007) for k in ks]], False, meio), g.get('cor', 'jaqueta'), ossos)


def testeira(rosto, cfg, por, mancha):
    """Headband tied behind, with two tails."""
    c, W = rosto.c, rosto.W
    alto, larg = cfg.get('alto', 0.36), cfg.get('largura', 0.11)
    w = lambda phi: alto - 0.2 * (1 - math.cos(phi)) / 2

    def ponto(phi, dz, f):
        p = rosto.ponto(-(w(phi) + dz), phi)
        return p + (p - c).normalized() * f * W
    linhas = [[ponto(2 * math.pi * i / 64, dz, f) for i in range(64)] for dz, f in ((-larg, 0.05), (-larg * 0.9, 0.09), (0, 0.105), (larg * 0.9, 0.09), (larg, 0.05))]
    por('testeira', grade(linhas, True, c), 'testeira')
    if cfg.get('yin_yang'):  # drawn on the band, over the forehead
        r0 = cfg['yin_yang']

        def disco(nome, z, r, de, ate, f, mat):
            por(nome, grade([[ponto(r * k * math.sin(g), z + r * k * math.cos(g), f) for g in (math.radians(de + (ate - de) * i / 24) for i in range(25))] for k in (0.02, 0.5, 1.0)], False, c), mat)
        disco('yin', 0, r0, 0, 360, 0.125, 'preto')
        disco('yang', 0, r0 * 0.93, 0, 180, 0.135, 'gola')
        for nome, z, r, f, mat in (('yang_alto', 0.46, 0.46, 0.145, 'gola'), ('yin_baixo', -0.46, 0.46, 0.145, 'preto'), ('yin_ponto', 0.46, 0.14, 0.155, 'preto'), ('yang_ponto', -0.46, 0.14, 0.155, 'gola')):
            disco(nome, z * r0, r * r0, 0, 360, f, mat)
    no = ponto(math.pi, 0, 0.14)
    for s in (-1, 1):
        fita = [no, no + Vector((s * 0.3, 0.28, -0.5)) * W, no + Vector((s * 0.5, 0.3, -1.25)) * W]
        por(f'testeira_ponta{s}', grade([[p + Vector((k * 0.13 * W, 0, 0)) for k in (-1, 0, 1)] for p in fita], False, c), 'testeira')


def meio_da_cauda(pescoco, cfg, s, n):
    """Points down the middle of one tail of the scarf."""
    ponto = lambda t: pescoco + Vector((s * (0.05 + 0.055 * t + 0.012 * math.sin(t * 6 + s)), 0.1 + 0.04 * suave(t * 4) + 0.05 * t + cfg.get('afasta', 0.0) * suave(t * 2) + 0.014 * math.sin(t * 7 + s), 0.02 - cfg['comprimento'] * (t + 0.03 * s * t)))
    return [ponto(i / (n - 1)) for i in range(n)]


def pano_no_pescoco(pescoco, W, inclina, corpo, por):
    """Wide cloth wound around the neck: it stands under the chin, opens over the shoulders and hangs lower
    on the chest, in long slanted folds. `corpo` keeps it over the jacket."""
    n = 72
    perfil = ((0.86, 0.02), (0.98, 0.46), (1.14, 0.55), (1.34, 0.42), (1.42, 0.2), (1.34, 0.08), (1.52, 0.04), (1.72, -0.12), (1.88, -0.34), (1.96, -0.52), (1.93, -0.58), (1.76, -0.46))
    linhas = []
    for k, (r, z) in enumerate(perfil):
        x, linha = k / (len(perfil) - 1), []
        for i in range(n):
            a = 2 * math.pi * i / n
            frente = max(0.0, math.cos(a)) ** 1.5
            prega = (0.11 * math.sin(3 * a + 7 * x) + 0.07 * math.sin(7 * a - 8 * x + 1)) * math.sin(math.pi * min(1.0, x * 1.15)) ** 0.5
            raio = (r + prega) * W * (1 - 0.1 * abs(math.cos(a)) * x)
            alto = z - 0.55 * frente * x - 0.12 * math.cos(a) * (1 - x) + prega * 0.5
            p = pescoco + Vector((math.sin(a) * raio, inclina * z * W * 0.4 - math.cos(a) * raio * (0.94 - 0.2 * x), alto * W))
            if k > 2:
                q, normal, _, dist = corpo.find_nearest(p)
                folga = 0.007 + 0.004 * (1 - abs(2 * x - 1))
                if q is not None and (p - q).dot(normal) < folga:
                    p = q + normal * folga
            linha.append(p)
        linhas.append(linha)
    for _ in range(2):  # pushing it out of the shoulders left steps
        linhas = [linhas[0]] + [[(l[i - 1] + 2 * l[i] + l[(i + 1) % n]) / 4 for i in range(n)] for l in linhas[1:]]
    por('cachecol', grade(linhas, True, pescoco + Vector((0, 0, -0.6 * W))), 'cachecol', {'spine_03': 0.9, 'neck_01': 0.1})


def cachecol(pescoco, W, inclina, cfg, por, comprimento, corpo=None):
    """Long scarf: a loose roll around the neck and two tails down the back."""
    n, anel = 32, []
    for i in range(n):
        a = 2 * math.pi * i / n
        m = pescoco + Vector((math.sin(a) * 1.3 * W, inclina * 0.25 - math.cos(a) * 1.22 * W, W * (0.22 - 0.2 * math.cos(a) + 0.05 * math.sin(3 * a))))
        r = Vector((math.sin(a), -math.cos(a), 0))
        anel.append([m + (r * math.cos(k) * 0.36 + Vector((0, 0, 1)) * math.sin(k) * 0.42) * W * (1 + 0.14 * math.sin(4 * k + 5 * a)) for k in (2 * math.pi * q / 14 for q in range(14))])
    if cfg.get('pano'):
        pano_no_pescoco(pescoco, W, inclina, corpo, por)
    else:
        por('cachecol', grade(anel + anel[:1], True), 'cachecol', {'spine_03': 0.8, 'neck_01': 0.2})
    if cfg.get('listras'):
        for i in range(2, n, 5):
            faixa = [[p + (p - sum(l, Vector()) / 14) * 0.07 for p in l] for l in (anel + anel[:2])[i:i + 3]]
            por(f'cachecol_risca{i}', grade(faixa, True), 'azul', {'spine_03': 0.8, 'neck_01': 0.2})
    saidas = []
    for s in (-1, 1):
        linhas = []
        for j in range(15):
            t = j / 14
            meio = pescoco + Vector((s * (0.05 + 0.055 * t + 0.012 * math.sin(t * 6 + s)), 0.1 + 0.04 * suave(t * 4) + 0.05 * t + cfg.get('afasta', 0.0) * suave(t * 2) + 0.014 * math.sin(t * 7 + s), 0.02 - comprimento * (t + 0.03 * s * t)))
            larg = (0.036 + 0.026 * t) * cfg.get('largura', 1)
            linhas.append([meio + Vector((k * larg, 0.016 * math.sin(k * 5.5 + 1.2 * t + s) * (0.5 + 0.5 * t), -0.018 * t * k * s)) for k in (i / 6 - 1 for i in range(13))])
        for lado in (0, 1):  # two faces: cloth is seen from both sides
            bm = grade([[p + Vector((0, 0.003 * (1 - 2 * lado), 0)) for p in l] for l in linhas], False, pescoco + Vector((0, (-3, 3)[lado], 0)))
            saidas.append((f'cachecol_cauda{s}{lado}', bm, 'cachecol'))
        if cfg.get('listras'):
            for j in (4, 8, 12):
                for lado in (0, 1):
                    saidas.append((f'cachecol_listra{s}{j}{lado}', grade([[p + Vector((0, 0.0045 * (1 - 2 * lado), 0)) for p in l] for l in linhas[j:j + 2]], False, pescoco + Vector((0, (-3, 3)[lado], 0))), 'azul'))
    return saidas


def brinco(rosto, lado, por, tubo, forma='argola'):
    c, W = rosto.c, rosto.W
    m = c + Vector((lado * 1.16, 0.05, -0.62)) * W
    if forma == 'triangulo':  # large, hanging by one corner
        cantos = [m + Vector((lado * x, y, z)) * W for x, y, z in ((0, 0, 0.06), (0.12, 0.5, -0.02), (0.1, 0.2, -0.5))]
        pts = [a.lerp(b, k / 4) for a, b in zip(cantos, cantos[1:] + cantos[:1]) for k in range(4)]
        por(f'brinco{lado}', tubo(pts + pts[:1], 0.03 * W, 6), 'dourado')
        return
    por(f'brinco{lado}', tubo([m + Vector((0, math.cos(a), math.sin(a))) * 0.13 * W for a in (2 * math.pi * i / 14 for i in range(15))], 0.021 * W, 6), 'dourado')


def sem_picos(volta, cy):
    """Around the trunk a ray may meet a hand or a sleeve first: such a point takes the distance of its neighbours,
    or the belt shoots out in a spike."""
    if any(h[0] is None for h in volta):
        return volta
    n = len(volta) - 1
    r = [math.hypot(h[0].x, h[0].y - cy) for h in volta[:n]]
    saida = []
    for i in range(n):
        viz = sorted(r[(i + k) % n] for k in range(-5, 6))[4]
        p = volta[i][0]
        if r[i] > viz * 1.18:
            p = Vector((p.x * viz / r[i], cy + (p.y - cy) * viz / r[i], p.z))
            saida.append((p, Vector((p.x, p.y - cy, 0)).normalized(), *volta[i][2:]))
        else:
            saida.append(volta[i])
    return saida + saida[:1]


def esticar(voltas, eixos):
    """A strap is stretched over the cloth: it bridges the folds and the hems instead of sinking in them."""
    if any(h[0] is None for v in voltas for h in v):
        return voltas
    n = len(voltas[0]) - 1  # the last point repeats the first
    maior = [max((v[i][0] - e).length for v, e in zip(voltas, eixos)) for i in range(n)]
    for _ in range(3):
        maior = [max(maior[i], (maior[i - 1] + maior[(i + 1) % n]) / 2) for i in range(n)]
    saida = []
    for v, e in zip(voltas, eixos):
        linha = []
        for i in range(n + 1):
            d = (v[i][0] - e).normalized()
            linha.append((e + d * maior[i % n], d, v[i][2], v[i][3]))
        saida.append(linha)
    return saida


def vestir_por_cima(co, ctx, traje, W):
    """Pockets, buttons, belts and straps listed in the sheet, laid on the finished clothes."""
    lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
    hem = ctx['barra_jaqueta']
    for i, a in enumerate(traje.get('aplicacoes', ())):
        for s in ((1, -1) if a.get('espelho') else (1,)):
            g = math.radians(a.get('gira', 0)) * s
            if a.get('forma') == 'disco':
                linhas = [[co.reto(s * a['x'] + a['r'] * k * math.sin(q), hem + a['z'] + a['r'] * k * math.cos(q), 1 if a.get('atras') else -1)
                           for q in lin(math.radians(a.get('de', 0)), math.radians(a.get('ate', 360)), 21)] for k in (0.02, 0.5, 1.0)]
                co.retalho(f'aplica{i}{s}', linhas, a.get('alto', 0.003), a['cor'])
                continue
            linhas = []
            for v in lin(-0.5, 0.5, 7):
                linha = []
                for u in lin(-0.5, 0.5, 9):
                    w = a['w'] * (1 + a.get('afina', 0) * (-v))  # narrower or wider at the bottom
                    x, z = u * w, v * a['h'] - a.get('bico', 0) * a['h'] * (0.5 - abs(u)) * (v < -0.49)
                    linha.append(co.reto(s * a['x'] + x * math.cos(g) - z * math.sin(g), hem + a['z'] + x * math.sin(g) + z * math.cos(g), 1 if a.get('atras') else -1))
                linhas.append(linha)
            if a.get('liso') and all(h[0] is not None for l in linhas for h in l):
                # A knot has a round of its own: with every wrinkle of the cloth under it, the bow came out in crumbs.
                fundo = [min(l[k][0].y for l in linhas) for k in range(9)]
                for _ in range(3):
                    fundo = [(fundo[max(0, k - 1)] + 2 * fundo[k] + fundo[min(8, k + 1)]) / 4 for k in range(9)]
                linhas = [[(Vector((h[0].x, fundo[k], h[0].z)), Vector((0, -1, 0)), *h[2:]) for k, h in enumerate(l)] for l in linhas]
            co.retalho(f'aplica{i}{s}', linhas, a.get('alto', 0.003), a['cor'])
            if a.get('linha'):  # drawn outline, as on the anime sheet
                beira = linhas[0] + [l[-1] for l in linhas[1:]] + linhas[-1][-2::-1] + [l[0] for l in linhas[-2::-1]]
                sobe = a.get('alto', 0.003)
                co.traco(f'aplica_linha{i}{s}', [(h[0] + h[1] * sobe, *h[1:]) if h[0] is not None else h for h in beira], 0.004, a['linha'], False)
    for i, a in enumerate(traje.get('cintas', ())):
        lados = 'lr' if a.get('lado', 'lr') == 'lr' and a['osso'] != 'tronco' else a.get('lado', 'l')[:1]
        for l in lados:
            voltas, eixos = [], []
            for q in lin(-0.5, 0.5, 5):
                if a['osso'] == 'tronco':
                    voltas.append(sem_picos([co.ao_redor(hem + a['t'] + a['larg'] * q, gr) for gr in range(0, 361, 10)], co.rig.data.bones['spine_02'].head_local.y))
                    eixos.append(Vector((0, co.rig.data.bones['spine_02'].head_local.y, hem + a['t'] + a['larg'] * q)))
                else:
                    b = co.rig.data.bones[f"{a['osso']}_{l}"]
                    t = a['t'] + a['larg'] * q / b.length
                    eixo = b.head_local + (b.tail_local - b.head_local) * t
                    nome = f"{a['osso']}_{l}"
                    volta = [co.no_osso(nome, t, gr) for gr in range(0, 361, 12)]
                    raios = sorted((h[0] - eixo).length for h in volta if h[0] is not None)
                    perto = raios[len(raios) // 3] if raios else 0.06
                    # On the inner side the ray first met the chest or the other leg: start it right over the limb.
                    volta_ = []
                    for h, gr in zip(volta, range(0, 361, 12)):
                        if h[0] is None or (h[0] - eixo).length > perto * 1.3 or gr > 180:
                            h = co.pano_do_membro(nome, t, gr, perto) or h
                        volta_.append(h)
                    voltas.append(volta_)
                    eixos.append(eixo)
            co.retalho(f'cinta{i}_{l}', esticar(voltas, eixos), a.get('alto', 0.003), a['cor'])
    for i, a in enumerate(traje.get('tiras', ())):  # strap sewn along a limb, by its angle (0 front, 90 outer side)
        for l in a.get('lado', 'lr'):
            nome, meio = f"{a['osso']}_{l}", a.get('graus', 90)
            linhas = [[co.no_osso(nome, t, meio + a['abre'] * u) for u in lin(-0.5, 0.5, 5)] for t in lin(a['de'], a['ate'], 9)]
            co.retalho(f'tira{i}_{l}', linhas, a.get('alto', 0.003), a['cor'])
    for i, a in enumerate(traje.get('riscos', ())):
        for s in ((1, -1) if a.get('espelho') else (1,)):
            pts = [(s * x, z) for x, z in a['pontos']]
            fino = [(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) for (x0, z0), (x1, z1) in zip(pts, pts[1:]) for t in lin(0, 1, 10)]
            co.traco(f'risco_roupa{i}{s}', [(h[0] + h[1] * a.get('alto', 0) if h[0] else None, *h[1:]) for h in (co.reto(x, hem + z, 1 if a.get('atras') else -1) for x, z in fino)], a.get('larg', 0.004), a['cor'], False)


def tranca(rosto, corpo_y, cfg, tubo, mecha, por):
    """Very long tail tied at both ends, from the nape almost to the calf: wrapped in cloth, or braided (`tramada`)."""
    c, W = rosto.c, rosto.W
    a = c + Vector((0, rosto.tras * 0.95 * W, -0.75 * W))
    fim = cfg.get('fim', 0.5)
    curva = cfg.get('curva', 0)  # how much it swings: a straight one looks like a stiff cable
    pts = [Vector((0.02 * math.sin(t * 5) + 0.05 * curva * math.sin(t * 6.3) * suave(t * 2), a.y + 0.035 + 0.085 * suave(t * 3) + 0.02 * math.sin(t * 4) + 0.045 * curva * suave(t * 1.3 - 0.3) * t, a.z + (fim - a.z) * t)) for t in (i / 22 for i in range(23))]
    if cfg.get('tramada'):  # three strands that cross, about one crossing every 35 mm
        r = cfg.get('raio', 0.0115)
        comp = sum((q - p).length for p, q in zip(pts, pts[1:]))
        N = 110

        def em(t):
            x = min(21.999, t * 22)
            return pts[int(x)].lerp(pts[int(x) + 1], x - int(x))
        for j in range(3):
            cordao = []
            for i in range(N + 1):
                t = i / N
                f = 2 * math.pi * (t * comp / 0.105 + j / 3)
                d = (em(min(1, t + 0.01)) - em(max(0, t - 0.01))).normalized()
                tras = (Vector((0, 1, 0)) - d * d.y).normalized()
                fino = 1 - 0.35 * t
                cordao.append(em(t) + d.cross(tras) * 1.25 * r * fino * math.sin(f) + tras * 0.62 * r * fino * math.sin(2 * f))
            por(f'tranca_fio{j}', tubo(cordao, r * 0.92, 7), 'cabelo')
    else:
        por('tranca_pano', tubo(pts, 0.0125, 9), 'cachecol')
    for k, i in enumerate((0, 21)):
        por(f'tranca_no{k}', tubo([pts[i], pts[i].lerp(pts[i + 1], 0.9)], 0.0165, 9), 'faixa')
    for i in range(6):
        g = i * math.pi / 3
        d = Vector((math.cos(g) * 0.03, math.sin(g) * 0.03, -0.11 + 0.02 * (i % 2)))
        por(f'tranca_ponta{i}', mecha(pts[-1], pts[-1] + d * 0.4 + Vector((d.x, d.y, 0)) * 0.7, pts[-1] + d, 0.024, Vector((math.cos(g), math.sin(g), 0.1)).normalized(), 0.6, 6), 'cabelo')
    por('tranca_raiz', mecha(a + Vector((0, -0.03, 0.04)), a + Vector((0, 0.02, 0.02)), pts[1], 0.05, Vector((0, 1, 0.2)).normalized(), 0.8, 6), 'cabelo')
    return [pts[i] for i in (0, 4, 8, 12, 17, 22)]


def pelo(voltas, sorteio, mat, por, nome, ossos, tam=0.03):
    """Fur trim: tufts in rows around a closed path of (point, outward)."""
    bm = bmesh.new()
    n = len(voltas)
    for i, (p, fora) in enumerate(voltas):
        seguinte = (voltas[(i + 1) % n][0] - voltas[i - 1][0]).normalized()
        cima = seguinte.cross(fora).normalized()
        for k in range(7):
            g = math.radians(-100 + 200 * k / 6 + sorteio.uniform(-12, 12))
            d = (fora * math.cos(g) + cima * math.sin(g) + seguinte * sorteio.uniform(-0.35, 0.35)).normalized()
            base = p + seguinte * sorteio.uniform(-0.008, 0.008)
            u = d.orthogonal().normalized()
            w = d.cross(u)
            r, t = tam * 0.42, tam * sorteio.uniform(0.85, 1.3)
            anel = [bm.verts.new(base + (u * math.cos(a) + w * math.sin(a)) * r) for a in (0, 2.09, 4.19)]
            meio = [bm.verts.new(base + d * t * 0.55 + (u * math.cos(a) + w * math.sin(a)) * r * 0.8) for a in (0, 2.09, 4.19)]
            ponta = bm.verts.new(base + d * t + Vector((0, 0, -0.18 * t)))
            for j in range(3):
                bm.faces.new((anel[j], anel[(j + 1) % 3], meio[(j + 1) % 3], meio[j]))
                bm.faces.new((meio[j], meio[(j + 1) % 3], ponta))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    por(nome, bm, mat, ossos)


def anel_do_pescoco(pescoco, W, inclina, raio=1.35, alto=0.1, n=26):
    saida = []
    for i in range(n):
        a = 2 * math.pi * i / n
        r = Vector((math.sin(a), -math.cos(a) * 0.95, 0))
        saida.append((pescoco + r * raio * W + Vector((0, inclina * alto, W * (alto - 0.32 * math.cos(a)))), (r + Vector((0, 0, 0.5))).normalized()))
    return saida
