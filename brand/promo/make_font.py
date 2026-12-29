"""letters.mjs의 뼈대를 진짜 글꼴로 만든다. brand/tapin-font.ttf와 그림에 쓰는 src/letters.json이 나온다.

pip install fonttools skia-pathops 뒤에 python3 brand/promo/make_font.py
"""
import json, pathlib, subprocess
import pathops
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.transform import Transform
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

HERE = pathlib.Path(__file__).resolve().parent
src = json.loads(subprocess.run(["node", "--no-warnings", str(HERE / "letters.mjs"), "--json"], capture_output=True, text=True, check=True).stdout)
H, S, X, GAP = (src[k] for k in ("H", "S", "X", "GAP"))
FINE = 64  # 크게 키워서 선을 두르면 곡선이 매끈하다
CAP = 700  # 글꼴 1000칸 가운데 대문자의 키
NAME = {"?": "question", "!": "exclam", ".": "period", ",": "comma", ":": "colon", "'": "quotesingle", "-": "hyphen", "+": "plus", "/": "slash", " ": "space", **{str(i): n for i, n in enumerate("zero one two three four five six seven eight nine".split())}}


def outline(line, fill):
    """획은 굵기를 주고 면과 합쳐서 겹치지 않는 하나의 모양으로"""
    out = pathops.Path()
    for d, stroke in ((line, True), (fill, False)):
        if not d:
            continue
        p = pathops.Path()
        parse_path(d, TransformPen(p.getPen(), (FINE, 0, 0, FINE, 0, 0)))
        if stroke:
            p.stroke(S * FINE, pathops.LineCap.BUTT_CAP, pathops.LineJoin.MITER_JOIN, 8)
        else:
            p.fillType = pathops.FillType.EVEN_ODD
        p.simplify(fix_winding=True)
        out.addPath(p)
    out.simplify(fix_winding=True)
    return out


order, cmap, glyphs, metrics, pictures = [".notdef"], {}, {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (400, 0)}, {}
kx, ky = X * CAP / H, CAP / H
for ch, (w, *paths) in src["SHAPES"].items():
    line, fill = (paths + ["", ""])[:2]
    left, right = (GAP / 2 + v for v in src["SIDE"].get(ch, (0, 0))) if ch != " " else (0, 0)
    path, name = outline(line, fill), NAME.get(ch, ch)
    # 글꼴: 왼쪽 여백을 두고 위아래를 뒤집는다
    pen = TTGlyphPen(None)
    path.draw(TransformPen(Cu2QuPen(pen, 0.3), Transform(kx / FINE, 0, 0, -ky / FINE, left * kx, CAP)))
    glyphs[name] = pen.glyph()
    metrics[name] = (round((left + w + right) * kx), glyphs[name].xMin if hasattr(glyphs[name], "xMin") else round(left * kx))
    order.append(name)
    for u in {ord(ch), ord(ch.lower())}:
        cmap[u] = name
    # 그림: 글자 키를 1000으로, 왼쪽 위가 (0, 0)
    svg = SVGPathPen(None, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    k = 1000 / H
    path.draw(TransformPen(svg, (k * X / FINE, 0, 0, k / FINE, 0, 0)))
    pictures[ch] = [round(v * k * X, 1) for v in (left, w, right)] + [svg.getCommands()]

fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (a, fb.font["glyf"][n].xMin if fb.font["glyf"][n].numberOfContours else 0) for n, (a, _) in metrics.items()})
fb.setupHorizontalHeader(ascent=900, descent=-250)
fb.setupNameTable({"familyName": "Tapin Display", "styleName": "Regular", "uniqueFontIdentifier": "TapinDisplay-1", "fullName": "Tapin Display", "psName": "TapinDisplay-Regular", "version": "Version 1.0", "copyright": "Tapin"})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, usWinAscent=950, usWinDescent=250, sCapHeight=CAP, sxHeight=CAP, usWeightClass=800)
fb.setupPost()
pairs = "".join(f"pos {NAME.get(a, a)} {NAME.get(b, b)} {round(v * kx)};" for (a, b), v in ((tuple(k), v) for k, v in src["KERN"].items()))
addOpenTypeFeaturesFromString(fb.font, f"languagesystem DFLT dflt; languagesystem latn dflt; feature kern {{ {pairs} }} kern;")
fb.save(HERE.parent / "tapin-font.ttf")
fb.save(HERE.parent.parent / "web/src/app/fonts/tapin-font.ttf")  # 소개 페이지의 영어 제목
(HERE / "src/letters.json").write_text(json.dumps({"glyph": pictures, "kern": {k: round(v * 1000 / H * X, 1) for k, v in src["KERN"].items()}}, ensure_ascii=False, separators=(",", ":")) + "\n")
print("글자", len(pictures), "개")
