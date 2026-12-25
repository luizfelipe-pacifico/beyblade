"""Clips outside of the launch: `mostrar` (the bey held out to the opponent) and `derrota` (falls to one knee).

`f` is the module personagem.py, with its helpers. As in every clip, the right arm here is the one with the
launcher and `chave` mirrors it.
"""
import math

from mathutils import Matrix, Quaternion, Vector

suave = lambda x: (lambda k: k * k * (3 - 2 * k))(max(0.0, min(1.0, x)))
parte = lambda q, a, b: suave((q - a) / (b - a))
FIM_MOSTRAR, FIM_DERROTA = 40, 62
LACO_MOSTRAR, LACO_DERROTA = 60, 120


def mostrar(rig, nova, base, f):
    """Feet well apart, the arm straight ahead and the palm open to the opponent, with the top of the bey on it."""
    o = rig.data.bones
    ombro, m = o['upperarm_l'].head_local, o['hand_l'].head_local
    e = o['lowerarm_l'].head_local
    alcance = (e - ombro).length + (m - e).length
    perna = sum((o[n].tail_local - o[n].head_local).length for n in ('thigh_l', 'calf_l'))
    sobe = math.radians(14)
    frente = Vector((-0.12, -math.cos(sobe), math.sin(sobe))).normalized()
    # The wrist gives 52 degrees: with the arm a little raised the top of the bey looks almost straight ahead.
    ded = math.radians(14 + 52)
    giro = f.giro_da_mao(rig, 'l', Vector((0, -math.cos(ded), math.sin(ded))), Vector((0, -math.sin(ded), -math.cos(ded))))
    pes0 = {l: o[f'foot_{l}'].head_local.copy() for l in 'lr'}
    larg = 0.29 * perna

    def pose(k, estica, vivo=0.0):
        """`k`: how far into the stance; `estica`: how far the arm went, 1 at the pose."""
        pes = {}
        for l, s, dy in (('l', 1, -0.11), ('r', -1, 0.09)):
            x = parte(k, 0, 0.6) if l == 'l' else parte(k, 0.35, 1)
            alvo = Vector((s * larg, pes0[l].y + dy, pes0[l].z))
            pes[l] = (None, pes0[l].lerp(alvo, x) + Vector((0, 0, 0.035 * math.sin(math.pi * x))), Quaternion((0, 0, 1), math.radians(s * 16 * x)))
        lugar = Vector((0, -0.02 * k, -0.075 * perna * k - 0.004 * vivo))
        punho = ombro + frente * alcance * (0.985 - 0.004 * vivo)
        no_ar = f.braco(rig, 'l', punho, giro)
        guarda = f.braco_solto(rig, 'l', -14, 88)  # by the ribs, before it shoots out
        bracos = f.misturar_braco(rig, 'l', guarda, no_ar, estica) if estica >= 0 else guarda
        solto = f.braco_solto(rig, 'r', -10 - 3 * vivo, 62)
        return f.juntar(bracos, solto, f.fechar_maos(rig, {'l': 26, 'r': f.FECHADO}), {
            'lugar': [lugar], **f.pernas_plantadas(rig, Matrix.Translation(lugar), pes),
            'spine_01': [((1, 0, 0), 4 * k)],
            'spine_02': [((1, 0, 0), -1.5 * vivo)],
            'spine_03': [((0, 0, 1), -7 * max(0, estica))],
            'head': [((0, 0, 1), 7 * max(0, estica)), ((1, 0, 0), -2 * k + 1.2 * vivo)],
        })
    nova('mostrar')
    parado = f.juntar(base, {})
    for q in range(0, FIM_MOSTRAR + 1):
        k = parte(q, 2, 20)
        estica = f.curva([(0, 0), (14, 0), (21, 1.0), (24, 1.03), (30, 1.0), (FIM_MOSTRAR, 1.0)], q)
        p = pose(k, min(1.0, estica))
        entra = parte(q, 0, 12)
        for n, v in list(p.items()):  # from the arms at rest to the guard
            if entra < 1 and n in parado:
                p.update({n: f.misturar({n: parado[n]}, {n: v}, entra)[n]})
        f.chave(rig, q, p)
    nova('mostrando')
    for q in range(0, LACO_MOSTRAR + 1, 5):
        f.chave(rig, q, pose(1, 1, math.sin(q / LACO_MOSTRAR * 2 * math.pi)))


def derrota(rig, nova, base, f):
    """Takes the hit, staggers and falls to one knee; stays there, angry and out of breath, and looks up again."""
    pes_do_afundo, bacia, _ = f.afundo(rig)

    def pose(k, golpe, tomba, cabeca, ar=0.0):
        lugar = bacia(Vector((0, 0.05 * golpe * (1 - k), 0)), Quaternion(), k)
        return f.juntar(f.braco_solto(rig, 'l', 0.8 * tomba - 26 * golpe + 2 * ar, 16 + 14 * k + 20 * golpe),
                        f.braco_solto(rig, 'r', 0.9 * tomba - 20 * golpe + 2 * ar, 24 + 10 * k + 16 * golpe),
                        f.fechar_maos(rig, {'l': f.FECHADO * k, 'r': f.FECHADO}), {
            'lugar': [lugar], **f.pernas_plantadas(rig, Matrix.Translation(lugar), pes_do_afundo(k)),
            'spine_01': [((1, 0, 0), 0.4 * tomba - 6 * golpe)],
            'spine_02': [((1, 0, 0), 0.35 * tomba - 6 * golpe - 3 * ar)],
            'spine_03': [((1, 0, 0), 0.25 * tomba - 3 * ar), ((0, 1, 0), 3 * k)],
            'clavicle_l': [((0, 1, 0), -3 * ar)], 'clavicle_r': [((0, 1, 0), 3 * ar)],
            'head': [((1, 0, 0), cabeca - 10 * golpe), ((0, 0, 1), -6 * k)],
        })
    nova('derrota')
    for q in range(0, FIM_DERROTA + 1):
        golpe = f.curva([(0, 0), (4, 1.0), (10, 0.7), (18, 0), (FIM_DERROTA, 0)], q)
        k = parte(q, 12, 36)
        tomba = f.curva([(0, 0), (12, 0), (34, 30), (40, 36), (50, 32), (FIM_DERROTA, 32)], q)
        cabeca = f.curva([(0, 0), (14, 4), (40, 20), (48, 16), (FIM_DERROTA, 16)], q)
        p = pose(k, golpe, tomba, cabeca)
        if q < 4:
            p = {**p, **{n: v for n, v in f.misturar({n: base.get(n, []) for n in p if n != 'lugar'}, {n: v for n, v in p.items() if n != 'lugar'}, q / 4).items()}}
        f.chave(rig, q, p)
    nova('derrotado')
    for q in range(0, LACO_DERROTA + 1, 3):
        ar = math.sin(q / 40 * 2 * math.pi)  # three deep breaths for each look ahead
        olha = 0.5 - 0.5 * math.cos(q / LACO_DERROTA * 2 * math.pi)
        f.chave(rig, q, pose(1, 0, 32 - 5 * olha, 16 - 46 * olha, ar))
