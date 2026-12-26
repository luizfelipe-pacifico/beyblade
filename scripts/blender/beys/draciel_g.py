"""Draciel G: Shield Hammer, Final Clutch Base and Right EG Metal Ball.

Photo coordinates and measured dimensions live in draciel-g.json.
"""
import math

from mathutils import Matrix, Vector, geometry

from comum import dobro, fazer_disco, plano, uv_de
from pecas import Peca, arco, circulo, girar, perfil, retangulo, suave


def _uniao(poligonos):
    """One outline around overlapping polygons (Blender's curve fill cannot take holes that cross)."""
    vs, fs = [], []
    for q in poligonos:
        fs.append(list(range(len(vs), len(vs) + len(q))))
        vs += [Vector(p) for p in q]
    pts, _, tri, *_ = geometry.delaunay_2d_cdt(vs, [], fs, 1, 1e-5)
    lados = {(t[i], t[(i + 1) % len(t)]) for t in tri for i in range(len(t))}
    segue = {a: b for a, b in lados if (b, a) not in lados}
    lacos = []
    while segue:
        i = next(iter(segue))
        laco = []
        while i in segue:
            laco.append(tuple(pts[i]))
            i = segue.pop(i)
        lacos.append(laco)
    return max(lacos, key=len)


def _menor(q, k):
    x, y = (sum(p[i] for p in q) / len(q) for i in (0, 1))
    return [(x + (a - x) * k, y + (b - y) * k) for a, b in q]


def _cantos(q, r=0.3):
    """Short chamfer on each corner: molded, still straight-sided."""
    s = []
    for i, p in enumerate(q):
        v = Vector(p)
        for o in (q[i - 1], q[(i + 1) % len(q)]):
            d = Vector(o) - v
            s.append(tuple(v + d * min(r / max(d.length, 1e-6), 0.35)))
    return s


def _plano_inclinado(q, queda, r0=12.8):
    """Tilt of a flat face that falls outward along its own axis: every plate of a shield shares it."""
    c = Vector((sum(p[0] for p in q), sum(p[1] for p in q))).normalized()
    return lambda x, y: -queda * (c.x * x + c.y * y - r0)


def _inclinar(ob, f, piso=None):
    """`piso`: the lower face stays flat at this height and only the top tilts."""
    for v in ob.data.vertices:
        if piso is None:
            v.co.z += f(v.co.x, v.co.y)
        elif v.co.z > piso + 0.3:
            v.co.z = max(piso + 0.12, v.co.z + f(v.co.x, v.co.y))
    return ob


def fazer_chip(F, M):
    c = F['chip']
    k, (z0,z1), zg = c['mm_px'], c['z'], c['z_gancho']
    r, rs = c['raio']*k, c['raio_adesivo']*k
    p = Peca('chip')
    p.torno([(0,z0),(r-.3,z0),(r,z0+.3),(r,z1-.35),(r-.1,z1-.1),
             (r-.35,z1),(rs+.25,z1),(rs+.05,z1-.08),(rs,z1-.3),(0,z1-.3)],M['corpo'],128)
    giro=math.radians(c['giro_arte'])
    uv=lambda q:uv_de(128,k)((q[0]*math.cos(giro)+q[1]*math.sin(giro),q[1]*math.cos(giro)-q[0]*math.sin(giro)))
    p.adesivo(circulo(rs-.03,96),z1-.26,M['adesivo_chip'],uv)
    w=c['meia_largura']*k; r0,r1,abre=c['gancho']
    for g in (0,180):
        p.placa(girar(retangulo(7.1,11.2,-w,w),g),z0+.08,z1-.75,M['corpo'],(),.2)
        p.placa(girar(retangulo(10.8,r0*k+.6,-w,w),g),z0+1.7,z1-.75,M['corpo'],(),.2)
        p.placa(girar(retangulo(r*.9,r+1.1,-w*.96,w*.96),g),z0+.14,z1-.45,M['corpo'],(),.2)
        aba=arco(r1*k,-abre,abre,2)+arco((r0+2)*k,abre*1.02,-abre*1.02,2)
        p.placa(girar(aba,g),z1-1.3,zg,M['corpo'],(),.25,3)
        p.placa(girar(retangulo(r0*k-.4,r0*k+.9,-w*.6,w*.6),g),z0+.9,z1-1,M['corpo'],(),.2)
        for s in (-1,1):
            p.placa(girar(retangulo(8.9,10.0,s*(w+.45)-.5,s*(w+.45)+.5),g),z0+.1,z1-.55,M['corpo'],(),.15)
    return p.juntar(c['eixo'])


def fazer_anel(F, M):
    a, mat, ade = F['anel'], M['corpo'], M['adesivo_anel']
    k, (z0, za, zd, zt), queda = a['mm_px'], a['z'], a['caimento']
    px = lambda q: plano(q, a['centro'], k)
    b, q4 = a['fundo'], a['quarto']
    pf = lambda q: plano(q, b['centro'], b['mm_px'])
    uv = uv_de(a['uv_meio'], k)
    eixo = F['chip']['eixo']

    def espelho(q):
        t = 2 * math.radians(eixo)
        return [(x * math.cos(t) + y * math.sin(t), x * math.sin(t) - y * math.cos(t)) for x, y in reversed(q)]

    p = Peca('anel')
    ra = a['raio_assento']
    contorno = dobro(px(a['meio_contorno']))
    janela = dobro(pf(b['janela']) + arco(ra, 51, 138))
    bolsos = [_cantos(pf(q), 0.35) for q in b['bolsos']]
    c0, c1, g0, g1 = b['canal']
    canal = arco(c1, g0, g1) + arco(c0, g1, g0)
    nichos = [pf(q) for q in b['nichos']]
    duas = lambda q: [q, girar(q, 180)]
    ponta = _cantos(pf(b['ponta']), 0.3)
    fenda = arco(13.5, eixo - 14, eixo + 14) + arco(12.75, eixo + 14, eixo - 14)
    furos = [circulo(b['raio_furo'], 20, c) for c in px([q4['furo']]) + espelho(px([q4['furo']]))]
    # Three depths underneath, as molded: the curved channel, the notches beside the shields and, up to
    # the back of the sloped faces, the wedge pockets.
    raso = _uniao([canal, *nichos, *bolsos])
    p.placa(contorno, z0, za, mat, [janela, *duas(raso), *duas(ponta), *duas(fenda), *(q for f in furos for q in duas(f))], 0.1, 1)
    p.placa(_menor(contorno, 0.99), za - 0.05, zd, mat, [_menor(janela, 1.006), *(q for f in bolsos + furos for q in duas(f)), *duas(ponta)], 0.05, 1)

    for g in (0, 180):
        rot = lambda q: girar(q, g)
        for escudo, adesivo, bolso in zip(a['escudos'], a['adesivos']['azul'], bolsos):
            fora, dentro = rot(_cantos(px(escudo), 0.35)), rot(px(adesivo))
            f = _plano_inclinado(fora, queda)
            _inclinar(p.placa(_menor(fora, 0.985), za - 0.02, zt - 0.6, mat, [rot(bolso)], 0.05, 1), f, za)
            _inclinar(p.placa(_menor(fora, 0.99), zt - 0.85, zt - 0.3, mat, (), 0.1, 1), f)
            _inclinar(p.placa(fora, zt - 0.4, zt, mat, [dentro], 0.17, 2), f)
            _inclinar(p.adesivo(_menor(dentro, 1.01), zt - 0.24, ade, uv), f)
        # The valleys between the shields run to the rim, one step lower, with the triangles on them.
        for vao, tri in zip(a['vaos'], a['adesivos']['preto']):
            q = rot(px(vao))
            f = _plano_inclinado(q, queda)
            _inclinar(p.placa(q, za + 0.02, zt - 0.4, mat, (), 0.08, 1), f, za)
            _inclinar(p.adesivo(rot(px(tri)), zt - 0.34, ade, uv), f)
        # Tip: two terraces and the sloped face with the red sticker.
        alto, meio = (rot(px(q)) for q in a['ponta'])
        f = _plano_inclinado(alto, queda * 0.88)
        vermelho = rot(px(a['adesivos']['vermelho'][0]))
        # Open under the band of the chip: a frame with a hole this close to the edge fails to fill.
        v = px(a['adesivos']['vermelho'][0])
        c = px(a['ponta'][0])
        base = lambda q: (q[0], c[3][1])
        moldura = rot([c[4], c[5], c[0], c[1], c[2], c[3], base(v[3]), v[3], v[2], v[1], v[0], v[5], v[4], base(v[4])])
        p.placa(_menor(meio, 0.985), zd - 0.05, zd + 0.75, mat, (), 0.12, 1)
        _inclinar(p.placa(_menor(alto, 0.985), zd, zt - 0.3, mat, (), 0.1, 1), f, zd)
        _inclinar(p.placa(moldura, zt - 0.4, zt, mat, (), 0.1, 2), f)
        _inclinar(p.adesivo(_menor(vermelho, 1.01), zt - 0.24, ade, uv), f)
        bico = [q for q in a['meio_contorno'] if q[1] < 95 and q[0] < 372]
        esq = espelho(px(bico))
        p.placa(rot(_menor(px(bico) + esq[:-1], 0.96)), zd - 0.05, zd + 0.4, mat, (), 0.1, 2)
        for lado in (px, lambda q: espelho(px(q))):
            r2 = lambda n: rot(lado(q4[n]))
            p.placa(r2('garra'), zd - 0.05, zd + 0.45, mat, (), 0.12, 1)
            p.placa(r2('pentagono'), zd + 0.3, zd + 1.35, mat, (), 0.12, 1)
            p.placa(r2('asa'), zd - 0.05, zd + 0.45, mat, (), 0.15, 1)
            p.placa(r2('haste'), zd + 0.3, zd + 1.7, mat, (), 0.15, 1)
            furo = circulo(b['raio_furo'], 20, rot(lado([q4['furo']]))[0])
            p.placa(r2('pescoco'), zd - 0.1, zd + 0.7, mat, [furo], 0.05, 1)
            p.placa(r2('pescoco'), zd + 0.6, zd + 0.95, mat, (), 0.12, 2)
            p.placa(_cantos(r2('bloco'), 0.25), zd, zt + 0.2, mat, (), 0.18, 2)
            p.placa(r2('aba'), z0 + 1.35, zd + 1.0, mat, (), 0.15, 1)
            for (x, y, r), z in ((q4['pino'], zd + 1.35), (q4['pino_aba'], zd + 1.0)):
                c = rot(lado([[x, y]]))[0]
                r *= k
                p.torno([(0, z + r * 0.75), (r * 0.45, z + r * 0.68), (r * 0.8, z + r * 0.4), (r, z), (r, z - 0.2), (0, z - 0.2)], mat, 16, c)
        # Seat of the chip, in two levels, seen from below.
        e = eixo + g
        p.placa(arco(ra + 0.2, e - 45, e + 45) + arco(10.8, e + 45, e - 45), z0 + 0.75, zd, mat, (), 0.08, 1)
        p.placa(arco(11.0, e - 38, e + 38) + arco(9.3, e + 38, e + 20) + arco(8.55, e + 19, e - 19) + arco(9.3, e - 20, e - 38), z0 + 0.15, z0 + 1.0, mat, (), 0.15, 2)
    return p.juntar()


def fazer_base(F, M):
    b, mat = F['base'], M['corpo']
    z0, z1 = b['z']
    f = b['furo']
    z = lambda h: z0 + h*(z1-z0)/10
    p = Peca('base')
    # Dome: flat face, round shoulder, sides that open up to the flange.
    p.torno([(f, z(.55)), (f+.12, z(.22)), (f+.4, z(.04)), (f+.8, z(0)), (11.6, z(.02)), (12.1, z(.12)), (12.5, z(.38)),
             (12.8, z(.75)), (13.6, z(2.0)), (14.4, z(3.25)), (15.2, z(4.5)), (15.25, z(4.75)), (14.3, z(4.8)),
             (13.2, z(3.4)), (12.0, z(1.8)), (f+1.2, z(1.4)), (f, z(1.4))], mat, 96)
    p.torno([(14.2, z(4.6)), (14.35, z(4.6)), (14.35, z(6.1)), (14.2, z(6.1))], mat, 96)
    # Flange that carries the yellow strips, at 45 degrees, and the upright rim under the disk.
    p.torno([(14.3, z(5.75)), (15.5, z(5.75)), (15.75, z(5.95)), (18.3, z(8.35)), (18.35, z(8.6)), (18.35, z(9.8)), (18.2, z1),
             (17.4, z1), (17.3, z(8.8)), (14.3, z(6.2))], mat, 96)
    r0, r1 = b['adesivo_anel']
    for a0, a1 in b['arcos']:
        rm, m = (r0+r1)/2, (r1-r0)/2
        d = math.degrees(m/rm)
        # Round ends, as on the die-cut sticker.
        ponta = lambda ang, g0: [(rm*math.cos(math.radians(ang)) + x, rm*math.sin(math.radians(ang)) + y) for x, y in girar(arco(m, g0, g0+180, 15), ang)][1:-1]
        q = arco(r1, a0+d, a1-d, 2) + ponta(a1-d, 0) + arco(r0, a1-d, a0+d, 2) + ponta(a0+d, 180)
        p.adesivo(q, z(-.03), M['adesivo_base'], uv_de(13, 1, -1), True)

    setor = lambda r, meia, r2, g: girar(arco(r, -math.degrees(math.asin(meia/r)), math.degrees(math.asin(meia/r)), 2) + [(r2, meia*1.03), (r2, -meia*1.03)], g)
    for g in (0, 180):
        # Wide wing: two ledges, and the shoulder of the dome running out over them in three ribs.
        p.placa(setor(19.65, 8.6, 15.0, g), z(4.7), z(7.6), mat, (), .3, 2)
        p.placa(setor(19.25, 8.1, 15.0, g), z(7.4), z1, mat, (), .2, 2)
        p.placa(setor(18.95, 7.9, 14.8, g), z(4.1), z(4.9), mat, (), .25, 2)
        corpo = lambda r, h=0: [(12.2, z(.32+h)), (13.3, z(.62+h)), (14.4, z(1.35+h)), (r-.55, z(3.0+h)), (r, z(3.6+h)), (r, z(5.2)), (12.2, z(5.2))]
        for y0, y1 in ((-6.3, -4.0), (-1.9, 1.9), (4.0, 6.3)):
            p.placa(corpo(18.0 if abs(y0+y1) < .1 else 17.7), -(y1-y0)/2, (y1-y0)/2, mat, (), .15, 2, matriz=perfil(g, (y0+y1)/2))
        for s in (-1, 1):
            p.placa([(12.2, z(.32)), (13.3, z(.62)), (14.4, z(1.35)), (14.75, z(1.7)), (14.75, z(5)), (12.2, z(5))], -1.2, 1.2, mat, (), .08, 1, matriz=perfil(g, s*2.95))
            p.placa([(14.4, z(2.6)), (15.0, z(2.0)), (16.4, z(2.75)), (17.2, z(3.6)), (17.2, z(5)), (14.4, z(5))], -.85, .85, mat, (), .15, 2, matriz=perfil(g, s*2.95))
        # Narrow side: an open tray with the pinned clip and its two prongs over the dome.
        e = g+90
        p.placa(setor(19.65, 7.3, 14.8, e), z(5.2), z(7.6), mat, (), .25, 2)
        p.placa(setor(19.25, 6.9, 14.8, e), z(7.4), z1, mat, (), .2, 2)
        am = math.degrees(math.asin(7.3/19.65))
        p.placa(girar(arco(19.6, -am, am, 2) + arco(18.95, am-.6, -am+.6, 2), e), z(4.6), z(5.4), mat, (), .15, 2)
        for s in (-1, 1):
            p.placa([(16.0, z(2.9)), (16.4, z(2.6)), (18.3, z(3.5)), (18.75, z(4.1)), (18.75, z(5.4)), (16.0, z(5.4))], -1.85, 1.85, mat, (), .25, 3, matriz=perfil(e, s*3.45))
            p.placa([(13.1, z(.9)), (13.6, z(1.0)), (16.3, z(2.95)), (16.3, z(4.6)), (14.7, z(4.2))], -.95, .95, mat, (), .15, 2, matriz=perfil(e, s*3.2))
            p.placa(girar(retangulo(14.8, 17.6, s*6.95-.3, s*6.95+.3), e), z(5.0), z(5.4), mat, (), .12, 1)
        c = girar([(16.75, 0)], e)[0]
        p.placa(girar(retangulo(15.6, 18.6, -1.75, 1.75), e), z(3.7), z(5.4), mat, [circulo(1.2, 32, c)], .12, 2)
        p.torno([(0, z(4.0)), (.3, z(4.04)), (.55, z(4.2)), (.68, z(4.45)), (.68, z(5.3)), (0, z(5.3))], M['aco'], 24, c)
    for g in (47, 133, 227, 313):
        # Wall under the shoulder with its two square windows.
        for a0, a1 in ((-17, -9.5), (-5, 5), (9.5, 17)):
            p.placa(arco(15.2, g+a0, g+a1, 2) + arco(14.5, g+a1, g+a0, 2), z(4.7), z(5.85), mat, (), .05, 1)
        # Yellow strip: straight ends, thin black edge on the inside and on the ends, none on the rim.
        r2, r3, meia = 15.85, 18.25, 16.3
        q = [v for i in range(13) for v in [(r3, -meia + i*meia/6)]] + [v for i in range(13) for v in [(r2, meia - i*meia/6)]]
        q = [(r*math.cos(math.radians(g+t)), r*math.sin(math.radians(g+t))) for r, t in q]
        uv = lambda v: ((math.hypot(v[0], v[1])-r2)/(r3-r2), ((math.degrees(math.atan2(v[1], v[0]))-g+180) % 360-180+meia)/(2*meia))
        ob = p.adesivo(q, 0, M['adesivo_faixa'], uv, True)
        for v in ob.data.vertices:
            v.co.z = z(5.95) + (math.hypot(v.co.x, v.co.y)-15.75)*(2.4/2.55)*(z1-z0)/10 - .07
    # Hidden socket inferred from the contemporary Final Clutch Base.
    p.placa(circulo(14.6, 96), z(4.9), z(5.6), mat, [circulo(14.0, 72)], .1, 1)
    for g in (0, 180):
        for s in (-1, 1):
            p.placa(girar(retangulo(10.8, 16.8, s*5-.4, s*5+.4), g), z(5.4), z1-1, mat, (), .15, 1)
    ob = p.juntar(b['giro'])
    # Traced at 0.111 mm/px; the assembled photo, next to the disk, shows it 3% smaller.
    ob.data.transform(Matrix.Diagonal((.97, .97, 1, 1)))
    return ob


def fazer_motor(F, M):
    m, mat, aco = F['motor'], M['motor'], M['aco']
    p = Peca('motor')
    # Cast zinc is duller than the steel tip of the other gears.
    liga = next(n for n in aco.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs
    liga['Roughness'].default_value, liga['Metallic'].default_value = .48, .8
    liga['Base Color'].default_value = (.29, .31, .3, 1)
    p.torno([(0,0),(.4,.05),(.8,.22),(1.1,.5),(1.3,.85),(1.5,1.1),(2.3,1.35),(2.5,1.55),(2.65,1.6),
             (3.5,2.3),(3.95,2.85),(4.05,3.15),(4.3,3.2),(4.35,3.4),(0,3.4)],aco,64)
    c0, c1 = m['z_colar']
    dente = lambda r, d: dobro(girar(arco(r, 28+d, 168-d) + arco(4.55, 169, 207), m['giro_colar']))
    p.placa(dente(5.45, 0), c0, c0+1.5, aco, (), .25, 2)
    p.placa(dente(5.65, 1.5), c0+1.3, c1, aco, (), .15, 2)
    t0, t1 = m['z_tambor']
    rt, rs, asa = m['raio_tambor'], m['raio_tampa'], m['asa']
    # Neck, plate and the bands of the drum.
    p.torno([(0,7.7),(5.75,7.7),(5.95,7.9),(6.0,9.3),(6.35,10.0),(6.9,t0+.05),(0,t0+.05)],mat,80)
    p.torno([(0,t0),(rt-.35,t0),(rt,t0+.35),(rt,t0+2.35),(rt-.1,t0+2.45),(rt-.45,t0+2.5),(rt-.45,t0+2.8),(rt-.2,t0+2.85),
             (rt-.2,t0+6.0),(rt-.6,t0+6.1),(rt-.6,t1),(0,t1)],mat,72)
    for g in range(0,360,60):
        p.placa(arco(rt-.02,g+8,g+44)+arco(rt-.6,g+44,g+8),t0+2.95,t0+5.9,mat,(),.08,1)
    for g in range(20,380,90):
        p.placa(arco(rt+.3,g,g+52)+arco(rt-.8,g+52,g),t0+6.0,t1-.05,mat,(),.15,2)
    for g in (90,214,250):  # molded holes of the plate
        p.torno([(0,t0-.02),(.35,t0-.02),(.35,t0+.05),(0,t0+.05)],M['nylon'] if g==214 else mat,16,girar([(7.8,0)],g)[0])
    for g in (0,180):
        q = lambda l: girar(l, g)
        p.placa(q(retangulo(5.6,12.2,-1.55,1.55)),t0-1.0,t0+.6,mat,(),.2,2)
        p.placa(q([(8,-3.9),(11.0,-3.9),(asa,-1.2),(asa,1.2),(11.0,3.9),(8,3.9)]),t0+.1,t0+1.9,mat,(),.2,2)
        p.placa(q(circulo(1.75,32,(11.75,0))),t0-1.15,t0+.4,mat,(),.2,2)
        p.placa(q(retangulo(8.4,12.7,-1.6,1.6)),t0+1.7,t0+5.6,mat,(),.7,3)
        x, y = q([(11.75,0)])[0]
        p.torno([(0,t0-1.62),(.7,t0-1.6),(1.1,t0-1.45),(1.25,t0-1.25),(1.25,t0-1.1),(0,t0-1.1)],aco,32,(x,y))
        for s in (35,125):
            p.placa([(x+u,y+v) for u,v in girar(retangulo(-.6,.6,-.13,.13),g+s)],t0-1.64,t0-1.5,mat,(),.02,1)
    p.placa(girar(retangulo(5.5,7.7,-.6,.6),-80),t0-1.9,t0-.75,M['nylon'],(),.25,3)
    # Upper coupling follows the existing right-spin EG generation.
    p.placa(circulo(rs,80),t1-.1,18.5,mat,(),.2,2)
    for g in (45,135,225,315):
        p.placa(girar(retangulo(7.8,9.15,-1.6,1.6),g),t1+.1,18.25,mat,(),.2,2)
    p.torno([(0,18.5),(.6,18.5),(.6,18.7),(0,18.7)],mat,24)
    return p.juntar(m['giro'])


PECAS={'chip':fazer_chip,'anel':fazer_anel,'disco':fazer_disco,'motor':fazer_motor,'base':fazer_base}
