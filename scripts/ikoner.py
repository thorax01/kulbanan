"""Ritar appikonerna icon-192.png och icon-512.png (kör: python scripts/ikoner.py).

Ikonen: en glansig kula på en liten svävande lowpoly-ö mot en kvällshimmel.
Ritas stort och skalas ned, så att kanterna blir mjuka.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

MAPP = Path(__file__).resolve().parent.parent
S = 1024  # ritstorlek


def blanda(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rita():
    img = Image.new("RGB", (S, S))
    d = ImageDraw.Draw(img)
    # Himmel: toning från blått upptill till persika vid horisonten
    topp, horisont = hex2rgb("#5b86d6"), hex2rgb("#ffc7a8")
    for y in range(S):
        d.line([(0, y), (S, y)], fill=blanda(topp, horisont, (y / S) ** 1.2))

    # Mjukt sken bakom kulan
    sken = Image.new("L", (S, S), 0)
    ImageDraw.Draw(sken).ellipse([300, 210, 724, 634], fill=170)
    sken = sken.filter(ImageFilter.GaussianBlur(70))
    img.paste(Image.new("RGB", (S, S), hex2rgb("#fff1d8")), (0, 0), sken)
    d = ImageDraw.Draw(img)

    # Svävande ö: gräsyta, jord och en klippa i facetter (inom "säker zon" 80 %)
    gras = [(190, 600), (512, 520), (834, 600), (512, 690)]
    d.polygon(gras, fill=hex2rgb("#8fd06a"))
    d.polygon([(190, 600), (512, 690), (512, 610), (330, 575)], fill=hex2rgb("#7cc25e"))
    d.polygon([(190, 600), (512, 690), (512, 735), (205, 640)], fill=hex2rgb("#9a6a4b"))
    d.polygon([(834, 600), (512, 690), (512, 735), (819, 640)], fill=hex2rgb("#835a40"))
    d.polygon([(205, 640), (512, 735), (430, 830)], fill=hex2rgb("#8e8276"))
    d.polygon([(512, 735), (819, 640), (600, 830)], fill=hex2rgb("#6e645c"))
    d.polygon([(430, 830), (512, 735), (600, 830), (520, 905)], fill=hex2rgb("#7c7268"))

    # Kulans skugga på gräset
    skugga = Image.new("L", (S, S), 0)
    ImageDraw.Draw(skugga).ellipse([395, 585, 640, 640], fill=110)
    skugga = skugga.filter(ImageFilter.GaussianBlur(14))
    img.paste(Image.new("RGB", (S, S), hex2rgb("#3d6b3a")), (0, 0), skugga)
    d = ImageDraw.Draw(img)

    # Kulan med toning och glans
    cx, cy, r = 512, 470, 140
    for i in range(r, 0, -1):
        t = i / r
        d.ellipse([cx - i + (1 - t) * 40, cy - i - (1 - t) * 45, cx + i + (1 - t) * 40, cy + i - (1 - t) * 45],
                  fill=blanda(hex2rgb("#ffffff"), hex2rgb("#9fb4dc"), t ** 1.6))
    d.arc([cx - r + 6, cy - 22, cx + r - 6, cy + 22], 0, 180, fill=hex2rgb("#7fd8ff"), width=14)
    d.ellipse([cx - 70, cy - 100, cx - 20, cy - 60], fill=(255, 255, 255))

    # Några glimtar (kristaller)
    for x, y, s in ((250, 330, 26), (790, 380, 20), (720, 250, 14)):
        d.polygon([(x, y - s * 1.6), (x + s, y), (x, y + s * 1.6), (x - s, y)], fill=hex2rgb("#5fe0ff"))
        d.polygon([(x, y - s * 1.6), (x + s, y), (x, y)], fill=hex2rgb("#b8f3ff"))
    return img


stor = rita()
for st in (192, 512):
    stor.resize((st, st), Image.LANCZOS).save(MAPP / f"icon-{st}.png")
