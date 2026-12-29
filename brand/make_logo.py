"""탭인 로고를 도형으로 만든다. 폰트를 쓰지 않는다.

python3 make_logo.py   (pip install skia-pathops)
→ ../web/src/lib/logo.ts, tapin.svg, tapin-dark.svg, ti-dark.svg
"""
import math, re
from pathlib import Path
from pathops import FillType, LineCap, LineJoin, Path as P, PathOp, op, OpBuilder

W, H, BW, R, GAP = 34, 78, 92, 26, 10  # 획 굵기, 높이, 너비, 모서리, 글자 사이
ASC, DESC, BALL, RING, SEAM = 34, 46, 25.2, 8, 3.6
HALF, T, K = W / 2, -H, 0.5522847

def pen(cmds, width=None, cap=LineCap.BUTT_CAP):
    p = P(); q = p.getPen()
    for c, *a in cmds:
        getattr(q, {"M": "moveTo", "L": "lineTo", "C": "curveTo", "Z": "closePath"}[c])(*a)
    if cmds[-1][0] != "Z": q.endPath()
    if width: p.stroke(width, cap, LineJoin.MITER_JOIN, 4)
    return p
def turn(a, corner, b):
    """a에서 corner를 돌아 b로 가는 4분의 1 원"""
    m = lambda u: (u[0] + (corner[0] - u[0]) * K, u[1] + (corner[1] - u[1]) * K)
    return ("C", m(a), m(b), b)
def circle(cx, cy, r):
    e = [(cx + r, cy), (cx, cy + r), (cx - r, cy), (cx, cy - r)]; k = [(cx + r, cy + r), (cx - r, cy + r), (cx - r, cy - r), (cx + r, cy - r)]
    return pen([("M", e[0])] + [turn(e[i], k[i], e[(i + 1) % 4]) for i in range(4)] + [("Z",)])
def union(ps):
    b = OpBuilder(fix_winding=True, keep_starting_points=False)
    for p in ps: b.add(p, PathOp.UNION)
    return b.resolve()
def ball(cx, cy, r):
    a = math.radians(-24); tr = lambda x, y: (cx + r * (x * math.cos(a) - y * math.sin(a)), cy + r * (x * math.sin(a) + y * math.cos(a)))
    seams = [pen([("M", tr(0, -1.1)), ("L", tr(0, 1.1))], SEAM), pen([("M", tr(-1.1, 0)), ("L", tr(1.1, 0))], SEAM)]
    for s in (-1, 1):
        a0, m, b0 = (s * .8, -.8), (s * .08, 0), (s * .8, .8)
        c = lambda u: tr(u[0] + (m[0] - u[0]) * 2 / 3, u[1] + (m[1] - u[1]) * 2 / 3)
        seams.append(pen([("M", tr(*a0)), ("C", c(a0), c(b0), tr(*b0))], SEAM))
    return op(circle(cx, cy, r), union(seams), PathOp.DIFFERENCE)

def letter_t(x):
    return union([pen([("M", (x, T - ASC)), ("L", (x, -R)), turn((x, -R), (x, 0), (x + R, 0)), ("L", (x + R + 14, 0))], W), pen([("M", (x, T)), ("L", (x + R + 14, T))], W)]), x + R + 14
def bowl(x, side):
    a, b = (x, x + BW) if side > 0 else (x + BW, x)  # a = 기둥 쪽, b = 둥근 쪽
    s = 1 if b > a else -1
    return pen([("M", (a, T)), ("L", (b - s * R, T)), turn((b - s * R, T), (b, T), (b, T + R)), ("L", (b, -R)), turn((b, -R), (b, 0), (b - s * R, 0)), ("L", (a, 0))], W)
def stem(x, bottom=HALF): return pen([("M", (x, T - HALF)), ("L", (x, bottom))], W)
def letter_n(x): return union([stem(x), pen([("M", (x, T)), ("L", (x + BW - R, T)), turn((x + BW - R, T), (x + BW, T), (x + BW, T + R)), ("L", (x + BW, HALF))], W)])

def with_ball(ink, orange, ix):
    cy = T - HALF - BALL * .62; ring = circle(ix, cy, BALL + RING)
    return op(ink, ring, PathOp.DIFFERENCE), union([op(orange, ring, PathOp.DIFFERENCE), ball(ix, cy, BALL)])
def word():
    x = HALF; t, x = letter_t(x); x += GAP + HALF
    a = union([bowl(x, -1), stem(x + BW)]); x += BW + W + GAP
    p = union([bowl(x, 1), stem(x, DESC + HALF)]); x += BW + W + GAP
    i, ix = stem(x), x; x += W + GAP
    return with_ball(union([t, a, p]), union([i, letter_n(x)]), ix)
def short():
    t, x = letter_t(HALF); x += GAP + HALF
    return with_ball(t, stem(x), x)

def data(parts):
    bs = [p.bounds for p in parts]; x0, y0, x1, y1 = min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)
    f = lambda v: re.sub(r"\.?0+$", "", f"{v:.1f}") or "0"
    out = []
    for p in parts:
        d = ""
        for verb, pts in p.segments:
            n = {"moveTo": "M", "lineTo": "L", "curveTo": "C", "qCurveTo": "Q", "closePath": "Z", "endPath": ""}[verb]
            if verb == "qCurveTo" and len(pts) > 2:  # TrueType식 이어진 곡선을 하나씩 푼다
                off, end = pts[:-1], pts[-1]
                for i, o in enumerate(off):
                    e = end if i == len(off) - 1 else ((o[0] + off[i + 1][0]) / 2, (o[1] + off[i + 1][1]) / 2)
                    d += "Q" + " ".join(f"{f(x - x0)} {f(y - y0)}" for x, y in (o, e))
            else: d += n + " ".join(f"{f(x - x0)} {f(y - y0)}" for x, y in pts)
        out.append(d.replace("-0 ", "0 "))
    return round(x1 - x0, 1), round(y1 - y0, 1), out

here = Path(__file__).parent; ts = "// brand/make_logo.py가 만든 파일. 손으로 고치지 않는다.\n"
for name, parts in (("WORD", word()), ("SHORT", short())):
    w, h, (ink, orange) = data(parts)
    if name == "WORD": ts += f'export const LOGO_{name} = {{\n  w: {w},\n  h: {h},\n  ink: "{ink}",\n  orange: "{orange}",\n}};\n'
    svg = lambda c: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><path fill="{c}" d="{ink}"/><path fill="#F08A4B" d="{orange}"/></svg>\n'
    if name == "WORD": (here / "tapin.svg").write_text(svg("#191F28")); (here / "tapin-dark.svg").write_text(svg("#FFFFFF"))
    else: (here / "ti-dark.svg").write_text(svg("#FFFFFF"))
    print(name, w, h, len(ink), len(orange))
w, h, (d,) = data([ball(0, 0, BALL)])
ts += f'/** i의 점으로 쓰는 공만 따로. {w}×{h} */\nexport const LOGO_BALL = "{d}";\n'
(here / "../web/src/lib/logo.ts").write_text(ts)
