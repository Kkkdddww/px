"use client";

import { useCallback, useState } from "react";
import { ringPath } from "@/lib/draw";
import { RULE } from "@/lib/engine";
import { monthDay } from "@/lib/match";
import type { Road } from "@/lib/records";
import { moveText, stepName } from "@/lib/road";
import css from "./road.module.css";

/** 한 칸의 높이 */
const ROW_H = 17;
/** 한 화면에 보이는 계단 수 */
const MOST = 8;
const px = (n: number) => n.toFixed(1);

/** 그림을 놓을 칸의 폭과 양옆 여백. 재기 전에는 폭이 0이다 */
function useBox(): [ref: (el: HTMLElement | null) => void, box: { W: number; pad: number }] {
  const [box, setBox] = useState({ W: 0, pad: 24 });
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(() => setBox({ W: el.clientWidth, pad: parseFloat(getComputedStyle(el).getPropertyValue("--pad")) || 24 }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, box];
}

/** 계단 하나가 픽업 한 번이다. 검은색은 지나온 길, 주황색은 보고 있는 날, 회색은 다음 레벨까지 남은 칸. moved면 마지막 계단이 그려진다. onSpot이 없으면 누를 수 없다. */
export function Stairs({ road, spot, moved, onSpot, row: ROW = ROW_H }: { road: Road; spot: number; moved: boolean; onSpot?: (i: number) => void; row?: number }) {
  const [ref, { W, pad }] = useBox();
  const { days, steps, level, at } = road;
  const next = level < RULE.top;
  const left = next ? RULE.need - at : 0;
  const from = Math.max(RULE.open - 1, steps.length - Math.min(MOST, MOST + 3 - left));
  const shown = steps.slice(from);
  const band = RULE.need * 2;
  const n = shown.length;
  const w = (W - pad * 2) / (n + left);
  const P = shown.map((s) => s.level * band + s.at);
  const now = P[n - 1];
  const top = level * band + RULE.need;
  const low = top - band;
  const hi = Math.max(next ? top + 1.6 : now + 1, ...P.map((p) => p + 0.6));
  const lo = Math.min(level ? low - 1.6 : now - 1, ...P.map((p) => p - 0.6));
  const x = (i: number) => px(pad + i * w);
  const y = (p: number) => px((hi - p) * ROW);
  const H = (hi - lo) * ROW;
  // 화면에 걸치는 레벨 경계들
  const lines = Array.from({ length: RULE.top }, (_, k) => k * band + RULE.need).filter((p) => p > lo && p < hi);
  const live = moved && n > 1;
  const walked = P.slice(0, live ? n - 1 : n).map((p, i) => `${i ? `V${y(p)}` : `M${x(0)} ${y(p)}`}H${x(i + 1)}`).join("");
  const rest = Array.from({ length: left }, (_, k) => `V${y(now + k + 1)}H${x(n + k + 1)}`).join("");
  const i = spot - from;

  return (
    <div ref={ref} className={css.stairs} style={{ height: px(H) + "px" }}>
      {W > 0 && (
        <>
          <svg width={W} height={px(H)} viewBox={`0 0 ${W} ${px(H)}`} aria-hidden>
            <g className={css.line}>
              {lines.map((p) => (
                <path key={p} d={`M0 ${y(p)}H${W}`} />
              ))}
            </g>
            {rest && <path className={css.rest} d={`M${x(n)} ${y(now)}${rest}`} />}
            <path d={walked} />
            {live && <path className={css.new} pathLength={1} d={`M${x(n - 1)} ${y(P[n - 2])}V${y(now)}H${x(n)}`} />}
            <path className={`${css.here} ${live && i === n - 1 ? css.new : ""}`} pathLength={1} d={`M${px(+x(i) - (i ? 2 : 0))} ${y(P[i])}H${px(+x(i + 1) + 2)}`} />
          </svg>
          {next && <b style={{ top: px(+y(top) - 24) + "px" }}>{stepName(level + 1)}</b>}
          {level > 0 && <span style={{ top: px(+y(low) + 6) + "px" }}>{stepName(level - 1)}</span>}
          {onSpot && shown.map((_, k) => (
            <button
              key={days[from + k].id}
              type="button"
              aria-pressed={k === i}
              aria-label={`${monthDay(days[from + k].starts_at)}, ${moveText(road, from + k)}`}
              onClick={() => onSpot(from + k)}
              style={{ left: x(k) + "px", width: px(w) + "px" }}
            />
          ))}
        </>
      )}
    </div>
  );
}

/** 규칙 그림에서 마지막 한 칸을 감싸는 매니저 동그라미의 크기 */
const RING = 38;
/** 규칙 그림. 두 칸은 평점으로 오르고, 마지막 한 칸은 승급전에서 매니저의 동그라미로 오른다 */
export function Fork() {
  const [ref, { W, pad }] = useBox();
  const w = (W - pad * 2) / (RULE.need + 1);
  const y = (k: number) => 26 + (RULE.need - k) * ROW_H;
  const H = y(-RULE.need) + 26;
  const way = (sign: 1 | -1) => `M${px(pad + w)} ${y(0)}` + Array.from({ length: RULE.need }, (_, k) => `V${y(sign * (k + 1))}H${px(pad + w * (k + 2))}`).join("");
  return (
    <div ref={ref} className={css.stairs} style={{ height: H }} role="img" aria-label="잘한 날마다 한 칸 오르고, 두 칸 오르면 승급전이다. 승급전에서 매니저 동그라미를 받으면 다음 레벨로 올라간다. 아쉬운 날에는 한 칸 내려간다">
      {W > 0 && (
        <>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden>
            <g className={css.line}>
              <path d={`M0 ${y(RULE.need)}H${W}M0 ${y(-RULE.need)}H${W}`} />
            </g>
            <path className={css.rest} d={way(-1)} />
            <path className={css.up} d={way(1)} />
            <path d={`M${pad} ${y(0)}H${px(pad + w + 2)}`} />
            <path className={css.mark} d={ringPath(RING, RING, 12, 3)} transform={`translate(${px(pad + w * RULE.need - RING / 2)} ${px(y(RULE.need - 0.5) - RING / 2)})`} />
          </svg>
          <b style={{ top: 0 }}>다음 레벨</b>
          <em style={{ left: pad + w * RULE.need + RING / 2 + 6, top: y(RULE.need) + 8 }}>승급전</em>
          <span style={{ bottom: 0 }}>아래 레벨</span>
          <em style={{ left: pad + w + 6, top: y(1) - 23 }}>잘한 날</em>
          <i style={{ left: pad + w + 6, top: y(-1) + 5 }}>아쉬운 날</i>
        </>
      )}
    </div>
  );
}
