# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow"]
# ///
"""For the author's face shots (voice.json "faces"): writes out/base/faces.ass (karaoke subtitles in the
film's style: Lora italic, said = white, current word = gold, unsaid = dim) and out/base/faceui.png
(the @aigerim.bioteacher pill exactly as film.js post() draws it, plus a soft band behind the subtitles)."""
import json, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent; FILM = ROOT / "troika"; OUT = ROOT / "out" / "base"
V = json.load(open(FILM / "voice.json")); FACES = V["faces"]
YO = {'Все': 'Всё', 'Еще': 'Ещё', 'прошел': 'прошёл', 'прошел.': 'прошёл.', 'дошел.': 'дошёл.', 'трех': 'трёх', 'Ее': 'Её'}

def chunks(words):   # same rule as film.js buildChunks
    out, cur = [], []
    def flush():
        nonlocal cur
        if cur: out.append(cur)
        cur = []
    for w in words:
        s = YO.get(w[2], w[2])
        if s == '–': continue
        if cur and (w[3] != cur[0][3] or w[0] - cur[-1][1] > 0.7): flush()
        cur.append([w[0], w[1], s, w[3]])
        ln = len(' '.join(c[2] for c in cur))
        if (re.search(r'[.,!?—]$', s) and (ln > 9 or re.search(r'[.!?]$', s))) or len(cur) >= 4 or ln > 20: flush()
    flush()
    return [{"t0": c[0][0] - 0.12, "t1": c[-1][1] + 0.35, "w": c} for c in out]

def ts(t):
    cs = int(round(t * 100)); return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"

CH = chunks(V["words"])
ev = []
for i, c in enumerate(CH):
    t1 = min(c["t1"], CH[i + 1]["t0"]) if i + 1 < len(CH) else c["t1"]
    # cut points: chunk start, each word start/end
    cuts = sorted({c["t0"], t1, *[w[0] for w in c["w"]], *[w[1] + 0.05 for w in c["w"]]})
    cuts = [x for x in cuts if c["t0"] <= x <= t1]
    for a, b in zip(cuts, cuts[1:]):
        for fa, fb in FACES:   # only inside face windows
            A, B = max(a, fa), min(b, fb)
            if B - A < 0.01: continue
            m = (A + B) / 2; parts = []
            for w in c["w"]:
                s = w[2].rstrip(',')
                if w[0] <= m <= w[1] + 0.05: parts.append(r"{\c&H6BC4FF&\3c&H170A0F&\bord3\blur1}" + s)
                elif m > w[0]: parts.append(r"{\c&HEEF7FF&\3c&H170A0F&\bord3\blur1}" + s)
                else: parts.append(r"{\c&HD8C8C8&\1a&H50&\3a&H60&\3c&H170A0F&\bord3\blur1}" + s + r"{\1a&H00&\3a&H00&}")
            ev.append(f"Dialogue: 0,{ts(A)},{ts(B)},Sub,,0,0,0,,{{\\an2\\pos(540,1458)}}" + " ".join(parts))
head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Kick,Inter Display,34,&H00D8E8E0,&H00D8E8E0,&H00081008,&H64000000,1,0,0,0,100,100,10,0,1,2,2,8,40,40,0,1
Style: Chap,Lora,120,&H00EEF7FF,&H00EEF7FF,&H00081008,&H64000000,1,0,0,0,100,100,6,0,1,3,3,8,40,40,0,1
Style: Sub,Lora SemiBold,74,&H00EEF7FF,&H00EEF7FF,&H00000000,&H64000000,0,1,0,0,100,100,0,0,1,0,2,2,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
# chapter title on each face shot (the animation has no chapter cards)
CHAP = [("", "ПРАВИЛО ТРЁХ"), ("ГЛАВА 1", "ДОРОГА"), ("ГЛАВА 2", "КРЕПОСТЬ"), ("ГЛАВА 3", "ДОМ"), ("ГЛАВА 4", "СТРОЙКА"), ("ГЛАВА 5", "СЕРДЦЕ")]
for (fa, fb), (kick, name) in zip(FACES, CHAP):
    a, b = fa + (0.6 if fa == 0 else 0.25), fb + 0.3
    if kick: ev.append(f"Dialogue: 1,{ts(a)},{ts(b)},Kick,,0,0,0,,{{\\an8\\pos(540,300)\\fad(350,350)}}{kick}")
    ev.append(f"Dialogue: 1,{ts(a + 0.15)},{ts(b)},Chap,,0,0,0,,{{\\an8\\pos(540,350)\\fad(400,350)\\c&H6BC4FF&}}{name}")
(OUT / "faces.ass").write_text(head + "\n".join(ev) + "\n", encoding="utf-8")

# UI overlay: soft dark band behind subtitles + nick pill (film.js post(): pill y 124..182, Inter 36 bold)
W, H = 1080, 1920
im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
band = Image.new("RGBA", (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(band)
for y in range(1320, 1520):
    k = 1 - abs(y - 1420) / 100; bd.line([(0, y), (W, y)], fill=(2, 13, 8, int(175 * max(0, k) ** 0.7)))
im = Image.alpha_composite(im, band); d = ImageDraw.Draw(im)
f = ImageFont.truetype(str(FILM / "fonts" / "InterDisplay-Bold.otf"), 36)
wm = "@aigerim.bioteacher"; ww = d.textlength(wm, font=f)
x0 = W / 2 - ww / 2 - 44
d.rounded_rectangle([x0, 124, x0 + ww + 80, 182], radius=29, fill=(3, 22, 15, 160), outline=(255, 196, 107, 115), width=2)
d.ellipse([W / 2 - ww / 2 - 23, 146, W / 2 - ww / 2 - 9, 160], fill=(255, 196, 107, 255))
d.text((W / 2 - ww / 2 + 4, 166), wm, font=f, fill=(255, 247, 238, 255), anchor="ls")
im.save(OUT / "faceui.png")
print("faces", len(FACES), "events", len(ev))
