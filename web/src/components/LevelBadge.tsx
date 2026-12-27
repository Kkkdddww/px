import { useId } from "react";
import { levelText, type Division, type Level } from "@/lib/card";

/** 120×140 유니폼: 몸통, 목 두 줄, 옆선 */
const BODY = "M43 7L23 14.5Q19.5 16 21 19.5C25 28 25 38 24.5 47C21 54 18 58 13 61.5V125Q13 134 22 134H98Q107 134 107 125V61.5C102 58 99 54 95.5 47C95 38 95 28 99 19.5Q100.5 16 97 14.5L77 7Q60 15 43 7Z";
const COLLAR = "M48.5 9C49 19 54 23.5 60 26.5C66 23.5 71 19 71.5 9M39 8.5C40 24 50 32 60 36C70 32 80 24 81 8.5";
const SIDES = "M24 47V94Q24 99.5 20 103.5L12.4 111.1M96 47V94Q96 99.5 100 103.5L107.6 111.1";
/** 모서리를 깎은 등번호. 32×44 안에 그린다. */
const MARK = {
  1: "M8 11L14 5H17V40M8 40H26",
  2: "M5 14V10L10 5H22L27 10V17L5 36V40H27",
  3: "M5 13V10L10 5H22L27 10V17L22 22H13M22 22L27 27V35L22 40H10L5 35V32",
  4: "M22 40V5H20L5 26V31H28",
  elite: "M26 5H6V40H26M6 22H21",
} as const;
const LOOK: Record<Level, { word: string; body: string; edge: string; line: string; ink: string }> = {
  rookie: { word: "ROOKIE", body: "#FFFFFF", edge: "#F08A4B", line: "#F08A4B", ink: "#191F28" },
  starter: { word: "STARTER", body: "#F08A4B", edge: "#F08A4B", line: "#FFFFFF", ink: "#191F28" },
  ace: { word: "ACE", body: "#A93A1E", edge: "#A93A1E", line: "#FFFFFF", ink: "#FFFFFF" },
  elite: { word: "ELITE", body: "#191F28", edge: "#191F28", line: "#F2B84B", ink: "#F2B84B" },
};

/** 레벨 배지: 농구 유니폼. 색이 레벨, 등번호가 부다. 작게 쓸 때는 영어 이름과 안쪽 목선을 뺀다. */
export function LevelBadge({ level, division, small = false, className = "" }: { level: Level; division: Division; small?: boolean; className?: string }) {
  const arc = useId();
  const c = LOOK[level];
  const size = small ? 1.5 : 1.15;
  return (
    <svg viewBox="6 0 108 140" role="img" aria-label={`${levelText({ level, division })} 배지`} className={`shrink-0 ${className}`}>
      <path d={BODY} fill={c.body} stroke={c.edge} strokeWidth="4" strokeLinejoin="round" />
      <g fill="none" stroke={c.line} strokeWidth={small ? 5 : 3.5} strokeLinejoin="round">
        <path d={small ? COLLAR.slice(COLLAR.lastIndexOf("M")) : COLLAR} />
        {!small && <path d={SIDES} />}
      </g>
      {!small && (
        <>
          <path id={arc} d="M26 62Q60 47 94 62" fill="none" />
          <text textAnchor="middle" fontWeight="800" fontSize="11.5" letterSpacing=".4" fill={c.ink}>
            <textPath href={`#${arc}`} startOffset="50%">
              {c.word}
            </textPath>
          </text>
        </>
      )}
      <path
        d={MARK[level === "elite" ? "elite" : division]}
        transform={`translate(${60 - 16 * size} ${small ? 50 : 68}) scale(${size})`}
        fill="none"
        stroke={c.ink}
        strokeWidth={small ? 8 : 7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
