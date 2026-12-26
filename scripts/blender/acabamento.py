"""Finish of an outfit, all by data (memory-ai/ficha.md): color zones cut in the cloth, straps over the shoulders,
studs, slanted belts, bands on a stand collar, loose strap ends and a collar of thick fur."""
import math
import random

import bmesh
from mathutils import Vector

from figurino import LADO, cortar, suave

lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]


def tabela(t, x):
    """Straight lines between the points of [(x, value)]."""
    if x <= t[0][0]:
        return t[0][1]
    for (a, p), (b, q) in zip(t, t[1:]):
        if x <= b:
            return p + (q - p) * (x - a) / (b - a)
    return t[-1][1]


# --- Cut on the body mesh ---------------------------------------------------------------------------

def braco(bm, pano, cor, osso, ctx, l, z):
    """Stripe down the whole sleeve: each side of the elbow has its own axis, split by the plane between them."""
    (a, b), (_, c) = ctx['osso'](f'upperarm_{l}'), ctx['osso'](f'lowerarm_{l}')
    corte = ((b - a).normalized() + (c - b).normalized()).normalized()
    nomes = (f'upperarm_{l}', f'lowerarm_{l}')
    manga = lambda f: f.material_index in pano and any((osso(v) or '') in nomes for v in f.verts)
    cortar(bm, manga, b, corte)
    t0, t1 = z.get('t', (0, 2))
    g0, g1 = z['graus']
    for i, (p, q) in enumerate(((a, b), (b, c))):
        eixo = (q - p).normalized()
        fr = (Vector((0, -1, 0)) - eixo * -eixo.y).normalized()
        la = eixo.cross(fr)
        if la.x * LADO[l] < 0:
            la.negate()
        raio = lambda g: fr * math.cos(math.radians(g)) + la * math.sin(math.radians(g))
        aqui = lambda f, i=i: manga(f) and ((f.calc_center_median() - b).dot(corte) > 0) == bool(i)
        for t in (t0 - i, t1 - i):
            if 0 < t < 1:
                cortar(bm, aqui, p.lerp(q, t), eixo)
        for g in (g0, g1):
            cortar(bm, aqui, p, raio(g + 90))
        for f in [f for f in bm.faces if aqui(f)]:
            d = f.calc_center_median() - p
            t, g = d.dot(eixo) / (q - p).length + i, math.degrees(math.atan2(d.dot(la), d.dot(fr)))
            if t0 < t < t1 and (g - g0) % 360 < g1 - g0:
                f.material_index = cor


def zonas(bm, ordem, osso, ctx, lista):
    """Panels of another color, cut in the cloth. On the trunk: `z` [from, to] above the hem of the jacket, `x` half
    width (`x_baixo` at the bottom), `face` frente or tras. On a limb (`osso` upperarm, lowerarm, thigh, calf):
    `t` [from, to] along the bone (0 to 2 over both bones of an `arm`) and `graus` [from, to] around it (0 front, 90 outer side). `em`: which cloths."""
    ix = ordem.index
    hem, cy = ctx['barra_jaqueta'], ctx['osso']('spine_03')[0].y
    for z in lista:
        pano = {ix(m) for m in z.get('em', ('jaqueta', 'painel'))}
        cor = ix(z['cor'])
        if z.get('osso') == 'arm':
            for l in 'lr':
                braco(bm, pano, cor, osso, ctx, l, z)
            continue
        if 'osso' in z:
            for l in z.get('lado', 'lr'):
                nome = f"{z['osso']}_{l}"
                a, b = ctx['osso'](nome)
                eixo = (b - a).normalized()
                fr = (Vector((0, -1, 0)) - eixo * -eixo.y).normalized()
                la = eixo.cross(fr)
                if la.x * LADO[l] < 0:
                    la.negate()
                raio = lambda g: fr * math.cos(math.radians(g)) + la * math.sin(math.radians(g))
                do_osso = lambda f, nome=nome: f.material_index in pano and any((osso(v) or '') == nome for v in f.verts)
                t0, t1 = z.get('t', (0, 1))
                for t in (t0, t1):
                    cortar(bm, do_osso, a.lerp(b, t), eixo)
                if 'graus' in z:
                    g0, g1 = z['graus']
                    for g in (g0, g1):
                        cortar(bm, do_osso, a, raio(g + 90))
                for f in [f for f in bm.faces if do_osso(f)]:
                    d = f.calc_center_median() - a
                    t = d.dot(eixo) / (b - a).length
                    g = math.degrees(math.atan2(d.dot(la), d.dot(fr)))
                    if t0 < t < t1 and ('graus' not in z or (g - g0) % 360 < g1 - g0):
                        f.material_index = cor
            continue
        z0, z1 = (hem + k for k in z.get('z', (-1, 1)))
        x1 = z.get('x', 1)
        x0 = z.get('x_baixo', x1)
        lado = z.get('face')
        lados = [LADO[l] for l in z.get('lado', 'lr')]
        tronco = lambda f: f.material_index in pano and (lado is None or (f.calc_center_median().y < cy) == (lado == 'frente')) and not any((osso(v) or '').startswith(('lowerarm_', 'hand_')) for v in f.verts)
        for k in (z0, z1):
            cortar(bm, tronco, (0, 0, k), Vector((0, 0, 1)))
        if x1 < 1:
            for s in (1, -1):
                cortar(bm, tronco, (s * x0, 0, z0), Vector((z1 - z0, 0, -s * (x1 - x0))).normalized())
        for f in [f for f in bm.faces if tronco(f)]:
            m = f.calc_center_median()
            if z0 < m.z < z1 and abs(m.x) < x0 + (x1 - x0) * (m.z - z0) / (z1 - z0) and (len(lados) == 2 or m.x * lados[0] > 0):
                f.material_index = cor


# --- Worn over it -----------------------------------------------------------------------------------

def botao(co, nome, h, raio, cor='metal', alto=0.6):
    """Round stud on the cloth at a hit."""
    if h[0] is None:
        return
    p, n = h[0], h[1].normalized()
    u = n.orthogonal().normalized()
    w = n.cross(u)
    bm, N = bmesh.new(), 14
    aneis = [[bm.verts.new(p + (u * math.cos(a) + w * math.sin(a)) * raio * math.cos(e) + n * (raio * alto * math.sin(e) + sobe)) for a in (2 * math.pi * i / N for i in range(N))]
             for e, sobe in ((0, -0.002), (0, 0.004), (0.35, 0.004), (0.8, 0.004), (1.2, 0.004))]
    topo = bm.verts.new(p + n * (raio * alto + 0.004))
    for a, b in zip(aneis, aneis[1:]):
        for i in range(N):
            bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
    for i in range(N):
        bm.faces.new((aneis[-1][i], aneis[-1][(i + 1) % N], topo))
    total = len(bm.verts)
    obj = co.sair(nome, bm, cor)
    co.pesar(obj, [co.dono(h[2], p)] * total)


def bloco(p, eixo, lado, fora, comp, larg, grosso):
    """Box that starts at p and goes along `eixo`."""
    bm = bmesh.new()
    vs = [[bm.verts.new(p + eixo * comp * k + lado * larg / 2 * i + fora * grosso / 2 * j) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k in (0, 1)]
    for i in range(4):
        bm.faces.new((vs[0][i], vs[0][(i + 1) % 4], vs[1][(i + 1) % 4], vs[1][i]))
    bm.faces.new(vs[0])
    bm.faces.new(vs[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def alcas(co, ctx, lista):
    """Straps over the shoulders, from the chest to the back: `x`, `larg`, angles `de` and `ate` (0 straight ahead,
    90 up, 180 behind) seen from the middle of the shoulder; `botao` is the radius of the stud at each end."""
    cy, zc = ctx['osso']('spine_03')[0].y, ctx['osso']('upperarm_l')[0].z - 0.045
    for i, a in enumerate(lista):
        for s in (1, -1):
            def acerto(g, x):
                d = Vector((0, -math.cos(math.radians(g)), math.sin(math.radians(g))))
                return co.bvh.ray_cast(Vector((s * x, cy, zc)) + d * 0.3, -d)
            abre = a.get('abre', 0)  # farther out behind than ahead
            x_ = lambda g: a['x'] + abre * (g - a['de']) / (a['ate'] - a['de'])
            linhas = [[acerto(g, x_(g) + a['larg'] * u) for u in lin(-0.5, 0.5, 5)] for g in lin(a['de'], a['ate'], 22)]
            co.retalho(f'alca{i}{s}', linhas, a.get('alto', 0.006), a['cor'])
            if a.get('botao'):
                for j, g in enumerate((a['de'] + 5, a['ate'] - 5) if a.get('atras', True) else (a['de'] + 5,)):
                    botao(co, f'alca_botao{i}{s}{j}', acerto(g, x_(g)), a['botao'], a.get('cor_botao', 'metal'))


def talabartes(co, ctx, lista):
    """Belts slung on the hips: `t` above the hem at the front, `cai` how much lower they are at the side (`para` l, r
    or lr). A raised band that follows the cloth."""
    cy = co.rig.data.bones['spine_02'].head_local.y
    for i, a in enumerate(lista):
        N, larg, alto = 48, a['larg'], a.get('alto', 0.007)
        para = {'l': lambda s: max(0.0, s), 'r': lambda s: max(0.0, -s), 'lr': abs}[a.get('para', 'lr')]
        g0, g1 = a.get('arco', (0, 360))
        linhas = []
        for q in lin(-0.5, 0.5, 4):
            volta = []
            for g in lin(g0, g1, N + 1):
                s = math.sin(math.radians(g))
                volta.append(co.ao_redor(ctx['barra_jaqueta'] + a['t'] - a['cai'] * suave(para(s)) + larg * q, g))
            linhas.append(volta)
        # A hand or a sleeve may be met first, and between the legs there is nothing: even the distance out.
        raio = [sorted(math.hypot(l[j][0].x, l[j][0].y - cy) for l in linhas if l[j][0] is not None) for j in range(N + 1)]
        if any(not r for r in raio):
            print(f'TALABARTE {i}: fora da roupa')
            continue
        raio = [r[len(r) // 2] for r in raio]
        liso = []
        for j in range(N + 1):
            viz = sorted(raio[(j + k) % N] if g1 - g0 >= 360 else raio[max(0, min(N, j + k))] for k in range(-4, 5))
            liso.append(min(raio[j], viz[4] * 1.06))
        for _ in range(2):
            liso = [max(liso[j], (liso[j - 1 if j else (N - 1 if g1 - g0 >= 360 else 0)] + liso[(j + 1) if j < N else (1 if g1 - g0 >= 360 else N)]) / 2) for j in range(N + 1)]
        nova = []
        for l in linhas:
            volta = []
            for j, h in enumerate(l):
                g = math.radians(g0 + (g1 - g0) * j / N)
                d = Vector((math.sin(g), -math.cos(g), 0))
                z = h[0].z if h[0] is not None else next(o[j][0].z for o in linhas if o[j][0] is not None)
                idx = h[2] if h[0] is not None else next(o[j][2] for o in linhas if o[j][0] is not None)
                volta.append((Vector((0, cy, z)) + d * liso[j], d, idx, 0.0))
            nova.append(volta)
        co.retalho(f'talabarte{i}', nova, alto, a['cor'])


def pontas(co, por, lista):
    """Loose end of a strap that stands off a limb, with a metal tip."""
    for i, a in enumerate(lista):
        for l in a.get('lado', 'lr'):
            nome = f"{a['osso']}_{l}"
            h = co.no_osso(nome, a['t'], a.get('graus', 90))
            if h[0] is None:
                continue
            b = co.rig.data.bones[nome]
            desce = (b.tail_local - b.head_local).normalized()
            d = (co.radial(nome, a.get('graus', 90)) - desce * a.get('sobe', 0.25)).normalized()
            fora = d.cross(desce).normalized()
            lado = fora.cross(d).normalized()
            por(f'ponta{i}{l}', bloco(h[0] - d * 0.004, d, lado, fora, a['comp'], a['larg'], 0.006), a['cor'], {nome: 1.0})
            por(f'ponta_metal{i}{l}', bloco(h[0] + d * (a['comp'] - 0.006), d, lado, fora, 0.012, a['larg'] * 1.12, 0.009), 'metal', {nome: 1.0})


def tiras_da_gola(pescoco, W, sobe_y, gola, por):
    """Bands around a stand collar, with a stud at each end: `alto` in the units of the collar, `larg`, `arco` in
    degrees to each side of `meio`."""
    perfil = ((-0.4, 1.08), (-0.12, 0.95), (0.2, 0.9), (0.66, 0.96))
    ga, raio = gola['altura'], gola.get('raio', 1)

    def ponto(alt, g, fora):
        a = math.radians(g)
        r = W * tabela(perfil, alt) * raio + fora
        return pescoco + Vector((math.sin(a) * r, sobe_y * ((alt * ga if alt > 0 else alt) + 0.42) * W - math.cos(a) * r * 0.86, W * (alt * ga * (1 - 0.2 * math.cos(a)) if alt > 0 else alt)))
    ossos = {'spine_03': 0.75, 'neck_01': 0.25}
    for i, t in enumerate(gola['tiras']):
        m, arco = t.get('meio', 0), t['arco']
        bm, linhas = bmesh.new(), []
        for dz, f in ((-0.5, 0.0), (-0.46, 0.005), (0.46, 0.005), (0.5, 0.0)):
            linhas.append([bm.verts.new(ponto(t['alto'] + dz * t['larg'], g, f)) for g in lin(m - arco, m + arco, 21)])
        for a, b in zip(linhas, linhas[1:]):
            for j in range(20):
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        bm.normal_update()
        for f in bm.faces:
            d = f.calc_center_median() - pescoco
            if f.normal.x * d.x + f.normal.y * d.y < 0:
                f.normal_flip()
        por(f'gola_tira{i}', bm, t['cor'], ossos)
        for s in (-1, 1):
            g = m + s * arco
            p, n = ponto(t['alto'], g, 0.004), Vector((math.sin(math.radians(g)), -math.cos(math.radians(g)), 0))
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=t.get('botao', 0.009))
            for v in bm.verts:
                v.co = p + v.co - n * (v.co.dot(n) * 0.35)
            por(f'gola_botao{i}{s}', bm, t.get('cor_botao', 'metal'), ossos)


def pelagem(caminho, ra, rb, tam, por, nome, ossos, fechado, semente=5):
    """Thick fur along a path of (point, outward, up): a soft roll covered by flat pointed tufts that lie on each
    other. With loose cones it looked like gravel."""
    bm, sorte, n = bmesh.new(), random.Random(semente), len(caminho)
    fino = lambda i: 1.0 if fechado else max(0.25, math.sin(math.pi * min(0.5, (min(i, n - 1 - i) + 0.6) / 7)))

    def em(i, g):
        p, fora, cima = caminho[i % n]
        k, a = fino(i % n), math.radians(g)
        return p + (fora * ra * math.cos(a) + cima * rb * math.sin(a)) * k, (fora * math.cos(a) / ra + cima * math.sin(a) / rb).normalized(), (fora * ra * math.sin(a) - cima * rb * math.cos(a)).normalized()
    M = 12
    rolo = [[bm.verts.new(em(i, 360 * j / M)[0]) for j in range(M)] for i in range(n)]
    for i in range(n if fechado else n - 1):
        for j in range(M):
            bm.faces.new((rolo[i][j], rolo[(i + 1) % n][j], rolo[(i + 1) % n][(j + 1) % M], rolo[i][(j + 1) % M]))
    if not fechado:
        bm.faces.new(rolo[0])
        bm.faces.new(rolo[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Drawn fur is a smooth roll with a ragged edge: long tufts at both rims, a few nearly flat ones between them.
    for fila, (g, sobe, solto) in enumerate(((118, True, 0.3), (100, True, 0.5), (35, False, 0.08), (-25, False, 0.12), (-62, False, 0.35), (-88, False, 0.5))):
        for i in range(n if fechado else n - 1):
            if fila % 2 and not fechado and i == n - 2:
                continue
            p, nor, desce = em(i, g + sorte.uniform(-8, 8))
            q = em(i + 1, g)[0]
            ao_longo = (q - p).normalized()
            m = p.lerp(q, 0.5 if fila % 2 else 0.05)
            larg = (q - p).length * sorte.uniform(0.8, 1.2)
            d = ((-desce if sobe else desce) + nor * sorte.uniform(0.3, 1) * solto + ao_longo * sorte.uniform(-0.3, 0.3)).normalized()
            t = tam * sorte.uniform(0.7, 1.25) * (0.6 + 0.4 * fino(i % n))
            a, b, c, x = (bm.verts.new(v) for v in (m - ao_longo * larg - nor * 0.002, m + ao_longo * larg - nor * 0.002, m + nor * tam * 0.03, m + d * t))
            for f in ((a, c, x), (c, b, x)):
                f_ = bm.faces.new(f)
                f_.normal_update()
                if f_.normal.dot(nor) < 0:
                    f_.normal_flip()
            f_ = bm.faces.new((a, x, b))
            f_.normal_update()
            if f_.normal.dot(nor) > 0:
                f_.normal_flip()
    por(nome, bm, 'pelagem', ossos)


def pelos(co, pescoco, W, cfg, por):
    """Fur collar of an open jacket (`gola`), lying on the shoulders and open in a V, and fur around the shins."""
    g = cfg.get('gola')
    if g:
        abre, centro = g.get('abre', 24), pescoco + Vector((0, 0, -0.6 * W))
        caminho = []
        for a in lin(abre, 360 - abre, 34):
            lado = abs((a + 180) % 360 - 180)  # 0 ahead, 180 behind
            r = math.radians(a)
            e = math.radians(tabela(g.get('subida', ((0, -22), (45, 6), (90, 42), (135, 40), (180, 34))), lado))
            d = Vector((math.sin(r) * math.cos(e), -math.cos(r) * math.cos(e), math.sin(e)))
            h = co.bvh.ray_cast(centro + d * 0.35, -d)
            if h[0] is None:
                continue
            n = (h[1].normalized() + d * 0.6).normalized()
            dentro = (pescoco + Vector((0, 0, 0.9 * W)) - h[0]).normalized()
            cima = (dentro - n * dentro.dot(n)).normalized()
            caminho.append((h[0] + n * g['alto'] * 0.55 + cima * g['larg'] * g.get('sobe', 0.25) * suave((lado - 50) / 60), n, cima))
        for _ in range(3):
            caminho = caminho[:1] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]).normalized(), (a[2] + 2 * b[2] + c[2]).normalized()) for a, b, c in zip(caminho, caminho[1:], caminho[2:])] + caminho[-1:]
        pelagem(caminho, g['alto'], g['larg'], g.get('tufo', 0.03), por, 'pelo_gola', {'spine_03': 0.92, 'neck_01': 0.08}, False)
    c = cfg.get('canela')
    if isinstance(c, dict):
        for l in 'lr':
            nome = f'calf_{l}'
            b = co.rig.data.bones[nome]
            eixo = (b.tail_local - b.head_local).normalized()
            m = b.head_local.lerp(b.tail_local, c['t'])
            hs = [co.no_osso(nome, c['t'], q) for q in range(0, 360, 20)]
            rs = sorted((h[0] - m).length for h in hs if h[0] is not None)
            raio = rs[len(rs) // 2] + c.get('sai', 0.0)
            caminho = [(m + co.radial(nome, q) * raio, co.radial(nome, q), -eixo) for q in range(0, 360, 20)]
            pelagem(caminho, c['alto'], c['larg'], c.get('tufo', 0.03), por, f'pelo_canela_{l}', {nome: 1.0}, True, 9)


def por_cima(co, ctx, traje, por, pescoco, W, sobe_y):
    alcas(co, ctx, traje.get('alcas', ()))
    talabartes(co, ctx, traje.get('talabartes', ()))
    pontas(co, por, traje.get('pontas', ()))
    if traje['gola'].get('tiras'):
        tiras_da_gola(pescoco, W, sobe_y, traje['gola'], por)
    for i, b in enumerate(traje.get('botoes', ())):
        if b.get('osso'):  # studs down a limb: `t` along the bone, `graus` around it
            for l in b.get('lado', 'lr'):
                botao(co, f'botao{i}{l}', co.no_osso(f"{b['osso']}_{l}", b['t'], b.get('graus', 90)), b['r'], b.get('cor', 'metal'), b.get('alto', 0.6))
            continue
        for s in (1, -1) if b.get('espelho') else (1,):
            h = co.reto(s * b['x'], ctx['barra_jaqueta'] + b['z'], 1 if b.get('atras') else -1)
            if h[0] is not None and b.get('sai'):  # over a belt: straight ahead, clear of its thickness
                frente = Vector((0, 1 if b.get('atras') else -1, 0))
                h = (h[0] + frente * b['sai'], frente, *h[2:])
            botao(co, f'botao{i}{s}', h, b['r'], b.get('cor', 'metal'), b.get('alto', 0.6))
