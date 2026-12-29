# 유니폼에 찍힌 다른 브랜드의 로고와 문구만 지운다 (사람은 건드리지 않는다)
# python3 retouch.py 5303477.jpg src/back.jpg  (Pexels 원본 5472×3648, opencv 필요)
import sys, cv2, numpy as np
src, out = sys.argv[1:3]
a = cv2.imread(src); rng = np.random.default_rng(3); PAD = 160
ell = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1,) * 2)
def wipe(x0, y0, x1, y1, high, grow, red=True):
    X0, Y0, X1, Y1 = x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD
    p = a[Y0:Y1, X0:X1].copy(); f = cv2.GaussianBlur(p, (0, 0), 1.2).astype(int); b, r = f[..., 0], f[..., 2]
    skin = ((r - b > 26) & (r > 112)).astype(np.uint8); skin = cv2.dilate(cv2.morphologyEx(skin, cv2.MORPH_OPEN, ell(20)), ell(7))
    mark = (f.max(-1) > high) | (red & (r - b > 22) & (r > 62))
    box = np.zeros(mark.shape, np.uint8); box[PAD:-PAD, PAD:-PAD] = 1
    mark = cv2.dilate((mark * box * (1 - skin)).astype(np.uint8), ell(grow)) * (1 - skin)
    s = 0.25; small = lambda m, k: cv2.resize(m, None, fx=s, fy=s, interpolation=k)
    q = cv2.inpaint(small(p, cv2.INTER_AREA), cv2.dilate(small(mark, cv2.INTER_NEAREST), ell(1)), 5, cv2.INPAINT_TELEA)
    q = cv2.GaussianBlur(cv2.resize(q, (p.shape[1], p.shape[0]), interpolation=cv2.INTER_CUBIC), (0, 0), 5).astype(np.float32)
    noise = cv2.GaussianBlur(rng.normal(0, 1, p.shape[:2]).astype(np.float32), (0, 0), 1.3); q = np.clip(q + (noise / noise.std() * 4.5)[..., None], 0, 255)
    m = (cv2.GaussianBlur(mark.astype(np.float32), (0, 0), 3) * (1 - skin))[..., None]
    a[Y0:Y1, X0:X1] = (p * (1 - m) + q * m).astype(np.uint8)
# 23번 목 뒤의 작은 로고는 팔과 붙어 있어서, 바로 옆 천을 옮겨 덮는다
def patch(x0, y0, x1, y1, dx, dy):
    p, q = a[y0:y1, x0:x1].astype(np.float32), a[y0 + dy:y1 + dy, x0 + dx:x1 + dx].astype(np.float32) * 0.78
    f = cv2.GaussianBlur(a[y0 - 60:y1 + 60, x0 - 60:x1 + 60], (0, 0), 1.6).astype(int); skin = ((f[..., 2] - f[..., 0] > 30) & (f[..., 2] > 100)).astype(np.uint8)
    skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, ell(9)).astype(np.float32)[60:-60, 60:-60]; m = np.zeros(p.shape[:2], np.float32); m[14:-14, 14:-14] = 1
    m = (cv2.GaussianBlur(m, (0, 0), 7) * (1 - cv2.GaussianBlur(skin, (0, 0), 1.4)))[..., None]; a[y0:y1, x0:x1] = (p * (1 - m) + q * m).astype(np.uint8)
patch(3440, 1766, 3568, 1880, 92, -52)
wipe(2165, 1600, 2350, 1712, 92, 9, red=False)
wipe(1870, 1700, 2610, 1915, 114, 12)
cv2.imwrite(out, cv2.resize(a, (3283, 2189), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 90])
