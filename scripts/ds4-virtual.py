"""A twin of the DualShock 4 in the Linux kernel (uinput), for `npm run testar:controles -- aparelho`.

One JSON line on stdin per press: {"bs": ["x"], "desce": true, "direito": false}. The real pad cannot be pressed by
software: it reports its own state about 250 times a second and undoes the press in 4 ms.
"""
import fcntl, json, os, struct, sys, time

BOTAO = {'x': 304, 'o': 305, 'l1': 310, 'r1': 311, 'l2': 312, 'options': 315}
EIXO = {'cima': (1, 0), 'baixo': (1, 255), 'esq': (0, 0), 'dir': (0, 255)}
fd = os.open('/dev/uinput', os.O_WRONLY | os.O_NONBLOCK)
for t in (1, 3): fcntl.ioctl(fd, 0x40045564, t)  # UI_SET_EVBIT: keys and axes
for c in (304, 305, 307, 308, *range(310, 319)): fcntl.ioctl(fd, 0x40045565, c)  # UI_SET_KEYBIT
for c in (0, 1, 2, 3, 4, 5, 16, 17):
    menor, maior = (-1, 1) if c > 5 else (0, 255)
    meio = 128 if c in (0, 1, 3, 4) else 0
    fcntl.ioctl(fd, 0x40045567, c)  # UI_SET_ABSBIT
    fcntl.ioctl(fd, 0x401c5504, struct.pack('Hxx6i', c, meio, menor, maior, 0, 0, 0))  # UI_ABS_SETUP
# Same bus, maker, product and version of the hid_playstation driver: the browser chooses the button map by them.
fcntl.ioctl(fd, 0x405c5503, struct.pack('4H80sI', 3, 0x054c, 0x09cc, 0x8111, b'Sony Interactive Entertainment Wireless Controller', 0))
fcntl.ioctl(fd, 0x5501)  # UI_DEV_CREATE
time.sleep(1)
print('pronto', flush=True)


def manda(*eventos):
    for t, c, v in (*eventos, (0, 0, 0)):
        os.write(fd, struct.pack('llHHi', 0, 0, t, c, v))


for linha in sys.stdin:
    p = json.loads(linha)
    for b in p['bs']:
        if b in EIXO: manda((3, EIXO[b][0] + (3 if p['direito'] else 0), EIXO[b][1] if p['desce'] else 128))
        elif b == 'l2': manda((3, 2, 255 if p['desce'] else 0), (1, BOTAO[b], int(p['desce'])))
        else: manda((1, BOTAO[b], int(p['desce'])))
