"use client";

import { useLayoutEffect, useRef } from "react";
import { again, extent, madeUp, place, smooth, stroke, toShape, type Point, type Shape } from "@/lib/draw";
import css from "./paper.module.css";

/** 그린 원과, 그 원으로 고른 사람 */
export interface Drawn {
  id: string;
  shape: Shape;
  /** 그린 크기(px). 없으면 칸에 맞춰 그린다 */
  r?: number;
}

/**
 * 번호판에 손가락으로 원을 그려서 한 번호를 고른다. 번호를 누르기만 해도 원이 그려진다.
 * 번호는 data-pick(고를 값)과 data-pen(펜 색)이 있는 button이다. size는 눌렀을 때 그려지는 원의 반지름이고(칸이 좁으면 줄어든다),
 * twice면 그린 원에 한 바퀴를 더 얹는다(매니저). kept는 앞에서 그려 둔 다른 원들이다. onMiss는 아무 번호도 감싸지 못했을 때 부른다.
 */
export function Paper({ value, kept = [], onDraw, onMiss, size = 42, line = 7, twice = false, className = "", children }: {
  value: Drawn | null;
  kept?: Drawn[];
  onDraw: (d: Drawn) => void;
  onMiss: () => void;
  size?: number;
  line?: number;
  twice?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const more = useRef<SVGPathElement>(null);
  const old = useRef<SVGGElement>(null);
  const points = useRef<Point[] | null>(null);
  const lifted = useRef(0);

  const numbers = () => {
    const paper = box.current!.getBoundingClientRect();
    return [...box.current!.querySelectorAll<HTMLElement>("[data-pick]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.pick!, pen: el.dataset.pen!, x: r.left - paper.left + r.width / 2, y: r.top - paper.top + r.height / 2, r: Math.min(size, r.width * 0.58, r.height * 0.6) };
    });
  };
  const near = ([x, y]: Point) => numbers().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const paint = (P: Point[], color = "", second = false) => {
    ink.current!.setAttribute("d", P.length > 2 ? stroke(P, line) : "");
    ink.current!.setAttribute("fill", color);
    more.current!.setAttribute("d", second ? stroke(again(P), line * 0.9) : "");
    more.current!.setAttribute("fill", color);
  };

  useLayoutEffect(() => {
    const draw = () => {
      const list = numbers();
      kept.forEach((k, i) => {
        const at = list.find((n) => n.id === k.id);
        const path = old.current!.children[i];
        path.setAttribute("d", at ? stroke(place(k.shape, at.x, at.y, k.r ?? at.r), line) : "");
        path.setAttribute("fill", at?.pen ?? "");
      });
      const at = value && list.find((n) => n.id === value.id);
      if (at) paint(place(value.shape, at.x, at.y, value.r ?? at.r), at.pen, twice);
      else paint([]);
    };
    draw();
    addEventListener("resize", draw);
    return () => removeEventListener("resize", draw);
  });

  const choose = (at: { id: string; x: number; y: number }, P: Point[]) => {
    onDraw({ id: at.id, ...toShape(P, at.x, at.y) });
    // 두 바퀴째는 한 박자 늦게 나타난다
    if (twice && !matchMedia("(prefers-reduced-motion: reduce)").matches) more.current!.animate({ opacity: [0, 1] }, { duration: 300, delay: 120, fill: "backwards" });
  };
  const miss = () => {
    paint([]);
    onMiss();
  };
  const tap = (at: { id: string; x: number; y: number; r: number }) => choose(at, place(madeUp(Math.floor(Math.random() * 900) + 40), at.x, at.y, at.r));
  const spot = (e: { clientX: number; clientY: number }): Point => {
    const r = box.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const picked = (e: React.SyntheticEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-pick]")?.dataset.pick;
    return id === undefined ? undefined : numbers().find((n) => n.id === id);
  };

  return (
    <div
      ref={box}
      className={`${css.paper} ${className}`}
      onPointerDown={(e) => {
        if (e.button) return;
        points.current = [spot(e)];
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const P = points.current;
        if (!P) return;
        for (const v of e.nativeEvent.getCoalescedEvents?.() ?? [e]) {
          const p = spot(v);
          const q = P[P.length - 1];
          if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 5) P.push(p);
        }
        paint(smooth(P), near(P[0]).pen);
      }}
      onPointerUp={(e) => {
        const P = points.current;
        points.current = null;
        lifted.current = e.timeStamp;
        if (!P) return;
        const { w, h, mid } = extent(P);
        const at = near(mid);
        if (w < 26 && h < 26) return tap(at);
        if (Math.hypot(at.x - mid[0], at.y - mid[1]) > at.r * 1.1 || w < 34 || h < 34) return miss();
        choose(at, smooth(P));
      }}
      onPointerCancel={() => {
        points.current = null;
        miss();
      }}
      // 화면 읽기 기능은 손가락 움직임 없이 누름만 보낸다
      onClick={(e) => {
        const at = picked(e);
        if (at && e.timeStamp - lifted.current > 600) tap(at);
      }}
      onKeyDown={(e) => {
        const at = picked(e);
        if (!at || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        tap(at);
      }}
    >
      {children}
      <svg className={css.ink} aria-hidden>
        <g ref={old}>
          {kept.map((k) => (
            <path key={k.id} />
          ))}
        </g>
        <path ref={ink} />
        <path ref={more} />
      </svg>
    </div>
  );
}
