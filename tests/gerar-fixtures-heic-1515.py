#!/usr/bin/env python3
"""v15.15 · gera as fotos de teste (HEIC 2400×1800 e WebP 1200×900) usadas por tests/teste-identidade-senha-1515.mjs (bloco C).
Imagem sintética (degradê + faixas + texto "RECIBO DE TESTE"): nenhum dado real. Requer:  pip install pillow pillow-heif
Uso:  python3 tests/gerar-fixtures-heic-1515.py /tmp/heictest   (e depois HEIC_DIR=/tmp/heictest node tests/teste-identidade-senha-1515.mjs)"""
import os, sys, random
from PIL import Image, ImageDraw
import pillow_heif
pillow_heif.register_heif_opener()
saida = sys.argv[1] if len(sys.argv) > 1 else '/tmp/heictest'
os.makedirs(saida, exist_ok=True)
random.seed(15)
def foto(w, h):
    im = Image.new('RGB', (w, h)); px = im.load()
    for y in range(h):
        for x in range(w):
            px[x, y] = (int(40 + 180 * x / w), int(60 + 140 * y / h), int(120 + 80 * ((x + y) % 255) / 255))
    d = ImageDraw.Draw(im)
    for i in range(40):
        x0, y0 = random.randint(0, w - 200), random.randint(0, h - 120)
        d.rectangle([x0, y0, x0 + random.randint(60, 200), y0 + random.randint(30, 120)], outline=(255, 255, 255), width=3)
    d.text((w // 20, h // 20), 'RECIBO DE TESTE · v15.15', fill=(255, 255, 255))
    return im
foto(2400, 1800).save(os.path.join(saida, 'foto.heic'), quality=80)
foto(1200, 900).save(os.path.join(saida, 'foto.webp'), quality=80)
for f in ('foto.heic', 'foto.webp'):
    p = os.path.join(saida, f); print(p, os.path.getsize(p), Image.open(p).size)
