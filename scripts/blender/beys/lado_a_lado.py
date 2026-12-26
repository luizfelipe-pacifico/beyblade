"""Photo on the left, render on the right, for every view that has both (D-088).

python3 scripts/blender/beys/lado_a_lado.py <pasta das fotos> <pasta dos renders> <saida.png>
"""
import os
import sys

from PIL import Image

fotos, renders, saida = sys.argv[1:4]
nomes = sorted(f[:-4] for f in os.listdir(renders) if f.endswith('.png') and os.path.exists(os.path.join(fotos, f[:-4] + '.jpg')))
c = Image.new('RGB', (1500, 560 * len(nomes)))
for i, n in enumerate(nomes):
    a = Image.open(os.path.join(fotos, n + '.jpg')).convert('RGB')
    if a.size == (1456, 812):  # full-screen capture: the photo sits between grey bars
        a = a.crop((179, 0, 1262, 812))
    a.thumbnail((747, 560))
    b = Image.open(os.path.join(renders, n + '.png')).convert('RGB').resize((747, 560))
    c.paste(a, (0, i * 560))
    c.paste(b, (752, i * 560))
c.save(saida)
print(', '.join(nomes))
