"""Shared anatomy of the four-legged beasts (D-095): body, legs with paws, and a big-cat or wolf head."""
import numpy as np
from escultura import V, unir


def pata(c, garras, pe, frente, pinta, cores, raio=.095, garra=.055, dedos=4):
    """Paw: pad and round toes with short claws. `frente`: where the toes point."""
    frente = unir(V(*frente))
    lado = np.cross(V(0, 0, 1), frente)
    c.bola(pe, (raio, raio * .66, raio * 1.05), (0, 0, 1), frente, k=.02, pinta=pinta)
    for i, a in enumerate(np.linspace(-.62, .62, dedos)):
        r = unir(frente * np.cos(a) + lado * np.sin(a))
        b = V(*pe) + r * raio * .92 + lado * np.sin(a) * raio * .28 + V(0, 0, -raio * .12)
        c.bola(b, (raio * .32, raio * .46, raio * .50), (0, 0, 1), r, k=.007, pinta=pinta)
        q = b + r * raio * .36
        garras.fio([(*q, raio * .15, raio * .18), (*(q + r * garra * .5 + V(0, 0, garra * .12)), raio * .12, raio * .15), (*(q + r * garra - V(0, 0, garra * .45)), .001, .001)], cores, (0, 0, 1), 8, 8)


def perna(c, garras, pontos, frente, pinta, pinta_pata, cores, raio=.095, garra=.055, k=.03):
    """pontos: (x, y, z, half width, half height) from hip or shoulder to the wrist, then the paw centre."""
    *osso, pe = pontos
    t = c.tubo([*osso, (*(V(*pe[:3]) + V(0, 0, raio * .25)), raio * .72, raio * .72)], (0, 1, .2), 60, k, pinta)
    pata(c, garras, pe[:3], frente, pinta_pata, cores, raio, garra)
    return t


class Cabeca:
    """Head frame: H(side, forward, up) in head units; `queixo` opens the mouth, `focinho` stretches the muzzle (wolf)."""

    def __init__(self, centro, desce=20, escala=1.0, vira=0):
        q, g = np.radians(desce), np.radians(vira)
        self.fr = V(np.sin(g) * np.cos(q), -np.cos(g) * np.cos(q), -np.sin(q))
        self.la = unir(np.cross(self.fr, V(0, 0, 1)))
        self.la = self.la if self.la[0] > 0 else -self.la
        self.ci = unir(np.cross(self.la, self.fr))
        self.ci = self.ci if self.ci[2] > 0 else -self.ci
        self.c, self.e = V(*centro), escala

    def H(self, x, f, u):
        return self.c + (self.la * x + self.fr * f + self.ci * u) * self.e

    def T(self, pontos):
        return [(*self.H(x, f, u), a * self.e, b * self.e) for x, f, u, a, b in pontos]

    def local(self, p):
        d = (p - self.c) / self.e
        return d @ self.la, d @ self.fr, d @ self.ci

    def montar(self, c, pinta, queixo=.055, focinho=0.0, orelha=.115, bochecha=1.0):
        """pinta(x, f, u, n) -> (colours, relief), in head units."""
        def pt(s, ang, p, n):
            x, f, u = self.local(p)
            cor, h = pinta(x, f, u, n)
            d = np.sqrt((np.abs(x) - .070) ** 2 + ((f - .118) / 1.25) ** 2 + ((u - .032) * 1.25) ** 2)  # dark rim of the eyelids
            return cor * (.10 + .90 * np.clip((d - .037) / .012, 0, 1))[:, None], h
        e, L = self.e, focinho
        bola = lambda x, f, u, r, k, **a: c.bola(self.H(x, f, u), tuple(v * e for v in r), self.ci, self.fr, k=k * e, **a, **({} if a.get('corte') else {'pinta': pt}))
        bola(0, 0, .02, (.150, .125, .150), .03)
        c.tubo(self.T([(0, .05, .045, .078, .062), (0, .15 + L * .4, .030, .055 - L * .05, .050), (0, .225 + L, .010, .046 - L * .06, .040)]), self.ci, 26, .02 * e, pt)
        c.tubo(self.T([(0, -.02, -.080, .095, .050), (0, .11 + L * .5, -.085 - queixo, .056, .034), (0, .195 + L, -.095 - queixo, .036 - L * .05, .024)]), self.ci, 26, .014 * e, pt)
        for x in (-1, 1):
            bola(x * .092, .035, -.045, (.070 * bochecha, .078, .085), .03)
            bola(x * .036, .200 + L, -.020, (.043, .038, .050), .012)
            c.tubo(self.T([(x * .026, .175, .056, .014, .014), (x * .080, .122, .080, .024, .019), (x * .124, .035, .082, .018, .016)]), self.ci, 20, .010 * e, pt)
            c.tubo(self.T([(x * .092, -.035, .095, .050, .024), (x * .118, -.055, .095 + orelha * .55, .036, .017), (x * .130, -.065, .095 + orelha, .006, .005)]), self.fr, 20, .016 * e, pt)
            bola(x * .076, .134, .032, (.018, .016, .035), .006, corte=True)

    def olhos(self, olhos, cor, pupila=None):
        for x in (-1, 1):
            olhos.olho(self.H(x * .068, .121, .033), .0335 * self.e, self.la * x * .62 + self.fr * .78, cor, self.ci)

    def bigodes(self, fios, cor='#f4f4f0', n=7, L=0.0, comp=1.0):
        rng = np.random.default_rng(2)
        for x in (-1, 1):
            for i in range(n):
                u = -.004 - .009 * (i % 4)
                f = .215 + L - .014 * (i // 2)
                l = rng.uniform(.16, .26) * comp
                a = rng.uniform(-.25, .30)
                fios.fio(self.T([(x * .062, f, u, .0015, .0015), (x * (.062 + l * .6), f - l * .10, u + l * a, .0011, .0011), (x * (.062 + l), f - l * .45, u + l * a * .7 - .03, .0002, .0002)]), [cor], self.ci, 10, 5)

    def pelagem(self, p, curto=.011, raio=.27):
        """Fur of the head: (weight of the head, length), bare around the eyes and on the nose, shorter to the front."""
        x, f, u = self.local(p)
        c = np.clip((raio - np.sqrt(x ** 2 + (f - .10) ** 2 + u ** 2)) / .09, 0, 1)
        olho = np.sqrt((np.abs(x) - .070) ** 2 + (f - .118) ** 2 + (u - .032) ** 2)
        return c, curto * (1 - .70 * np.clip((f - .08) / .12, 0, 1)) * np.clip((olho - .036) / .02, 0, 1)

    def boca(self, garras, boca, cores_dente, vermelho, queixo=.055, focinho=0.0, nariz='#d98a8a', presa=.058):
        L = focinho
        boca.fio(self.T([(0, .0, -.055 - queixo * .25, .075, .026 + queixo * .25), (0, .12 + L * .5, -.055 - queixo * .4, .044, .014 + queixo * .25), (0, .185 + L, -.055 - queixo * .5, .024, .006 + queixo * .18)]), [vermelho[0]], self.ci, 12)
        boca.fio(self.T([(0, .04, -.070 - queixo * .7, .034, .010), (0, .14 + L * .5, -.066 - queixo * .85, .028, .009), (0, .200 + L, -.062 - queixo * .8, .006, .003)]), [vermelho[1]], self.ci, 12)
        boca.fio(self.T([(-.034, .246 + L, .014, .003, .003), (0, .262 + L, .010, .020, .018), (.034, .246 + L, .014, .003, .003)]), [nariz], self.ci, 10)
        for x in (-1, 1):
            for f, l, g in ((.222, presa, .011), (.175, presa * .42, .009), (.140, presa * .40, .009)):
                garras.fio(self.T([(x * (.034 + (.222 - f) * .30), f + L, -.040, g, g), (x * (.036 + (.222 - f) * .30), f + L + .004, -.040 - l, .0008, .0008)]), cores_dente, self.ci, 7, 8)
            for f, l, g in ((.190, presa * .75, .010), (.150, presa * .34, .008)):
                garras.fio(self.T([(x * (.026 + (.190 - f) * .3), f + L, -.082 - queixo, g, g), (x * (.028 + (.190 - f) * .3), f + L + .004, -.082 - queixo + l, .0008, .0008)]), cores_dente, self.ci, 7, 8)


def aguia(K, c, pinta, boca, vermelho, aberto=.03):
    """Bird of prey on the frame of a Cabeca: round skull, hooked beak, lower jaw dropped by `aberto`."""
    pt = lambda s, ang, p, n: pinta(*K.local(p), n)
    e = K.e
    c.bola(K.H(0, 0, 0), (.082 * e, .078 * e, .110 * e), K.ci, K.fr, k=.02 * e, pinta=pt)
    c.tubo(K.T([(0, .05, .012, .066, .050), (0, .15, .010, .044, .042), (0, .235, -.006, .026, .030), (0, .285, -.040, .014, .017), (0, .292, -.085, .003, .004)]), K.ci, 34, .016 * e, pt, tipo='liso')
    c.tubo(K.T([(0, .02, -.050, .050, .024), (0, .12, -.056 - aberto * .8, .032, .018), (0, .20, -.062 - aberto * 1.3, .012, .009)]), K.ci, 22, .010 * e, pt, tipo='liso')
    boca.fio(K.T([(0, .03, -.030, .042, .014), (0, .12, -.036 - aberto * .4, .026, .012), (0, .19, -.044 - aberto * .8, .008, .006)]), [vermelho], K.ci, 8, 8)


def olhos_aguia(K, olhos, cor, pupila=None):
    for x in (-1, 1):
        olhos.olho(K.H(x * .062, .062, .027), .0225 * K.e, K.la * x * .86 + K.fr * .5, cor, K.ci)


def garra_ave(c, garras, pe, x, pinta, cores, escala=1.0, dedos=((-.55, .15), (0, .18), (.55, .15), (np.pi, .11)), frente=(0, -1, 0), cima=(0, 0, 1)):
    """Talon: long toes with hooked claws; `cima` is the back of the foot."""
    frente, cima = unir(V(*frente)), unir(V(*cima))
    lado = np.cross(cima, frente)
    for a, l in dedos:
        l = l * escala
        r = unir(frente * np.cos(a) + lado * (np.sin(a) + .0))
        fim = pe + r * l - cima * .025 * escala
        q = escala
        c.tubo([(*pe, .034 * q, .034 * q), (*(pe + r * l * .55 + cima * .022 * q), .029 * q, .030 * q), (*fim, .025 * q, .025 * q)], cima, 18, .008, pinta)
        garras.fio([(*(fim - r * .012), .023 * q, .025 * q), (*(fim + r * .05 * q + cima * .018 * q), .018 * q, .021 * q), (*(fim + r * .115 * q - cima * .040 * q), .001, .001)], cores, cima, 9, 8)


def musculos(c, pinta, ombro, anca, z, larg=.18, costelas=5):
    """Muscles and bones that show through the coat of a four-legged beast: shoulder blade, triceps, haunch, ribs and spine.
    ombro, anca: y of the shoulder and of the hip; z: height of the middle of the trunk; larg: half width there."""
    for x in (-1, 1):
        for ctr, r, eixo in (((x * larg * .88, ombro + .06, z + .10), (.060, .085, .150), (0, .35, 1)), ((x * larg * 1.02, ombro + .10, z - .09), (.055, .070, .135), (0, -.45, 1)),
                             ((x * larg * .96, ombro - .07, z - .05), (.055, .065, .120), (0, .25, 1)), ((x * larg * .84, anca, z + .02), (.065, .110, .165), (0, .35, 1)),
                             ((x * larg * .92, anca - .14, z - .12), (.050, .070, .140), (0, -.25, 1)), ((x * larg * .70, (ombro + anca) / 2 + .10, z - .06), (.050, .070, .190), (0, 1, .25))):
            c.bola(ctr, r, (x, 0, .2), eixo, k=.030, pinta=pinta)
        for i in range(costelas):
            y = ombro + .20 + .058 * i
            c.tubo([(x * larg * .62, y, z + .12, .012, .010), (x * larg * .95, y + .012, z + .01, .015, .011), (x * larg * .80, y + .004, z - .11, .010, .009)], (x, 0, 0), 14, .028, pinta)
