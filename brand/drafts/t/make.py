"""T 상징 시안을 만든다. 자리는 모두 1000칸 정사각형 기준.

fonttools와 skia-pathops가 필요하다: python make.py
"""
import math
from pathlib import Path as File
from pathops import LineCap, LineJoin, Path, PathOp, op

INK, ORANGE = "#191F28", "#F08A4B"
GAP = 36  # 조각과 조각 사이
K = 0.5522847  # 원을 3차 곡선으로 그릴 때의 비율


# ───────────── 기본 모양 ─────────────
def poly(*pts):
    p = Path()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close()
    return p


def pill(x0, x1, y0, y1):
    p, r = Path(), (y1 - y0) / 2
    c = r - r * K
    p.moveTo(x0 + r, y0)
    p.lineTo(x1 - r, y0)
    p.cubicTo(x1 - c, y0, x1, y0 + c, x1, y0 + r)
    p.cubicTo(x1, y1 - c, x1 - c, y1, x1 - r, y1)
    p.lineTo(x0 + r, y1)
    p.cubicTo(x0 + c, y1, x0, y1 - c, x0, y0 + r)
    p.cubicTo(x0, y0 + c, x0 + c, y0, x0 + r, y0)
    p.close()
    return p


def join(*paths):
    out = Path()
    for p in paths:
        out = op(out, p, PathOp.UNION)
    return out


def cut(a, b):
    return op(a, b, PathOp.DIFFERENCE)


def trace(at, a, b, n):
    """그물 위의 a에서 b까지를 3차 곡선 n개로. 자리는 (옆 0~1, 아래 0~1)"""
    f = lambda t: at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

    def slope(t):
        lo, hi = max(0, t - 1e-4), min(1, t + 1e-4)
        (x0, y0), (x1, y1) = f(lo), f(hi)
        return (x1 - x0) / (hi - lo), (y1 - y0) / (hi - lo)

    out = []
    for i in range(n):
        t0, t1, h = i / n, (i + 1) / n, 1 / n / 3
        (x0, y0), (x1, y1), (u0, v0), (u1, v1) = f(t0), f(t1), slope(t0), slope(t1)
        out.append(((x0, y0), (x0 + u0 * h, y0 + v0 * h, x1 - u1 * h, y1 - v1 * h, x1, y1)))
    return out


def follow(path, curves, first):
    if first:
        path.moveTo(*curves[0][0])
    for _, c in curves:
        path.cubicTo(*c)


# ───────────── 그물 ─────────────
def width(v, top, mid, end, k):
    """림 쪽 top, 허리 mid, 끝 end"""
    v = min(max(v, 0), 1)
    return mid + (top - mid) * (1 - v) ** k + (end - mid) * v**3


def still(cx, y0, y1, top, mid, end, k=2.2):
    """가만히 걸린 그물"""
    return lambda u, v: (cx + (u - 0.5) * width(v, top, mid, end, k), y0 + (y1 - y0) * v)


def sway(cx, y0, length, bend, top, mid, end, k=2.2):
    """공이 지나가 옆으로 휘는 그물. bend만큼(라디안) 돌아간다"""
    n, spine = 400, [(cx, y0, 0.0)]
    for i in range(1, n + 1):
        a, (x, y, _) = bend * ((i - 0.5) / n) ** 2, spine[-1]
        spine.append((x + math.sin(a) * length / n, y + math.cos(a) * length / n, bend * (i / n) ** 2))

    def at(u, v):
        t = min(max(v, 0), 1) * n
        i = min(n - 1, int(t))
        x, y, a = (p + (q - p) * (t - i) for p, q in zip(spine[i], spine[i + 1]))
        o = (u - 0.5) * width(v, top, mid, end, k)
        return x + o * math.cos(a), y - o * math.sin(a)

    return at


def net(at, cols, rows, gap):
    """바깥 모양에서 실이 지나는 자리를 빼면 그물코 조각이 남는다"""
    h, w = 1 / rows, 0.5 / cols
    edge = [(0, 0), (1, 0), (1, 1 - h)]
    for i in range(cols, 0, -1):
        edge += [((i - 0.5) / cols, 1), ((i - 1) / cols, 1 - h)]
    edge.append((0, 0))
    body = Path()
    for i, (a, b) in enumerate(zip(edge, edge[1:])):
        follow(body, trace(at, a, b, 5), i == 0)
    body.close()
    for i in range(cols + 1):
        for step in (1, -1):
            u, v = i / cols, 0
            for _ in range(rows):
                if not -1e-9 <= u + step * w <= 1 + 1e-9:
                    step = -step
                thread = Path()
                follow(thread, trace(at, (u, v), (u + step * w, v + h), 4), True)
                thread.stroke(gap, LineCap.BUTT_CAP, LineJoin.MITER_JOIN, 4)
                body, u, v = cut(body, thread), u + step * w, v + h
    return body


def solid(at):
    p = Path()
    for i, (a, b) in enumerate([((0, 0), (1, 0)), ((1, 0), (1, 1)), ((1, 1), (0, 1)), ((0, 1), (0, 0))]):
        follow(p, trace(at, a, b, 6), i == 0)
    p.close()
    return p


# ───────────── 시안. (글자색, 포인트색) ─────────────
def swish(cols=2):
    """1 스위시: 공이 막 들어가 네트가 출렁이는 순간"""
    if cols == 2:
        at, gap, rim = sway(400, 330, 740, 1.1, 470, 315, 410), 38, 164
    else:  # 앱 아이콘처럼 작은 자리: 같은 모양에서 조각만 줄인다
        at, gap, rim = sway(400, 330, 710, 1.15, 450, 300, 360), 44, 176
    return net(at, cols, 3, gap), pill(50, 850, 330 - gap - rim, 330 - gap)


def hoop():
    """2 골대: 백보드, 림, 네트"""
    board = cut(poly((70, 80), (930, 80), (930, 400), (70, 400)), poly((326, 236), (674, 236), (674, 410), (326, 410)))
    return join(board, net(still(500, 576, 960, 350, 230, 270), 2, 3, 28)), pill(262, 738, 436, 540)


def tapin():
    """3 탭인: 림에 걸린 공"""
    return join(pill(70, 930, 326, 510), solid(still(500, 546, 940, 390, 250, 280))), pill(698, 926, 62, 290)


def sweep():
    """4 휘는 t: 기둥에 달린 림과 날리는 네트. 안쪽 줄일수록 가늘다"""
    cx, base, end, x, rim, lines = 700, 920, 905, 200, pill(70, 930, 264, 400), []
    cy = base - (cx - x)
    for w in (120, 84, 56, 34):
        big, small, p = cx - x, cx - x - w, Path()
        p.moveTo(x, 70)
        p.lineTo(x + w, 70)
        p.lineTo(x + w, cy)
        p.cubicTo(x + w, cy + small * K, cx - small * K, cy + small, cx, cy + small)
        p.lineTo(end, cy + small)
        p.lineTo(end, cy + big)
        p.lineTo(cx, cy + big)
        p.cubicTo(cx - big * K, cy + big, x, cy + big * K, x, cy)
        p.close()
        lines.append(p)
        x += w + GAP
    above = poly((320, 0), (1000, 0), (1000, 400 + GAP), (320, 400 + GAP))
    return join(cut(lines[0], rim), cut(join(*lines[1:]), above)), rim


# ───────────── SVG로 저장 ─────────────
def d(path, dx, dy, s):
    num = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    path = Path(path)
    path.convertConicsToQuads()
    out = ""
    for verb, pts in path.segments:
        if verb == "qCurveTo" and len(pts) > 2:  # 생략된 중간점을 채운다
            full = []
            for a, b in zip(pts[:-2], pts[1:-1]):
                full += [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]
            pts = full + list(pts[-2:])
        out += {"moveTo": "M", "lineTo": "L", "curveTo": "C", "qCurveTo": "Q", "closePath": "Z", "endPath": ""}[verb]
        out += " ".join(f"{num((x + dx) * s)} {num((y + dy) * s)}" for x, y in pts)
    return out


def save(name, mark, size=860):
    boxes = [p.bounds for p in mark]
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    s = size / max(x1 - x0, y1 - y0)
    ink, point = (d(p, 500 / s - (x0 + x1) / 2, 500 / s - (y0 + y1) / 2, s) for p in mark)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path fill="{INK}" d="{ink}"/><path fill="{ORANGE}" d="{point}"/></svg>\n'
    (File(__file__).parent / f"{name}.svg").write_text(svg)


if __name__ == "__main__":
    save("1-swish", swish())
    save("1-swish-small", swish(1))
    save("2-hoop", hoop())
    save("3-tapin", tapin())
    save("4-sweep", sweep())
