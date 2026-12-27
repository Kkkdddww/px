"""농구인 지도의 시군구 모양(public/map/)을 만든다. shapely 2.1 이상이 있어야 한다.

자료: npm korea-sigungu-geocoding(MIT)의 dist/geoData.js. 코드로 실행하지 않고 글자로만 읽는다.
사용: python3 -I scripts/make-map.py geoData.js public/map
동네 이름은 src/lib/regions.data.ts와 같아야 한다 (src/lib/people.test.ts에서 확인한다).
"""
import json, math, os, re, sys
from shapely import affinity, coverage_simplify, make_valid, maximum_inscribed_circle, set_precision
from shapely.geometry import MultiPolygon, Polygon, box, shape
from shapely.ops import unary_union

SIDO = {"11": "서울", "26": "부산", "27": "대구", "28": "인천", "29": "광주", "30": "대전", "31": "울산", "36": "세종", "41": "경기", "42": "강원", "51": "강원",
        "43": "충북", "44": "충남", "45": "전북", "52": "전북", "46": "전남", "47": "경북", "48": "경남", "50": "제주"}
# 이름에 시가 안 적힌 일반구
CITY = {"처인구": "용인시", "기흥구": "용인시", "수지구": "용인시", "원미구": "부천시", "소사구": "부천시", "오정구": "부천시", "덕양구": "고양시", "일산동구": "고양시",
        "일산서구": "고양시", "상당구": "청주시", "서원구": "청주시", "흥덕구": "청주시", "청원구": "청주시"}
# 전국 지도에서 작은 시도의 이름을 옮길 자리 (칸 단위)
LABEL = {"서울": (4, -13), "인천": (-26, 4), "세종": (4, -3), "충남": (-14, 8), "대전": (4, 5), "광주": (-3, -4), "전남": (6, 20), "울산": (20, 0), "부산": (18, 8), "경기": (16, 10)}
WIDTH = 360


def parts(g):
    g = make_valid(g)
    return [p for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon)] if not isinstance(g, Polygon) else [g]


def flat(g):
    """km 단위 평면으로 옮긴다."""
    k = math.cos(math.radians(36.5))
    return affinity.affine_transform(g, [111.32 * k, 0, 0, -111.0, 0, 0])


def path(g, x0, y0, k):
    out = []
    for p in parts(g):
        for ring in [p.exterior, *p.interiors]:
            pts = [(round((x - x0) * k, 1), round((y - y0) * k, 1)) for x, y in ring.coords[:-1]]
            pts = [q for i, q in enumerate(pts) if math.dist(q, pts[i - 1]) > 0.15]
            if len(pts) > 2 and Polygon(pts).area > 6:
                out.append("M" + "L".join(f"{x:g} {y:g}" for x, y in pts) + "Z")
    return "".join(out)


def draw(areas, tol, sido=False):
    x0, y0, x1, y1 = unary_union(list(areas.values())).bounds
    k = WIDTH / (x1 - x0)
    names = list(areas)
    simple = coverage_simplify([areas[n] for n in names], tol / k)
    rows = []
    for n, g in zip(names, simple):
        big = max(parts(g), key=lambda p: p.area)
        c = maximum_inscribed_circle(big, 0.2 / k)
        x, y = c.coords[0]
        dx, dy = LABEL.get(n, (0, 0)) if sido else (0, 0)
        rows.append({"n": n, "d": path(g, x0, y0, k), "x": round((x - x0) * k + dx, 1), "y": round((y - y0) * k + dy, 1), "r": round(c.length * k, 1)})
    return {"h": round((y1 - y0) * k), "areas": rows}


text = open(sys.argv[1], encoding="utf8").read()
data, _ = json.JSONDecoder().raw_decode(text[text.index("{", text.index("=")):])
found = {}
for f in data["features"]:
    code, raw = f["properties"]["sig_cd"], f["properties"]["sig_kor_nm"].strip()
    sido, g = SIDO[code[:2]], shape(f["geometry"])
    name = re.sub(r"^(서울시|대구광역시 )", "", raw)
    if sido == "세종":
        name = "세종시"
    name = CITY.get(name) or (m.group(1) if (m := re.match(r"(.+?시)\s*.+구$", name)) else name)
    if sido == "인천" and name in ("중구", "동구", "서구"):
        # 2026년 7월에 나뉜 구. 중구는 영종도와 뭍으로, 서구는 아라뱃길 북쪽과 남쪽으로 어림해서 나눈다.
        if name == "서구":
            north = Polygon([(126.3, 37.558), (126.62, 37.558), (126.72, 37.575), (126.9, 37.575), (126.9, 37.9), (126.3, 37.9)])
            pieces = [("검단구", g.intersection(north)), ("서해구", g.difference(north))]
        else:
            isle = box(126.0, 37.3, 126.585, 37.6)
            pieces = [("제물포구", g)] if name == "동구" else [("영종구", g.intersection(isle)), ("제물포구", g.difference(isle))]
    else:
        pieces = [(name, g)]
    for n, piece in pieces:
        if n == "울릉군":
            piece = affinity.translate(piece, -1.2, -0.5)  # 너무 멀어서 뭍 가까이 옮겨 그린다
        ps = parts(piece)
        if n == "옹진군":
            ps = [p for p in ps if p.centroid.x > 126.2]
        elif n in ("신안군", "군산시"):  # 아주 먼 섬은 빼야 나머지가 크게 보인다
            ps = [p for p in ps if p.centroid.x > (126.0 if n == "신안군" else 126.45)]
        found.setdefault(sido, {}).setdefault(n, []).extend(flat(p) for p in ps)

out, whole = {}, {}
for sido, areas in found.items():
    clean = {}
    for n, ps in areas.items():
        u = parts(unary_union([set_precision(p, 0.001) for p in ps]))
        big = max(p.area for p in u)
        clean[n] = MultiPolygon([p for p in u if p.area >= min(big * 0.05, 8)])
    out[sido] = draw(clean, 2.2)
    u = parts(unary_union(list(clean.values())))
    whole[sido] = MultiPolygon([Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > 100]) for p in u if p.area > 25])
# 보는 시도만 받도록 나눈다. 번호는 regions.data.ts의 시도 순서, 0은 전국
ORDER = ["서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"]
os.makedirs(sys.argv[2], exist_ok=True)
for i, m in enumerate([draw(whole, 2.6, True)] + [out[s] for s in ORDER]):
    with open(f"{sys.argv[2]}/{i}.json", "w", encoding="utf8") as f:
        json.dump(m, f, ensure_ascii=False, separators=(",", ":"))
