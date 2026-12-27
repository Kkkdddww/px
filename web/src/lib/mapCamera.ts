// 사전등록 지도의 움직임: 밀기, 두 손가락, 휠로 옮기고, 움직이지 않고 뗐을 때만 누른 것으로 본다.
import { MAP_BOUNDS, PLACE_GROUPS, PLACES } from "./places.data";

export type MapView = readonly [x: number, y: number, width: number, height: number];
export interface MapCamera {
  show: (view: MapView) => void;
  /** 1보다 작으면 크게 */
  zoom: (factor: number) => void;
  stop: () => void;
}

const [LEFT, TOP, RIGHT, BOTTOM] = MAP_BOUNDS;
// 서쪽 먼 섬까지 다 담으면 육지가 작아져서 조금 잘라 낸다.
const WHOLE: MapView = [LEFT + 700, TOP, RIGHT - LEFT - 700, BOTTOM - TOP];
/** 화면 1px이 지도에서 몇 칸인지. NEAREST보다 더 크게 볼 수 없고, FAR보다 멀면 구 이름 대신 큰 지역 이름을 쓴다. */
const NEAREST = 1.1;
const FAR = 12;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** svg 안에는 data-id가 있는 path와 data-place, data-city, data-group이 있는 text가 있어야 한다. */
export function mapCamera(svg: SVGSVGElement, { start, onTap, onZoom }: { start?: MapView; onTap: (id: string) => void; onZoom: (edge: "near" | "far" | null) => void }): MapCamera {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const label = (kind: string) => new Map([...svg.querySelectorAll<SVGTextElement>(`text[data-${kind}]`)].map((t) => [t.getAttribute(`data-${kind}`)!, t]));
  const names = label("place");
  const cities = label("city");
  const groups = label("group");
  const cam = { x: 0, y: 0, k: 1 };
  let W = 0;
  let H = 0;
  let frame = 0;

  const fit = ([x, y, w, h]: MapView) => ({ x: x + w / 2, y: y + h / 2, k: Math.max(w / W, h / H) });
  const farthest = () => fit(WHOLE).k * 1.05;

  function draw(labels = true) {
    const far = farthest();
    cam.k = clamp(cam.k, NEAREST, far);
    cam.x = clamp(cam.x, LEFT, RIGHT);
    cam.y = clamp(cam.y, TOP, BOTTOM);
    const { x, y, k } = cam;
    svg.setAttribute("viewBox", `${x - (W * k) / 2} ${y - (H * k) / 2} ${W * k} ${H * k}`);
    if (!labels) return;
    onZoom(k <= NEAREST * 1.01 ? "near" : k >= far * 0.99 ? "far" : null);
    const put = (t: SVGTextElement | undefined, on: boolean, px: number) => {
      t?.setAttribute("display", on ? "inline" : "none");
      t?.setAttribute("font-size", String(px * k));
    };
    for (const g of PLACE_GROUPS) put(groups.get(g.id), k > FAR, 14);
    for (const p of PLACES) {
      const room = p.r / k;
      const size = (room * 1.9) / p.name.length;
      const on = k <= FAR && size >= 5.6;
      const withCity = !!p.city && room > 21;
      put(names.get(p.id), on && !withCity, clamp(size, 10, 16));
      put(cities.get(p.id), on && withCity, clamp(size, 10, 16));
    }
  }
  const halt = () => cancelAnimationFrame(frame);
  function fly(to: { x: number; y: number; k: number }, ms: number) {
    halt();
    if (calm) {
      Object.assign(cam, to);
      return draw();
    }
    const from = { ...cam };
    const t0 = performance.now();
    const next = (now: number) => {
      const p = clamp((now - t0) / ms, 0, 1);
      const e = 1 - (1 - p) ** 3;
      cam.k = from.k * (to.k / from.k) ** e;
      const q = from.k === to.k ? e : (cam.k - from.k) / (to.k - from.k);
      cam.x = from.x + (to.x - from.x) * q;
      cam.y = from.y + (to.y - from.y) * q;
      draw(p === 1 || from.k < to.k);
      if (p < 1) frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
  }
  function zoomAt(factor: number, px: number, py: number) {
    const k = clamp(cam.k * factor, NEAREST, farthest());
    cam.x += (px - W / 2) * (cam.k - k);
    cam.y += (py - H / 2) * (cam.k - k);
    cam.k = k;
    draw();
  }

  const fingers = new Map<number, { x: number; y: number }>();
  let pan: { id: number; x: number; y: number; x0: number; y0: number; t: number; vx: number; vy: number; moved: boolean } | null = null;
  let pinch: { x: number; y: number; d: number } | null = null;
  /** 손을 뗀 뒤 미끄러지는 빠르기 */
  let glide = 0;

  const local = (x: number, y: number) => {
    const r = svg.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top };
  };
  const between = () => {
    const [a, b] = [...fingers.values()];
    return { ...local((a.x + b.x) / 2, (a.y + b.y) / 2), d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  /** 화면에서 아주 작은 곳은 손가락으로 맞히기 어려워 가까이 누르면 그곳으로 본다. */
  function placeAt(clientX: number, clientY: number): string | undefined {
    const at = local(clientX, clientY);
    let best: string | undefined;
    let min = 15;
    for (const p of PLACES) {
      if (p.r / cam.k >= 8) continue;
      const d = Math.hypot((p.x - cam.x) / cam.k + W / 2 - at.x, (p.y - cam.y) / cam.k + H / 2 - at.y);
      if (d < min) {
        min = d;
        best = p.id;
      }
    }
    const hit = document.elementFromPoint(clientX, clientY);
    return best ?? (hit && svg.contains(hit) ? (hit.getAttribute("data-id") ?? undefined) : undefined);
  }

  const down = (e: PointerEvent) => {
    if (e.button) return;
    const speed = glide;
    glide = 0;
    halt();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svg.setPointerCapture(e.pointerId);
    if (fingers.size === 2) {
      pan = null;
      pinch = between();
    } else if (fingers.size === 1) {
      // 미끄러지는 지도를 멈추려고 댄 손가락은 고르기로 보지 않는다.
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, vx: 0, vy: 0, moved: speed > 0.25 };
    }
  };
  const move = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size === 2) {
      const now = between();
      cam.x -= (now.x - pinch.x) * cam.k;
      cam.y -= (now.y - pinch.y) * cam.k;
      zoomAt(pinch.d / now.d, now.x, now.y);
      pinch = now;
      return;
    }
    if (pan?.id !== e.pointerId) return;
    if (!pan.moved && Math.hypot(e.clientX - pan.x0, e.clientY - pan.y0) < 9) return;
    pan.moved = true;
    const dx = e.clientX - pan.x;
    const dy = e.clientY - pan.y;
    const dt = Math.max(1, e.timeStamp - pan.t);
    pan.vx = pan.vx * 0.6 + (dx / dt) * 0.4;
    pan.vy = pan.vy * 0.6 + (dy / dt) * 0.4;
    pan.x = e.clientX;
    pan.y = e.clientY;
    pan.t = e.timeStamp;
    cam.x -= dx * cam.k;
    cam.y -= dy * cam.k;
    draw(false);
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (!fingers.size) pinch = null;
    if (pan?.id !== e.pointerId) return;
    const done = pan;
    pan = null;
    if (e.type === "pointercancel") return draw();
    if (!done.moved) {
      const id = placeAt(e.clientX, e.clientY);
      draw();
      if (id) onTap(id);
      return;
    }
    const speed = Math.hypot(done.vx, done.vy);
    if (calm || e.timeStamp - done.t > 60 || speed < 0.15) return draw();
    let vx = done.vx * Math.min(1, 1.8 / speed);
    let vy = done.vy * Math.min(1, 1.8 / speed);
    let t = performance.now();
    glide = Math.hypot(vx, vy);
    const next = (now: number) => {
      const d = clamp(now - t, 0, 32);
      t = now;
      cam.x -= vx * d * cam.k;
      cam.y -= vy * d * cam.k;
      vx *= Math.exp(-d / 160);
      vy *= Math.exp(-d / 160);
      glide = Math.hypot(vx, vy);
      if (glide < 0.05) {
        glide = 0;
        return draw();
      }
      draw(false);
      frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    halt();
    const at = local(e.clientX, e.clientY);
    // 마우스 휠과 두 손가락 벌리기는 크기를, 트랙패드 밀기는 자리를 바꾼다.
    if (e.ctrlKey || (!e.deltaX && Math.abs(e.deltaY) >= 40)) return zoomAt(Math.exp(clamp(e.deltaY, -80, 80) / 300), at.x, at.y);
    cam.x += e.deltaX * cam.k;
    cam.y += e.deltaY * cam.k;
    draw(false);
  };
  // 빠르게 민 다음 첫 번째 누르기가 무시되지 않게 브라우저의 밀기 동작을 막는다.
  const touch = (e: TouchEvent) => e.preventDefault();

  svg.addEventListener("pointerdown", down);
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", wheel, { passive: false });
  svg.addEventListener("touchstart", touch, { passive: false });
  const size = new ResizeObserver(() => {
    const first = !W;
    if (!svg.clientWidth || !svg.clientHeight) return;
    W = svg.clientWidth;
    H = svg.clientHeight;
    if (first) Object.assign(cam, fit(start ?? WHOLE));
    draw();
  });
  size.observe(svg);

  return {
    show: (view) => {
      glide = 0;
      if (W) fly(fit(view), 450);
    },
    zoom: (factor) => {
      glide = 0;
      fly({ ...cam, k: clamp(cam.k * factor, NEAREST, farthest()) }, 220);
    },
    stop: () => {
      halt();
      size.disconnect();
      svg.removeEventListener("pointerdown", down);
      svg.removeEventListener("pointermove", move);
      svg.removeEventListener("pointerup", up);
      svg.removeEventListener("pointercancel", up);
      svg.removeEventListener("wheel", wheel);
      svg.removeEventListener("touchstart", touch);
    },
  };
}
